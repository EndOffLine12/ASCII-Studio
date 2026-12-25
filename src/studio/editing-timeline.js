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
