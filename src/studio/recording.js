function lock(state){
  for(const el of panes[0].querySelectorAll('input,button,select'))el.disabled=state;
  for(const id of ['size','open','demo','codec','music','removeSound','play','faqBtn','showSky'])$(id).disabled=state;
  if(!state)drawSpeed();seek.disabled=state||!duration();$('rec').textContent=translate(state?'Zakończ':'Nagraj');
  $('rec').setAttribute('aria-pressed',String(state));
}
function stop(){if(recorder&&recorder.state!=='inactive'){finishing=true;play(false);recorder.stop()}}
$('rec').onclick=async()=>{
  if(recorder)return stop();
  if(preparing)return;
  const bitrate=requestedBitrate();
  if(bitrate===null){tell(tr('Wpisz poprawny bitrate (1–'+bitrateField.max+' Mb/s).','Enter a valid bitrate (1–'+bitrateField.max+' Mb/s).'));return}
  if(soundURL&&!audioReady){tell(tr('Poczekaj na wczytanie dźwięku.','Wait for the audio file to load.'));return}const withAudio=audioReady&&val('volume')>0;
  let mimeType=codec.value;
  if(withAudio){
    const audioMime=mimeType.includes('mp4')?'mp4a.40.2':'opus';
    mimeType+=mimeType.includes('codecs=')?','+audioMime:'';
    if(!MediaRecorder.isTypeSupported(mimeType)){tell(tr('Ten kodek nie obsługuje ścieżki audio. Wybierz WebM VP9.','Audio unsupported for this codec. Choose WebM VP9.'));return}
  }
  const label=codec.selectedOptions[0].text;
  const ext=mimeType.split(';')[0].split('/')[1];
  let stream,failed=false;
  const cleanup=()=>{
    stream?.getTracks().forEach(track=>track.stop());
    recorder=null;preparing=false;finishing=false;lock(false);play(false);
  };
  const error='Nie udało się nagrać w '+label+'. Wybierz inny kodek, niższy bitrate lub mniejszą rozdzielczość.';
  try{
    preparing=true;lock(true);$('rec').disabled=true;play(false);
    if(ac)await ac.resume();
    const [a,b]=bounds();jump(cut||withAudio||pos()>=b?a:pos());
    if(video()&&source.seeking)await new Promise((ok,fail)=>{const timeout=setTimeout(fail,6000);source.addEventListener('seeked',()=>{clearTimeout(timeout);ok()},{once:true})});
    render(); const chunks=[];
    stream=view.captureStream(val('fps'));
    if(withAudio)stream.addTrack(audioBus.stream.getAudioTracks()[0].clone());
    const active=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:bitrate});
    recorder=active;
    active.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    active.onerror=()=>{failed=true;tell(error);};
    active.onstop=()=>{
      cleanup();
      if(failed||!chunks.length)return tell(error);
      const type=chunks[0].type||active.mimeType||mimeType;
      if(type.split(';')[0].toLowerCase()!=='video/'+ext)return tell(error);
      save(new Blob(chunks,{type}),ext);
      tell('Nagranie zakończone. Plik ASCII-Studio.'+ext+' ('+label+').');
    };
    recordOffset=elapsed((pos()-a)/(b-a));recordEpoch=performance.now();active.start(1000);preparing=false;lock(true);play(true);
    tell(tr('Nagrywanie · ','Recording · ')+label+(withAudio?' + audio':'')+tr(' · Zostaw kartę widoczną.',' · Keep the tab visible.'));
  }catch{cleanup();tell(error);}finally{$('rec').disabled=false;}
};

