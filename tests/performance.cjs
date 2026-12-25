/* Optional local native Canvas2D check: npm install --no-save @napi-rs/canvas
 * Run: node tests/performance.cjs. This is not a browser benchmark. */
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..');
const files=['tests/fixtures/renderer-stage2.js','src/studio/renderer.js'];
const defaults={size:1920,cols:300,zoom:100,panX:0,panY:0,turn:0,soft:0,expo:0,temp:0,dark:0,lights:0,black:0,white:255,poster:0,sharp:0,split:0,gamma:100,sat:100,wave:0,grain:0,contrast:112,gain:10,degrees:35,middle:50,strength:80,flow:0,glitch:0,bloom:35,crt:0,vig:0,fadeIn:0,fadeOut:0,paper:'#040509',chars:' .:-=+*#@',mapping:'linear'};
function setup(file){
 const view=createCanvas(1,1),ctx=view.getContext('2d'),layer=()=>createCanvas(1,1).getContext('2d');
 const sample=layer(),glow=layer(),demo=layer(),source=createCanvas(960,540),g=source.getContext('2d');
 const p=g.createImageData(960,540);
 for(let y=0;y<540;y++)for(let x=0;x<960;x++){const i=(y*960+x)*4;p.data[i]=(x*3+y*2)%256;p.data[i+1]=(x+y*5)%256;p.data[i+2]=(x*7+y)%256;p.data[i+3]=255}
 g.putImageData(p,0,0);
 const nodes={};const $=id=>nodes[id]??=( {value:defaults[id]??0,defaultValue:defaults[id]??0,checked:false,selectedIndex:0,style:{},lastElementChild:{style:{}}} );
 $('edges').checked=true;
 const state={window:{},performance,view,ctx,sample,glow,demo,source,$,val:id=>Number($(id).value),video:()=>false,comparing:false,t:0,lines:[],nameTag:'fixture',english:false,family:()=> 'monospace',rgbValues:()=>[117,237,255],colors:[[68,122,255],[192,122,255],[255,159,185]],bounds:()=>[0,30],elapsed:x=>x*30,number:id=>Number($(id).value),timing:Array.from({length:201},(_,i)=>i*.15),duration:()=>30,timeline:()=>{}};
 vm.createContext(state);vm.runInContext(fs.readFileSync(path.join(root,file),'utf8')+'\nthis.render=render;',state);
 return {state,view,ctx,nodes,$,set(o){for(const [k,v] of Object.entries(defaults))$(k).value=v;for(const [k,v] of Object.entries(o)){if(k==='mode')$(k).selectedIndex=v;else if(typeof v==='boolean')$(k).checked=v;else $(k).value=v}if(!('mode' in o))$('mode').selectedIndex=0;for(const k of ['mirror','invert'])if(!(k in o))$(k).checked=false},draw(t){state.t=t;state.render()},hash(){const data=ctx.getImageData(0,0,view.width,view.height).data;return createHash('sha256').update(data).digest('hex')}}
}
const [a,b]=files.map(setup);
const scenarios=[
 ['original',{}],['mono',{mode:1}],['phosphor',{mode:2}],['amber',{mode:3}],['rgb',{mode:4,temp:23}],['gradient',{mode:5,mapping:'radial',flow:27,split:28,sharp:65,soft:10,wave:20,grain:18,glitch:32,crt:20,vig:40,mirror:true,invert:true,gamma:130,sat:140,zoom:110,panX:12,turn:7}],
 ['gradient-tone',{mode:5,mapping:'tone',middle:35,flow:8}],['gradient-linear',{mode:5,flow:0,poster:7}],
 ['resize',{size:1280,cols:95}],['return-300',{cols:300,bloom:0}],['4K',{size:3840,cols:360,bloom:18}]
];
for(const [name,opts] of (process.argv.includes('--diagnostics-only')?[]:scenarios)){
 for(const x of [a,b])x.set(opts);
 for(const t of [2.25,2.4]){
  for(const x of [a,b])x.draw(t);
  assert.ok(b.state.lines.join('\n')===a.state.lines.join('\n'),name+' TXT');
  assert.equal(b.hash(),a.hash(),name+' RGBA');
 }
 console.log('PASS',name,'2 frames (RGBA + TXT)');
}
const perf=b.state.window.ASCIIStudioPerformance;
assert.equal(perf.snapshot(),null);
perf.start(); b.set({cols:100,size:1280});b.draw(1);
const result=perf.stop();
assert.equal(result.frames,1);assert.equal(result.lastGrid,'100 × 30');assert.ok(result.totalMs.median>=0);
assert.equal(perf.snapshot(),null);console.log('PASS opt-in diagnostics');
if(process.argv.includes('--verify-only')||process.argv.includes('--diagnostics-only'))process.exit(0);
function median(arr){return arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]}
for(const cols of [100,200,300,360]){
 const costs=[[],[]];for(const x of [a,b])x.set({cols});
 for(let i=0;i<8;i++){const order=i%2?[1,0]:[0,1];for(const j of order){const x=[a,b][j],at=performance.now();x.draw(i/30);const dt=performance.now()-at;if(i>=2)costs[j].push(dt)}}
 const [before,after]=costs.map(median);
 console.log(JSON.stringify({cols,stage2_ms:+before.toFixed(2),p1_ms:+after.toFixed(2),change_pct:+((after/before-1)*100).toFixed(1),engine:'native Canvas2D; not browser'}));
}
