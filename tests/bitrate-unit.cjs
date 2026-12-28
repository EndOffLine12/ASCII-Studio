const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/studio'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const max=Number(read('template.html').match(/id="mbps"[^>]+max="(\d+)"/)[1]);
const field={value:'12',min:'1',max:String(max),type:'number',defaultValue:'12',focus(){},select(){},get valueAsNumber(){return this.value===''?NaN:Number(this.value)},get validity(){return {valid:Number.isFinite(this.valueAsNumber)&&this.valueAsNumber>=1&&this.valueAsNumber<=max}}};
const preset={value:'12',options:['6','12','24','40','80','custom'].map(value=>({value}))};
const generic={disabled:false,setAttribute(){}};const ui={mbps:field,mbpsPreset:preset,bitrateCustom:{hidden:true},fps:{value:'30'},rec:{...generic}};
const c=vm.createContext({$:id=>ui[id]||generic,val:id=>Number(ui[id].value)});
vm.runInContext(read('editing-ui.js').slice(read('editing-ui.js').indexOf("$('fps').value='30'")),c);
(async()=>{
 assert.equal(preset.value,'12');
 for(const n of [6,12,24,40,80]){preset.value=String(n);preset.onchange();assert.equal(field.value,String(n));assert.equal(ui.bitrateCustom.hidden,true)}
 preset.value='custom';preset.onchange();assert.equal(ui.bitrateCustom.hidden,false);
 for(const n of ['',0,-3,max+1]){field.value=String(n);assert.equal(vm.runInContext('requestedBitrate()',c),null)}
 for(const n of [1,37.5,53.5,max]){field.value=String(n);assert.equal(vm.runInContext('requestedBitrate()',c),Math.round(n*1e6))}
 field.value='65';vm.runInContext('syncBitratePreset()',c);assert.equal(preset.value,'custom');assert.equal(ui.bitrateCustom.hidden,false);
 field.value='24';vm.runInContext('syncBitratePreset()',c);assert.equal(preset.value,'24');assert.equal(ui.bitrateCustom.hidden,true);
 assert.match(read('settings-bridge.js'),/'audioOut','mbps'/);assert.match(read('settings-bridge.js'),/syncBitratePreset\(\)/);
 console.log('PASS bitrate presets, validation, conversion and synchronization; limit='+max);
})().catch(e=>{console.error(e);process.exitCode=1});
