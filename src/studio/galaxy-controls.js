function animateGalaxy(now){
 if(galaxyOn&&!exportJob&&now-galaxyLast>=66){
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


