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

