/* Test the exact bundled worker script using node worker_threads and native Canvas2D.
 * A browser is still needed for actual OffscreenCanvas, WebGL2 and WebCodecs. */
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..');
function newCanvas(w,h){
 const canvas=createCanvas(w,h);const get=canvas.getContext.bind(canvas);
 canvas.getContext=(type,opts)=>type==='2d'?get(type,opts):null; // test GPU fallback
 canvas.close=()=>{};
 canvas.transferToImageBitmap=()=>{const c=newCanvas(canvas.width,canvas.height);c.getContext('2d').drawImage(canvas,0,0);return c};
 canvas.convertToBlob=async()=>new Blob([canvas.toBuffer('image/png')],{type:'image/png'});
 return canvas;
}
const workerCode=JSON.parse(fs.readFileSync(path.join(root,'dist/ASCII-Studio-Cosmos.html'),'utf8').match(/const PREVIEW_WORKER_SOURCE=(.*);\r?\n/)[1]);
if(!isMainThread){
 const self={postMessage(m){if(m.bitmap){const c=m.bitmap;m.rgba=Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data);delete m.bitmap}parentPort.postMessage(m)}};
 const context={self,OffscreenCanvas:newCanvas,Blob,performance};vm.createContext(context);vm.runInContext(workerCode,context);
 parentPort.on('message',async m=>{
  if(m.pixels){const c=newCanvas(m.w,m.h);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.pixels),m.w,m.h),0,0);m.bitmap=c;delete m.pixels}
  await self.onmessage({data:m});
 });
}else(async()=>{
 const fields={};const defaults={size:1280,cols:100,zoom:100,panX:0,panY:0,turn:0,soft:0,expo:0,temp:0,dark:0,lights:0,black:0,white:255,poster:1,sharp:0,split:0,gamma:100,sat:100,wave:0,grain:0,contrast:112,gain:10,degrees:35,middle:50,strength:80,flow:0,glitch:0,bloom:35,crt:0,vig:0,fadeIn:0,fadeOut:0,paper:'#040509',chars:' .:-=+*#@',mapping:'linear'};
 const $=id=>fields[id]??={value:defaults[id]??0,defaultValue:defaults[id]??0,checked:false,selectedIndex:0,style:{},lastElementChild:{style:{}}};
 Object.keys(defaults).forEach($);$('edges').checked=true;$('mirror');$('invert');$('mode');
 const source=newCanvas(320,180),g=source.getContext('2d'),image=g.createImageData(320,180);
 for(let i=0;i<image.data.length;i+=4){image.data[i]=(i*3)%256;image.data[i+1]=(i*7+Math.floor(i/1280))%256;image.data[i+2]=(i+Math.floor(i/1280)*3)%256;image.data[i+3]=255}g.putImageData(image,0,0);
 const view=newCanvas(1,1),ctx=view.getContext('2d'),state={performance,view,ctx,sample:newCanvas(1,1).getContext('2d'),glow:newCanvas(1,1).getContext('2d'),demo:{canvas:null},source,$,val:id=>Number($(id).value),number:id=>Number($(id).value),video:()=>false,comparing:false,t:2.25,lines:[],nameTag:'fixture',english:false,family:()=> 'monospace',rgbValues:()=>[117,237,255],colors:[[68,122,255],[192,122,255],[255,159,185]],bounds:()=>[0,30],elapsed:x=>x*30,timing:Array.from({length:201},(_,i)=>i*.15),duration:()=>30,timeline:()=>{}};
 vm.createContext(state);vm.runInContext(fs.readFileSync(path.join(root,'src/studio/renderer.js'),'utf8')+'\nthis.render=render;',state);
 const worker=new Worker(__filename);
 let seq=0,reply, reject;
 worker.on('message',m=>reply(m));
 worker.on('error',e=>reject?.(e));
 function request(engine,kind){
  const snapshot={fields,t:state.t,comparing:false,colors:state.colors,ink:state.rgbValues(),family:state.family(),outT:state.t,duration:30,clipTime:30,nameTag:'fixture',english:false,epoch:7,revision:3,engine,exportKind:kind};
  const ticket=++seq;
  return new Promise((ok,fail)=>{reject=fail;reply=m=>{if(m.error)fail(Error(m.error));else{assert.equal(m.ticket,ticket);ok(m)}};worker.postMessage({type:kind?'export':'render',kind,ticket,snapshot,pixels:image.data,w:320,h:180,sent:performance.now()})});
 }
 const hash=a=>createHash('sha256').update(a).digest('hex');
 try{
  for(const [name,opts] of [['normal',{}],['300cols',{cols:300}],['gradient+effects',{cols:120,sharp:18,split:12,wave:18,bloom:50,glitch:25,grain:12,crt:22,vig:32,soft:6,temp:8}],['resize',{cols:75,size:1920,bloom:0}],['system-font',{cols:300}]]){
   for(const [k,v] of Object.entries(defaults))$(k).value=v;for(const [k,v] of Object.entries(opts))$(k).value=v;$('mode').selectedIndex=name==='gradient+effects'?5:0;
   state.family=()=>name==='system-font'?'"Consolas", monospace':'monospace';
   state.render();const baseline=hash(ctx.getImageData(0,0,view.width,view.height).data);
   const m=await request('worker');assert.equal(m.epoch,7);assert.equal(m.revision,3);assert.equal(m.engine,'worker');assert.equal(hash(m.rgba),baseline,name+' RGBA');assert.equal(m.lines.join('\n'),state.lines.join('\n'));console.log('PASS worker',name,'RGBA and TXT');
  }
  $('contextWords').value='Żółw światło';
  state.render();
  const wordFrame=await request('worker');
  const words=wordFrame.lines.join(' ').trim().split(/\s+/u);
  assert.ok(words.length>2);
  assert.ok(words.every(word=>['Żółw','światło'].includes(word)));
  assert.equal(wordFrame.lines.join('\n'),state.lines.join('\n'),'context TXT parity');
  assert.equal(hash(wordFrame.rgba),hash(ctx.getImageData(0,0,view.width,view.height).data),'context RGBA parity');
  $('contextWords').value='';
  state.render();
  console.log('PASS Unicode words in worker TXT and Canvas2D pixels');
  $('animationIn').value='bloom';$('animationOut').value='scatter';
  for(const time of [.5,15,29.5,30]){
   state.t=time;state.render();
   const frame=await request('worker');
   assert.equal(hash(frame.rgba),hash(ctx.getImageData(0,0,view.width,view.height).data),'clip animation parity at '+time+' s');
  }
  $('animationIn').value=$('animationOut').value='fade';state.t=2.25;state.render();
  console.log('PASS intro and outro Canvas 2D and worker parity');
  for(const engine of ['gpu']){
   const m=await request(engine);assert.equal(m.engine,'worker');assert.equal(m.lines.join('\n'),state.lines.join('\n'));console.log('PASS fallback',engine);
  }
  const txt=await request('worker','txt');assert.equal(await txt.blob.text(),state.lines.join('\n'));console.log('PASS isolated TXT export');
  const png=await request('worker','png');assert.equal(png.blob.type,'image/png');assert.ok(png.blob.size>1000);console.log('PASS isolated PNG export');
 }finally{await worker.terminate()}
})().catch(e=>{console.error(e);process.exitCode=1});
