
'use strict';
const $ = id => document.getElementById(id);
const view=$('view'), ctx=view.getContext('2d');
const layer=()=>document.createElement('canvas').getContext('2d',{willReadFrequently:true});
const sample=layer(), demo=layer(), glow=layer();
demo.canvas.width=960; demo.canvas.height=540;
const controls=[['cols','Kolumny',40,360,182],['gain','Jasność',-80,80,10],['contrast','Kontrast',30,220,112],
 ['bloom','Poświata',0,100,35],['glitch','Glitch',0,100,0],['crt','Linie CRT',0,100,0],['gamma','Gamma',30,250,100],['sat','Nasycenie',0,200,100],['vig','Winieta',0,100,0],['wave','Fala',0,100,0],['grain','Ziarno',0,100,0]];
const val=id=>Number($(id).value);
let english=false,lastMessage=$('msg').textContent;const tell=text=>{lastMessage=text;$('msg').textContent=translate(text)};
for(const [id,title,min,max,start] of controls){
  $('sliders').insertAdjacentHTML('beforeend',`<div><label for="${id}">${title}<output id="${id}Out"></output></label><input id="${id}" type="range" min="${min}" max="${max}" value="${start}"></div>`);
}
let source=demo.canvas, nameTag='Saturn', playing=true, t=0, lines=[];
let recorder=null, pending=0, url='', dirty=true, sourceRevision=0;
const video=()=>source instanceof HTMLVideoElement;
function update(){
  for(const [id] of controls) $(id+'Out').value=val(id);
  $('sample').style.fontFamily=family();
  for(const [id] of controls){const el=$(id);el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%')}
  if(typeof invalidatePreview==='function')invalidatePreview();
  dirty=true;
}
$('reset').onclick=()=>{
  for(const [id,,,,start] of controls) $(id).value=start;
  $('mode').selectedIndex=$('font').selectedIndex=0;
  $('neutral').click();$('paper').value='#040509';$('invert').checked=$('mirror').checked=false;setInk('#75edff',false);$('edges').checked=true; $('chars').value=$('chars').defaultValue; update();
};
document.querySelector('aside').oninput=update;
$('choose').onclick=()=>$('custom').click();$('custom').onchange=async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f)return;
  try{
    const face=new FontFace('Studio'+Date.now(),await f.arrayBuffer());
    document.fonts.add(await face.load());
    $('font').add(new Option(f.name,face.family,true,true)); update();
  }catch{tell('Nie udało się odczytać czcionki.');}
};
let seed=761;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const stars=Array.from({length:400},()=>[960*random(),540*random(),random()**3*3+.6,random()*6]);
// The wallpaper is independent of the exported canvas.
const galaxyCanvas=$('sky'),galaxyCtx=galaxyCanvas.getContext('2d');
// Slow wallpaper motion is explicitly enabled by the user-facing background control.
let galaxyOn=true,galaxyAngle=0,galaxyLast=0,galaxyFrame=0;
let galaxySeed=83532;
const gr=()=>{galaxySeed=galaxySeed*16807%2147483647;return galaxySeed/2147483647;};
const normal=()=>Math.sqrt(-2*Math.log(Math.max(.00001,gr())))*Math.cos(2*Math.PI*gr());
const galaxyStars=Array.from({length:880},()=>[gr(),gr(),gr(),gr()*6]);
const disk=document.createElement('canvas'),dust=disk.getContext('2d');
disk.width=disk.height=2048;dust.translate(1024,1024);dust.textAlign='center';dust.textBaseline='middle';
function cloud(g,x,y,r,color){
 const ramp=g.createRadialGradient(x,y,0,x,y,r);
 ramp.addColorStop(0,color);ramp.addColorStop(1,'transparent');g.fillStyle=ramp;g.fillRect(x-r,y-r,2*r,2*r)
}
const spiral=(r,i)=>Math.log(1+r*6)*3.3+i*Math.PI/2+.065*Math.sin(r*23+i);
dust.globalCompositeOperation='lighter';
cloud(dust,0,0,930,'#3828659a');
for(let i=0;i<480;i++){
 const r=.10+gr()*.84,k=i%4,a=spiral(r,k)+normal()*.075;
 const x=Math.cos(a)*r*950,y=Math.sin(a)*r*950;
 cloud(dust,x,y,32+gr()*118,k%2?'#5c39ab17':'#348bee17');
 if(i%5===0)cloud(dust,x,y,13+gr()*34,'#ed5db641');
}
dust.globalCompositeOperation='source-over';
for(let i=0;i<430;i++){
 const r=.14+gr()*.8,a=spiral(r,i%4)+.20+normal()*.045;
 cloud(dust,Math.cos(a)*r*950,Math.sin(a)*r*950,20+gr()*46,'#06082040');
}
dust.globalCompositeOperation='lighter';
cloud(dust,0,0,365,'#ffb38088');cloud(dust,0,0,155,'#ffd9a6ac');
const sparks=[];
for(let i=0;i<29500;i++){
 const core=i<3000,k=i%4,halo=i>23999;
 const r=core?Math.abs(normal())*.147:.08+gr()*.91;
 const a=core||halo?gr()*6.283:spiral(r,k)+normal()*(.072+.035/r);
 const x=Math.cos(a)*r*950,y=Math.sin(a)*r*950*(core?.61:1);
 const hot=gr(),size=hot>.98?18:hot>.79?13:10;
 dust.font=size+'px Consolas, monospace';
 dust.fillStyle=core?'#ffe9cc':hot>.97?'#fffaff':i%11===0?'#ff88ca':k%2?'#b9a2ff':'#83dfff';
 dust.globalAlpha=(core?.18:halo?.22:.48)*(.3+.9*gr())*Math.min(1,(1-r)*4);
 dust.fillText(hot>.98?'*':hot>.8?'+':hot>.6?':':'.',x,y);
 if(hot>.994&&!halo)sparks.push([x,y,gr()*6]);
}
function paintGalaxy(){
 const g=galaxyCtx,w=galaxyCanvas.width,h=galaxyCanvas.height;
 g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.font='12px Consolas,monospace';
 for(const [x,y,b,p] of galaxyStars){
   g.globalAlpha=(.25+.56*b)*(.8+.2*Math.sin(galaxyAngle*20+p));g.fillStyle=b>.8?'#d7e9ff':'#95b0fc';g.fillText(b>.96?'+':'.',x*w,y*h);
 }
 const wall=document.body.classList.contains('wall')||!document.querySelector('main');
 const radius=wall?Math.min(w*.57,h*.84):Math.max(w*.53,h*.62);
 const cx=w*(wall?.50:.405),cy=h*(wall?.50:.895);
 g.save();g.globalAlpha=wall?1:.86;g.translate(cx,cy);g.rotate(-.30);g.scale(radius/1024,radius/1710);g.rotate(galaxyAngle);
 g.drawImage(disk,-1024,-1024);
 g.globalCompositeOperation='lighter';g.font='bold 17px Consolas,monospace';
 for(const [x,y,p] of sparks){
   g.globalAlpha=.52+.44*Math.sin(p+galaxyAngle*37);
   g.fillStyle='#cef7ff';g.fillText('+',x,y);
 }
 g.restore();g.globalAlpha=1;
}


function sky(){
 galaxyCanvas.width=innerWidth;galaxyCanvas.height=innerHeight;paintGalaxy();
}
function animateGalaxy(now){
 if(galaxyOn&&!recorder&&now-galaxyLast>=66){
   galaxyAngle=(galaxyAngle+Math.min(.12,(now-galaxyLast)/1000)*.042)%10000;
   galaxyLast=now;paintGalaxy();
 }
 galaxyFrame=galaxyOn?requestAnimationFrame(animateGalaxy):0;
}
function applyGalaxy(){
 cancelAnimationFrame(galaxyFrame);galaxyFrame=0;
 galaxyCanvas.style.opacity=galaxyOn?'1':'0';
 $('galaxy-toggle').setAttribute('aria-pressed',String(galaxyOn));
 $('galaxy-toggle').title=english?(galaxyOn?'Hide background':'Show background'):galaxyOn?'Wyłącz tło ASCII':'Włącz tło ASCII';
 if(galaxyOn){galaxyLast=performance.now();paintGalaxy();galaxyFrame=requestAnimationFrame(animateGalaxy);}
}
$('galaxy-toggle').onclick=()=>{galaxyOn=!galaxyOn;applyGalaxy();};

sky();applyGalaxy();addEventListener('resize',sky);


for(const [group,names] of Object.entries({
  'Techniczne':['Bahnschrift','Cascadia Mono','Cascadia Code','Menlo','Monaco','JetBrains Mono','Fira Code','Roboto Mono','DejaVu Sans Mono','Liberation Mono'],
  'Bezszeryfowe':['Arial','Verdana','Tahoma','Trebuchet MS','Segoe UI','Franklin Gothic Medium','Impact','Arial Black','Comic Sans MS','Helvetica Neue'],
  'Szeryfowe':['Georgia','Cambria','Times New Roman','Palatino Linotype','Sylfaen']
})){
  const opt=document.createElement('optgroup');opt.label=group;$('font').append(opt);
  for(const name of names){
    const face=new FontFace('Local'+name.replaceAll(' ',''),'local("'+name+'")');
    face.load().then(()=>{
      document.fonts.add(face);
      const option=new Option(name,face.family);option.style.fontFamily=face.family;
      opt.append(option);
    }).catch(()=>{});
  }
}
function family(){return $('font').value==='monospace'?'monospace':'"'+$('font').value+'", monospace'}
const globe=layer();globe.canvas.width=globe.canvas.height=330;
const surface=globe.createImageData(330,330);
for(let i=0;i<330*330;i++){
 const x=(i%330-165)/165,y=(Math.floor(i/330)-165)/165;
 if(x*x+y*y>1)continue;
 const z=Math.sqrt(1-x*x-y*y),lat=y+.12*z+.022*Math.sin(x*9+y*14)+.008*Math.cos(x*16-y*32);
 const light=Math.max(0,-.64*x-.56*y+.47*z),rim=(1-z)**3;
 const bands=.83+.11*Math.sin(32*lat)+.075*Math.cos(95*lat)+random()*.1;
 const k=bands*(.18+.91*light),u=(y+1)/2;
 surface.data.set([(85+150*u)*k+138*rim,(220-152*u)*k+140*rim,255*k+220*rim,255],i*4);
}
globe.putImageData(surface,0,0);
function planet(){
 const g=demo;
 g.fillStyle='#000';g.fillRect(0,0,960,540);
 for(const [x,y,r,p] of stars){
   g.fillStyle=p>3?'#acbdff':'#fff';g.globalAlpha=.72+.27*Math.sin(p+t);
   g.fillRect(x,y,r*1.6,r*1.6);
   if(r>3.4){g.fillRect(x-7,y+1,19,2);g.fillRect(x+1,y-7,2,19)}
 }
 g.globalAlpha=1;g.save();g.translate(480,270);g.rotate(-.30+.055*Math.sin(t*.42));
 function rings(side){
  for(let i=200;i<390;i+=2){
    if(i>292&&i<312||i>354&&i<372)continue;
    g.strokeStyle=i<240?'#8261e9':i<292?'#ffaff5':i<345?'#8cdfff':'#b39aff';
    g.globalAlpha=.62+.29*Math.sin(i*.22)+.09*Math.cos(i*1.1+t);
    g.lineWidth=i===260||i===320?6:2;
    g.beginPath();g.ellipse(0,0,i,i*.235,0,side*Math.PI,(side+1)*Math.PI);g.stroke();
  }
  g.globalAlpha=1;
 }
 rings(1);g.drawImage(globe.canvas,-165,-165);rings(0);
 g.fillStyle='#e3eeff';g.beginPath();g.arc(310*Math.cos(t*.32+.55),148*Math.sin(t*.32+.55),15,0,7);g.fill();g.restore();
}
let orbit=true;

