/* Optional real browser test. Install Playwright and its Chromium or set ASCII_BROWSER. */
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.ASCII_BROWSER?{executablePath:process.env.ASCII_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:920},acceptDownloads:true});
  const errors=[],remote=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/ASCII-Studio-Cosmos.html')).href);
  await page.locator('#cols').evaluate(el=>{el.value='300';el.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.waitForFunction(()=>window.ASCIIStudioPreview?.snapshot().presented>0&&document.querySelector('#info').textContent.includes('300 ×'),{},{timeout:20000});
  console.log('PASS real Chromium 300-column worker preview',await page.evaluate(()=>ASCIIStudioPreview.snapshot()));
  await page.locator('#previewEngine').selectOption('gpu');
  await page.waitForTimeout(1000);
  console.log('GPU beta, may safely fall back:',await page.evaluate(()=>ASCIIStudioPreview.snapshot()));
  await page.locator('#previewEngine').selectOption('canvas');
  await page.waitForFunction(()=>ASCIIStudioPreview.snapshot().mode==='canvas');
  await page.evaluate(()=>play(false));
  for(const [id,extension] of [['png','.png'],['txt','.txt']]){
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:30000}),page.locator('#'+id).click()]);
   assert.ok(download.suggestedFilename().endsWith(extension));assert.equal(await download.failure(),null);
  }
  await page.evaluate(()=>{
   $('size').value='1280';$('cols').value='65';$('fps').value='60';
   $('startAt').value='1.25';$('endAt').value='1.75';trim();
   window.exportWorkerFrames=0;
   const post=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(message,transfer){
    this.addEventListener('message',event=>{if(event.data.bitmap)window.exportWorkerFrames++},{once:true});
    return post.call(this,message,transfer);
   };
  });
  await page.setViewportSize({width:375,height:780});
  await page.locator('#rec').click();
  assert.ok(await page.locator('#videoExport').isVisible());
  await page.locator('#codec').selectOption({label:'MP4 · H.264'});
  const [movie]=await Promise.all([
   page.waitForEvent('download',{timeout:30000}),page.locator('#videoExportDownload').click()
  ]);
  assert.equal(movie.suggestedFilename(),'ASCII-Studio.mp4');
  assert.equal(await movie.failure(),null);
  assert.equal(await page.evaluate(()=>window.exportWorkerFrames),30,'worker rendered every output frame');
  assert.ok(!await page.locator('#videoExport').isVisible());
  await page.locator('#full').click();
  await page.waitForFunction(()=>document.fullscreenElement||document.body.classList.contains('viewport-fullscreen'));
  await page.evaluate(()=>{if(document.fullscreenElement)return document.exitFullscreen();document.querySelector('#fullExit').click()});
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);console.log('PASS offline downloads and mobile fullscreen');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
