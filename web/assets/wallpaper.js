const $=id=>document.getElementById(id);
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
 if(galaxyOn&&now-galaxyLast>=66){
   galaxyAngle=(galaxyAngle+Math.min(.12,(now-galaxyLast)/1000)*.042)%10000;
   galaxyLast=now;paintGalaxy();
 }
 galaxyFrame=galaxyOn?requestAnimationFrame(animateGalaxy):0;
}
function applyGalaxy(){
 cancelAnimationFrame(galaxyFrame);galaxyFrame=0;
 galaxyCanvas.style.opacity=galaxyOn?'1':'0';


 if(galaxyOn){galaxyLast=performance.now();paintGalaxy();galaxyFrame=requestAnimationFrame(animateGalaxy);}
}


sky();applyGalaxy();addEventListener('resize',sky);

