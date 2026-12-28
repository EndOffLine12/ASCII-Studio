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
function planet(frameTime=t){
 const g=demo;
 g.fillStyle='#000';g.fillRect(0,0,960,540);
 for(const [x,y,r,p] of stars){
   g.fillStyle=p>3?'#acbdff':'#fff';g.globalAlpha=.72+.27*Math.sin(p+frameTime);
   g.fillRect(x,y,r*1.6,r*1.6);
   if(r>3.4){g.fillRect(x-7,y+1,19,2);g.fillRect(x+1,y-7,2,19)}
 }
 g.globalAlpha=1;g.save();g.translate(480,270);g.rotate(-.30+.055*Math.sin(frameTime*.42));
 function rings(side){
  for(let i=200;i<390;i+=2){
    if(i>292&&i<312||i>354&&i<372)continue;
    g.strokeStyle=i<240?'#8261e9':i<292?'#ffaff5':i<345?'#8cdfff':'#b39aff';
    g.globalAlpha=.62+.29*Math.sin(i*.22)+.09*Math.cos(i*1.1+frameTime);
    g.lineWidth=i===260||i===320?6:2;
    g.beginPath();g.ellipse(0,0,i,i*.235,0,side*Math.PI,(side+1)*Math.PI);g.stroke();
  }
  g.globalAlpha=1;
 }
 rings(1);g.drawImage(globe.canvas,-165,-165);rings(0);
 g.fillStyle='#e3eeff';g.beginPath();g.arc(310*Math.cos(frameTime*.32+.55),148*Math.sin(frameTime*.32+.55),15,0,7);g.fill();g.restore();
}
let orbit=true;

function knot(frameTime=t){
  demo.fillStyle='#000'; demo.fillRect(0,0,960,540);
  const path=[];
  for(let i=0;i<360;i++){
    const a=i*Math.PI*2/360, r=141+55*Math.cos(3*a);
    const x=r*Math.cos(2*a+.55), y=r*Math.sin(2*a+.55), z=78*Math.sin(3*a);
    const p=frameTime*.36, X=x*Math.cos(p)+z*Math.sin(p), Z=z*Math.cos(p)-x*Math.sin(p);
    path.push([Z,480+X*1.35,270+y,39+Z*.055]);
  }
  for(const [z,x,y,r] of path.sort((a,b)=>a[0]-b[0])){
    const paint=demo.createRadialGradient(x-r*.17,y-r*.25,0,x,y,r);
    paint.addColorStop(0,'#fffada'); paint.addColorStop(.73,z>0?'#ffac58':'#62c6ff');
    paint.addColorStop(1,z>0?'#bb412c':'#3042ac'); demo.fillStyle=paint;
    demo.beginPath(); demo.arc(x,y,r,0,Math.PI*2); demo.fill();
  }
}
