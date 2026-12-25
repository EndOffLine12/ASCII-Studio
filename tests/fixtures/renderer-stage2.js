const clamp=n=>Math.max(0,Math.min(255,n));
function render(){
  if(source===demo.canvas)orbit?planet():knot();
  const w=source.videoWidth||source.naturalWidth||source.width, h=source.videoHeight||source.naturalHeight||source.height;
  if(!w||!h||video()&&source.readyState<2)return;
  const scale=val('size')/Math.max(w,h);
  const W=2*Math.max(1,Math.round(w*scale/2)), H=2*Math.max(1,Math.round(h*scale/2));
  if(view.width!==W||view.height!==H){view.width=W;view.height=H;}
  const cols=Math.max(1,Math.min(val('cols'),Math.floor(W/3),Math.round(600*W/H)));
  const rows=Math.max(1,Math.round(H*cols/(W*1.85)));
  const dx=W/cols, dy=H/rows;
  sample.canvas.width=cols; sample.canvas.height=rows;
  sample.fillStyle='black'; sample.fillRect(0,0,cols,rows);
  sample.imageSmoothingQuality='high'; sample.save();if($('mirror').checked){sample.translate(cols,0);sample.scale(-1,1)}const fx=id=>comparing?+$(id).defaultValue:val(id);
  const zoom=fx('zoom')/100;
  sample.translate(cols*(.5+fx('panX')/200),rows*(.5+fx('panY')/200));
  sample.scale(cols/w,rows/h);sample.rotate(fx('turn')*Math.PI/180);sample.scale(zoom,zoom);
  if(fx('soft'))sample.filter='blur('+(fx('soft')*.038)+'px)';
  sample.drawImage(source,-w/2,-h/2,w,h);sample.restore();
  const pixels=sample.getImageData(0,0,cols,rows).data;
  const exposure=2**(fx('expo')/100),warm=fx('temp')*.64,low=fx('dark'),high=fx('lights'),black=fx('black'),width=fx('white')-black,steps=fx('poster'),sharp=fx('sharp')/100,split=fx('split')*.018;
  const lum=new Uint8ClampedArray(cols*rows);
  const inverse=$('invert').checked,power=100/val('gamma'),sat=val('sat')/100,wave=val('wave')*.095,grain=val('grain')*.85;const contrast=val('contrast')/100, gain=val('gain');
  for(let i=0;i<lum.length;i++){
    const k=4*i, gray=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
    const noise=grain?grain*Math.sin(127.1*i+Math.floor(t*12)*13.7)*Math.sin(i*3.23+1):0;
    const z=gray/255;
    let light=clamp(((gray-128)*contrast+128+gain+noise+low*(1-z)**2+high*z*z)*exposure*255/width-black*255/width);
    if(steps>1)light=255*Math.round(light*(steps-1)/255)/(steps-1);
    lum[i]=255*Math.pow((inverse?255-light:light)/255,power);
  }
  if(sharp){const copy=lum.slice();for(let i=cols;i<lum.length-cols;i++)if(i%cols&&i%cols!==cols-1)lum[i]+=sharp*(4*copy[i]-copy[i-1]-copy[i+1]-copy[i-cols]-copy[i+cols])}
  const angle=val('degrees')*Math.PI/180,cx=Math.cos(angle),cy=Math.sin(angle),mid=val('middle')/100,map=$('mapping').value,mix=val('strength')/100,flow=val('flow')/100;
  const ramp=Array.from($('chars').value||' .:-=+*#@');
  const mode=$('mode').selectedIndex, glitch=val('glitch')/100;
  const edges=$('edges').checked, tint=[null,[1,1,1],[.43,1,.54],[1,.65,.25],rgbValues().map(a=>a/255)][mode];
  ctx.fillStyle=$('paper').value; ctx.fillRect(0,0,W,H);
  ctx.font='bold '+dy+'px '+family();
  ctx.textAlign='center'; ctx.textBaseline='middle'; lines=[];
  for(let y=0;y<rows;y++){
    let line='';
    const offset=wave*Math.sin(y*.28+t*3)+(Math.sin(93*y+Math.floor(t*13)*51)>.99-glitch*.21?Math.round(glitch*9*Math.sin(y+19*t)):0);
    for(let x=0;x<cols;x++){
      const i=y*cols+x, k=i*4, l=lum[i];
      let c=ramp[Math.round(l/255*(ramp.length-1))];
      if(edges&&x>0&&x<cols-1&&y>0&&y<rows-1){
        const gx=lum[i+1]-lum[i-1], gy=(lum[i+cols]-lum[i-cols])/1.85;
        if(gx*gx+gy*gy>7200&&l>45)c=Math.abs(gx)>2*Math.abs(gy)?'|':Math.abs(gy)>2*Math.abs(gx)?'-':gx*gy>0?'/':'\\';
      }
      line+=c; if(c===' ')continue;
      const v=Math.min(255,l*1.3+30);
      const base=.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
      let rgb=tint?tint.map(a=>Math.round(a*v)):[pixels[k],pixels[k+1],pixels[k+2]].map(a=>Math.round(clamp((l+(inverse?-1:1)*(a-base)*sat)*1.12)));
      if(mode===5){
        const X=(x+.5)/cols-.5,Y=(y+.5)/rows-.5;
        let u=map==='tone'?l/255:map==='radial'?Math.hypot(X,Y)*1.414:.5+(X*cx+Y*cy)/(Math.abs(cx)+Math.abs(cy));
        if(flow)u=.5-.5*Math.cos(Math.PI*(u+t*flow*.6));
        const j=u<mid?0:1,q=j?(u-mid)/(1-mid):u/mid;
        rgb=rgb.map((v0,h)=>v0*(1-mix)+mix*v/255*(colors[j][h]*(1-q)+colors[j+1][h]*q));
      }
      rgb[0]+=warm;rgb[2]-=warm;
      if(split){ctx.fillStyle='rgba(255,45,95,.5)';ctx.fillText(c,(x+.5+offset-split)*dx,(y+.5)*dy,dx);ctx.fillStyle='rgba(42,220,255,.5)';ctx.fillText(c,(x+.5+offset+split)*dx,(y+.5)*dy,dx)}
      ctx.fillStyle='rgb('+rgb.map(n=>Math.round(clamp(n))).join(',')+')';
      ctx.fillText(c,(x+.5+offset)*dx,(y+.5)*dy,dx);
    }
    lines.push(line);
  }
  ctx.save();
  if(val('bloom')){
    glow.canvas.width=Math.max(1,Math.round(W/9)); glow.canvas.height=Math.max(1,Math.round(H/9));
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
}
