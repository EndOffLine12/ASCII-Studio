function play(state){
  if(typeof invalidatePreview==='function')invalidatePreview();
  dirty=true;
  if(!state)soundtrack.pause();else if(ac&&ac.state==='suspended')ac.resume();if(state&&(pos()>=bounds()[1]||pos()<bounds()[0]))jump(bounds()[0]);
  playing=state; $('play').textContent=translate(state?'Pauza':'Odtwórz');
  if(state&&source===demo.canvas&&t>=DEMO_LENGTH){t=0;update();}
  if(!video())return;
  if(state&&source.ended)source.currentTime=0;
  if(state)source.play().catch(()=>{if(playing&&video()&&source.paused)play(false);});
  else source.pause();
}
function select(next,title,address='',file=null){
  sourceRevision++;
  if(video()){source.pause();source.onended=source.onseeked=source.ondurationchange=source.onprogress=source.ontimeupdate=source.onloadedmetadata=null;}
  if(url)URL.revokeObjectURL(url);
  source=next; sourceFile=file; nameTag=title; url=address; t=0;removeSound();resetCut();
  scrubbing=false; scrubSource=null; timeline();
  if(video()){
    source.onseeked=()=>{t=source.currentTime;timeline();update();};
    source.ondurationchange=()=>{if(!cut){$('endAt').value=duration();drawSpeed()}timeline()};
    source.onloadedmetadata=timeline;
    source.onprogress=timeline;
    source.ontimeupdate=()=>{if(!scrubbing)timeline();};
    source.onended=()=>{if(source===next)finishClip()};
  }
  play(true); update(); tell('Dźwięk możesz dodać w ustawieniach zaawansowanych.');
}
function load(f){
  if(!f||exportJob)return;
  const ticket=++pending, address=URL.createObjectURL(f);
  const film=f.type.startsWith('video/')||/\.(mp4|mov|webm|m4v|ogv)$/i.test(f.name);
  const next=film?document.createElement('video'):new Image();
  next.muted=true; next.playsInline=true;
  next[film?'onloadeddata':'onload']=()=>{
    if(ticket===pending&&!exportJob){
      if(film&&!Number.isFinite(next.duration)&&!(next.seekable.length&&Number.isFinite(next.seekable.end(next.seekable.length-1)))){
        next.onloadeddata=null;let ready=false;
        const finish=()=>{if(ready)return;ready=true;next.removeEventListener('seeked',finish);
          if(ticket!==pending||exportJob){URL.revokeObjectURL(address);return;}
          try{next.currentTime=0}catch{} select(next,f.name,address,f);
        };
        next.addEventListener('seeked',finish,{once:true});
        try{next.currentTime=1e10;setTimeout(finish,1500)}catch{finish();}
      }else select(next,f.name,address,f);
    }
    else URL.revokeObjectURL(address);
  };
  next.onerror=()=>{URL.revokeObjectURL(address);if(ticket===pending)tell('Błąd odczytu. Spróbuj PNG, JPG, WebM lub MP4 z obsługiwanym kodekiem.');};
  next.src=address;
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{load(e.target.files[0]);e.target.value='';};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};
$('demo').onclick=()=>{pending++;orbit=source!==demo.canvas||!orbit;select(demo.canvas,orbit?'Saturn':'Węzeł orbitalny');};
$('play').onclick=()=>play(!playing);
const DEMO_LENGTH=30,seek=$('seek');
let scrubbing=false, scrubSource=null;
function duration(){
 if(source===demo.canvas)return DEMO_LENGTH;
 if(!video())return 30;
 if(Number.isFinite(source.duration)&&source.duration>0)return source.duration;
 try{const end=source.seekable.length?source.seekable.end(source.seekable.length-1):0;return Number.isFinite(end)&&end>0?end:0}catch{return 0}
}
function clock(n){
 const total=Math.max(0,Math.floor(n||0)),seconds=String(total%60).padStart(2,'0');
 return String(Math.floor(total/60)).padStart(2,'0')+':'+seconds;
}
function timeline(){
 const d=duration(),pos=video()?source.currentTime:t;
 seek.disabled=!!exportJob||!d;
 if(d&&!scrubbing){seek.max=d;seek.value=Math.min(d,pos);}
 if(!d){seek.max=1;seek.value=0;}
 seek.style.setProperty('--p',(d?100*Number(seek.value)/d:0)+'%');
 $('time').textContent=d?clock(scrubbing?Number(seek.value):pos)+' / '+clock(d):'--:--';
 seek.setAttribute('aria-valuetext', $('time').textContent);
 seek.title=english?(d?'Drag to seek':'Available for animations and videos'):d?'Przeciągnij, aby zmienić czas':'Oś czasu dostępna dla animacji i filmów';
}
function seekTo(){
 if(!duration())return;
 const target=Math.min(duration(),Number(seek.value));
 if(video()){try{source.currentTime=target}catch{return}}
 else t=target;
 seek.style.setProperty('--p',100*target/duration()+'%');
 $('time').textContent=clock(target)+' / '+clock(duration());
 seek.setAttribute('aria-valuetext',$('time').textContent);
 update();
}
seek.addEventListener('pointerdown',()=>{
 if(seek.disabled)return;
 scrubbing=true;scrubSource=source;
 if(video())source.pause();
});
function endScrub(){
 if(!scrubbing)return;
 scrubbing=false;
 if(source===scrubSource&&video()&&playing)source.play().catch(()=>play(false));
 scrubSource=null;timeline();update();
}
addEventListener('pointerup',endScrub);addEventListener('pointercancel',endScrub);addEventListener('blur',endScrub);
seek.oninput=seekTo;

