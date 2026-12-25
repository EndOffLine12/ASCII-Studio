const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/studio'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const max=Number(read('template.html').match(/id="mbps"[^>]+max="(\d+)"/)[1]);
const field={value:'12',min:'1',max:String(max),type:'number',defaultValue:'12',focus(){},select(){},get valueAsNumber(){return this.value===''?NaN:Number(this.value)},get validity(){return {valid:Number.isFinite(this.valueAsNumber)&&this.valueAsNumber>=1&&this.valueAsNumber<=max}}};
const preset={value:'12',options:['6','12','24','40','80','custom'].map(value=>({value}))};
const generic={disabled:false,setAttribute(){}};const ui={mbps:field,mbpsPreset:preset,bitrateCustom:{hidden:true},fps:{value:'30'},rec:{...generic}};
let requests=[],messages=[],stopped=false;
const stream={getTracks:()=>[{stop(){stopped=true}}]};
const c=vm.createContext({$:id=>ui[id]||generic,panes:[{querySelectorAll:()=>[field,preset]}],seek:{},val:id=>Number(ui[id].value),tr:a=>a,tell:m=>messages.push(m),translate:x=>x,play(){},drawSpeed(){},duration:()=>1,
 recorder:null,preparing:false,finishing:false,soundURL:null,audioReady:false,codec:{value:'video/webm;codecs=vp9',selectedOptions:[{text:'VP9'}]},ac:null,bounds:()=>[0,1],pos:()=>0,jump(){},cut:false,video:()=>false,render(){},view:{captureStream:()=>stream},elapsed:x=>x,recordOffset:0,recordEpoch:0,performance:{now:()=>0},window:{},
 MediaRecorder:class{constructor(stream,opts){requests.push(opts.videoBitsPerSecond);this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.onstop()}},save(){},Blob});
vm.runInContext(read('editing-ui.js').slice(read('editing-ui.js').indexOf("$('fps').value='30'")),c);
vm.runInContext(read('recording.js'),c);
(async()=>{
 assert.equal(preset.value,'12');
 for(const n of [6,12,24,40,80]){preset.value=String(n);preset.onchange();assert.equal(field.value,String(n));assert.equal(ui.bitrateCustom.hidden,true)}
 preset.value='custom';preset.onchange();assert.equal(ui.bitrateCustom.hidden,false);
 for(const n of ['',0,-3,max+1]){field.value=String(n);await ui.rec.onclick();assert.equal(requests.length,0);assert.match(messages.at(-1),/bitrate/)}
 for(const n of [1,37.5,53.5,max]){field.value=String(n);await ui.rec.onclick();assert.equal(requests.at(-1),Math.round(n*1e6));assert.equal(field.disabled,true);assert.equal(preset.disabled,true);await ui.rec.onclick();assert.equal(stopped,true);assert.equal(field.disabled,false)}
 field.value='65';vm.runInContext('syncBitratePreset()',c);assert.equal(preset.value,'custom');assert.equal(ui.bitrateCustom.hidden,false);
 field.value='24';vm.runInContext('syncBitratePreset()',c);assert.equal(preset.value,'24');assert.equal(ui.bitrateCustom.hidden,true);
 assert.match(read('settings-bridge.js'),/'audioOut','mbps'/);assert.match(read('settings-bridge.js'),/syncBitratePreset\(\)/);
 console.log('PASS mocked recording path, presets, validation, exact encoder arguments, lock and synchronization; limit='+max);
})().catch(e=>{console.error(e);process.exitCode=1});
