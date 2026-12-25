const $=id=>document.getElementById(id);
// The wallpaper is independent of the exported canvas.
const galaxyCanvas=$('sky'),galaxyCtx=galaxyCanvas.getContext('2d');
// Slow wallpaper motion is explicitly enabled by the user-facing background control.
let galaxyOn=true,galaxyAngle=0,galaxyLast=0,galaxyFrame=0;
/* @galaxy */function animateGalaxy(now){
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