// Native fullscreen when available, otherwise a top-level viewport overlay (e.g. iPhone).
(()=>{
 const stage=$('stage'), open=$('full'), close=$('fullExit');
 let fallback=false, nativeActive=false, entering=false, savedScroll=0, anchor=null, inertState=[];
 function showClose(active){
  stage.classList.toggle('is-fullscreen',active);
  close.hidden=!active;open.setAttribute('aria-expanded',String(active));
 }
 function enterFallback(){
  if(fallback||document.fullscreenElement===stage)return;
  savedScroll=window.scrollY;
  anchor=document.createComment('stage fullscreen return point');
  stage.before(anchor);
  document.body.append(stage);
  fallback=true;
  inertState=[...document.querySelectorAll('body > header,body > main,body > #guide,body > #return')].map(el=>[el,el.inert]);
  for(const [el] of inertState)el.inert=true;
  document.body.style.setProperty('--fullscreen-scroll',-savedScroll+'px');
  document.documentElement.classList.add('viewport-fullscreen');
  document.body.classList.add('viewport-fullscreen');
  stage.classList.add('is-viewport-fullscreen');
  showClose(true);close.focus({preventScroll:true});
 }
 function exitFallback(){
  if(!fallback)return;
  fallback=false;
  stage.classList.remove('is-viewport-fullscreen');
  anchor.replaceWith(stage);anchor=null;
  for(const [el,previous] of inertState)el.inert=previous;
  inertState=[];
  document.body.classList.remove('viewport-fullscreen');
  document.documentElement.classList.remove('viewport-fullscreen');
  document.body.style.removeProperty('--fullscreen-scroll');
  showClose(false);
  open.focus({preventScroll:true});window.scrollTo(0,savedScroll);
 }
 async function exit(){
  if(fallback){exitFallback();return}
  if(document.fullscreenElement===stage&&document.exitFullscreen){
   try{await document.exitFullscreen()}catch{}
  }
 }
 open.setAttribute('aria-controls','stage');open.setAttribute('aria-expanded','false');
 open.onclick=async()=>{
  if(entering||fallback||document.fullscreenElement===stage)return;
  entering=true;
  try{
   if(typeof stage.requestFullscreen==='function'&&document.fullscreenEnabled!==false){
    try{await stage.requestFullscreen();if(document.fullscreenElement===stage)return}catch{}
   }
   enterFallback();
  }finally{entering=false}
 };
 close.onclick=exit;
 document.addEventListener('fullscreenchange',()=>{
  const active=document.fullscreenElement===stage;
  if(active){nativeActive=true;showClose(true);close.focus({preventScroll:true})}
  else if(nativeActive){nativeActive=false;showClose(false);open.focus({preventScroll:true})}
 });
 document.addEventListener('keydown',e=>{
  if(fallback&&e.key==='Escape'){e.preventDefault();exitFallback()}
  else if(fallback&&e.key==='Tab'){e.preventDefault();close.focus({preventScroll:true})}
 });
 window.addEventListener('hashchange',()=>{if(fallback)exitFallback()});
})();
