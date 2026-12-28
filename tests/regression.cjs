const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'), cases=fs.readFileSync(path.join(__dirname,'browser-cases.js'),'utf8');
const edge=process.env.ASCII_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if(!fs.existsSync(edge))throw Error('Set ASCII_BROWSER to a Chromium-compatible browser executable.');
async function run(file) {
 const html=fs.readFileSync(file,'utf8').replace('</html>',()=>'<script>'+cases+'</script><img src="/hold"></html>');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ascii-stage1-'));
 let hold,child,server;
 try {
  return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Browser test timed out: '+file)),70000);
    server=http.createServer((req,res)=>{
      if(req.url==='/hold'){hold=res;return}
      if(req.url==='/result'){
        let str='';req.on('data',d=>str+=d);req.on('end',()=>{
          res.end('OK');hold?.end();clearTimeout(timer);
          try{resolve(JSON.parse(str))}catch(e){reject(e)}
        });return
      }
      if(req.url!=='/'){res.statusCode=404;res.end();return}
      res.setHeader('content-type','text/html;charset=utf-8');res.end(html);
    });
    server.listen(0,'127.0.0.1',()=>{
      child=spawn(edge,['--headless=new','--disable-gpu','--autoplay-policy=no-user-gesture-required','--no-first-run','--disable-background-networking','--window-size=1280,920','--user-data-dir='+profile,'--dump-dom','http://127.0.0.1:'+server.address().port],{stdio:'ignore',windowsHide:true});
      child.on('error',e=>{clearTimeout(timer);reject(e)});
      child.on('exit',code=>{if(!hold){clearTimeout(timer);reject(Error('Browser exited before loading test, code '+code))}});
    });
  });
 }finally{
   hold?.end();server?.closeAllConnections();server?.close();
   if(child&&child.exitCode===null){await new Promise(r=>setTimeout(r,700));if(child.exitCode===null)child.kill()}
   // Isolated browser profile is disposable; never touch a real user profile.
   const relative=path.relative(os.tmpdir(),profile);
   if(relative.startsWith('ascii-stage1-')&&!relative.includes(path.sep)){
      try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2,retryDelay:300})}catch{}
   }
 }
}
async function retry(file){
 try{return await run(file)}catch(e){console.warn(e.message+'; retrying');return await run(file)}
}
(async()=>{
 const baseline=await retry(path.join(__dirname,'fixtures','studio-v7.html'));console.log('Baseline:',JSON.stringify(baseline));
 assert.ok(!baseline.error,baseline.error);
 const candidate=await retry(path.join(root,'dist','ASCII-Studio-Cosmos.html'));console.log('Candidate:',JSON.stringify(candidate));assert.ok(!candidate.error,candidate.error);
 for(const key of ['defaultFrame','rgbFrame','gradientFrame','files','textHash','speed','fps','english','galaxyHash','imageFrame','imageTimeline','videoSeek']){
   assert.deepEqual(candidate[key],baseline[key],key+' changed from baseline');
 }
 assert.ok(candidate.trimmedVideo?.cancelAndRetry,'Imported trim/cancel/retry did not pass');
 assert.ok(candidate.copilot?.passed,'Copilot UI tests did not pass');
 assert.ok(candidate.bridge?.restore,'settings bridge did not pass');
 assert.ok(candidate.exports.some(e=>e[0]==='H.264'&&e[2].includes('audio')),'MP4 audio export missing');
 assert.ok(candidate.exports.some(e=>e[0]==='VP9'&&e[2].includes('audio')),'WebM audio export missing');
 for(const e of candidate.exports){if(e[1]!=='unsupported'){assert.equal(e[3],1280);assert.ok(e[5]>0)}}
 console.log('PASS: identical image/text output, UI and speed curve, imports and seeks, export and settings bridge.');
})().catch(err=>{console.error(err);process.exitCode=1});

