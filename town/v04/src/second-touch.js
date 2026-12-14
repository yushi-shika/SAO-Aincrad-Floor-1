// A second thumb does not always generate a click while the first holds
// the stick. Keep native activation for the primary pointer, AT and keys.
// Coordinates stay in the glass frame, including a portrait CSS rotation.
export function enableSecondTouch(root){
 const pending=new Map();
 let last=null;
 function target(e){
  const el=e.target.closest?.('button,input[type="checkbox"],label.dayAuto');
  if(!el||el.disabled||el.matches('#sprint,#leap,#down'))return;
  return el.matches('.dayAuto')?el.control:el;
 }
 root.addEventListener('pointerdown',e=>{
  last=null;
  if(e.pointerType!=='touch'||e.isPrimary||e.button!==0)return;
  const el=target(e);
  if(el)pending.set(e.pointerId,{el,x:e.clientX,y:e.clientY});
 },true);
 root.addEventListener('pointermove',e=>{
  const a=pending.get(e.pointerId);
  if(a&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>13)pending.delete(e.pointerId);
 },true);
 function clear(e){pending.delete(e.pointerId)}
 for(const type of ['pointercancel','lostpointercapture'])root.addEventListener(type,clear,true);
 root.addEventListener('pointerup',e=>{
  const a=pending.get(e.pointerId);clear(e);
  if(!a||a.el.disabled||!a.el.isConnected)return;
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  if(!hit||target({target:hit})!==a.el||Math.hypot(e.clientX-a.x,e.clientY-a.y)>13)return;
  e.preventDefault();
  last={el:a.el,until:performance.now()+520};
  a.el.click();
 },true);
 root.addEventListener('click',e=>{
  if(!last||!e.isTrusted||!e.detail||performance.now()>last.until||target(e)!==last.el)return;
  e.preventDefault();e.stopImmediatePropagation();last=null;
 },true);
 window.addEventListener('blur',()=>{pending.clear();last=null});
}