function knot(){
  demo.fillStyle='#000'; demo.fillRect(0,0,960,540);
  const path=[];
  for(let i=0;i<360;i++){
    const a=i*Math.PI*2/360, r=141+55*Math.cos(3*a);
    const x=r*Math.cos(2*a+.55), y=r*Math.sin(2*a+.55), z=78*Math.sin(3*a);
    const p=t*.36, X=x*Math.cos(p)+z*Math.sin(p), Z=z*Math.cos(p)-x*Math.sin(p);
    path.push([Z,480+X*1.35,270+y,39+Z*.055]);
  }
  for(const [z,x,y,r] of path.sort((a,b)=>a[0]-b[0])){
    const paint=demo.createRadialGradient(x-r*.17,y-r*.25,0,x,y,r);
    paint.addColorStop(0,'#fffada'); paint.addColorStop(.73,z>0?'#ffac58':'#62c6ff');
    paint.addColorStop(1,z>0?'#bb412c':'#3042ac'); demo.fillStyle=paint;
    demo.beginPath(); demo.arc(x,y,r,0,Math.PI*2); demo.fill();
  }
}
const clamp=n=>Math.max(0,Math.min(255,n));
// Reuse working storage; keep the exact grid and Canvas2D output.
let renderLum=new Uint8ClampedArray(0), renderSharp=new Uint8ClampedArray(0);
const renderHex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
function resizeLayer(ctx,w,h){
  if(ctx.canvas.width!==w)ctx.canvas.width=w;
  if(ctx.canvas.height!==h)ctx.canvas.height=h;
}
// Opt-in local diagnostic. No media or measurements leave the browser.
let perfFrames=null,perfCount=0,perfSince=0;
function perfSummary(){
  const frames=perfFrames||[];
  const summarize=key=>{
    const v=frames.map(f=>f[key]).sort((a,b)=>a-b);
    const q=n=>v.length?Math.round(v[Math.floor((v.length-1)*n)]*100)/100:null;
    return {median:q(.5),p95:q(.95)};
  };
  return {frames:perfCount,sampleCount:frames.length,elapsedMs:Math.round(performance.now()-perfSince),
    sampleMs:summarize('sample'),luminanceMs:summarize('lum'),glyphMs:summarize('glyph'),postMs:summarize('post'),totalMs:summarize('total'),
    lastGrid:frames.length?frames[frames.length-1].grid:null};
}
if(typeof window!=='undefined')window.ASCIIStudioPerformance=Object.freeze({
  start(){perfFrames=[];perfCount=0;perfSince=performance.now();return 'Recording render timings locally (latest 240 frames).'},
  snapshot(){return perfFrames?perfSummary():null},
  stop(){if(!perfFrames)return null;const result=perfSummary();perfFrames=null;return result}
});
function render(){
  if(typeof invalidatePreview==='function')invalidatePreview();
  const perfStart=perfFrames?performance.now():0;
  if(source===demo.canvas)orbit?planet():knot();
  const w=source.videoWidth||source.naturalWidth||source.width, h=source.videoHeight||source.naturalHeight||source.height;
  if(!w||!h||video()&&source.readyState<2)return;
  const scale=val('size')/Math.max(w,h);
  const W=2*Math.max(1,Math.round(w*scale/2)), H=2*Math.max(1,Math.round(h*scale/2));
  if(view.width!==W||view.height!==H){view.width=W;view.height=H;}
  const cols=Math.max(1,Math.min(val('cols'),Math.floor(W/3),Math.round(600*W/H)));
  const rows=Math.max(1,Math.round(H*cols/(W*1.85)));
  const dx=W/cols, dy=H/rows;
  resizeLayer(sample,cols,rows);
  sample.fillStyle='black'; sample.fillRect(0,0,cols,rows);
  sample.imageSmoothingQuality='high'; sample.save();if($('mirror').checked){sample.translate(cols,0);sample.scale(-1,1)}const fx=id=>comparing?+$(id).defaultValue:val(id);
  const zoom=fx('zoom')/100;
  sample.translate(cols*(.5+fx('panX')/200),rows*(.5+fx('panY')/200));
  sample.scale(cols/w,rows/h);sample.rotate(fx('turn')*Math.PI/180);sample.scale(zoom,zoom);
  if(fx('soft'))sample.filter='blur('+(fx('soft')*.038)+'px)';
  sample.drawImage(source,-w/2,-h/2,w,h);sample.restore();
  const pixels=sample.getImageData(0,0,cols,rows).data;
  const perfSample=perfFrames?performance.now():0;
  const exposure=2**(fx('expo')/100),warm=fx('temp')*.64,low=fx('dark'),high=fx('lights'),black=fx('black'),width=fx('white')-black,steps=fx('poster'),sharp=fx('sharp')/100,split=fx('split')*.018;
  if(renderLum.length!==cols*rows)renderLum=new Uint8ClampedArray(cols*rows);
  const lum=renderLum;
  const inverse=$('invert').checked,power=100/val('gamma'),sat=val('sat')/100,wave=val('wave')*.095,grain=val('grain')*.85;const contrast=val('contrast')/100, gain=val('gain');
  const noisePhase=Math.floor(t*12)*13.7;
  for(let i=0;i<lum.length;i++){
    const k=4*i, gray=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
    const noise=grain?grain*Math.sin(127.1*i+noisePhase)*Math.sin(i*3.23+1):0;
    const z=gray/255;
    let light=clamp(((gray-128)*contrast+128+gain+noise+low*(1-z)**2+high*z*z)*exposure*255/width-black*255/width);
    if(steps>1)light=255*Math.round(light*(steps-1)/255)/(steps-1);
    lum[i]=255*Math.pow((inverse?255-light:light)/255,power);
  }
  if(sharp){if(renderSharp.length!==lum.length)renderSharp=new Uint8ClampedArray(lum.length);renderSharp.set(lum);const copy=renderSharp;for(let i=cols;i<lum.length-cols;i++)if(i%cols&&i%cols!==cols-1)lum[i]+=sharp*(4*copy[i]-copy[i-1]-copy[i+1]-copy[i-cols]-copy[i+cols])}
  const perfLum=perfFrames?performance.now():0;
  const angle=val('degrees')*Math.PI/180,cx=Math.cos(angle),cy=Math.sin(angle),mid=val('middle')/100,map=$('mapping').value,mix=val('strength')/100,flow=val('flow')/100;
  const ramp=Array.from($('chars').value||' .:-=+*#@');
  const mode=$('mode').selectedIndex, glitch=val('glitch')/100;
  const edges=$('edges').checked, tint=[null,[1,1,1],[.43,1,.54],[1,.65,.25],rgbValues().map(a=>a/255)][mode];
  ctx.fillStyle=$('paper').value; ctx.fillRect(0,0,W,H);
  ctx.font='bold '+dy+'px '+family();
  ctx.textAlign='center'; ctx.textBaseline='middle'; lines=[];
  const signedSat=inverse?-sat:sat;
  const gradDen=Math.abs(cx)+Math.abs(cy);
  const glitchPhase=Math.floor(t*13)*51;
  let lastInk=null;
  for(let y=0;y<rows;y++){
    let line='';
    const offset=wave*Math.sin(y*.28+t*3)+(Math.sin(93*y+glitchPhase)>.99-glitch*.21?Math.round(glitch*9*Math.sin(y+19*t)):0);
    for(let x=0;x<cols;x++){
      const i=y*cols+x, k=i*4, l=lum[i];
      let c=ramp[Math.round(l/255*(ramp.length-1))];
      if(edges&&x>0&&x<cols-1&&y>0&&y<rows-1){
        const gx=lum[i+1]-lum[i-1], gy=(lum[i+cols]-lum[i-cols])/1.85;
        if(gx*gx+gy*gy>7200&&l>45)c=Math.abs(gx)>2*Math.abs(gy)?'|':Math.abs(gy)>2*Math.abs(gx)?'-':gx*gy>0?'/':'\\';
      }
      line+=c; if(c===' ')continue;
      const v=Math.min(255,l*1.3+30);
      let r,g,b;
      if(tint){
        r=Math.round(tint[0]*v);g=Math.round(tint[1]*v);b=Math.round(tint[2]*v);
      }else{
        const base=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
        r=Math.round(clamp((l+signedSat*(pixels[k]-base))*1.12));
        g=Math.round(clamp((l+signedSat*(pixels[k+1]-base))*1.12));
        b=Math.round(clamp((l+signedSat*(pixels[k+2]-base))*1.12));
      }
      if(mode===5){
        const X=(x+.5)/cols-.5,Y=(y+.5)/rows-.5;
        let u=map==='tone'?l/255:map==='radial'?Math.hypot(X,Y)*1.414:.5+(X*cx+Y*cy)/gradDen;
        if(flow)u=.5-.5*Math.cos(Math.PI*(u+t*flow*.6));
        const j=u<mid?0:1,q=j?(u-mid)/(1-mid):u/mid;
        const a=colors[j],z=colors[j+1],m=mix*v/255;
        r=r*(1-mix)+m*(a[0]*(1-q)+z[0]*q);
        g=g*(1-mix)+m*(a[1]*(1-q)+z[1]*q);
        b=b*(1-mix)+m*(a[2]*(1-q)+z[2]*q);
      }
      r+=warm;b-=warm;
      if(split){ctx.fillStyle='rgba(255,45,95,.5)';ctx.fillText(c,(x+.5+offset-split)*dx,(y+.5)*dy,dx);ctx.fillStyle='rgba(42,220,255,.5)';ctx.fillText(c,(x+.5+offset+split)*dx,(y+.5)*dy,dx);lastInk=null}
      const ink='#'+renderHex[Math.round(clamp(r))]+renderHex[Math.round(clamp(g))]+renderHex[Math.round(clamp(b))];
      if(ink!==lastInk){ctx.fillStyle=ink;lastInk=ink}
      ctx.fillText(c,(x+.5+offset)*dx,(y+.5)*dy,dx);
    }
    lines.push(line);
  }
  const perfGlyph=perfFrames?performance.now():0;
  ctx.save();
  if(val('bloom')){
    resizeLayer(glow,Math.max(1,Math.round(W/9)),Math.max(1,Math.round(H/9)));
    glow.clearRect(0,0,glow.canvas.width,glow.canvas.height);
    glow.drawImage(view,0,0,glow.canvas.width,glow.canvas.height);
    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,val('bloom')/100);
    ctx.drawImage(glow.canvas,0,0,W,H);
  }
  ctx.restore();
  if(val('crt')){
    ctx.fillStyle='rgba(0,0,0,'+val('crt')/115+')';
    for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
  }
  if(val('vig')){
    ctx.save();ctx.scale(W,H);const shade=ctx.createRadialGradient(.5,.5,.16,.5,.5,.7);
    shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(0,0,0,'+val('vig')/100+')');ctx.fillStyle=shade;ctx.fillRect(0,0,1,1);ctx.restore();
  }
  const [a0,b0]=bounds(),outT=elapsed((t-a0)/(b0-a0)),fi=number('fadeIn'),fo=number('fadeOut');
  const opacity=1-Math.max(0,Math.min(1,fi?outT/fi:1,fo?(timing[200]-outT)/fo:1));
  if(opacity){ctx.fillStyle='rgba(0,0,0,'+opacity+')';ctx.fillRect(0,0,W,H)}
  $('strip').lastElementChild.style.left=100*Math.min(1,t/(duration()||30))+'%';
  $('info').textContent=(english&&source===demo.canvas&&!orbit?'Orbital knot':nameTag)+'  ·  '+W+' × '+H+' px  ·  '+cols+' × '+rows+(english?' characters':' znaków');
  timeline();
  if(perfFrames){
    const end=performance.now();
    perfFrames.push({sample:perfSample-perfStart,lum:perfLum-perfSample,glyph:perfGlyph-perfLum,post:end-perfGlyph,total:end-perfStart,grid:cols+' × '+rows});
    if(perfFrames.length>240)perfFrames.shift();
    perfCount++;
  }
}
function play(state){
  if(typeof invalidatePreview==='function')invalidatePreview();
  dirty=true;
  if(!state)soundtrack.pause();else if(ac&&ac.state==='suspended')ac.resume();if(state&&(pos()>=bounds()[1]||pos()<bounds()[0]))jump(bounds()[0]);
  playing=state; $('play').textContent=translate(state?'Pauza':'Odtwórz');
  if(state&&source===demo.canvas&&t>=DEMO_LENGTH){t=0;update();}
  if(!video())return;
  if(state&&source.ended)source.currentTime=0;
  if(state)source.play().catch(()=>{if(playing&&video()&&source.paused)play(false);});
  else source.pause();
}
function select(next,title,address=''){
  sourceRevision++;
  if(video()){source.pause();source.onended=source.onseeked=source.ondurationchange=source.onprogress=source.ontimeupdate=source.onloadedmetadata=null;}
  if(url)URL.revokeObjectURL(url);
  source=next; nameTag=title; url=address; t=0;removeSound();resetCut();
  scrubbing=false; scrubSource=null; timeline();
  if(video()){
    source.onseeked=()=>{t=source.currentTime;timeline();update();};
    source.ondurationchange=()=>{if(!cut){$('endAt').value=duration();drawSpeed()}timeline()};
    source.onloadedmetadata=timeline;
    source.onprogress=timeline;
    source.ontimeupdate=()=>{if(!scrubbing)timeline();};
    source.onended=()=>{if(source===next)finishClip()};
  }
  play(true); update(); tell('Dźwięk możesz dodać w ustawieniach zaawansowanych.');
}
function load(f){
  if(!f||recorder||preparing)return;
  const ticket=++pending, address=URL.createObjectURL(f);
  const film=f.type.startsWith('video/')||/\.(mp4|mov|webm|m4v|ogv)$/i.test(f.name);
  const next=film?document.createElement('video'):new Image();
  next.muted=true; next.playsInline=true;
  next[film?'onloadeddata':'onload']=()=>{
    if(ticket===pending&&!recorder){
      if(film&&!Number.isFinite(next.duration)&&!(next.seekable.length&&Number.isFinite(next.seekable.end(next.seekable.length-1)))){
        next.onloadeddata=null;let ready=false;
        const finish=()=>{if(ready)return;ready=true;next.removeEventListener('seeked',finish);
          if(ticket!==pending||recorder){URL.revokeObjectURL(address);return;}
          try{next.currentTime=0}catch{} select(next,f.name,address);
        };
        next.addEventListener('seeked',finish,{once:true});
        try{next.currentTime=1e10;setTimeout(finish,1500)}catch{finish();}
      }else select(next,f.name,address);
    }
    else URL.revokeObjectURL(address);
  };
  next.onerror=()=>{URL.revokeObjectURL(address);if(ticket===pending)tell('Błąd odczytu. Spróbuj PNG, JPG, WebM lub MP4 z obsługiwanym kodekiem.');};
  next.src=address;
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{load(e.target.files[0]);e.target.value='';};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};
$('demo').onclick=()=>{pending++;orbit=source!==demo.canvas||!orbit;select(demo.canvas,orbit?'Saturn':'Węzeł orbitalny');};
$('play').onclick=()=>play(!playing);
const DEMO_LENGTH=30,seek=$('seek');
let scrubbing=false, scrubSource=null;
function duration(){
 if(source===demo.canvas)return DEMO_LENGTH;
 if(!video())return 30;
 if(Number.isFinite(source.duration)&&source.duration>0)return source.duration;
 try{const end=source.seekable.length?source.seekable.end(source.seekable.length-1):0;return Number.isFinite(end)&&end>0?end:0}catch{return 0}
}
function clock(n){
 const total=Math.max(0,Math.floor(n||0)),seconds=String(total%60).padStart(2,'0');
 return String(Math.floor(total/60)).padStart(2,'0')+':'+seconds;
}
function timeline(){
 const d=duration(),pos=video()?source.currentTime:t;
 seek.disabled=!!recorder||preparing||!d;
 if(d&&!scrubbing){seek.max=d;seek.value=Math.min(d,pos);}
 if(!d){seek.max=1;seek.value=0;}
 seek.style.setProperty('--p',(d?100*Number(seek.value)/d:0)+'%');
 $('time').textContent=d?clock(scrubbing?Number(seek.value):pos)+' / '+clock(d):'--:--';
 seek.setAttribute('aria-valuetext', $('time').textContent);
 seek.title=english?(d?'Drag to seek':'Available for animations and videos'):d?'Przeciągnij, aby zmienić czas':'Oś czasu dostępna dla animacji i filmów';
}
function seekTo(){
 if(!duration())return;
 const target=Math.min(duration(),Number(seek.value));
 if(video()){try{source.currentTime=target}catch{return}}
 else t=target;
 seek.style.setProperty('--p',100*target/duration()+'%');
 $('time').textContent=clock(target)+' / '+clock(duration());
 seek.setAttribute('aria-valuetext',$('time').textContent);
 update();
}
seek.addEventListener('pointerdown',()=>{
 if(seek.disabled)return;
 scrubbing=true;scrubSource=source;
 if(video())source.pause();
});
function endScrub(){
 if(!scrubbing)return;
 scrubbing=false;
 if(source===scrubSource&&video()&&playing)source.play().catch(()=>play(false));
 scrubSource=null;timeline();update();
}
addEventListener('pointerup',endScrub);addEventListener('pointercancel',endScrub);addEventListener('blur',endScrub);
seek.oninput=seekTo;

