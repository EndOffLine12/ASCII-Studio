// Executed inside a temporary headless browser against baseline and candidate.
(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms)), result={};
 const check=(condition,label)=>{if(!condition)throw Error(label)};
 async function until(fn,label,ms=8000){const end=performance.now()+ms;while(performance.now()<end){if(fn())return;await wait(30)}throw Error('Timeout: '+label)}
 function hash(s){let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return (n>>>0).toString(16)}
 function set(id,v){$(id).value=String(v)}
 const stable=()=>{play(false);t=2.25;render();return hash(view.toDataURL('image/png'))};
 await wait(250);locale(false);play(false);
 set('size',1280);set('cols',95);set('font','Consolas');update();
 result.defaultFrame=stable();
 const costs=[];for(let i=0;i<36;i++){t=i*.033;const at=performance.now();render();if(i>=6)costs.push(performance.now()-at)}
 costs.sort((a,b)=>a-b);result.renderMs={median:costs[15],p90:costs[27]};
 // Same settings through the current editor controls.
 setInk('#ea45b5');set('paper','#071023');set('bloom',45);set('glitch',40);set('gamma',125);
 set('expo',18);set('sharp',15);set('turn',8);set('zoom',112);set('wave',16);set('vig',23);
 $('mirror').checked=true;result.rgbFrame=stable();
 ['#54dfff','#a45aef','#ffc02f'].forEach((v,i)=>set('color'+i,v));
 set('mapping','radial');set('flow',8);gradient();result.gradientFrame=stable();
 // PNG and TXT still reflect current artwork.
 let saved=[];save=(blob,ext)=>saved.push({blob,ext});
 $('png').click();$('txt').click();await until(()=>saved.length===2,'PNG/TXT');
 result.files=saved.map(x=>[x.ext,x.blob.size>0]).sort();
 result.textHash=hash(await saved.find(x=>x.ext==='txt').blob.text());
 // Existing manual speed curve, trim handles and settings.
 $('expand').click();$('tab0').click();
 set('startAt',1);set('endAt',4);trim();set('ramp','manual');drawSpeed();
 points=[{x:0,y:1},{x:.3,y:2.5},{x:1,y:.75}];activePoint=1;drawSpeed();
 chart.onkeydown({key:'ArrowUp',preventDefault(){}});result.speed=[bounds(),points,Math.round(timing[200]*10000)/10000];result.fps=[...$('fps').options].map(o=>o.value);
 // UI navigation and both languages.
 locale(true);result.english=[$('open').textContent.trim(),$('play').textContent.trim(),document.documentElement.lang];
 location.hash='faq';route();check(getComputedStyle($('guide')).display!=='none','FAQ');location.hash='studio';route();
 location.hash='galaxy';route();check(document.body.classList.contains('wall'),'Gallery');location.hash='studio';route();
 await wait(50);play(false);locale(false);galaxyAngle=0;paintGalaxy();result.galaxyHash=hash(galaxyCanvas.toDataURL());
 // Import synthetic graphic from a file, keep it local.
 const pic=document.createElement('canvas');pic.width=320;pic.height=180;const g=pic.getContext('2d');
 g.fillStyle='#061522';g.fillRect(0,0,320,180);g.fillStyle='#eb67a1';g.fillRect(30,40,180,90);g.fillStyle='#acf8ff';g.fillRect(80,60,30,30);
 const blob=await new Promise(r=>pic.toBlob(r,'image/png'));load(new File([blob],'test.png',{type:'image/png'}));
 await until(()=>source instanceof HTMLImageElement,'image import');play(false);result.imageFrame=stable();
 result.imageTimeline=[duration(),seek.disabled];
 // Candidate-only settings bridge, validated without touching the old feature path.
 if(window.ASCIIStudioSettings){
   const api=window.ASCIIStudioSettings, original=api.snapshot(), originalHash=stable();
   check(api.version===1&&api.schema().fields.fps.values.includes(120),'schema FPS');
   const p=api.propose({ink:'#33ffaa',bloom:60,glitch:12,zoom:140,mode:'rgb',ramp:'manual',speedPoints:[{x:0,y:1},{x:.4,y:.5},{x:1,y:2}],startAt:1,endAt:5,fps:120,volume:42});
   check(JSON.stringify(api.snapshot().settings)===JSON.stringify(original.settings),'propose mutated live settings');
   check(p.changes.length>=10&&p.after.trimEnabled,'proposal diff');
   const tx=api.apply(p.id);check(tx.after.bloom===60&&tx.after.mode==='rgb'&&tx.after.fps===120&&tx.after.speedPoints.length===3&&$('sample').style.fontFamily.length>0,'apply');
   check(stable()!==originalHash,'applied settings not visible');
   for(const patch of [{bloom:101},{fps:999},{bad:0},{speedPoints:[{x:0,y:1},{x:1,y:0}]},{startAt:9,endAt:3},{ink:'red'},{codec:'unknown'},{chars:'x'.repeat(65)}]){
     let rejected=false;try{api.propose(patch)}catch{rejected=true}check(rejected,'invalid patch: '+JSON.stringify(patch));
   }
   const beforeUndo=api.snapshot().settings;check(JSON.stringify(beforeUndo)===JSON.stringify(tx.after),'invalid changes mutated state');
   const undone=api.apply(api.propose(tx.before).id);check(JSON.stringify(undone.after)===JSON.stringify(original.settings),'restore');
   check(stable()===originalHash,'restored canvas differs');
   const stale=api.propose({bloom:18});set('bloom',19);update();
   let rejected=false;try{api.apply(stale.id)}catch{rejected=true}check(rejected&&val('bloom')===19,'stale proposal');
   const discarded=api.propose({bloom:20});check(api.discard(discarded.id),'discard');
   rejected=false;try{api.apply(discarded.id)}catch{rejected=true}check(rejected,'discarded proposal');
   const sourceStale=api.propose({bloom:21});select(demo.canvas,'test demo');play(false);
   rejected=false;try{api.apply(sourceStale.id)}catch{rejected=true}check(rejected,'stale source');
   // Palette/gradient shortcuts must update derived state.
   const swatch=api.propose({scheme:'ice'});check(swatch.after.mode==='gradient'&&swatch.after.color0==='#1534af','gradient preset');
   api.discard(swatch.id);
   const words=api.propose({contextWords:'Mgła\r\nlas'});
   const current=api.apply(words.id);
   check(current.after.contextWords==='Mgła\nlas','context normalizes pasted line endings');
   check($('chars').disabled&&$('edges').disabled,'context only uses supplied words');
   api.apply(api.propose(current.before).id);
   check(!$('chars').disabled&&!$('edges').disabled,'clearing context restores other controls');
   let tooLong=false;
   try{api.propose({contextWords:'x'.repeat($('contextWords').maxLength+1)})}catch{tooLong=true}
   check(tooLong,'context length validation');
   result.bridge={fields:Object.keys(api.schema().fields).length,changes:tx.changes.length,restore:true,rejected:11};
 }else result.bridge=null;
 // Real recording with a silent WAV fixture (no copyrighted material).
 select(demo.canvas,'test demo');play(false);$('reset').click();set('size',1280);set('cols',80);
 set('startAt',.2);set('endAt',1.8);trim();set('ramp','smooth');set('v0',1.5);set('v1',1);set('v2',1.5);drawSpeed();
 const data=new DataTransfer(),wav=new ArrayBuffer(48000*2*3+44),dv=new DataView(wav);
 for(const [i,t] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let j=0;j<t.length;j++)dv.setUint8(i+j,t.charCodeAt(j));
 for(const [i,v] of [[4,wav.byteLength-8],[16,16],[24,48000],[28,96000],[40,wav.byteLength-44]])dv.setUint32(i,v,true);
 for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])dv.setUint16(i,v,true);
 data.items.add(new File([wav],'silence.wav',{type:'audio/wav'}));$('sound').files=data.files;$('sound').onchange();
 await until(()=>audioReady,'audio');
 result.exports=[];
 const offlineExport=typeof buildVideoFile==='function';
 if(offlineExport){
   window.MediaRecorder=class{constructor(){throw Error('Export attempted to record the preview')}};
   view.captureStream=()=>{throw Error('Export attempted to capture the preview')};
   renderPreview=()=>{};
   set('fps',120);
 }
 for(const format of ['H.264','VP9']){
   const option=Array.from(codec.options).find(o=>o.text.includes(format));
   if(!option){result.exports.push([format,'unsupported']);continue}
   codec.value=option.value;let output;save=(blob,ext)=>output={blob,ext};
   let tracks,frameCount,videoLength;
   if(offlineExport){
     const expectedFrames=Math.ceil(timing[200]*val('fps')-1e-8);
     $('rec').click();check($('videoExport').open,'download dialog');
     const finished=$('videoExportDownload').onclick();
     check(!!exportJob,format+' export job');
     if($('copilotShell')){await wait(30);check($('copilotShell').hidden,'Copilot must hide during export')}
     let rejected=false;try{window.ASCIIStudioSettings.propose({bloom:20})}catch{rejected=true}check(rejected,'export lock');
     await finished;
     check(output,format+' export: '+$('videoExportStatus').textContent);
     check(!exportJob&&!$('videoExport').open,'export dialog cleanup');
     const input=new StudioMedia.Input({source:new StudioMedia.BlobSource(output.blob),formats:StudioMedia.ALL_FORMATS});
     try{
       const videoTrack=await input.getPrimaryVideoTrack();
       const audioTrack=await input.getPrimaryAudioTrack();
       tracks=audioTrack?['audio','video']:['video'];
       frameCount=(await videoTrack.computePacketStats()).packetCount;
       videoLength=await videoTrack.computeDuration();
       check(frameCount===expectedFrames,format+' frame count '+frameCount+' / '+expectedFrames);
       check(Math.abs(videoLength-timing[200])<.009,format+' duration '+videoLength+' / '+timing[200]);
     }finally{input.dispose()}
   }else{
     await $('rec').onclick();
     check(!!recorder,format+' recorder: '+$('msg').textContent);
     tracks=recorder.stream.getTracks().map(t=>t.kind).sort();
     await until(()=>!!output,format+' export');
   }
   check(output.blob.size>0,'empty export');
   const clip=document.createElement('video');clip.muted=true;clip.src=URL.createObjectURL(output.blob);
   await until(()=>clip.readyState>=1,format+' metadata'); check(clip.videoWidth===1280,'resolution');
   result.exports.push([format,output.ext,tracks,clip.videoWidth,clip.videoHeight,output.blob.size,Number.isFinite(clip.duration)?clip.duration:null,frameCount,videoLength]);
   if(format==='VP9'){
     load(new File([output.blob],'test.webm',{type:'video/webm'}));
     await until(()=>video()&&duration()>0,'video import');play(false);seek.value=Math.min(.35,duration()*.5);seekTo();
     await until(()=>!source.seeking,'video seek');
     result.videoSeek=[video(),Math.abs(source.currentTime-Number(seek.value))<.03,duration()>0];
   }
   URL.revokeObjectURL(clip.src);
 }
 if($('copilotShell')){
   const shell=$('copilotShell'),launch=$('copilotLaunch'),panel=$('copilotPanel'),thread=$('cpThread'),input=$('cpInput');
   await until(()=>!shell.hidden,'Copilot after export');locale(false);await wait(30);
   const before=JSON.stringify(window.ASCIIStudioSettings.snapshot().settings);
   launch.click();check(shell.dataset.state==='open'&&!panel.inert&&launch.getAttribute('aria-expanded')==='true','open');
   shell.querySelector('[data-query=context]').click();check(thread.textContent.includes('Bloom')&&thread.textContent.includes('FPS'),'live status');
   check(JSON.stringify(window.ASCIIStudioSettings.snapshot().settings)===before,'local chat changed settings');
   $('copilotClear').click();shell.querySelector('[data-query=speed]').click();check(thread.querySelector('.cp-inline-action'),'speed FAQ');
   $('copilotClear').click();shell.querySelector('[data-query=gradient]').click();check(thread.querySelector('.cp-inline-action'),'gradient FAQ');
   input.value='xyzzyqqq';input.dispatchEvent(new Event('input'));check(!$('cpSend').disabled,'composer');
   input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));check(thread.textContent.includes('Model AI'),'honest offline fallback');
   const count=thread.children.length;
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));check(shell.dataset.state==='closed'&&panel.inert&&document.activeElement===launch,'close and focus');
   launch.click();check(thread.children.length===count,'session survives close');
   $('copilotClear').click();check(!thread.children.length&&!$('cpWelcome').hidden,'clear');
   locale(true);await wait(30);check(input.placeholder==='Ask about the editor...','English composer');
   $('cpChatTab').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));check(!$('cpImageView').hidden&&$('cpChatView').hidden,'keyboard tabs');
   const img=new DataTransfer();img.items.add(new File([blob],'copilot-test.png',{type:'image/png'}));$('cpImageFile').files=img.files;
   $('cpImageFile').dispatchEvent(new Event('change'));
   await until(()=>source instanceof HTMLImageElement,'Copilot image import');check(shell.dataset.state==='closed','close after import');
   location.hash='faq';route();await wait(30);check(shell.hidden,'FAQ hides Copilot');
   location.hash='galaxy';route();await wait(30);check(shell.hidden,'galaxy hides Copilot');
   location.hash='studio';route();await wait(30);check(!shell.hidden,'return to editor');
   result.copilot={passed:true,local:true,import:true,language:true,recordingVisibility:true};
 }
 if(offlineExport){
   // A three-second clip whose thirds can be distinguished after ASCII rendering.
   const canvas=document.createElement('canvas');
   canvas.width=160;canvas.height=90;
   const pixels=canvas.getContext('2d');
   const inputFile=new StudioMedia.Output({format:new StudioMedia.WebMOutputFormat(),target:new StudioMedia.BufferTarget()});
   const videoFrames=new StudioMedia.CanvasSource(canvas,{codec:'vp8',bitrate:1000000,latencyMode:'quality'});
   inputFile.addVideoTrack(videoFrames);
   await inputFile.start();
   const colors=['#d22','#2d2','#22d'];
   for(let i=0;i<36;i++){
     pixels.fillStyle=colors[Math.floor(i/12)];
     pixels.fillRect(0,0,canvas.width,canvas.height);
     await videoFrames.add(i/12,1/12);
   }
   await inputFile.finalize();
   const file=new File([inputFile.target.buffer],'colors.webm',{type:'video/webm'});
   load(file);await until(()=>sourceFile===file,'synthetic video import');play(false);
   $('reset').click();play(false);set('size',1280);set('cols',45);set('bloom',0);set('chars','@');
   set('fps',60);set('startAt',1.25);set('endAt',2.25);trim();drawSpeed();
   if($('animationIn')){
     const api=window.ASCIIStudioSettings;
     api.apply(api.propose({animationIn:'bloom',animationOut:'scatter',fadeIn:.18,fadeOut:.18}).id);
     const context=document.createElement('canvas').getContext('2d');
     pixels.fillStyle='#22ff22';pixels.fillRect(0,0,canvas.width,canvas.height);
     function inkAt(at){
       renderFrame(canvas,1.25,context,at);
       const {width,height}=context.canvas;
       const {data}=context.getImageData(0,0,width,height);
       const ink={total:0,left:0,right:0};
       for(let n=1;n<data.length;n+=4){
         if(data[n]<=100)continue;
         ink.total++;
         const x=((n-1)/4)%width;
         if(x<width/3)ink.left++;
         if(x>=width*2/3)ink.right++;
       }
       return ink;
     }
     const seed=inkAt(0), full=inkAt(.5), growing=inkAt(.04), scattering=inkAt(.94);
     check(seed.total>0&&seed.total<growing.total&&growing.total<full.total,'intro grows from a visible seed');
     check(growing.left===0&&growing.right===0,'early bloom stays centered');
     check(inkAt(1).total===0&&scattering.left>scattering.right&&scattering.total<full.total,'outro scatters from right to left');
   }
   jump(.25);await until(()=>!source.seeking,'seek outside selection');
   const before=source.currentTime;
   let output;save=(blob,ext)=>output={blob,ext};
   codec.value=formats.find(item=>item.extension==='mp4'&&item.codec==='avc').value;
   $('rec').click();const canceled=$('videoExportDownload').onclick();
   await until(()=>!exportJob||$('videoExportProgress').value>0,'export progress');
   check(!!exportJob,'export should still be active before cancel');
   $('videoExportCancel').click();await canceled;
   check(!output&&!exportJob&&!$('videoExport').open,'cancel should discard and unlock');
   $('rec').click();await $('videoExportDownload').onclick();
   check(output?.ext==='mp4','retry/export of imported video: '+$('videoExportStatus').textContent);
   check(!playing&&Math.abs(before-source.currentTime)<.001,'export moved the preview');
   const input=new StudioMedia.Input({source:new StudioMedia.BlobSource(output.blob),formats:StudioMedia.ALL_FORMATS});
   try{
     const track=await input.getPrimaryVideoTrack();
     const sink=new StudioMedia.CanvasSink(track);
     async function channelSums(at){
       const {canvas}=await sink.getCanvas(at);
       const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
       const sums=[0,0,0];
       for(let n=0;n<data.length;n+=4)for(let k=0;k<3;k++)sums[k]+=data[n+k];
       return sums;
     }
     const green=await channelSums(.25),blue=await channelSums(.8);
     check(green[1]>Math.max(green[0],green[2]),'output should start within the green trim');
     check(blue[2]>Math.max(blue[0],blue[1]),'last part of the output should be blue');
     if($('animationIn')){
       check((await channelSums(0))[1]<green[1]*.6,'video includes bloom intro');
       check((await channelSums(.98))[2]<blue[2]*.8,'video includes scatter outro');
     }
     check(await input.computeDuration()===1,'precise one-second cut');
     check((await track.computePacketStats()).packetCount===60,'all 60 frames from imported video');
   }finally{input.dispose()}
   result.trimmedVideo={duration:1,frames:60,previewPreserved:true,cancelAndRetry:true};
 }
 await fetch('/result',{method:'POST',body:JSON.stringify(result)});
})().catch(error=>fetch('/result',{method:'POST',body:JSON.stringify({error:error.stack||String(error)})}));

