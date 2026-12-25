const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const fields={},$=id=>fields[id]??={value:0,defaultValue:0,checked:false,selectedIndex:0,style:{},lastElementChild:{style:{}},querySelector:()=>({hidden:true})};
$('font').value='Consolas';$('previewEngine').value='worker';
let workers=[],closures=0,draws=0,sync=0;
class MockWorker{constructor(){workers.push(this)}postMessage(m){this.sent=m}terminate(){this.dead=true}reply(m){this.onmessage({data:m})}}
const bitmap=()=>({close:()=>closures++});
const state={$,window:{},Worker:MockWorker,OffscreenCanvas:class{},Blob,URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},
 createImageBitmap:async()=>bitmap(),performance:{now:()=>10},setTimeout:()=>1,clearTimeout:()=>{},view:{width:10,height:10},ctx:{drawImage(){draws++}},source:{},demo:{canvas:{}},sourceRevision:1,t:2,recorder:null,preparing:false,perfFrames:null,dirty:true,english:false,orbit:true,comparing:false,colors:[[1,2,3],[4,5,6],[7,8,9]],nameTag:'test',rgbValues:()=>[1,2,3],family:()=> 'monospace',video:()=>false,bounds:()=>[0,30],duration:()=>30,elapsed:()=>2,timing:Array(201).fill(30),timeline(){},render(){sync++}};
vm.createContext(state);vm.runInContext(fs.readFileSync(path.join(root,'src/studio/preview.js'),'utf8')+'\nthis.run=renderPreview;this.invalidate=invalidatePreview;',state);
function respond(w,fields={}){const {ticket,snapshot,sent}=w.sent;w.reply({ticket,epoch:snapshot.epoch,revision:snapshot.revision,width:10,height:10,lines:['x'],info:'x',engine:'worker',ms:3,sent,bitmap:bitmap(),...fields})}
(async()=>{
 state.run();await Promise.resolve();assert.equal(workers.length,1);const w=workers[0];assert.ok(w.sent);
 state.run();assert.equal(state.window.ASCIIStudioPreview.snapshot().submitted,1);
 state.invalidate();respond(w);assert.equal(draws,0);assert.equal(closures,1);assert.equal(state.dirty,true);console.log('PASS one in-flight frame and stale-settings discard');
 state.run();await Promise.resolve();respond(w);assert.equal(draws,1);console.log('PASS valid preview presentation');
 state.run();await Promise.resolve();state.recorder={};respond(w);assert.equal(draws,1);state.run();assert.equal(sync,1);state.recorder=null;console.log('PASS recording isolation');
 state.run();await Promise.resolve();w.reply({ticket:w.sent.ticket,error:'simulated failure'});assert.equal(w.dead,true);state.run();assert.equal(sync,2);console.log('PASS worker failure fallback');
 $('previewEngine').value='canvas';$('previewEngine').onchange();state.run();assert.equal(sync,3);console.log('PASS explicit Canvas 2D');
 $('previewEngine').value='worker';$('previewEngine').onchange();$('font').value='Studio123';state.run();assert.equal(sync,4);console.log('PASS custom document font fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