// Native fullscreen when available, otherwise a top-level viewport overlay (e.g. iPhone).
(()=>{
 const stage=$('stage'), open=$('full'), close=$('fullExit');
 let fallback=false, nativeActive=false, entering=false, savedScroll=0, anchor=null, inertState=[];
 function showClose(active){
  stage.classList.toggle('is-fullscreen',active);
  close.hidden=!active;open.setAttribute('aria-expanded',String(active));
 }
 function enterFallback(){
  if(fallback||document.fullscreenElement===stage)return;
  savedScroll=window.scrollY;
  anchor=document.createComment('stage fullscreen return point');
  stage.before(anchor);
  document.body.append(stage);
  fallback=true;
  inertState=[...document.querySelectorAll('body > header,body > main,body > #guide,body > #return')].map(el=>[el,el.inert]);
  for(const [el] of inertState)el.inert=true;
  document.body.style.setProperty('--fullscreen-scroll',-savedScroll+'px');
  document.documentElement.classList.add('viewport-fullscreen');
  document.body.classList.add('viewport-fullscreen');
  stage.classList.add('is-viewport-fullscreen');
  showClose(true);close.focus({preventScroll:true});
 }
 function exitFallback(){
  if(!fallback)return;
  fallback=false;
  stage.classList.remove('is-viewport-fullscreen');
  anchor.replaceWith(stage);anchor=null;
  for(const [el,previous] of inertState)el.inert=previous;
  inertState=[];
  document.body.classList.remove('viewport-fullscreen');
  document.documentElement.classList.remove('viewport-fullscreen');
  document.body.style.removeProperty('--fullscreen-scroll');
  showClose(false);
  open.focus({preventScroll:true});window.scrollTo(0,savedScroll);
 }
 async function exit(){
  if(fallback){exitFallback();return}
  if(document.fullscreenElement===stage&&document.exitFullscreen){
   try{await document.exitFullscreen()}catch{}
  }
 }
 open.setAttribute('aria-controls','stage');open.setAttribute('aria-expanded','false');
 open.onclick=async()=>{
  if(entering||fallback||document.fullscreenElement===stage)return;
  entering=true;
  try{
   if(typeof stage.requestFullscreen==='function'&&document.fullscreenEnabled!==false){
    try{await stage.requestFullscreen();if(document.fullscreenElement===stage)return}catch{}
   }
   enterFallback();
  }finally{entering=false}
 };
 close.onclick=exit;
 document.addEventListener('fullscreenchange',()=>{
  const active=document.fullscreenElement===stage;
  if(active){nativeActive=true;showClose(true);close.focus({preventScroll:true})}
  else if(nativeActive){nativeActive=false;showClose(false);open.focus({preventScroll:true})}
 });
 document.addEventListener('keydown',e=>{
  if(fallback&&e.key==='Escape'){e.preventDefault();exitFallback()}
  else if(fallback&&e.key==='Tab'){e.preventDefault();close.focus({preventScroll:true})}
 });
 window.addEventListener('hashchange',()=>{if(fallback)exitFallback()});
})();
function save(blob,ext){
  if(!blob||!blob.size)return tell('Brak danych do zapisania.');
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='ASCII-Studio.'+ext; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('png').onclick=()=>{render();view.toBlob(b=>save(b,'png'));};
$('txt').onclick=()=>{render();save(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),'txt');};
const formats=[
 ['MP4 · H.264','video/mp4;codecs=avc1.42001f'],
 ['WebM · VP9','video/webm;codecs=vp9'],
 ['WebM · VP8','video/webm;codecs=vp8'],
 ['WebM · AV1','video/webm;codecs=av01.0.08M.08'],
 ['MP4 · AV1','video/mp4;codecs=av01.0.08M.08'],
 ['MP4 · VP9','video/mp4;codecs=vp09.00.41.08'],
 ['MP4 · HEVC','video/mp4;codecs=hvc1.1.6.L93.B0']
];
const codec=$('codec');
if(view.captureStream && window.MediaRecorder?.isTypeSupported){
  for(const [label,mime] of formats){
    if(MediaRecorder.isTypeSupported(mime))codec.add(new Option(label,mime));
  }
  for(const ext of ['mp4','webm']){
    const mime='video/'+ext;
    if(!Array.from(codec.options).some(o=>o.value.startsWith(mime)) && MediaRecorder.isTypeSupported(mime))
      codec.add(new Option((ext==='mp4'?'MP4':'WebM')+' · Auto',mime));
  }
}
if(!codec.length){
  codec.add(new Option('Brak obsługi',''));
  codec.disabled=$('rec').disabled=true;
  $('rec').title='Ta przeglądarka nie obsługuje nagrywania obrazu.';
}
const panes=[...document.querySelectorAll('.pane')],P=$('pro');
let comparing=false,cut=false,finishing=false,preparing=false;
const tr=(a,b)=>english?b:a;
$('expand').onclick=()=>{const d=$('drawer');d.hidden=!d.hidden;$('expand').setAttribute('aria-expanded',!d.hidden);if(!d.hidden)P.scrollIntoView({block:'nearest'})};
$('expand').setAttribute('aria-controls','drawer');$('expand').setAttribute('aria-expanded','false');
panes.forEach((p,i)=>$('tab'+i).onclick=()=>{panes.forEach((q,j)=>{q.hidden=i!==j;$('tab'+j).classList.toggle('on',i===j)});if(i===0)drawSpeed()});
for(const [id,k] of [['leftGrip',0],['rightGrip',1]]){
 const grip=$(id);
 const move=v=>{
   const [a,b]=bounds(),d=duration()||30;
   $('startAt').value=k?a:Math.max(0,Math.min(v,b-.05)).toFixed(3);
   $('endAt').value=k?Math.min(d,Math.max(v,a+.05)).toFixed(3):b;
   trim();jump(k?Math.max(a,bounds()[1]-.02):bounds()[0]);play(false);
 };
 grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);play(false)};
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId)){const rect=$('strip').getBoundingClientRect();move((e.clientX-rect.left)/rect.width*(duration()||30))}};
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(bounds()[k]+(e.key==='ArrowRight'?.1:-.1))}};
}


