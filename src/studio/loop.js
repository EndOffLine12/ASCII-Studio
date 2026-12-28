let last=0;
function tick(now){
  if(!exportJob&&(dirty||now-last>=1000/30-1)){
    const [a,b]=bounds(),rate=speed((pos()-a)/(b-a));
    if(video()){t=source.currentTime;if(Math.abs(source.playbackRate-rate)>.003)source.playbackRate=rate}
    else if(playing&&!scrubbing)t+=Math.min(.15,(now-last)/1000)*rate;
    if(playing&&!scrubbing&&t>=b){t=b;finishClip();if(video()&&!playing&&source.currentTime>b)source.currentTime=b}
    syncSound();
    if(playing&&!video()&&source!==demo.canvas)timeline();
    if(dirty||playing&&(video()||source===demo.canvas||val('glitch')||val('wave')||val('grain')||val('flow')||val('fadeIn')||val('fadeOut')||$('animationIn').value==='bloom'||$('animationOut').value==='scatter'))renderPreview();
    dirty=false;last=now;
  }
  requestAnimationFrame(tick);
}
timeline();update(); requestAnimationFrame(tick);
