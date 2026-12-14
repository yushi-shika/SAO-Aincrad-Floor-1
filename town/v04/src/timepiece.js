import {originalHour} from './solar-clock.js';

// The timepiece is deliberately non-modal. Turning it should relight the
// world under the hand, even when the visitor has hidden the instructions.
export function timepiece({reveal,changed,canvas}){
 const get=id=>document.getElementById(id),dial=get('sundial'),rail=get('watch');
 const track=get('timeOfDay'),flow=get('advanceTime'),readout=get('localHour');
 const presets=[...dial.querySelectorAll('[data-minute]')],stamp=rail.querySelector('span');
 const search=new URLSearchParams(location.search),fromUrl=parseFloat(search.get('hour'));
 let minute=Number.isFinite(fromUrl)&&fromUrl>=0&&fromUrl<24?fromUrl*60:originalHour*60,previous=-1;
 const fmt=x=>String(x).padStart(2,'0');
 function refresh(){
  const n=Math.floor(minute);
  if(previous===n)return;
  previous=n;
  const time=fmt(Math.floor(n/60))+':'+fmt(n%60);
  stamp.textContent=time;readout.textContent=time;track.value=n;
  track.setAttribute('aria-valuetext',time);rail.setAttribute('aria-label','時刻を変える　'+time);
  rail.classList.toggle('moon',n>=1080||n<360);
  presets.forEach(b=>b.setAttribute('aria-pressed',String(n===+b.dataset.minute)));
 }
 function set(v){
  minute=Math.max(0,Math.min(1439,v));refresh();changed();
 }
 function close(focus=false){
  if(dial.hidden)return;
  dial.hidden=true;rail.setAttribute('aria-expanded','false');
  if(focus)canvas.focus({preventScroll:true});
 }
 function toggle(){
  if(!dial.hidden){close(true);return}
  if(document.pointerLockElement)document.exitPointerLock();
  reveal?.();dial.hidden=false;rail.setAttribute('aria-expanded','true');
  track.focus({preventScroll:true});
 }
 function tick(dt){
  if(flow.checked&&dt>0){
   minute=(minute+dt)%1440;refresh();
  }
  return minute/60;
 }
 rail.addEventListener('click',toggle);get('hideTime').onclick=()=>close(true);
 track.addEventListener('input',()=>set(+track.value));
 // Axis is transformed with the rest of the stage on a portrait handset.
 // Drive the pointer ourselves because native range dragging in a rotated
 // web view may still read the unrotated horizontal screen coordinate.
 let finger=null;
 function scrub(e){
  const q=track.getBoundingClientRect();
  const rotated=q.height>q.width;
  const x=rotated?e.clientY-q.top:e.clientX-q.left;
  const width=rotated?q.height:q.width;
  set(Math.round(1439*(x-9.5)/(width-19)));
 }
 track.addEventListener('pointerdown',e=>{
  if(finger!=null||e.button>0)return;
  e.preventDefault();track.setPointerCapture(e.pointerId);finger=e.pointerId;scrub(e);
 });
 track.addEventListener('pointermove',e=>{if(finger===e.pointerId)scrub(e)});
 track.addEventListener('lostpointercapture',e=>{if(finger===e.pointerId)finger=null});
 for(const b of presets)b.onclick=()=>set(+b.dataset.minute);
 document.addEventListener('pointerdown',e=>{
  if(!dial.hidden&&!dial.contains(e.target)&&!rail.contains(e.target))close();
 },true);
 refresh();
 return {tick,toggle,close,get automatic(){return flow.checked},
  key(e){
   if(e.code==='KeyJ'){if(!e.repeat)toggle();e.preventDefault();return true}
   if(dial.hidden)return false;
   if(e.code==='Escape'){e.preventDefault();close(true);return true}
   if(dial.contains(e.target)&&/^(Space|Enter|Arrow\w+|Home|End|PageUp|PageDown|Tab)$/.test(e.code))return true;
   // Auto-repeated movement must not dismiss the clock or cancel a sprint.
   if(/^(Key[WASDC]|Shift(Left|Right)|Arrow\w+|PageUp|PageDown)$/.test(e.code))return false;
   if(e.code!=='Tab')close(true);
   return false;
  }};
}