$('fps').value='30';$('mbps').value='12';
const bitrateField=$('mbps'), bitratePreset=$('mbpsPreset');
function syncBitratePreset(){
  const value=bitrateField.value;
  bitratePreset.value=[...bitratePreset.options].some(o=>o.value===value)?value:'custom';
  $('bitrateCustom').hidden=bitratePreset.value!=='custom';
}
bitratePreset.onchange=()=>{
  const custom=bitratePreset.value==='custom';
  $('bitrateCustom').hidden=!custom;
  if(custom){bitrateField.focus();bitrateField.select()}
  else bitrateField.value=bitratePreset.value;
};
function requestedBitrate(){
  const value=bitrateField.valueAsNumber;
  return bitrateField.validity.valid&&Number.isFinite(value)?Math.round(value*1000000):null;
}
syncBitratePreset();
function number(id){const e=$(id);return Math.max(+e.min,Math.min(+e.max,e.value===''?+e.defaultValue:+e.value))}
function bounds(){
 const d=duration()||30;
 const a=cut?Math.min(Math.max(0,d-.04),number('startAt')):0;
 return [a,cut?Math.min(d,Math.max(a+.04,number('endAt'))):d];
}
const pos=()=>video()?source.currentTime:t;
function jump(s){t=s;if(video())source.currentTime=s;timeline();update()}
function resetCut(){
 cut=false;points=[];activePoint=0;$('startAt').value=0;$('endAt').value=+(duration()||30).toFixed(3);
 $('ramp').value='flat';$('v0').value=1;$('v1').value=.5;$('v2').value=1;
 $('fadeIn').value=$('fadeOut').value=0;$('loopClip').checked=false;drawSpeed();
}
let recordEpoch=0,recordOffset=0;
let rates=[1,1,1],shape='flat',timing=[0];
const chart=$('curve');
let points=[],activePoint=0,dragID=null;
const clampV=(v,min,max)=>Math.min(max,Math.max(min,v));
function manualSpeed(p){
 let i=1;while(i<points.length-1&&p>points[i].x)i++;
 const a=points[i-1],b=points[i],u=clampV((p-a.x)/(b.x-a.x),0,1);
 return a.y+(b.y-a.y)*u*u*(3-2*u);
}
function basePoints(){
 return [0,.5,1].map((x,i)=>({x,y:rates[shape==='flat'?0:i]}));
}
function graph(){
 const manual=shape==='manual',list=manual?points:basePoints(),w=chart.clientWidth||600,h=176,d=Math.min(devicePixelRatio,2);
 chart.width=Math.round(w*d);chart.height=h*d;
 const g=chart.getContext('2d');g.scale(d,d);
 const X=x=>36+x*(w-52),Y=y=>h-24-(y-.25)*(h-40)/3.75;
 g.font='11px Consolas, monospace';g.textAlign='right';g.textBaseline='middle';
 for(const y of [.25,1,2,3,4]){
   g.fillStyle='#b8c5e8';g.fillText(y+'×',31,Y(y));
   g.strokeStyle=y===1?'#81d6ff66':'#99bfff21';g.beginPath();g.moveTo(36,Y(y));g.lineTo(w-16,Y(y));g.stroke();
 }
 const [a,b]=bounds();
 for(let i=0;i<=4;i++){
   const x=X(i/4);g.strokeStyle='#99bfff20';g.beginPath();g.moveTo(x,16);g.lineTo(x,h-24);g.stroke();
   if(w<420&&i%2)continue;
   g.textAlign=i===4?'right':i===0?'left':'center';g.fillText((a+(b-a)*i/4).toFixed(1)+'s',x,h-10);
 }
 g.beginPath();for(let j=0;j<=300;j++)g.lineTo(X(j/300),Y(speed(j/300)));
 g.strokeStyle='#87eaff';g.lineWidth=2;g.stroke();
 const grad=g.createLinearGradient(0,16,0,h);grad.addColorStop(0,'#a487ff77');grad.addColorStop(1,'#52d9ff09');
 g.lineTo(X(1),h-24);g.lineTo(X(0),h-24);g.closePath();g.fillStyle=grad;g.fill();
 list.forEach(({x,y},i)=>{
   g.beginPath();g.arc(X(x),Y(y),manual&&i===activePoint?6:4.5,0,Math.PI*2);g.fillStyle=manual&&i===activePoint?'#ffc9fa':'#a9eeff';g.fill();g.strokeStyle='#6243bc';g.stroke();
 });
 $('v0').closest('.triple').hidden=manual;$('pointTools').hidden=!manual;
 if(manual){
  const pt=points[activePoint];$('pointInfo').textContent=(a+pt.x*(b-a)).toFixed(2)+' s · '+pt.y.toFixed(2)+'×';
  $('deletePt').disabled=!!recorder||activePoint===0||activePoint===points.length-1;
 }
 chart.style.cursor=recorder?'default':'crosshair';
}
function xy(e){
 const r=chart.getBoundingClientRect();return {x:clampV((e.clientX-r.left-36)/(r.width-52),0,1),y:clampV(Math.round((.25+(152-e.clientY+r.top)*3.75/136)*20)/20,.25,4)};
}
function movePt(x,y){
 const i=activePoint,pt=points[i];
 if(i>0&&i<points.length-1)pt.x=clampV(x,points[i-1].x+.012,points[i+1].x-.012);
 pt.y=clampV(Math.round(y*20)/20,.25,4);drawSpeed();update();
}
chart.onpointerdown=e=>{
 if(recorder||preparing||e.button!==0||dragID!==null)return;
 if(shape!=='manual'){points=basePoints();$('ramp').value='manual'}
 const p=xy(e),distance=q=>Math.hypot((q.x-p.x)*(chart.clientWidth-52),(q.y-p.y)*136/3.75);
 const near=points.reduce((best,q,i)=>distance(q)<distance(points[best])?i:best,0);
 if(distance(points[near])<13)activePoint=near;
 else{
  const match=points.findIndex(q=>Math.abs(p.x-q.x)<.012);
  if(match>=0)activePoint=match;
  else{points.push(p);points.sort((a,b)=>a.x-b.x);activePoint=points.indexOf(p)}
  movePt(p.x,p.y);
 }
 dragID=e.pointerId;chart.setPointerCapture(dragID);drawSpeed();
};
chart.onpointermove=e=>{if(e.pointerId===dragID&&!recorder&&!preparing){const p=xy(e);movePt(p.x,p.y)}};
chart.onlostpointercapture=()=>dragID=null;
$('deletePt').onclick=()=>{if(activePoint>0&&activePoint<points.length-1){points.splice(activePoint,1);activePoint--;drawSpeed();update()}};
$('resetPt').onclick=()=>{points=[{x:0,y:1},{x:1,y:1}];activePoint=0;drawSpeed();update()};
chart.onkeydown=e=>{
 if(shape!=='manual'||recorder||preparing)return;
 const p=points[activePoint];
 if(e.key==='Delete')$('deletePt').click();
 else if(e.key==='Enter'){activePoint=(activePoint+1)%points.length;graph()}
 else if(e.key.startsWith('Arrow'))movePt(p.x+(e.key==='ArrowRight'?.01:e.key==='ArrowLeft'?-.01:0),p.y+(e.key==='ArrowUp'?.05:e.key==='ArrowDown'?-.05:0));
 else return;e.preventDefault();
};
new ResizeObserver(()=>{if(chart.clientWidth)graph()}).observe(chart);

function speed(p){if(shape==='manual')return manualSpeed(p);
 if(shape==='flat')return rates[0];
 p=Math.min(1,Math.max(0,p))*2;const i=p<1?0:1;let u=p-i;
 if(shape==='smooth')u=u*u*(3-2*u);
 return rates[i]+(rates[i+1]-rates[i])*u;
}
function elapsed(p){const x=Math.min(1,Math.max(0,p))*200,i=Math.min(199,Math.floor(x));return timing[i]+(timing[i+1]-timing[i])*(x-i)}
function drawSpeed(){
 const [a,b]=bounds();if($('ramp').value==='manual'&&!points.length)points=basePoints();rates=['v0','v1','v2'].map(number);shape=$('ramp').value;
 for(const id of ['v1','v2'])$(id).disabled=shape==='flat'||!!recorder;
 timing=[0];for(let i=1;i<=200;i++)timing.push(timing[i-1]+(b-a)/200/speed((i-.5)/200));graph();
 $('estimate').textContent=tr('Fragment ','Clip ')+a.toFixed(2)+' – '+b.toFixed(2)+' s  →  '+timing[200].toFixed(2)+' s';
 const bar=$('strip').firstElementChild;bar.style.left=100*a/(duration()||30)+'%';bar.style.width=100*(b-a)/(duration()||30)+'%';$('leftGrip').style.left=bar.style.left;$('rightGrip').style.left=100*b/(duration()||30)+'%';
}
function trim(){
 cut=true;const [a,b]=bounds();$('startAt').value=+a.toFixed(3);$('endAt').value=+b.toFixed(3);drawSpeed();
 if(pos()<a||pos()>=b)jump(a);update();
}
$('markIn').onclick=()=>{$('startAt').value=pos();trim()};
$('markOut').onclick=()=>{$('endAt').value=pos();trim()};
$('clearCut').onclick=()=>{resetCut();jump(0)};
$('preview').onclick=()=>{jump(bounds()[0]);play(true)};
$('startAt').onchange=$('endAt').onchange=trim;
function finishClip(){
 if(finishing)return;
 if(!recorder&&($('loopClip').checked||(!cut&&!video()))){jump(bounds()[0]);play(true);return}
 play(false);if(recorder)stop();update();
}
const soundtrack=new Audio();let ac,mediaIn,volumeNode,audioBus,soundURL='',audioReady=false;
function removeSound(){
 soundtrack.pause();soundtrack.removeAttribute('src');soundtrack.load();audioReady=false;
 if(soundURL)URL.revokeObjectURL(soundURL);soundURL='';$('song').textContent='';$('sound').value='';
}
$('removeSound').onclick=removeSound;$('music').onclick=()=>$('sound').click();
$('sound').onchange=()=>{
 const f=$('sound').files[0];if(!f)return;removeSound();
 if(!ac){ac=new AudioContext();mediaIn=ac.createMediaElementSource(soundtrack);volumeNode=ac.createGain();audioBus=ac.createMediaStreamDestination();mediaIn.connect(volumeNode);volumeNode.connect(ac.destination);volumeNode.connect(audioBus)}
 ac.resume();soundURL=URL.createObjectURL(f);soundtrack.src=soundURL;
 soundtrack.onloadedmetadata=()=>{audioReady=true;$('song').textContent=f.name+' · '+soundtrack.duration.toFixed(2)+' s';play(false);jump(bounds()[0])};
 soundtrack.onerror=()=>{if(soundURL){removeSound();tell(tr('Nie można odczytać tego pliku audio.','Cannot read the audio file.'))}};
};
function syncSound(){
 if(!audioReady)return;
 const [a,b]=bounds(),p=(pos()-a)/(b-a),sec=elapsed(p),want=sec+number('offsetAudio');
 if(!playing||scrubbing||p<0||p>=1||want>=soundtrack.duration||video()&&(source.seeking||source.readyState<2)){soundtrack.pause();return}
 volumeNode.gain.value=val('volume')/100*Math.max(0,Math.min(1,number('audioIn')?sec/number('audioIn'):1,number('audioOut')?(timing[200]-sec)/number('audioOut'):1));
 if(Math.abs(soundtrack.currentTime-want)>.14||soundtrack.paused)soundtrack.currentTime=want;
 if(soundtrack.paused)soundtrack.play().catch(()=>{});
}
function proLocale(){
 for(const o of P.querySelectorAll('option'))o.textContent=english?o.dataset.en:o.dataset.pl;
 drawSpeed();
}
const schemes={neb:['#447aff','#c07aff','#ff9fb9'],ice:['#1534af','#4dffff','#ffffff'],fire:['#db164b','#ff912e','#fff590'],lime:['#5b43ef','#38e6c6','#baff71']};
let colors=[];
function gradient(activate=true){
 const hex=[0,1,2].map(i=>$('color'+i).value);colors=hex.map(h=>h.slice(1).match(/../g).map(k=>parseInt(k,16)));
 $('spectrum').style.background='linear-gradient(90deg,'+hex[0]+','+hex[1]+' '+val('middle')+'%,'+hex[2]+')';
 if(activate)$('mode').selectedIndex=5;update();
}
$('scheme').onchange=()=>schemes[$('scheme').value].forEach((v,i)=>{$('color'+i).value=v;gradient()});
$('reverseGrad').onclick=()=>{const c=$('color0').value;$('color0').value=$('color2').value;$('color2').value=c;$('middle').value=100-val('middle');gradient();refreshFields()};
$('applyGrad').onclick=()=>gradient();$('original').onclick=()=>{$('mode').selectedIndex=0;update()};
function refreshFields(){for(const r of P.querySelectorAll('[type=range]')){$(r.id+'Val').value=r.value;r.style.setProperty('--p',100*(r.value-r.min)/(r.max-r.min)+'%')}}
P.addEventListener('input',e=>{
 if(panes[1].contains(e.target))gradient();
 if(panes[0].contains(e.target)&&!['startAt','endAt','mbps','mbpsPreset','fps'].includes(e.target.id))drawSpeed();
 refreshFields();update();
});
P.addEventListener('change',e=>{if(e.target.type==='number'&&e.target.id!=='mbps')e.target.value=number(e.target.id)});
$('bypass').onclick=()=>{comparing=!comparing;$('bypass').classList.toggle('on',comparing);$('bypass').setAttribute('aria-pressed',comparing);update()};
$('neutral').onclick=()=>{for(const r of panes[2].querySelectorAll('input'))r.value=r.defaultValue;if(comparing)$('bypass').click();refreshFields();update()};
function initPro(){gradient(false);refreshFields();drawSpeed();$('tab0').onclick()}


