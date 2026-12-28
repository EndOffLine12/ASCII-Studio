const clamp=n=>Math.max(0,Math.min(255,n));
// Reuse working storage; keep the exact grid and Canvas2D output.
let renderLum=new Uint8ClampedArray(0), renderSharp=new Uint8ClampedArray(0);
const renderHex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
// Keep word positions stable across video frames. Brightness only controls visibility and ink.
const wordSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
let cachedWordLayout;
function wordLayout(text,cols,rows){
  if(!text)return null;
  if(cachedWordLayout?.text===text&&cachedWordLayout.cols===cols&&cachedWordLayout.rows.length===rows)return cachedWordLayout;
  const words=text.split(/\s+/u).map(word=>wordSegmenter?
    Array.from(wordSegmenter.segment(word),part=>part.segment):Array.from(word));
  const grid=[];
  let wordIndex=0, wordOffset=0;
  for(let y=0;y<rows;y++){
    const placements=[];
    let x=0;
    while(x<cols){
      const word=words[wordIndex], length=Math.min(cols,word.length-wordOffset);
      if(x+length>cols)break;
      placements.push({x,glyphs:word.slice(wordOffset,wordOffset+length)});
      x+=length+1;
      wordOffset+=length;
      if(wordOffset===word.length){wordOffset=0;wordIndex=(wordIndex+1)%words.length}
    }
    grid.push(placements);
  }
  cachedWordLayout={text,cols,rows:grid,glyphs:[...new Set(words.flat())]};
  return cachedWordLayout;
}
function visibleWordRow(placements,lum,cols,y){
  const cells=new Array(cols).fill(' ');
  for(const {x,glyphs} of placements){
    let light=0;
    for(let i=0;i<glyphs.length;i++)light+=lum[y*cols+x+i];
    if(light>=24*glyphs.length)for(let i=0;i<glyphs.length;i++)cells[x+i]=glyphs[i];
  }
  return cells;
}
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
  if(video()&&source.readyState<2)return;
  const [start,end]=bounds();
  return renderFrame(source,t,ctx,elapsed((t-start)/(end-start)),true);
}
function renderFrame(frame,frameTime,ctx,outT,preview=false){
  const view=ctx.canvas;
  const timings=preview&&perfFrames;
  const perfStart=timings?performance.now():0;
  if(frame===demo.canvas)orbit?planet(frameTime):knot(frameTime);
  const w=frame.videoWidth||frame.naturalWidth||frame.width, h=frame.videoHeight||frame.naturalHeight||frame.height;
  if(!w||!h)return false;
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
  sample.drawImage(frame,-w/2,-h/2,w,h);sample.restore();
  const pixels=sample.getImageData(0,0,cols,rows).data;
  const perfSample=timings?performance.now():0;
  const exposure=2**(fx('expo')/100),warm=fx('temp')*.64,low=fx('dark'),high=fx('lights'),black=fx('black'),width=fx('white')-black,steps=fx('poster'),sharp=fx('sharp')/100,split=fx('split')*.018;
  if(renderLum.length!==cols*rows)renderLum=new Uint8ClampedArray(cols*rows);
  const lum=renderLum;
  const inverse=$('invert').checked,power=100/val('gamma'),sat=val('sat')/100,wave=val('wave')*.095,grain=val('grain')*.85;const contrast=val('contrast')/100, gain=val('gain');
  const noisePhase=Math.floor(frameTime*12)*13.7;
  for(let i=0;i<lum.length;i++){
    const k=4*i, gray=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
    const noise=grain?grain*Math.sin(127.1*i+noisePhase)*Math.sin(i*3.23+1):0;
    const z=gray/255;
    let light=clamp(((gray-128)*contrast+128+gain+noise+low*(1-z)**2+high*z*z)*exposure*255/width-black*255/width);
    if(steps>1)light=255*Math.round(light*(steps-1)/255)/(steps-1);
    lum[i]=255*Math.pow((inverse?255-light:light)/255,power);
  }
  if(sharp){if(renderSharp.length!==lum.length)renderSharp=new Uint8ClampedArray(lum.length);renderSharp.set(lum);const copy=renderSharp;for(let i=cols;i<lum.length-cols;i++)if(i%cols&&i%cols!==cols-1)lum[i]+=sharp*(4*copy[i]-copy[i-1]-copy[i+1]-copy[i-cols]-copy[i+cols])}
  const perfLum=timings?performance.now():0;
  const angle=val('degrees')*Math.PI/180,cx=Math.cos(angle),cy=Math.sin(angle),mid=val('middle')/100,map=$('mapping').value,mix=val('strength')/100,flow=val('flow')/100;
  const words=wordLayout(String($('contextWords').value||'').trim(),cols,rows);
  const ramp=words?.glyphs||Array.from($('chars').value||' .:-=+*#@');
  const mode=$('mode').selectedIndex, glitch=val('glitch')/100;
  const edges=!words&&$('edges').checked, tint=[null,[1,1,1],[.43,1,.54],[1,.65,.25],rgbValues().map(a=>a/255)][mode];
  const intro=$('animationIn').value, outro=$('animationOut').value;
  const clipLength=timing[200], remaining=clipLength-outT;
  const fi=number('fadeIn'),fo=number('fadeOut');
  const growTime=intro==='bloom'?fi||1.5:0;
  const scatterTime=outro==='scatter'?fo||1.5:0;
  const compression=Math.max(1,(growTime+scatterTime)/clipLength);
  const growth=growTime?Math.max(0,Math.min(1,outT*compression/growTime)):1;
  const scatter=scatterTime?1-Math.max(0,Math.min(1,remaining*compression/scatterTime)):0;
  const reveal=growth*growth*(3-2*growth);
  const revealRadius=Math.hypot(.85/cols,.85/rows)+.84*reveal;
  const revealFeather=.018+.10*reveal;
  const seedLight=65*(1-growth)**3;
  ctx.fillStyle=$('paper').value; ctx.fillRect(0,0,W,H);
  if(growth<1){
    const zoom=.88+.12*reveal;
    ctx.save();ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);
  }
  ctx.font='bold '+dy+'px '+family();
  ctx.textAlign='center'; ctx.textBaseline='middle'; if(preview)lines=[];
  const signedSat=inverse?-sat:sat;
  const gradDen=Math.abs(cx)+Math.abs(cy);
  const glitchPhase=Math.floor(frameTime*13)*51;
  let lastInk=null;
  for(let y=0;y<rows;y++){
    let line='';
    const wordCells=words?visibleWordRow(words.rows[y],lum,cols,y):null;
    const offset=wave*Math.sin(y*.28+frameTime*3)+(Math.sin(93*y+glitchPhase)>.99-glitch*.21?Math.round(glitch*9*Math.sin(y+19*frameTime)):0);
    for(let x=0;x<cols;x++){
      const i=y*cols+x, k=i*4, l=lum[i];
      let c=wordCells?wordCells[x]:ramp[Math.round(l/255*(ramp.length-1))];
      if(edges&&x>0&&x<cols-1&&y>0&&y<rows-1){
        const gx=lum[i+1]-lum[i-1], gy=(lum[i+cols]-lum[i-cols])/1.85;
        if(gx*gx+gy*gy>7200&&l>45)c=Math.abs(gx)>2*Math.abs(gy)?'|':Math.abs(gy)>2*Math.abs(gx)?'-':gx*gy>0?'/':'\\';
      }
      line+=c; if(c===' ')continue;
      let glyphColumn=x+.5+offset, glyphRow=y+.5;
      if(growth<1){
        const distance=Math.hypot((x+.5)/cols-.5,(y+.5)/rows-.5);
        const visibility=Math.min(1,(revealRadius-distance)/revealFeather);
        if(visibility<=0)continue;
        ctx.globalAlpha=visibility*visibility*(3-2*visibility);
      }
      if(scatter){
        // The break travels right to left while released glyphs drift up and right.
        const noise=Math.imul((i+1)^((i+1)>>>8),0x45d9f3b);
        const seed=(noise>>>16)/65536, lift=(noise&65535)/65536;
        const release=.58*(1-(x+.5)/cols)+.12*seed;
        const drift=Math.min(1,Math.max(0,(scatter-release)/.30));
        if(drift>=1)continue;
        glyphColumn+=drift*cols*(.06+seed*.17);
        glyphRow-=drift*rows*(.04+lift*.19);
        ctx.globalAlpha=1-drift*drift;
      }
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
        if(flow)u=.5-.5*Math.cos(Math.PI*(u+frameTime*flow*.6));
        const j=u<mid?0:1,q=j?(u-mid)/(1-mid):u/mid;
        const a=colors[j],z=colors[j+1],m=mix*v/255;
        r=r*(1-mix)+m*(a[0]*(1-q)+z[0]*q);
        g=g*(1-mix)+m*(a[1]*(1-q)+z[1]*q);
        b=b*(1-mix)+m*(a[2]*(1-q)+z[2]*q);
      }
      r+=warm+seedLight;g+=seedLight;b+=seedLight-warm;
      if(split){ctx.fillStyle='rgba(255,45,95,.5)';ctx.fillText(c,(glyphColumn-split)*dx,glyphRow*dy,dx);ctx.fillStyle='rgba(42,220,255,.5)';ctx.fillText(c,(glyphColumn+split)*dx,glyphRow*dy,dx);lastInk=null}
      const ink='#'+renderHex[Math.round(clamp(r))]+renderHex[Math.round(clamp(g))]+renderHex[Math.round(clamp(b))];
      if(ink!==lastInk){ctx.fillStyle=ink;lastInk=ink}
      ctx.fillText(c,glyphColumn*dx,glyphRow*dy,dx);
    }
    if(preview)lines.push(line);
  }
  if(growth<1)ctx.restore();
  else if(scatter)ctx.globalAlpha=1;
  const perfGlyph=timings?performance.now():0;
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
  const opacity=1-Math.max(0,Math.min(1,fi&&(!intro||intro==='fade')?outT/fi:1,fo&&(!outro||outro==='fade')?remaining/fo:1));
  if(opacity){ctx.fillStyle='rgba(0,0,0,'+opacity+')';ctx.fillRect(0,0,W,H)}
  if(!preview)return true;
  $('strip').lastElementChild.style.left=100*Math.min(1,frameTime/(duration()||30))+'%';
  $('info').textContent=(english&&source===demo.canvas&&!orbit?'Orbital knot':nameTag)+'  ·  '+W+' × '+H+' px  ·  '+cols+' × '+rows+(english?' characters':' znaków');
  timeline();
  if(timings){
    const end=performance.now();
    perfFrames.push({sample:perfSample-perfStart,lum:perfLum-perfSample,glyph:perfGlyph-perfLum,post:end-perfGlyph,total:end-perfStart,grid:cols+' × '+rows});
    if(perfFrames.length>240)perfFrames.shift();
    perfCount++;
  }
}
