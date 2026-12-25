// The wallpaper is independent of the exported canvas.
const galaxyCanvas=$('sky'),galaxyCtx=galaxyCanvas.getContext('2d');
// Slow wallpaper motion is explicitly enabled by the user-facing background control.
let galaxyOn=true,galaxyAngle=0,galaxyLast=0,galaxyFrame=0;