function lock(state){
  for(const el of panes[0].querySelectorAll('input,button,select'))el.disabled=state;
  for(const id of ['size','open','demo','codec','music','removeSound','play','faqBtn','showSky'])$(id).disabled=state;
  if(!state)drawSpeed();seek.disabled=state||!duration();$('rec').textContent=translate(state?'Zakończ':'Nagraj');
  $('rec').setAttribute('aria-pressed',String(state));
}
function stop(){if(recorder&&recorder.state!=='inactive'){finishing=true;play(false);recorder.stop()}}
$('rec').onclick=async()=>{
  if(recorder)return stop();
  if(preparing)return;
  const bitrate=requestedBitrate();
  if(bitrate===null){tell(tr('Wpisz poprawny bitrate (1–'+bitrateField.max+' Mb/s).','Enter a valid bitrate (1–'+bitrateField.max+' Mb/s).'));return}
  if(soundURL&&!audioReady){tell(tr('Poczekaj na wczytanie dźwięku.','Wait for the audio file to load.'));return}const withAudio=audioReady&&val('volume')>0;
  let mimeType=codec.value;
  if(withAudio){
    const audioMime=mimeType.includes('mp4')?'mp4a.40.2':'opus';
    mimeType+=mimeType.includes('codecs=')?','+audioMime:'';
    if(!MediaRecorder.isTypeSupported(mimeType)){tell(tr('Ten kodek nie obsługuje ścieżki audio. Wybierz WebM VP9.','Audio unsupported for this codec. Choose WebM VP9.'));return}
  }
  const label=codec.selectedOptions[0].text;
  const ext=mimeType.split(';')[0].split('/')[1];
  let stream,failed=false;
  const cleanup=()=>{
    stream?.getTracks().forEach(track=>track.stop());
    recorder=null;preparing=false;finishing=false;lock(false);play(false);
  };
  const error='Nie udało się nagrać w '+label+'. Wybierz inny kodek, niższy bitrate lub mniejszą rozdzielczość.';
  try{
    preparing=true;lock(true);$('rec').disabled=true;play(false);
    if(ac)await ac.resume();
    const [a,b]=bounds();jump(cut||withAudio||pos()>=b?a:pos());
    if(video()&&source.seeking)await new Promise((ok,fail)=>{const timeout=setTimeout(fail,6000);source.addEventListener('seeked',()=>{clearTimeout(timeout);ok()},{once:true})});
    render(); const chunks=[];
    stream=view.captureStream(val('fps'));
    if(withAudio)stream.addTrack(audioBus.stream.getAudioTracks()[0].clone());
    const active=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:bitrate});
    recorder=active;
    active.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    active.onerror=()=>{failed=true;tell(error);};
    active.onstop=()=>{
      cleanup();
      if(failed||!chunks.length)return tell(error);
      const type=chunks[0].type||active.mimeType||mimeType;
      if(type.split(';')[0].toLowerCase()!=='video/'+ext)return tell(error);
      save(new Blob(chunks,{type}),ext);
      tell('Nagranie zakończone. Plik ASCII-Studio.'+ext+' ('+label+').');
    };
    recordOffset=elapsed((pos()-a)/(b-a));recordEpoch=performance.now();active.start(1000);preparing=false;lock(true);play(true);
    tell(tr('Nagrywanie · ','Recording · ')+label+(withAudio?' + audio':'')+tr(' · Zostaw kartę widoczną.',' · Keep the tab visible.'));
  }catch{cleanup();tell(error);}finally{$('rec').disabled=false;}
};

