// Built with the original renderer and an isolated worker adapter.
const PREVIEW_WORKER_SOURCE=/* @preview-worker */'';
const previewStats={mode:'canvas',submitted:0,presented:0,discarded:0,failed:0,workerMs:0,queueMs:0};
let previewWorker=null,previewBusy=false,previewEpoch=0,previewSeq=0,previewTicket=0,previewTimeout=0,previewBroken=false;
function invalidatePreview(){previewEpoch++}
function showEngine(mode,reason=''){
 const actual={canvas:'Canvas 2D',worker:'Worker / Canvas 2D','webgl2':'WebGL 2 / GPU'}[mode]||mode;
 const el=$('previewStatus');
 if(el.textContent!==actual)el.textContent=actual;
 el.title=reason;previewStats.mode=mode;previewStats.reason=reason;
}
function previewMode(){return $('previewEngine').value}
function previewFallback(reason){
 clearTimeout(previewTimeout);previewWorker?.terminate();previewWorker=null;previewBusy=false;
 previewBroken=true;previewStats.failed++;showEngine('canvas',String(reason));dirty=true;
}
// Built-in system font names resolve in worker canvas; document-registered FontFace IDs do not.
const workerFonts=new Set(['Consolas','Courier New','Lucida Console','monospace']);
function previewAllowed(){
 return !previewBroken&&previewMode()!=='canvas'&&workerFonts.has($('font').value)&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function'&&!recorder&&!preparing;
}
function ensurePreviewWorker(){
 if(previewWorker)return true;
 try{
  const url=URL.createObjectURL(new Blob([PREVIEW_WORKER_SOURCE],{type:'text/javascript'}));
  try{previewWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  const active=previewWorker;
  previewWorker.onerror=e=>{if(previewWorker===active)previewFallback(e.message||'Worker unavailable')};
  previewWorker.onmessage=async e=>{
   if(previewWorker!==active){e.data.bitmap?.close();return}
   const m=e.data;
   if(m.ticket!==previewTicket){m.bitmap?.close();return}
   clearTimeout(previewTimeout);previewBusy=false;
   if(m.error){previewFallback(m.error);return}
   if(m.epoch!==previewEpoch||m.revision!==sourceRevision||recorder||preparing||!previewAllowed()){m.bitmap?.close();previewStats.discarded++;dirty=true;return}
   try{
    if(view.width!==m.width)view.width=m.width;if(view.height!==m.height)view.height=m.height;
    ctx.drawImage(m.bitmap,0,0);lines=m.lines;
    $('info').textContent=m.info;
    previewStats.presented++;showEngine(m.engine,previewMode()!=='worker'&&m.engine==='worker'?'Selected backend unavailable / unsupported effect; safe fallback.':'');previewStats.workerMs=m.ms;
    previewStats.queueMs=performance.now()-m.sent;
   }catch(err){previewFallback(err)}
   finally{m.bitmap?.close()}
  };
  return true;
 }catch(err){previewFallback(err);return false}
}
const previewFields='size cols mirror zoom panX panY turn soft expo temp dark lights black white poster sharp split invert gamma sat wave grain contrast gain degrees middle mapping strength flow chars mode glitch edges paper bloom crt vig fadeIn fadeOut font ink'.split(' ');
function previewSnapshot(){
 const fields={};for(const id of previewFields){const el=$(id);fields[id]={value:el.value,defaultValue:el.defaultValue,checked:el.checked,selectedIndex:el.selectedIndex,min:el.min,max:el.max}}
 const b=bounds();return {fields,t,comparing,colors:colors.map(x=>x.slice()),ink:rgbValues(),family:family(),outT:elapsed((t-b[0])/(b[1]-b[0])),duration:duration(),clipTime:timing[200],nameTag:english&&source===demo.canvas&&!orbit?'Orbital knot':nameTag,english,epoch:previewEpoch,revision:sourceRevision,engine:previewMode()};
}
function renderPreview(){
 if(!previewAllowed()||perfFrames||!ensurePreviewWorker()){showEngine('canvas',previewBroken?previewStats.reason:recorder||preparing?'Recording / export':!workerFonts.has($('font').value)?'Document font':perfFrames?'CPU profiling':'');render();return}
 $('strip').lastElementChild.style.left=100*Math.min(1,t/(duration()||30))+'%';
 timeline();
 if(previewBusy){return}
 if(video()&&(source.readyState<2||source.seeking))return;
 previewBusy=true;const ticket=++previewSeq;previewTicket=ticket;const snapshot=previewSnapshot();const sent=performance.now();
 previewStats.submitted++;previewTimeout=setTimeout(()=>previewFallback('Preview timeout'),12000);
 // Capture one frame only; subsequent input is coalesced by the tick loop.
 try{if(source===demo.canvas)orbit?planet():knot();
  createImageBitmap(source).then(bitmap=>{
   if(ticket!==previewTicket||!previewWorker||snapshot.epoch!==previewEpoch||snapshot.revision!==sourceRevision||recorder||preparing){
    bitmap.close();if(ticket===previewTicket){clearTimeout(previewTimeout);previewBusy=false;dirty=true}return;
   }
   try{previewWorker.postMessage({type:'render',ticket,snapshot,bitmap,sent},[bitmap])}catch(e){bitmap.close();previewFallback(e)}
  },e=>{if(ticket===previewTicket&&previewBusy)previewFallback(e)});
 }catch(e){previewFallback(e)}
}
$('previewEngine').onchange=()=>{
 clearTimeout(previewTimeout);previewWorker?.terminate();previewWorker=null;previewBusy=false;previewTicket=++previewSeq;
 previewBroken=false;invalidatePreview();dirty=true;
};
window.ASCIIStudioPreview=Object.freeze({snapshot:()=>({...previewStats,busy:previewBusy}),reset:()=>{previewBroken=false;dirty=true}});
