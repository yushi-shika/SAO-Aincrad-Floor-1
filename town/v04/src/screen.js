// Use the same visual coordinates for the GL canvas, both thumbs and
// cartography. A portrait-locked browser is laid out clockwise on the glass.
const sideways=matchMedia('(pointer:coarse) and (orientation:portrait)');
export const touchDevice=matchMedia('(pointer:coarse)').matches;
export function localPoint(e,el,box=el.getBoundingClientRect()){
 return sideways.matches?[e.clientY-box.top,box.right-e.clientX]:[e.clientX-box.left,e.clientY-box.top];
}
export function sizeOf(el){
 if(el?.clientWidth&&el.clientHeight)return [el.clientWidth,el.clientHeight];
 return sideways.matches?[innerHeight,innerWidth]:[innerWidth,innerHeight];
}
export function fullscreenOrientation(){
 if(!touchDevice)return;
 // OS rotation is optional. Locked displays always get the CSS layout.
 try{
  if(document.fullscreenElement)screen.orientation?.lock?.('landscape')?.catch(()=>{});
  else screen.orientation?.unlock?.();
 }catch{}
}
