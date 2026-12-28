const exportDialog=$('videoExport');
const exportProgress=$('videoExportProgress');
const exportStatus=$('videoExportStatus');
const exportDownload=$('videoExportDownload');

function* exportFrames(start,end,curve,fps){
  const ticks=curve.length-1, length=curve[ticks];
  const count=Math.ceil(length*fps-1e-8);
  let segment=0;
  for(let i=0;i<count;i++){
    const timestamp=i/fps;
    while(segment<ticks-1&&curve[segment+1]<=timestamp)segment++;
    const fraction=(timestamp-curve[segment])/(curve[segment+1]-curve[segment]);
    yield {timestamp,duration:Math.min((i+1)/fps,length)-timestamp,
      sourceTime:start+(end-start)*(segment+fraction)/ticks};
  }
}

// Used for inputs the browser can play but the WebCodecs demux/decode path cannot open.
function waitForExportVideo(videoElement,event,signal,change){
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const complete=error=>{
      clearTimeout(timer);
      videoElement.removeEventListener(event,ready);
      videoElement.removeEventListener('error',failed);
      signal.removeEventListener('abort',cancel);
      if(error)reject(error);else resolve();
    };
    const ready=()=>complete();
    const failed=()=>complete(Error('Could not decode the selected video frame.'));
    const cancel=()=>complete(signal.reason);
    const timer=setTimeout(failed,15000);
    videoElement.addEventListener(event,ready,{once:true});
    videoElement.addEventListener('error',failed,{once:true});
    signal.addEventListener('abort',cancel,{once:true});
    try{change()}catch(error){complete(error)}
  });
}

async function* exportImages(frames,signal){
  if(!video()){
    for(const frame of frames){signal.throwIfAborted();yield source}
    return;
  }
  if(sourceFile){
    const input=new StudioMedia.Input({source:new StudioMedia.BlobSource(sourceFile),formats:StudioMedia.ALL_FORMATS});
    try{
      const track=await input.getPrimaryVideoTrack().catch(()=>null);
      if(track&&await track.canDecode()){
        const first=await track.getFirstTimestamp();
        const timestamps=(function*(){for(const frame of frames)yield Math.max(first,frame.sourceTime)})();
        const sink=new StudioMedia.CanvasSink(track,{alpha:true,poolSize:1});
        const dispose=()=>input.dispose();
        signal.addEventListener('abort',dispose,{once:true});
        try{
          signal.throwIfAborted();
          for await(const image of sink.canvasesAtTimestamps(timestamps)){
            signal.throwIfAborted();
            if(!image)throw Error('Missing decoded input frame.');
            yield image.canvas;
          }
        }finally{signal.removeEventListener('abort',dispose)}
        return;
      }
    }finally{input.dispose()}
  }
  const decoder=document.createElement('video');
  decoder.muted=true;
  decoder.preload='auto';
  try{
    await waitForExportVideo(decoder,'loadeddata',signal,()=>{decoder.src=source.currentSrc});
    for(const frame of frames){
      signal.throwIfAborted();
      if(decoder.currentTime!==frame.sourceTime){
        await waitForExportVideo(decoder,'seeked',signal,()=>{decoder.currentTime=frame.sourceTime});
      }
      if(decoder.readyState<2)throw Error('Missing decoded input frame.');
      yield decoder;
    }
  }finally{decoder.removeAttribute('src');decoder.load()}
}

