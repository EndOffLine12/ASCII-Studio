'use strict';
let view=new OffscreenCanvas(2,2),ctx=view.getContext('2d',{alpha:false});
const sample=new OffscreenCanvas(1,1).getContext('2d',{willReadFrequently:true}),glow=new OffscreenCanvas(1,1).getContext('2d');
const demo={canvas:null};let source,t,comparing,colors,nameTag,english,lines=[],spec,orbit=true;
const mock={style:{},lastElementChild:{style:{}}};
const $=id=>spec.fields[id]||mock, val=id=>Number($(id).value), number=id=>{const e=$(id);return Math.max(+(e.min??0),Math.min(+(e.max??60),e.value===''?+e.defaultValue:+e.value))};
const rgbValues=()=>spec.ink, family=()=>spec.family, video=()=>false;
const bounds=()=>[0,1],elapsed=()=>spec.outT,duration=()=>spec.duration,timing=Array(201);
function timeline(){} function planet(){} function knot(){}
let activeEngine='worker';
/* @gpu */
/* @renderer */
self.onmessage=async e=>{
 const m=e.data;
 if(m.type!=='render'&&m.type!=='export')return;
 const start=performance.now();spec=m.snapshot;source=m.bitmap;
 ({t,comparing,colors,nameTag,english}=spec);timing[200]=spec.clipTime;mock.textContent='';
 activeEngine='worker';
 try{
  if(Number(spec.comparing?spec.fields.soft.defaultValue:spec.fields.soft.value)>0&&!('filter' in sample))throw Error('Worker canvas blur unavailable');
  try{render()}catch(error){
   if(spec.engine!=='gpu')throw error;
   spec.engine='worker';activeEngine='worker';gpuUnavailable=true;render();
  }
  if(m.type==='export'){
    const blob=m.kind==='txt'?new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}):await view.convertToBlob({type:'image/png'});
    self.postMessage({ticket:m.ticket,blob});return;
  }
  const bitmap=view.transferToImageBitmap();
  self.postMessage({ticket:m.ticket,epoch:spec.epoch,revision:spec.revision,width:view.width,height:view.height,lines,info:mock.textContent,bitmap,engine:activeEngine,ms:performance.now()-start,sent:m.sent},[bitmap]);
 }catch(e){self.postMessage({ticket:m.ticket,error:String(e)})}
 finally{source.close();source=null}
};