// Built with the original renderer and an isolated worker adapter.
const PREVIEW_WORKER_SOURCE="'use strict';\nlet view=new OffscreenCanvas(2,2),ctx=view.getContext('2d',{alpha:false});\nconst sample=new OffscreenCanvas(1,1).getContext('2d',{willReadFrequently:true}),glow=new OffscreenCanvas(1,1).getContext('2d');\nconst demo={canvas:null};let source,t,comparing,colors,nameTag,english,lines=[],spec,orbit=true;\nconst mock={style:{},lastElementChild:{style:{}}};\nconst $=id=>spec.fields[id]||mock, val=id=>Number($(id).value), number=id=>{const e=$(id);return Math.max(+(e.min??0),Math.min(+(e.max??60),e.value===''?+e.defaultValue:+e.value))};\nconst rgbValues=()=>spec.ink, family=()=>spec.family, video=()=>false;\nconst bounds=()=>[0,1],elapsed=()=>spec.outT,duration=()=>spec.duration,timing=Array(201);\nfunction timeline(){} function planet(){} function knot(){}\nlet activeEngine='worker';\n// WebGL2 instanced glyph atlas. Preview only, with Canvas2D fallback.\nlet glyphGPU=null,gpuUnavailable=false;\nfunction makeGlyphGPU(){\n const surface=new OffscreenCanvas(2,2),gl=surface.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});\n if(!gl)throw Error('WebGL2 unavailable');\n function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}\n const program=gl.createProgram();\n gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es\n precision highp float;\n layout(location=0) in vec2 corner;\n layout(location=1) in vec2 pos;\n layout(location=2) in vec4 color;\n layout(location=3) in float index;\n uniform vec2 viewport;uniform vec2 tile;uniform vec2 atlas;\n out vec2 uv;out vec4 ink;\n void main(){vec2 p=pos+(corner-0.5)*tile;vec2 clip=p/viewport*2.0-1.0;gl_Position=vec4(clip.x,-clip.y,0,1);\n uv=(vec2(index*tile.x,0)+corner*tile)/atlas;ink=color;}`));\n gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es\n precision mediump float;\n in vec2 uv;in vec4 ink;uniform sampler2D glyphs;out vec4 outColor;\n void main(){float a=texture(glyphs,uv).a;outColor=vec4(ink.rgb,a*ink.a);}`));\n gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));\n const vao=gl.createVertexArray();gl.bindVertexArray(vao);\n const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);\n gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);\n const instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);\n for(const [loc,n,offset] of [[1,2,0],[2,4,8],[3,1,24]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,28,offset);gl.vertexAttribDivisor(loc,1)}\n const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);\n gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);\n gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);\n let cacheKey='',glyphs=[],tw=0,th=0,index=new Map(),buffer=new Float32Array(0),count=0;\n const uniform=k=>gl.getUniformLocation(program,k);\n return {\n begin(W,H,dx,dy,font,ramp,split,maxCells){\n  if(split||gl.isContextLost()||ramp.some(c=>!/^[\\x20-\\x7e]$/.test(c)))return false;\n  glyphs=[...new Set([...ramp,'|','-','/','\\\\'])].filter(c=>c!==' ');\n  if(!glyphs.length)return false;\n  tw=Math.ceil(dx)+4;th=Math.ceil(dy*1.6)+4;\n  if(tw*glyphs.length>gl.getParameter(gl.MAX_TEXTURE_SIZE)||th>gl.getParameter(gl.MAX_TEXTURE_SIZE)||W>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||H>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))return false;\n  const key=[tw,th,dx,dy,font,glyphs.join('')].join('|');\n  if(surface.width!==W)surface.width=W;if(surface.height!==H)surface.height=H;\n  gl.useProgram(program);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);\n  if(cacheKey!==key){\n   const atlas=new OffscreenCanvas(tw*glyphs.length,th),g=atlas.getContext('2d');g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';\n   index=new Map();glyphs.forEach((c,i)=>{index.set(c,i);g.save();g.beginPath();g.rect(i*tw,0,tw,th);g.clip();g.fillText(c,(i+.5)*tw,th/2,dx);g.restore()});\n   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);cacheKey=key;\n  }\n  if(buffer.length\u003cmaxCells*7)buffer=new Float32Array(maxCells*7);count=0;\n  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);\n  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);\n  gl.uniform2f(uniform('viewport'),W,H);gl.uniform2f(uniform('tile'),tw,th);gl.uniform2f(uniform('atlas'),tw*glyphs.length,th);gl.uniform1i(uniform('glyphs'),0);return true;\n },\n glyph(c,x,y,r,g,b){const k=count*7;buffer[k]=x;buffer[k+1]=y;buffer[k+2]=Math.round(clamp(r))/255;buffer[k+3]=Math.round(clamp(g))/255;buffer[k+4]=Math.round(clamp(b))/255;buffer[k+5]=1;buffer[k+6]=index.get(c);count++},\n finish(target){gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferData(gl.ARRAY_BUFFER,buffer.subarray(0,count*7),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU rendering failed');target.drawImage(surface,0,0)}\n };\n}\nfunction startGlyphGPU(...args){\n if(spec.engine!=='gpu'||gpuUnavailable)return false;\n try{glyphGPU??=makeGlyphGPU();return glyphGPU.begin(...args)}catch(e){gpuUnavailable=true;return false}\n}\n\nconst clamp=n=>Math.max(0,Math.min(255,n));\n// Reuse working storage; keep the exact grid and Canvas2D output.\nlet renderLum=new Uint8ClampedArray(0), renderSharp=new Uint8ClampedArray(0);\nconst renderHex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));\nfunction resizeLayer(ctx,w,h){\n  if(ctx.canvas.width!==w)ctx.canvas.width=w;\n  if(ctx.canvas.height!==h)ctx.canvas.height=h;\n}\n// Opt-in local diagnostic. No media or measurements leave the browser.\nlet perfFrames=null,perfCount=0,perfSince=0;\nfunction perfSummary(){\n  const frames=perfFrames||[];\n  const summarize=key=>{\n    const v=frames.map(f=>f[key]).sort((a,b)=>a-b);\n    const q=n=>v.length?Math.round(v[Math.floor((v.length-1)*n)]*100)/100:null;\n    return {median:q(.5),p95:q(.95)};\n  };\n  return {frames:perfCount,sampleCount:frames.length,elapsedMs:Math.round(performance.now()-perfSince),\n    sampleMs:summarize('sample'),luminanceMs:summarize('lum'),glyphMs:summarize('glyph'),postMs:summarize('post'),totalMs:summarize('total'),\n    lastGrid:frames.length?frames[frames.length-1].grid:null};\n}\nif(typeof window!=='undefined')window.ASCIIStudioPerformance=Object.freeze({\n  start(){perfFrames=[];perfCount=0;perfSince=performance.now();return 'Recording render timings locally (latest 240 frames).'},\n  snapshot(){return perfFrames?perfSummary():null},\n  stop(){if(!perfFrames)return null;const result=perfSummary();perfFrames=null;return result}\n});\nfunction render(){\n  if(typeof invalidatePreview==='function')invalidatePreview();\n  const perfStart=perfFrames?performance.now():0;\n  if(source===demo.canvas)orbit?planet():knot();\n  const w=source.videoWidth||source.naturalWidth||source.width, h=source.videoHeight||source.naturalHeight||source.height;\n  if(!w||!h||video()&&source.readyState\u003c2)return;\n  const scale=val('size')/Math.max(w,h);\n  const W=2*Math.max(1,Math.round(w*scale/2)), H=2*Math.max(1,Math.round(h*scale/2));\n  if(view.width!==W||view.height!==H){view.width=W;view.height=H;}\n  const cols=Math.max(1,Math.min(val('cols'),Math.floor(W/3),Math.round(600*W/H)));\n  const rows=Math.max(1,Math.round(H*cols/(W*1.85)));\n  const dx=W/cols, dy=H/rows;\n  resizeLayer(sample,cols,rows);\n  sample.fillStyle='black'; sample.fillRect(0,0,cols,rows);\n  sample.imageSmoothingQuality='high'; sample.save();if($('mirror').checked){sample.translate(cols,0);sample.scale(-1,1)}const fx=id=>comparing?+$(id).defaultValue:val(id);\n  const zoom=fx('zoom')/100;\n  sample.translate(cols*(.5+fx('panX')/200),rows*(.5+fx('panY')/200));\n  sample.scale(cols/w,rows/h);sample.rotate(fx('turn')*Math.PI/180);sample.scale(zoom,zoom);\n  if(fx('soft'))sample.filter='blur('+(fx('soft')*.038)+'px)';\n  sample.drawImage(source,-w/2,-h/2,w,h);sample.restore();\n  const pixels=sample.getImageData(0,0,cols,rows).data;\n  const perfSample=perfFrames?performance.now():0;\n  const exposure=2**(fx('expo')/100),warm=fx('temp')*.64,low=fx('dark'),high=fx('lights'),black=fx('black'),width=fx('white')-black,steps=fx('poster'),sharp=fx('sharp')/100,split=fx('split')*.018;\n  if(renderLum.length!==cols*rows)renderLum=new Uint8ClampedArray(cols*rows);\n  const lum=renderLum;\n  const inverse=$('invert').checked,power=100/val('gamma'),sat=val('sat')/100,wave=val('wave')*.095,grain=val('grain')*.85;const contrast=val('contrast')/100, gain=val('gain');\n  const noisePhase=Math.floor(t*12)*13.7;\n  for(let i=0;i\u003clum.length;i++){\n    const k=4*i, gray=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];\n    const noise=grain?grain*Math.sin(127.1*i+noisePhase)*Math.sin(i*3.23+1):0;\n    const z=gray/255;\n    let light=clamp(((gray-128)*contrast+128+gain+noise+low*(1-z)**2+high*z*z)*exposure*255/width-black*255/width);\n    if(steps>1)light=255*Math.round(light*(steps-1)/255)/(steps-1);\n    lum[i]=255*Math.pow((inverse?255-light:light)/255,power);\n  }\n  if(sharp){if(renderSharp.length!==lum.length)renderSharp=new Uint8ClampedArray(lum.length);renderSharp.set(lum);const copy=renderSharp;for(let i=cols;i\u003clum.length-cols;i++)if(i%cols&&i%cols!==cols-1)lum[i]+=sharp*(4*copy[i]-copy[i-1]-copy[i+1]-copy[i-cols]-copy[i+cols])}\n  const perfLum=perfFrames?performance.now():0;\n  const angle=val('degrees')*Math.PI/180,cx=Math.cos(angle),cy=Math.sin(angle),mid=val('middle')/100,map=$('mapping').value,mix=val('strength')/100,flow=val('flow')/100;\n  const ramp=Array.from($('chars').value||' .:-=+*#@');\n  const mode=$('mode').selectedIndex, glitch=val('glitch')/100;\n  const edges=$('edges').checked, tint=[null,[1,1,1],[.43,1,.54],[1,.65,.25],rgbValues().map(a=>a/255)][mode];\n  ctx.fillStyle=$('paper').value; ctx.fillRect(0,0,W,H);\n  ctx.font='bold '+dy+'px '+family();\n  ctx.textAlign='center'; ctx.textBaseline='middle'; lines=[];\n  const signedSat=inverse?-sat:sat;\n  const gradDen=Math.abs(cx)+Math.abs(cy);\n  const glitchPhase=Math.floor(t*13)*51;\n  let lastInk=null;\n  const useGPU=startGlyphGPU(W,H,dx,dy,ctx.font,ramp,split,cols*rows);\n  for(let y=0;y\u003crows;y++){\n    let line='';\n    const offset=wave*Math.sin(y*.28+t*3)+(Math.sin(93*y+glitchPhase)>.99-glitch*.21?Math.round(glitch*9*Math.sin(y+19*t)):0);\n    for(let x=0;x\u003ccols;x++){\n      const i=y*cols+x, k=i*4, l=lum[i];\n      let c=ramp[Math.round(l/255*(ramp.length-1))];\n      if(edges&&x>0&&x\u003ccols-1&&y>0&&y\u003crows-1){\n        const gx=lum[i+1]-lum[i-1], gy=(lum[i+cols]-lum[i-cols])/1.85;\n        if(gx*gx+gy*gy>7200&&l>45)c=Math.abs(gx)>2*Math.abs(gy)?'|':Math.abs(gy)>2*Math.abs(gx)?'-':gx*gy>0?'/':'\\\\';\n      }\n      line+=c; if(c===' ')continue;\n      const v=Math.min(255,l*1.3+30);\n      let r,g,b;\n      if(tint){\n        r=Math.round(tint[0]*v);g=Math.round(tint[1]*v);b=Math.round(tint[2]*v);\n      }else{\n        const base=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];\n        r=Math.round(clamp((l+signedSat*(pixels[k]-base))*1.12));\n        g=Math.round(clamp((l+signedSat*(pixels[k+1]-base))*1.12));\n        b=Math.round(clamp((l+signedSat*(pixels[k+2]-base))*1.12));\n      }\n      if(mode===5){\n        const X=(x+.5)/cols-.5,Y=(y+.5)/rows-.5;\n        let u=map==='tone'?l/255:map==='radial'?Math.hypot(X,Y)*1.414:.5+(X*cx+Y*cy)/gradDen;\n        if(flow)u=.5-.5*Math.cos(Math.PI*(u+t*flow*.6));\n        const j=u\u003cmid?0:1,q=j?(u-mid)/(1-mid):u/mid;\n        const a=colors[j],z=colors[j+1],m=mix*v/255;\n        r=r*(1-mix)+m*(a[0]*(1-q)+z[0]*q);\n        g=g*(1-mix)+m*(a[1]*(1-q)+z[1]*q);\n        b=b*(1-mix)+m*(a[2]*(1-q)+z[2]*q);\n      }\n      r+=warm;b-=warm;\n      if(split){ctx.fillStyle='rgba(255,45,95,.5)';ctx.fillText(c,(x+.5+offset-split)*dx,(y+.5)*dy,dx);ctx.fillStyle='rgba(42,220,255,.5)';ctx.fillText(c,(x+.5+offset+split)*dx,(y+.5)*dy,dx);lastInk=null}\n      if(useGPU){glyphGPU.glyph(c,(x+.5+offset)*dx,(y+.5)*dy,r,g,b);continue}\n      const ink='#'+renderHex[Math.round(clamp(r))]+renderHex[Math.round(clamp(g))]+renderHex[Math.round(clamp(b))];\n      if(ink!==lastInk){ctx.fillStyle=ink;lastInk=ink}\n      ctx.fillText(c,(x+.5+offset)*dx,(y+.5)*dy,dx);\n    }\n    lines.push(line);\n  }\n  if(useGPU){glyphGPU.finish(ctx);activeEngine='webgl2'}\n  const perfGlyph=perfFrames?performance.now():0;\n  ctx.save();\n  if(val('bloom')){\n    resizeLayer(glow,Math.max(1,Math.round(W/9)),Math.max(1,Math.round(H/9)));\n    glow.clearRect(0,0,glow.canvas.width,glow.canvas.height);\n    glow.drawImage(view,0,0,glow.canvas.width,glow.canvas.height);\n    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,val('bloom')/100);\n    ctx.drawImage(glow.canvas,0,0,W,H);\n  }\n  ctx.restore();\n  if(val('crt')){\n    ctx.fillStyle='rgba(0,0,0,'+val('crt')/115+')';\n    for(let y=0;y\u003cH;y+=4)ctx.fillRect(0,y,W,1);\n  }\n  if(val('vig')){\n    ctx.save();ctx.scale(W,H);const shade=ctx.createRadialGradient(.5,.5,.16,.5,.5,.7);\n    shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(0,0,0,'+val('vig')/100+')');ctx.fillStyle=shade;ctx.fillRect(0,0,1,1);ctx.restore();\n  }\n  const [a0,b0]=bounds(),outT=elapsed((t-a0)/(b0-a0)),fi=number('fadeIn'),fo=number('fadeOut');\n  const opacity=1-Math.max(0,Math.min(1,fi?outT/fi:1,fo?(timing[200]-outT)/fo:1));\n  if(opacity){ctx.fillStyle='rgba(0,0,0,'+opacity+')';ctx.fillRect(0,0,W,H)}\n  $('strip').lastElementChild.style.left=100*Math.min(1,t/(duration()||30))+'%';\n  $('info').textContent=(english&&source===demo.canvas&&!orbit?'Orbital knot':nameTag)+'  ·  '+W+' × '+H+' px  ·  '+cols+' × '+rows+(english?' characters':' znaków');\n  timeline();\n  if(perfFrames){\n    const end=performance.now();\n    perfFrames.push({sample:perfSample-perfStart,lum:perfLum-perfSample,glyph:perfGlyph-perfLum,post:end-perfGlyph,total:end-perfStart,grid:cols+' × '+rows});\n    if(perfFrames.length>240)perfFrames.shift();\n    perfCount++;\n  }\n}\n\nself.onmessage=async e=>{\n const m=e.data;\n if(m.type!=='render'&&m.type!=='export')return;\n const start=performance.now();spec=m.snapshot;source=m.bitmap;\n ({t,comparing,colors,nameTag,english}=spec);timing[200]=spec.clipTime;mock.textContent='';\n activeEngine='worker';\n try{\n  if(Number(spec.comparing?spec.fields.soft.defaultValue:spec.fields.soft.value)>0&&!('filter' in sample))throw Error('Worker canvas blur unavailable');\n  try{render()}catch(error){\n   if(spec.engine!=='gpu')throw error;\n   spec.engine='worker';activeEngine='worker';gpuUnavailable=true;render();\n  }\n  if(m.type==='export'){\n    const blob=m.kind==='txt'?new Blob([lines.join('\\n')],{type:'text/plain;charset=utf-8'}):await view.convertToBlob({type:'image/png'});\n    self.postMessage({ticket:m.ticket,blob});return;\n  }\n  const bitmap=view.transferToImageBitmap();\n  self.postMessage({ticket:m.ticket,epoch:spec.epoch,revision:spec.revision,width:view.width,height:view.height,lines,info:mock.textContent,bitmap,engine:activeEngine,ms:performance.now()-start,sent:m.sent},[bitmap]);\n }catch(e){self.postMessage({ticket:m.ticket,error:String(e)})}\n finally{source.close();source=null}\n};\n";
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
let last=0;
function tick(now){
  if(dirty||now-last>=1000/(recorder?val('fps'):30)-1){
    const [a,b]=bounds(),rate=speed((pos()-a)/(b-a));
    if(video()){t=source.currentTime;if(Math.abs(source.playbackRate-rate)>.003)source.playbackRate=rate}
    else if(playing&&!scrubbing){
      if(recorder){
        const seconds=recordOffset+Math.max(0,performance.now()-recordEpoch)/1000;
        let lo=0,hi=200;while(hi-lo>1){const mid=(lo+hi)>>1;if(timing[mid]<=seconds)lo=mid;else hi=mid}
        t=seconds>=timing[200]?b:a+(b-a)*(lo+(seconds-timing[lo])/(timing[hi]-timing[lo]))/200;
      }else t+=Math.min(.15,(now-last)/1000)*rate;
    }
    if(playing&&!scrubbing&&t>=b){t=b;finishClip();if(video()&&!playing&&source.currentTime>b)source.currentTime=b}
    syncSound();
    if(playing&&!video()&&source!==demo.canvas)timeline();if(dirty||recorder||playing&&(video()||source===demo.canvas||val('glitch')||val('wave')||val('grain')||val('flow')||val('fadeIn')||val('fadeOut')))renderPreview();
    dirty=false;last=now;
  }
  requestAnimationFrame(tick);
}
timeline();update(); requestAnimationFrame(tick);

