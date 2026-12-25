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
