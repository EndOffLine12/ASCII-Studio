/* Run with playwright installed. ASCII_BROWSER may override Chromium executable. */
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.ASCII_BROWSER?{executablePath:process.env.ASCII_BROWSER}:{}),args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:920}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const target=process.argv[2]||path.resolve(__dirname,'../dist/ASCII-Studio-Cosmos.html');
  await page.goto(pathToFileURL(target).href);
  await page.evaluate(()=>{play(false);$('expand').click();$('tab0').click()});
  const result=await page.evaluate(async()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    const field=$('mbps'), preset=$('mbpsPreset'), max=Number(field.max);
    const api=window.ASCIIStudioSettings;
    check(preset.value==='12'&&requestedBitrate()===12000000,'default');
    for(const n of [6,12,24,40,80]){
      preset.value=String(n);preset.onchange();
      check(requestedBitrate()===n*1000000&&$('bitrateCustom').hidden,'preset '+n);
    }
    preset.value='custom';preset.onchange();check(!$('bitrateCustom').hidden,'custom shown');
    for(const n of [1,37.5,max]){field.value=String(n);check(requestedBitrate()===Math.round(n*1000000),'custom '+n)}
    for(const n of ['',0,-20,max+1]){field.value=String(n);check(requestedBitrate()===null,'invalid '+n);await $('rec').onclick();check(!recorder&&!preparing,'invalid recording started')}
    field.value='37.5';
    check(api.snapshot().settings.mbps===37.5,'bridge snapshot');
    check(api.schema().fields.mbps.max===max,'bridge schema');
    api.apply(api.propose({mbps:65}).id);
    check(preset.value==='custom'&&field.value==='65'&&!$('bitrateCustom').hidden,'bridge custom');
    api.apply(api.propose({mbps:24}).id);
    check(preset.value==='24'&&$('bitrateCustom').hidden,'bridge preset');
    let rejected=false;try{api.propose({mbps:max+1})}catch{rejected=true}check(rejected,'bridge rejects max+1');
    locale(true);check(preset.options[preset.options.length-1].text==='Custom','English');
    preset.value='custom';preset.onchange();field.value='53.5';
    check(requestedBitrate()===53500000,'53.5 Mbps');
    // Real local VP9 recording of the built-in visual demo, no audio.
    const opt=[...codec.options].find(o=>o.text.includes('VP9'));
    check(opt,'VP9 encoder missing');codec.value=opt.value;
    $('size').value='1280';$('cols').value='80';update();
    $('startAt').value='0';$('endAt').value='1';trim();
    let output=null;save=(blob,ext)=>output={bytes:blob.size,ext};
    let requested=null;const Native=window.MediaRecorder;
    window.MediaRecorder=class extends Native{constructor(stream,options){requested=options.videoBitsPerSecond;super(stream,options)}};
    await $('rec').onclick();
    check(!!recorder,'recording start '+$('msg').textContent);
    const reported=recorder.videoBitsPerSecond;
    check(requested===53500000,'encoder request '+requested);
    check(field.disabled&&preset.disabled,'recording lock');
    const until=performance.now()+12000;
    while(!output&&performance.now()<until)await new Promise(r=>setTimeout(r,50));
    check(output&&output.bytes>0&&output.ext==='webm','recorded video');
    check(!field.disabled&&!preset.disabled,'recording unlock');
    return {presetDefault:12,customMax:max,requested,reported,output};
  });
  assert.deepEqual(errors,[]);
  console.log('PASS',JSON.stringify(result));
  if(process.env.ASCII_BITRATE_SCREENSHOT)await page.screenshot({path:process.env.ASCII_BITRATE_SCREENSHOT,fullPage:true});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