function makeExportRenderer(context,signal){
  const useWorker=workerFonts.has($('font').value)&&typeof Worker==='function'&&
    typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function';
  let worker;
  if(useWorker){
    const address=URL.createObjectURL(new Blob([PREVIEW_WORKER_SOURCE],{type:'text/javascript'}));
    try{worker=new Worker(address)}catch{}finally{URL.revokeObjectURL(address)}
  }
  const snapshot=previewSnapshot();
  snapshot.engine='worker';
  const close=()=>{worker?.terminate();worker=null};
  async function renderInWorker(image,frame){
    if(image===demo.canvas)orbit?planet(frame.sourceTime):knot(frame.sourceTime);
    const bitmap=await createImageBitmap(image);
    if(signal.aborted){bitmap.close();signal.throwIfAborted()}
    const result=await new Promise((resolve,reject)=>{
      const cleanup=()=>{
        clearTimeout(timeout);
        signal.removeEventListener('abort',cancel);
        worker.onmessage=worker.onerror=worker.onmessageerror=null;
      };
      const fail=error=>{cleanup();reject(error)};
      const cancel=()=>fail(signal.reason);
      const timeout=setTimeout(()=>fail(Error('Export renderer timed out.')),20000);
      signal.addEventListener('abort',cancel,{once:true});
      worker.onmessage=({data})=>{
        cleanup();
        if(data.error)reject(Error(data.error));else resolve(data.bitmap);
      };
      worker.onerror=worker.onmessageerror=()=>fail(Error('Export worker failed.'));
      try{
        worker.postMessage({type:'render',snapshot:{...snapshot,t:frame.sourceTime,outT:frame.timestamp},bitmap},[bitmap]);
      }catch(error){bitmap.close();fail(error)}
    });
    try{
      resizeLayer(context,result.width,result.height);
      context.drawImage(result,0,0);
    }finally{result.close()}
  }
  return {
    close,
    async draw(image,frame){
      if(worker){
        try{await renderInWorker(image,frame);return}
        catch{close();signal.throwIfAborted()}
      }
      if(!renderFrame(image,frame.sourceTime,context,frame.timestamp))throw Error('Could not render the selected frame.');
    }
  };
}

async function decodeExportAudio(file,length,offset,signal){
  const context=new OfflineAudioContext(2,1,48000);
  const buffer=await context.decodeAudioData(await file.arrayBuffer());
  signal.throwIfAborted();
  if(buffer.numberOfChannels<=2)return {buffer,offset};
  const stereo=new OfflineAudioContext(2,Math.max(1,Math.ceil(Math.min(length,
    Math.max(0,buffer.duration-offset))*buffer.sampleRate)),buffer.sampleRate);
  const node=stereo.createBufferSource();
  node.buffer=buffer;
  node.connect(stereo.destination);
  node.start(0,offset);
  return {buffer:await stereo.startRendering(),offset:0};
}

async function writeExportAudio(track,audio,length,signal){
  const {buffer,offset}=audio,rate=buffer.sampleRate;
  const volume=val('volume')/100, fadeIn=number('audioIn'),fadeOut=number('audioOut');
  const first=Math.round(offset*rate), total=Math.round(length*rate);
  const channels=Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index));
  for(let at=0;at<total;at+=8192){
    signal.throwIfAborted();
    const chunk=new AudioBuffer({sampleRate:rate,numberOfChannels:channels.length,length:Math.min(8192,total-at)});
    const outputs=channels.map((_,index)=>chunk.getChannelData(index));
    for(let i=0;i<chunk.length&&first+at+i<buffer.length;i++){
      const time=(at+i)/rate;
      const gain=volume*Math.max(0,Math.min(1,fadeIn?time/fadeIn:1,fadeOut?(length-time)/fadeOut:1));
      for(let channel=0;channel<channels.length;channel++)outputs[channel][i]=channels[channel][first+at+i]*gain;
    }
    await track.add(chunk);
  }
  track.close();
}