const motionOK=matchMedia('(prefers-reduced-motion: no-preference)');
for(const control of document.querySelectorAll('button,select')){
  function shine(e){
    if(!motionOK.matches||control.disabled)return;
    const r=control.getBoundingClientRect();
    control.style.setProperty('--x',(e.clientX-r.left)+'px');
    control.style.setProperty('--y',(e.clientY-r.top)+'px');
  }
  function clearShine(){
    control.style.removeProperty('--x');control.style.removeProperty('--y');
  }
  control.addEventListener('pointermove',shine);
  control.addEventListener('pointerdown',shine);
  control.addEventListener('pointerleave',clearShine);
  control.addEventListener('pointercancel',clearShine);
}
const dict={
'＋ Otwórz plik':'＋ Open file','✦ Tło':'✦ Background','Galaktyka':'Galaxy','Zmień demo':'Switch demo','Pauza':'Pause','Odtwórz':'Play','⛶ Pełny ekran':'⛶ Full screen','Obraz ASCII':'ASCII image','Resetuj':'Reset','Kolor':'Color','Oryginalny':'Original','Fosfor':'Phosphor','Bursztyn':'Amber','Czcionka':'Font','Czcionka z pliku':'Custom font','Znaki':'Characters','Rozmiar':'Size','TONY I EFEKTY':'TONE & EFFECTS','Podkreśl kontury':'Edges','Odbicie':'Mirror','Negatyw':'Negative','Kolumny':'Columns','Jasność':'Brightness','Kontrast':'Contrast','Poświata':'Bloom','Linie CRT':'CRT lines','Nasycenie':'Saturation','Winieta':'Vignette','Fala':'Wave','Ziarno':'Grain','Znaki RGB':'RGB ink','Tło obrazu':'Canvas','Wybierz plik':'Choose file','Wróć do studia':'Back to studio','Techniczne':'Technical','Bezszeryfowe':'Sans serif','Szeryfowe':'Serif','Brak obsługi':'Unavailable','Format i kodek nagrania':'Recording format and codec','Format pliku i kodek wideo':'File format and video codec','Pozycja na osi czasu':'Timeline position','Animowane tło ASCII':'Animated ASCII background','Nagraj':'Record','Zakończ':'Stop',
'Opcjonalnie wybierz plik TTF, OTF, WOFF lub WOFF2. Czcionka działa tylko w tej karcie do odświeżenia strony.':'Choose a TTF, OTF, WOFF or WOFF2 file. The font stays in this tab until you reload it.',
'Przeciągnij zdjęcie lub film do okna. Pliki pozostają na komputerze.':'Drop a photo or video here. Files stay on your device.',
'Nie udało się odczytać czcionki.':'Could not read the font.',
'Dźwięk możesz dodać w ustawieniach zaawansowanych.':'You can add audio in Advanced settings.',
'Błąd odczytu. Spróbuj PNG, JPG, WebM lub MP4 z obsługiwanym kodekiem.':'Cannot open file. Try PNG, JPG, WebM or MP4 with a supported codec.',
'Pełny ekran niedostępny.':'Full screen is unavailable.','Brak danych do zapisania.':'No data to save.',
'Ta przeglądarka nie obsługuje nagrywania obrazu.':'Video recording is unavailable in this browser.',
'Nagranie zakończone. Plik ':'Recording complete. File ','Nagrywanie bez dźwięku · ':'Silent recording · ','. Pozostaw kartę widoczną. Kliknij „Zakończ”, aby pobrać film.':'. Keep this tab visible. Click Stop to download.',
'Nie udało się nagrać w ':'Could not record in ','. Wybierz inny kodek lub mniejszą rozdzielczość.':'. Try another codec or a lower resolution.'
};
function translate(s){
 if(!english)return s;
 if(dict[s])return dict[s];
 for(const [a,b] of Object.entries(dict))if(a.length>17)s=s.replace(a,b);
 return s;
}
const fixed=[];
for(const root of document.querySelectorAll('header,main,#return')){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
  const n=walk.currentNode,txt=n.nodeValue.trim();
  if(dict[txt]&&!['msg','play','rec'].includes(n.parentElement.id))fixed.push([n,n.nodeValue,txt]);
 }
}
const attrs=[];
for(const el of document.querySelectorAll('[aria-label],[title],optgroup')){
 for(const a of ['aria-label','title','label'])if(dict[el.getAttribute(a)])attrs.push([el,a,el.getAttribute(a)]);
}
function locale(en){
 english=en;proLocale();document.documentElement.lang=en?'en':'pl';
 for(const [n,v,key] of fixed)n.nodeValue=v.replace(key,translate(key));
 for(const [el,a,v] of attrs)el.setAttribute(a,translate(v));
 $('language').textContent=$('guideLang').textContent=en?'PL':'EN';
 $('language').title=$('guideLang').title=en?'Polski':'English';
 $('guidePL').hidden=en;$('guideEN').hidden=!en;
 $('guideBack').textContent=en?'← Back to studio':'← Wróć do studia';
 $('play').textContent=translate(playing?'Pauza':'Odtwórz');
 $('rec').textContent=translate(recorder?'Zakończ':'Nagraj');
 $('msg').textContent=translate(lastMessage);
 $('galaxy-toggle').title=en?(galaxyOn?'Hide background':'Show background'):(galaxyOn?'Wyłącz tło ASCII':'Włącz tło ASCII');
 timeline();update();
 try{localStorage.setItem('ascii-lang',en?'en':'pl')}catch{}
}
$('language').onclick=$('guideLang').onclick=()=>locale(!english);
const channels=['red','green','blue'];
function rgbValues(){return $('ink').value.slice(1).match(/../g).map(s=>parseInt(s,16))}
function setInk(v,choose=true){
 $('ink').value=v;const rgb=rgbValues();
 channels.forEach((id,i)=>$(id).value=rgb[i]);
 if(choose)$('mode').selectedIndex=4;
 update();
}
$('ink').oninput=e=>setInk(e.target.value);
for(const id of channels){
 $(id).oninput=()=>{if($(id).value==='')return;
  $(id).value=Math.round(clamp(val(id)));
  $('ink').value='#'+channels.map(k=>Math.round(clamp(val(k))).toString(16).padStart(2,'0')).join('');
  $('mode').selectedIndex=4;update();
 };
 $(id).onchange=()=>setInk($('ink').value);
}
for(const hex of ['#75edff','#b49aff','#ff79b2','#ffad61','#ffea89','#75ffc4','#ffffff','#17204a']){
 const b=document.createElement('button');b.title=hex;b.setAttribute('aria-label',hex);b.style.background=hex;b.onclick=()=>setInk(hex);$('swatches').append(b);
}
$('faqBtn').onclick=()=>location.hash='faq';
$('guideBack').onclick=()=>location.hash='studio';
$('showSky').onclick=()=>location.hash='galaxy';
$('return').onclick=()=>location.hash='studio';
let savedPlaying=false,savedSky=true,subpage=false;
function route(){
 const faq=location.hash==='#faq',wall=location.hash==='#galaxy';
 if((faq||wall)&&!subpage){savedPlaying=playing;savedSky=galaxyOn;if(!recorder)play(false)}
 document.body.classList.toggle('faq',faq);document.body.classList.toggle('wall',wall);
 if(wall){galaxyOn=true;applyGalaxy()}
 if(!faq&&!wall&&subpage){galaxyOn=savedSky;applyGalaxy();if(savedPlaying&&!recorder)play(true)}
 subpage=faq||wall;window.scrollTo(0,0);paintGalaxy();
 document.title=faq?'ASCII Studio · FAQ':wall?'ASCII Studio · Milky Way':'ASCII Studio';
}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(e.key==='Escape'&&subpage)location.hash='studio'});
let initialEN=false;try{initialEN=localStorage.getItem('ascii-lang')==='en'}catch{}
initPro();setInk('#75edff',false);locale(initialEN);route();

/*
 * Versioned local boundary for future Copilot integration.
 * The editor's controls remain the authoritative source of settings.
 * No network, model calls, asset paths, execution of code or automatic export.
 */
const studioSettings = (() => {
  const VERSION = 1;
  const modeNames = ['original','mono','phosphor','amber','rgb','gradient'];
  const catalog = Object.create(null);
  const numberFields = [
    ...controls.map(([id])=>id),
    'expo','temp','dark','lights','black','white','sharp','poster','soft','split','zoom','turn','panX','panY',
    'degrees','middle','flow','strength',
    'startAt','endAt','v0','v1','v2','fadeIn','fadeOut','volume','offsetAudio','audioIn','audioOut','mbps'
  ];
  for (const id of numberFields) catalog[id] = { type:'number' };
  for (const id of ['edges','invert','mirror','loopClip']) catalog[id] = { type:'boolean' };
  for (const id of ['ink','paper','color0','color1','color2']) catalog[id] = { type:'color' };
  for (const id of ['mapping','scheme','ramp','font','codec']) catalog[id] = { type:'select' };
  for (const id of ['size','fps']) catalog[id] = { type:'numeric-select' };
  catalog.mode = { type:'mode' };
  catalog.chars = { type:'characters' };
  catalog.trimEnabled = { type:'boolean', virtual:true };
  catalog.speedPoints = { type:'points', virtual:true };
  const keys = Object.keys(catalog);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const clone = o => JSON.parse(JSON.stringify(o));
  const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b);
  function plain(o) {
    return o!==null && typeof o==='object' &&
      (Object.getPrototypeOf(o)===Object.prototype || Object.getPrototypeOf(o)===null);
  }
  function ensure(condition, message) {
    if (!condition) throw new Error(message);
  }
  function assertIdle() {
    ensure(!recorder&&!preparing, 'Editor is recording or preparing an export.');
    ensure(!scrubbing&&dragID===null, 'Finish moving the timeline or speed point first.');
  }
  function schema() {
    const fields = {};
    for (const id of keys) {
      const field = catalog[id];
      let spec = {type:field.type};
      if (field.type==='number') {
        spec.min = Number($(id).min); spec.max = Number($(id).max);
        if ($(id).type==='range') spec.integer = true;
      } else if (['select','numeric-select'].includes(field.type)) {
        const opts = Array.from($(id).options, o=>o.value);
        spec.values = field.type==='numeric-select'?opts.map(Number):opts;
        if (id==='font') spec.labels = Array.from($(id).options, o=>({value:o.value,label:o.text}));
      } else if (field.type==='mode') spec.values = [...modeNames];
      else if (field.type==='characters') spec.maxLength=64;
      else if (field.type==='points') spec = {...spec,minCount:2,maxCount:128,x:[0,1],y:[.25,4],ordered:true,fixedEndpoints:true,emptyForNonManual:true};
      fields[id]=spec;
    }
    return {version:VERSION,fields};
  }
  function settings() {
    const result={};
    for (const id of keys) {
      const kind=catalog[id].type;
      if (id==='trimEnabled') result[id]=cut;
      else if (id==='speedPoints') result[id]=points.map(p=>({x:p.x,y:p.y}));
      else if (kind==='number') result[id]=$(id).type==='number'?number(id):val(id);
      else if (kind==='numeric-select') result[id]=val(id);
      else if (kind==='mode') result[id]=modeNames[$('mode').selectedIndex];
      else if (kind==='boolean') result[id]=$(id).checked;
      else result[id]=$(id).value;
    }
    return result;
  }
  function context() {
    return {
      sourceRevision, sourceKind:source===demo.canvas?'demo':video()?'video':'image',
      duration:duration(), width:source.videoWidth||source.naturalWidth||source.width||0,
      height:source.videoHeight||source.naturalHeight||source.height||0,
      position:pos(), audioLoaded:audioReady, audioDuration:audioReady&&Number.isFinite(soundtrack.duration)?soundtrack.duration:0,
      recording:!!recorder||preparing, language:english?'en':'pl'
    };
  }
  function snapshot() {return {version:VERSION, context:context(),settings:settings()};}
  function validateValue(id,value,spec) {
    switch(spec.type) {
      case 'number':
        ensure(typeof value==='number'&&Number.isFinite(value)&&value>=spec.min&&value<=spec.max&&(!spec.integer||Number.isInteger(value)), id+' is outside its numeric range.');break;
      case 'boolean': ensure(typeof value==='boolean',id+' must be boolean.');break;
      case 'color': ensure(typeof value==='string'&&/^#[a-fA-F0-9]{6}$/.test(value),id+' must be #RRGGBB.');return value.toLowerCase();
      case 'select': case 'numeric-select': case 'mode': ensure(spec.values.includes(value),id+' is not an available option.');break;
      case 'characters': ensure(typeof value==='string'&&value.length<=64,id+' must contain at most 64 characters.');break;
      case 'points':
        ensure(Array.isArray(value)&&value.length<=128&&(value.length===0||value.length>=2),'Invalid speed point count.');
        for(let i=0;i<value.length;i++){
          const p=value[i];
          ensure(plain(p)&&Object.keys(p).length===2&&own(p,'x')&&own(p,'y'),'Invalid speed point.');
          ensure(typeof p.x==='number'&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&typeof p.y==='number'&&Number.isFinite(p.y)&&p.y>=.25&&p.y<=4,'Speed point is outside its range.');
          ensure(i===0?p.x===0:i===value.length-1?p.x===1&&p.x>value[i-1].x:p.x>value[i-1].x,'Speed points must be strictly ordered with fixed endpoints.');
        }
        return clone(value);
      default: throw new Error('Unsupported field.');
    }
    return value;
  }
  function validatePatch(patch,before) {
    ensure(plain(patch), 'Settings patch must be a plain object.');
    const specs=schema().fields, next=clone(before);
    for(const id of Object.keys(patch)) {
      ensure(own(catalog,id),'Unknown setting: '+id);
      const desc=Object.getOwnPropertyDescriptor(patch,id);
      ensure(desc&&own(desc,'value'),'Settings cannot contain accessors.');
      next[id]=validateValue(id,desc.value,specs[id]);
    }
    if(own(patch,'scheme'))for(let i=0;i<3;i++)if(!own(patch,'color'+i))next['color'+i]=schemes[next.scheme][i];
    if(!own(patch,'mode')){
      if(['scheme','color0','color1','color2','mapping','degrees','middle','flow','strength'].some(k=>own(patch,k)))next.mode='gradient';
      else if(own(patch,'ink'))next.mode='rgb';
    }
    if ((own(patch,'startAt')||own(patch,'endAt'))&&!own(patch,'trimEnabled')) next.trimEnabled=true;
    if (own(patch,'speedPoints')&&!own(patch,'ramp')&&next.speedPoints.length) next.ramp='manual';
    if (next.ramp==='manual'&&!next.speedPoints.length) {
      const start=next.v0;
      next.speedPoints=[{x:0,y:start},{x:.5,y:before.ramp==='flat'?start:next.v1},{x:1,y:before.ramp==='flat'?start:next.v2}];
    }
    if (next.trimEnabled&&['startAt','endAt','trimEnabled'].some(id=>!equal(before[id],next[id]))) {
      const d=duration();
      ensure(d>0&&next.startAt>=0&&next.endAt<=d+.001&&next.endAt-next.startAt>=Math.min(d,.04)-.000001,'Trim must be inside the current clip.');
      next.endAt=Math.min(d,next.endAt);
    }
    return next;
  }
  const changes=(before,after)=>keys.filter(k=>!equal(before[k],after[k])).map(k=>({key:k,before:clone(before[k]),after:clone(after[k])}));
  const proposals=new Map();
  let nextId=0;
  function identity() {return {sourceRevision,source,url,soundURL,pending};}
  function sameIdentity(i) {return i.sourceRevision===sourceRevision&&i.source===source&&i.url===url&&i.soundURL===soundURL&&i.pending===pending;}
  function propose(patch) {
    assertIdle();
    const before=settings(), after=validatePatch(patch,before), diff=changes(before,after);
    const id='settings-'+(++nextId);
    proposals.set(id,{before,after,diff,identity:identity(),duration:duration()});
    // Limit local pending proposals without retaining any media.
    if(proposals.size>32)proposals.delete(proposals.keys().next().value);
    return clone({id,version:VERSION,before,after,changes:diff});
  }
  function writeState(target) {
    // Update controls directly in one transaction. Rebuild derived caches once.
    for(const id of keys) {
      const kind=catalog[id].type;
      if(catalog[id].virtual)continue;
      if(kind==='mode') $('mode').selectedIndex=modeNames.indexOf(target[id]);
      else if(kind==='boolean') $(id).checked=target[id];
      else $(id).value=String(target[id]);
    }
    syncBitratePreset();
    cut=target.trimEnabled;
    points=clone(target.speedPoints);activePoint=Math.min(activePoint,Math.max(0,points.length-1));
    setInk(target.ink,false);gradient(false);refreshFields();drawSpeed();timeline();update();
  }
  function apply(id) {
    assertIdle();
    const p=proposals.get(id);
    ensure(p,'Unknown or expired settings proposal.');
    ensure(sameIdentity(p.identity)&&Math.abs(duration()-p.duration)<.001,'Source changed. Create a new settings proposal.');
    ensure(equal(settings(),p.before),'Settings changed. Create a new settings proposal.');
    // Revalidate current dropdown options (fonts and codecs may have changed).
    const specs=schema().fields;for(const {key,after} of p.diff) validateValue(key,after,specs[key]);
    if(p.diff.length) {
      try {writeState(p.after);}
      catch(error) {writeState(p.before);throw error;}
      const [a,b]=bounds();
      if(cut&&(pos()<a||pos()>=b))jump(a);
    }
    proposals.delete(id);
    const actual=settings();
    return clone({id,version:VERSION,sourceRevision,before:p.before,after:actual,changes:changes(p.before,actual)});
  }
  function discard(id) {return proposals.delete(id);}
  // Future callers can use a prior transaction's before/after settings to propose restoration.
  // Source, audio import, actual seeking and exporting are outside the AI settings boundary.
  return Object.freeze({version:VERSION,schema,snapshot,propose,apply,discard});
})();
Object.defineProperty(window,'ASCIIStudioSettings',{value:studioSettings,writable:false,configurable:false});


// Stage 2 — offline assistant shell. A future model adapter will supply AI responses.
// This module is event-driven and does not participate in the editor render loop.
const copilotPanel = (() => {
 const shell=$('copilotShell'),panel=$('copilotPanel'),launch=$('copilotLaunch');
 const input=$('cpInput'),send=$('cpSend'),thread=$('cpThread'),messages=$('cpMessages');
 const chatTab=$('cpChatTab'),imageTab=$('cpImageTab');
 let open=false,selected='chat';
 const local=(pl,en)=>document.documentElement.lang==='en'?en:pl;
 const labels=()=>{
  launch.setAttribute('aria-label',local('Otwórz ASCII Copilot','Open ASCII Copilot'));
  const close=local('Zamknij Copilot','Close Copilot'),clear=local('Nowa rozmowa','New conversation');
  $('copilotClose').title=close;$('copilotClose').setAttribute('aria-label',close);
  $('copilotClear').title=clear;$('copilotClear').setAttribute('aria-label',clear);
  input.placeholder=local('Zapytaj o funkcje edytora...','Ask about the editor...');
  input.setAttribute('aria-label',local('Wiadomość','Message'));
  messages.setAttribute('aria-label',local('Rozmowa','Conversation'));
 };
 function setOpen(state,restoreFocus=true){
  if(state&&shell.hidden)return;
  open=state;
  if(state){
   shell.dataset.state='open';panel.inert=false;panel.setAttribute('aria-hidden','false');
   launch.setAttribute('aria-expanded','true');$('copilotClose').focus({preventScroll:true});
   launch.inert=true;launch.setAttribute('aria-hidden','true');
  }else{
   launch.inert=false;launch.removeAttribute('aria-hidden');
   launch.setAttribute('aria-expanded','false');
   if(restoreFocus&&!shell.hidden)launch.focus({preventScroll:true});
   else if(panel.contains(document.activeElement))document.activeElement.blur();
   panel.inert=true;panel.setAttribute('aria-hidden','true');shell.dataset.state='closed';
  }
 }
 function selectTab(mode,focus=false){
  selected=mode;
  chatTab.setAttribute('aria-selected',String(mode==='chat'));imageTab.setAttribute('aria-selected',String(mode==='image'));
  chatTab.tabIndex=mode==='chat'?0:-1;imageTab.tabIndex=mode==='image'?0:-1;
  $('cpChatView').hidden=mode!=='chat';$('cpImageView').hidden=mode!=='image';
  if(focus)(mode==='chat'?chatTab:imageTab).focus({preventScroll:true});
 }
 function resetChat(){
  thread.replaceChildren();$('cpWelcome').hidden=false;input.value='';send.disabled=true;
  selectTab('chat');messages.scrollTop=0;
 }
 function appendMessage(role,body,action){
  const item=document.createElement('div');item.className='cp-message';item.dataset.role=role;
  const label=document.createElement('small');label.textContent=role==='user'?local('TY','YOU'):local('POMOC LOKALNA','LOCAL HELP');
  const bubble=document.createElement('div');bubble.className='cp-bubble';bubble.textContent=body;
  item.append(label,bubble);
  if(action){
   const b=document.createElement('button');b.type='button';b.className='cp-inline-action';b.textContent=action.label;
   b.onclick=action.run;item.append(b);
  }
  thread.append(item);messages.scrollTop=messages.scrollHeight;
  // Do not preserve private conversation text outside this page.
  while(thread.children.length>60)thread.firstElementChild.remove();
 }
 function summary(){
  const {context:c,settings:s}=window.ASCIIStudioSettings.snapshot();
  const kind=local({demo:'Animacja demonstracyjna',video:'Film',image:'Zdjęcie'}[c.sourceKind],{demo:'Demo animation',video:'Video',image:'Image'}[c.sourceKind]);
  return [
   local('Aktualny stan edytora','Current editor status'),
   local('Źródło: ','Source: ')+kind+' · '+c.width+' × '+c.height+' px',
   local('Czas: ','Time: ')+c.position.toFixed(2)+' / '+c.duration.toFixed(2)+' s',
   local('Kolumny ASCII: ','ASCII columns: ')+s.cols,
   local('Kolor: ','Color: ')+s.mode+' · '+s.ink,
   'Bloom '+s.bloom+' · Glitch '+s.glitch,
   local('Eksport: ','Export: ')+(s.size)+' px · '+s.fps+' FPS · '+s.mbps+' Mb/s',
   local('Dźwięk: ','Audio: ')+(c.audioLoaded?local('wczytany','loaded'):local('brak','none'))
  ].join('\n');
 }
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
 const skip=new Set(['jak','co','to','czy','ten','tej','dla','jest','zrobic','ustawic','chce','prosze','mam','moge','sie','w','na','i','z','do','od','the','how','what','can','you','this','make','does','and','with','for','from','use','is','please','my','i','a','an','to','in','on','of']);
 function findGuide(query){
  const tokens=normalize(query).match(/[a-z0-9]+/g)||[];
  const words=tokens.filter(w=>w.length>=3&&!skip.has(w));
  if(!words.length)return null;
  let best=null,score=0;
  const guide=$(document.documentElement.lang==='en'?'guideEN':'guidePL');
  for(const entry of guide.querySelectorAll('details')){
    const title=entry.querySelector('summary')?.textContent.trim()||'';
    const body=entry.querySelector('p')?.textContent.trim()||'';
    const q=normalize(title),a=normalize(body);
    const rank=words.reduce((v,w)=>{
      const key=w.length>5?w.slice(0,w.length-2):w;
      return v+(q.includes(w)?5:q.includes(key)?3:0)+(a.includes(w)?1:0);
    },0);
    if(rank>score){best={title,body};score=rank}
  }
  return score>=3?best:null;
 }
 function answer(query,key){
  const q=normalize(query);
  if(key==='context'||/^(stan edytora|aktualne ustawienia|editor status|current settings|status)([?\.! ]*)$/.test(q))return {text:summary()};
  const entry=findGuide(key==='speed'?local('speed ramp','speed ramp'):key==='gradient'?local('gradient','gradient'):query);
  if(entry)return {text:entry.title+'\n\n'+entry.body,action:{label:local('Otwórz cały poradnik ↗','Open full guide ↗'),run:()=>{setOpen(false,false);location.hash='faq'}}};
  return {text:local(
   'Nie znalazłem pasującej odpowiedzi w lokalnym poradniku. Model AI nie jest jeszcze połączony, dlatego nie mogę samodzielnie zinterpretować tego polecenia ani wygenerować obrazu. Spróbuj zapytać o gradient, eksport, speed ramp lub stan edytora.',
   'I could not find a matching answer in the local guide. The AI model is not connected, so I cannot independently interpret this command or generate an image. Ask about gradients, export, speed ramps or editor status.'
  )};
 }
 function submit(query,key){
  query=query.trim();if(!query)return;
  $('cpWelcome').hidden=true;appendMessage('user',query);
  const a=answer(query,key);appendMessage('assistant',a.text,a.action);
  input.value='';send.disabled=true;messages.scrollTop=messages.scrollHeight;
 }
 launch.addEventListener('click',()=>setOpen(true));
 $('copilotClose').addEventListener('click',()=>setOpen(false));
 $('copilotClear').addEventListener('click',resetChat);
 chatTab.addEventListener('click',()=>selectTab('chat'));
 imageTab.addEventListener('click',()=>selectTab('image'));
 for(const tab of [chatTab,imageTab])tab.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();selectTab(e.key==='Home'?'chat':e.key==='End'?'image':selected==='chat'?'image':'chat',true);
   }
 });
 $('cpForm').addEventListener('submit',e=>{e.preventDefault();submit(input.value)});
 input.addEventListener('input',()=>send.disabled=!input.value.trim());
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(input.value)}
 });
 for(const b of shell.querySelectorAll('[data-query]'))b.addEventListener('click',()=>{
  const text=b.dataset.query==='context'?local('Stan edytora','Editor status'):b.dataset.query==='speed'?local('Jak zrobić Speed Ramp?','How to speed ramp?'):local('Jak zrobić gradient?','How to create a gradient?');
  submit(text,b.dataset.query);
 });
 $('cpImport').addEventListener('click',()=>$('cpImageFile').click());
 $('cpImageFile').addEventListener('change',()=>{
   const f=$('cpImageFile').files[0];$('cpImageFile').value='';
   if(f&&f.type.startsWith('image/')&&!recorder&&!preparing){load(f);setOpen(false)}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false)}});
 function syncVisibility(){
  const hidden=!!document.fullscreenElement||document.body.classList.contains('viewport-fullscreen')||document.body.classList.contains('wall')||document.body.classList.contains('faq')||$('rec').getAttribute('aria-pressed')==='true';
  if(hidden&&open)setOpen(false,false);shell.hidden=hidden;
 }
 new MutationObserver(syncVisibility).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(syncVisibility).observe($('rec'),{attributes:true,attributeFilter:['aria-pressed']});
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('fullscreenchange',syncVisibility);
 selectTab('chat');labels();syncVisibility();
 return Object.freeze({isOpen:()=>open});
})();