async function buildVideoFile(format,bitrate,signal,onProgress){
  const [start,end]=bounds(), curve=timing.slice(), fps=val('fps');
  const length=curve.at(-1), count=Math.ceil(length*fps-1e-8);
  if(!Number.isFinite(length)||count<1)throw Error(tr('Wybierz prawidłowy fragment filmu.','Select a valid clip.'));
  const audio=soundFile&&val('volume')>0?
    await decodeExportAudio(soundFile,length,number('offsetAudio'),signal):null;
  signal.throwIfAborted();
  const audioCodec=format.extension==='mp4'?'aac':'opus';
  const audioBitrate=160000;
  if(audio&&!await StudioMedia.canEncodeAudio(audioCodec,{
    sampleRate:audio.buffer.sampleRate,numberOfChannels:audio.buffer.numberOfChannels,bitrate:audioBitrate
  }))throw Error(tr('Format nie obsługuje dźwięku w tej przeglądarce. Spróbuj WebM.',
    'Audio encoding is unavailable for this format. Try WebM.'));
  const context=document.createElement('canvas').getContext('2d',{alpha:false});
  const renderer=makeExportRenderer(context,signal);
  let output,videoTrack,audioTrack,written=0,encoded=0,frameIterator=exportFrames(start,end,curve,fps);
  try{
    for await(const image of exportImages(exportFrames(start,end,curve,fps),signal)){
      signal.throwIfAborted();
      const frame=frameIterator.next().value;
      if(!frame)throw Error('Unexpected extra output frame.');
      await renderer.draw(image,frame);
      signal.throwIfAborted();
      if(!output){
        const {width,height}=context.canvas;
        const config={bitrate,latencyMode:'quality'};
        if(!await StudioMedia.canEncodeVideo(format.codec,{width,height,...config})){
          throw Error(tr('Kodek jest niedostępny dla tych ustawień. Wybierz inny format lub zmniejsz rozdzielczość.',
            'This codec is unavailable for these settings. Choose another format or lower the resolution.'));
        }
        signal.throwIfAborted();
        const container=format.extension==='mp4'?new StudioMedia.Mp4OutputFormat({fastStart:false}):
          new StudioMedia.WebMOutputFormat();
        output=new StudioMedia.Output({format:container,target:new StudioMedia.BufferTarget()});
        videoTrack=new StudioMedia.CanvasSource(context.canvas,{...config,codec:format.codec,onEncodedPacket(){encoded++}});
        output.addVideoTrack(videoTrack);
        if(audio){
          audioTrack=new StudioMedia.AudioBufferSource({codec:audioCodec,bitrate:audioBitrate});
          output.addAudioTrack(audioTrack);
        }
        await output.start();
      }
      await videoTrack.add(frame.timestamp,frame.duration);
      written++;
      if(written===count||written%Math.max(1,Math.floor(count/100))===0)onProgress(written,count);
      // Let the browser process Cancel and repaint, even when the encoder keeps up.
      if(written%8===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    signal.throwIfAborted();
    if(written!==count)throw Error('Incomplete output frame sequence.');
    videoTrack.close();
    if(audioTrack)await writeExportAudio(audioTrack,audio,length,signal);
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if(encoded!==count)throw Error('The encoder did not produce every requested frame.');
    return new Blob([output.target.buffer],{type:'video/'+format.extension});
  }finally{
    renderer.close();
    if(output&&output.state!=='finalized')await output.cancel();
  }
}

$('rec').onclick=()=>{
  if(exportJob||exportDialog.open)return;
  exportStatus.textContent='';
  exportDialog.showModal();
};
$('videoExportCancel').onclick=()=>{if(exportJob)exportJob.abort();else exportDialog.close()};
exportDialog.addEventListener('cancel',e=>{if(exportJob){e.preventDefault();exportJob.abort()}});
exportDownload.onclick=async()=>{
  if(exportJob)return;
  const format=formats.find(item=>item.value===codec.value),bitrate=requestedBitrate();
  if(!format)return;
  if(bitrate===null){
    exportStatus.textContent=tr('Wpisz poprawny bitrate (1–'+bitrateField.max+' Mb/s).',
      'Enter a valid bitrate (1–'+bitrateField.max+' Mb/s).');
    return;
  }
  if(soundFile&&val('volume')>0&&!audioReady){
    exportStatus.textContent=tr('Poczekaj na wczytanie dźwięku.','Wait for the audio file to load.');
    return;
  }
  const wasPlaying=playing;
  const job=exportJob=new AbortController();
  rec.setAttribute('aria-busy','true');
  play(false);
  codec.disabled=exportDownload.disabled=true;
  $('videoExportCancel').focus();
  exportProgress.hidden=false;
  exportProgress.removeAttribute('value');
  exportStatus.textContent=tr('Przygotowywanie eksportu…','Preparing export…');
  try{
    const blob=await buildVideoFile(format,bitrate,job.signal,(done,total)=>{
      exportProgress.max=total;
      exportProgress.value=done;
      exportStatus.textContent=done===total?tr('Zapisywanie filmu…','Writing video…'):
        tr('Klatki ','Frames ')+done+' / '+total;
    });
    save(blob,format.extension);
    tell(tr('Film jest gotowy.','Video is ready.')+' ASCII-Studio.'+format.extension);
    exportDialog.close();
  }catch(error){
    if(job.signal.aborted){
      tell(tr('Eksport anulowany.','Export cancelled.'));
      exportDialog.close();
    }else{
      exportStatus.textContent=tr('Eksport nie powiódł się. ','Export failed. ')+error.message;
    }
  }finally{
    exportJob=null;
    rec.removeAttribute('aria-busy');
    codec.disabled=exportDownload.disabled=false;
    exportProgress.hidden=true;
    timeline();
    if(wasPlaying&&!subpage)play(true);
    else update();
  }
};
