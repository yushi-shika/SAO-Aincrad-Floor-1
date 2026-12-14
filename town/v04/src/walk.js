import {enableSecondTouch} from './second-touch.js';
import {timepiece} from './timepiece.js';
import {createOverhead} from './overhead.js';
import {createTravel,walking,sprint,nearby} from './travel.js';
import {rampart} from './rampart.js';
import {makeView} from './view.js';
import {landmarks,ground} from './traverse.js';
import {countryside} from './countryside.js';
import {place as localView} from './craft.js';
import {regionalPlaces} from './waypoints.js';
import {createItinerary} from './itinerary.js';
import {localName} from './overland.js';
import {mapView} from './tourmap.js';
import {soundscape} from './soundscape.js';
import {cadence,motionBudget} from './cadence.js';
import {checkWalk} from './walktest.js';
import {startupGuard} from './restart.js';
import {steer,gait,drag} from './hand.js';
import {touchDevice as pointerTouch,sizeOf,localPoint,fullscreenOrientation} from './screen.js';
import {CONTEXT_LOST_MESSAGE,isEngineContextLost,yieldFrame,reloadEconomy,fallbackQuality,classifyBootError} from './boot-recovery.js';

const $=id=>document.getElementById(id),canvas=$('view'),pref=$('settings');
const {min,max,sin,cos,atan2,exp,PI,hypot,abs}=Math,rad=PI/180;
const clamp=(a,lo,hi)=>min(hi,max(lo,a));
const next=(preferPaint=false)=>yieldFrame(preferPaint);
const settingKey=pointerTouch?'landscape.quality':'quality';
const guard=startupGuard(true);
const requested=new URLSearchParams(location.search).get('safe');
const retryMode=['1','hd','lite'].includes(requested)?'':guard.next;
const mode=retryMode||requested;
const comparison=!mode&&new URLSearchParams(location.search).get('check')==='walk';
const recovery=comparison||!!retryMode||mode==='1'||mode==='hd'||mode==='lite'||mode==='motion';
const phone=pointerTouch||recovery;
let smoothWalk=mode==='motion',committedSmooth=smoothWalk;
let warmFrames=0;
window.addEventListener('pagehide',guard.clear);
const clock=cadence(),budget=motionBudget();
let lastMotion=-Infinity,highRate=true;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const highWalk=rampart();
const day=timepiece({canvas,reveal(){if(!showing)showUI(true);hint()},changed(){dirty=true;lastMotion=performance.now()}});
let places=regionalPlaces(),itinerary=null;
const viewpoints=countryside.filter(s=>s.view&&hypot(s.view[0],s.view[1])>s.radius+.2)
 .map(s=>({...localView(s,...s.view),name:s.name}));
function destination(){
 const key=location.hash.slice(1)||(!comparison?'clock':'');
 if(key==='fork')return {id:'fork',title:'三街道の分岐',x:25.23,y:784.13,yaw:-.062,pitch:.028};
 if(key.startsWith('field_')){
  const site=countryside.find(s=>s.id===key);
  if(site?.view)return {...localView(site,...site.view),id:key,title:site.name};
 }
 if(key==='wall')return places.find(v=>v.id==='steps');
 if(key==='clock'||key==='tower'&&/^(cfd048b72|44c29e931)$/.test(new URLSearchParams(location.search).get('v')))return landmarks.find(v=>v.id==='tower');
 if(key==='labyrinth')return places.find(v=>v.id==='tower');
 return places.find(v=>v.id===key)||landmarks.find(v=>v.id===key);
}
const initial=landmarks.find(v=>v.id==='orchard');
const p={x:initial.x,y:initial.y,yaw:initial.yaw,pitch:initial.pitch,eye:1.62+ground(initial.x,initial.y)};
const audio=soundscape({onState:syncSoundState,autoResume:false}),keys=new Set();
let engine,travel,started=false,showing=true,onAir=false,freeRun=false,loop=0,quality=0,target=0,refiner=0,t=0;
const lifetime=new AbortController();
let contextLost=false,chosenQuality=0,veilTimer=0,soundOp=0,soundPending=false,soundHiddenAbort=false,fullBusy=false;
const isContextLost=()=>contextLost||isEngineContextLost(engine);
let runningTime=performance.now(),lastFrame=0,lastDevice=-Infinity,lastArea='',showTime=0,messageTask,cursorTask,resizePending=false;
let heading=p.yaw,elevation=p.pitch,vx=0,vy=0,look=null,left=null,dash=null,lastTap=null,interactions=0;
let stickAim=[0,0],crouch=0,dirty=true,explicitFov=0;
let aspect=1.,screenW=0,screenH=0,dpr=0,portrait=false;
function dimensions(){
 const [w,h]=sizeOf(canvas);
 screenW=w;screenH=h;dpr=devicePixelRatio;portrait=innerHeight>innerWidth;
 aspect=h/w;return [w,h];
}
const custom={get(k,f){try{return localStorage.getItem('rainy-gate.trial.'+k)??f}catch{return f}},
 set(k,v){try{localStorage.setItem('rainy-gate.trial.'+k,v)}catch{}}};
function preference(name,fallback,lo,hi){
 const raw=custom.get(name,null),n=Number(raw);
 return raw!=null&&String(raw).trim()&&Number.isFinite(n)?clamp(n,lo,hi):fallback;
}
let travelScale=preference('pace',100,65,150)/100;
let sensitivity=preference('speed',100,30,200)/100;
let rawFov=preference('angle',54,38,86);
let autoJog=custom.get('jog',1)!=='0';
highRate=custom.get('rate',60)!=='30';
$('autoJog').checked=autoJog;$('highRate').checked=highRate;
$('angle').value=rawFov;$('sense').value=sensitivity*100;
const locked=()=>document.pointerLockElement===canvas,modal=()=>document.querySelector('dialog[open]');
const handle=(id,fn)=>$(id).addEventListener('click',fn);
const mark=(id,key,text)=>{const node=$(id);node.querySelector('use').setAttribute('href','#i-'+key);node.title=text;node.setAttribute('aria-label',text)};
function notify(text,life=2300){
 const note=$('notice');clearTimeout(messageTask);note.textContent=text;note.classList.add('alive');
 messageTask=setTimeout(()=>note.classList.remove('alive'),life);
}
function hint(){
 if(!$('lesson').hidden&&$('lesson').style.opacity!=='0'){
  $('lesson').style.opacity=0;setTimeout(()=>{$('lesson').hidden=true},480);
 }
}
function releaseStick(){
 left=null;stickAim=[0,0];let elem=$('stick');
 elem.classList.remove('down','jog');elem.style.transform='';elem.firstElementChild.style.transform='';
 elem.style.removeProperty('--heading');
}
function relax(){
 keys.clear();ascend=descend=null;look=dash=lastTap=null;releaseStick();vx=vy=0;
 heading=p.yaw;elevation=p.pitch;toggleRun(freeRun);
}
function open(el){
 day.close();
 if(locked())document.exitPointerLock();
 relax();hint();const cur=modal();
 if(cur&&cur!==el)cur.close();
 if(el===pref)qualityInfo();
 if(!el.open)el.showModal();
}
function active(){return started&&!contextLost&&!!engine&&!document.hidden&&!modal()&&!isEngineContextLost(engine)}
function showUI(flag){
 showing=flag;$('hud').hidden=!flag;$('restore').hidden=flag;
 if(!flag){day.close();hint()}
}
function placeName(){
 if(highWalk.active&&!p.fly)return '南の城壁';
 if(p.swim>.65)return p.x>0?'東の湖沼':p.y<700?'西の小湖':'西の森の湖';
 // Radius is a place on the ground. The visitor's chosen photograph often
 // looks into the scene from one edge and should carry the same name.
 // Large areas retain their name at a surveyed viewpoint even when
 // a roadside landmark stands directly behind the camera.
 for(const a of places)if(!a.roadside&&!a.wallPath&&['pond','plains','grove','canyon','tower'].includes(a.id)&&
   (p.x-a.x)**2+(p.y-a.y)**2<3.10**2)return a.title;
 let nearestDistrict=Infinity,district='';
 for(const loc of places){
  if(!loc.roadside&&!loc.wallPath)continue;
  const u=loc.focus?.[0]??loc.x,v=loc.focus?.[1]??loc.y;
  const edge=(p.x-u)**2+(p.y-v)**2;
  const mark=(p.x-loc.x)**2+(p.y-loc.y)**2;
  const reach=loc.wallPath?13:loc.radius+4;
  if(edge>reach*reach&&mark>16.)continue;
  const score=Math.min(mark,edge);
  if(score<nearestDistrict){nearestDistrict=score;district=loc.title}
 }
 if(district)return district;
 // For a tall landmark the best view can be just outside its grounds.
 for(const v of viewpoints)if((p.x-v.x)**2+(p.y-v.y)**2<3.1**2)return v.name;
 // Local names are discovered at arm's length, with no new atlas pin.
 for(const s of countryside){
  if(Math.abs(s.x-p.x)>s.radius+1.||Math.abs(s.y-p.y)>s.radius+1.)continue;
  if((s.x-p.x)**2+(s.y-p.y)**2<(s.radius+.8)**2)return s.name;
 }
 const name=engine&&localName(p,engine.walker.world);if(name)return name;
 if(p.y>704)return '見返りの丘';
 if(p.y>615)return '丘への上り道';
 if(p.y>556)return '草原の街道';
 if(p.y>508)return '石垣の曲がり道';
 if(p.y>391)return '草原の街道';
 if(p.y>340)return '果樹園の小道';
 if(p.y>324)return '果樹園の木戸';
 if(p.y>298)return '城壁の北門';
 if(p.y>217.65)return '果樹園の石橋';
 if(p.y>156)return '橋へ続く大通り';
 if(p.y>96)return '北のアーチ';
 if(p.y>70)return '北大通り';
 if(p.x<-70)return '西の商店街';if(p.x>70)return '東の商店街';
 if(p.y<-52&&abs(p.x)<30)return '公会堂の階段';
 if(abs(p.x)>43&&abs(p.y)>6&&abs(p.y)<26&&abs(p.x)<58)return p.x<0?'青果市場':'東の市場';
 let nearest=9,chosen;
 for(const z of landmarks){
  const r=hypot(p.x-z.x,p.y-z.y);
  if(r<nearest){chosen=z;nearest=r}
 }
 if(chosen)return chosen.title;
 if(hypot(p.x,p.y)<10)return '時計塔の足元';
 if(hypot(p.x,p.y)>57)return p.x<0?(p.y>36?'北西の回廊':'西の回廊'):'東の回廊';
 if(abs(abs(p.x)-10)<4&&abs(abs(p.y)-10)<4)return '噴水の縁';
 return '時計塔の広場';
}
let forkAnnounced=false;
function updateHud(){
 if(!p.fly&&p.y>760&&p.y<781&&abs(p.x-24)<22&&cos(p.yaw)>.75&&!highWalk.active&&!forkAnnounced){
  forkAnnounced=true;notify('左へホルンカ　まっすぐラータ平原　右へメダイ',4300);
 }
 if(p.y<694||p.y>914)forkAnnounced=false;
 $('needle').style.transform='rotate('+(-p.yaw)+'rad)';
 if(lastWet!==(p.swim>.64))travelHUD();
 if(p.fly){const title='着地　↑ '+Math.round(p.altitude||0)+' m';if($('land').textContent!==title)$('land').textContent=title}
 let a=placeName();if(lastArea!==a){lastArea=a;$('where').textContent=a}
}
function changeWalk(enter=!highWalk.active,quiet=false){
 // A flight can originate on the south wall. Release it before the
 // equality test: the retained return pose may still mark the wall active.
 if(p.fly&&(enter||highWalk.active)){
  travel.release();relax();travelHUD();wallButtons();dirty=true;engine.invalidate();
  if(enter&&highWalk.active)explicitFov=highWalk.exit(p);
 }
 if(enter===highWalk.active)return;
 travel.reset();
 itinerary?.cancelWalk();
 hint();relax();
 if(enter){
  highWalk.enter(p,explicitFov);explicitFov=0;p.fov=viewAngle();
 }else explicitFov=highWalk.exit(p);
 travel.reset();travelHUD();heading=p.yaw;elevation=p.pitch;crouch=0;
 wallButtons();
 dirty=true;engine?.invalidate();updateHud();
 if(!quiet)notify(enter?'南壁の上　振り返ると公会堂が見えます':'元の場所に戻りました');
 canvas.focus({preventScroll:true});
}
function wallButtons(){
 const enter=highWalk.active&&!p.fly,btn=$('overlook');
 btn.querySelector('span').textContent=enter?'散策に戻る':'南壁へ';
 btn.title=enter?'元の場所に戻る　B':'南の城壁から雲海を見る　B';
 btn.setAttribute('aria-pressed',String(enter));
 $('hud').classList.toggle('onWall',enter);
 $('mapHint').textContent=enter?'地図を開く':p.swim>.64?'泳いでいます':'第一層の地図';
}
function openMap(){itinerary.openMap()}
function localMap(){atlas.openMap()}
function jump(z,quiet=false){
 if(z?.id==='steps'){changeWalk(true,quiet);return true}
 z=engine?.walker.safe(z);
 if(!z){
  const message='この位置には移動できません。地図で別の場所を選んでください。';
  const panel=modal();
  if(panel)$('map'===panel.id?'target':'worldNote').textContent=message;
  else notify(message);
  return false;
 }
 itinerary?.cancelWalk();
 changeWalk(false,true);
 const safe=nearby(engine.walker,engine.models.people,z.x,z.y,2.81,true);
 if(safe&&hypot(safe.x-z.x,safe.y-z.y)>.05)z={...z,...safe};
 relax();heading=z.yaw;elevation=z.pitch;
 Object.assign(p,{x:z.x,y:z.y,yaw:z.yaw,pitch:z.pitch,eye:1.62+engine.walker.ground(z.x,z.y)});
 travel.reset();travelHUD();crouch=explicitFov=0;dirty=true;engine.invalidate();updateHud();
 if(!quiet)notify(z.title);
 canvas.focus({preventScroll:true});return true;
}
const atlas=mapView(p,{open,jump,notify,time:()=>t,stopRegional:()=>{itinerary?.end();if(highWalk.active&&!p.fly)changeWalk(false,true)}});
function home(){itinerary?.end();atlas.end();jump(landmarks[0])}
function viewAngle(){return min(86,2*Math.atan(Math.tan(.5*rad*rawFov)*max(1,1.37*aspect))/rad)}
function angular(dx,dy,k=1){
 const unit=sensitivity*(p.fov||54)/54*(pointerTouch?.0041:.00293)*k;
 heading+=dx*unit;elevation=clamp(elevation-dy*unit,-1.41,1.47);
}
function startStick(entry){
 const box=$('stick'),size=box.offsetWidth||108;
 left=entry;left.r=size*.415;left.cx=box.offsetLeft+size/2;left.cy=box.offsetTop+size/2;
 if(hypot(entry.x-left.cx,entry.y-left.cy)<size*.48){left.x=left.cx;left.y=left.cy}
 box.classList.add('down');
 box.style.transform='translate('+(left.x-left.cx)+'px,'+(left.y-left.cy)+'px)';
}
function sampleGesture(e,entry){
 // A quick reversal may happen within one display interval. Follow the
 // thumb's entire path but update the visual joystick only once.
 const points=entry.kind==='touch'?e.getCoalescedEvents?.():null;
 const rect=canvas.getBoundingClientRect();
 const stick=entry===left;
 let v;
 for(let i=0;i<(points?.length||1);i++){
  const point=points?.length?points[i]:e;
  if(!stick){aim(entry,point,rect);continue}
  const [x,y]=localPoint(point,canvas,rect);
  v=steer(entry,x,y,entry.r);
 }
 if(!stick)return;
 const box=$('stick');
 box.style.transform='translate('+(left.x-left.cx)+'px,'+(left.y-left.cy)+'px)';
 box.firstElementChild.style.transform='translate('+v.dx+'px,'+v.dy+'px)';
 box.style.setProperty('--heading',atan2(v.dx,-v.dy)+'rad');
 box.classList.toggle('jog',v.push>.71&&(autoJog||freeRun||!!dash));
 stickAim[0]=v.x;stickAim[1]=v.y;
}
function aim(entry,e,rect){
 const [x,y]=localPoint(e,canvas,rect);
 const dx=x-entry.x,dy=y-entry.y;
 entry.x=x;entry.y=y;
 if(entry.kind==='touch'){
  const [r,u]=drag(entry,dx,dy,entry.short,sensitivity,p.fov||54);
  heading+=r;elevation=clamp(elevation+u,-1.41,1.47);
 }else{
  entry.travel+=hypot(dx,dy);
  if(entry.travel>2)angular(dx,dy);
 }
 if(entry.travel>2)hint();
}
function gesture(e){
 const [x,y]=localPoint(e,canvas);
 return {id:e.pointerId,x,y,travel:0,t:performance.now(),kind:e.pointerType,short:canvas.clientHeight};
}
function catchPointer(el,e){
 try{el.setPointerCapture(e.pointerId)}catch{}
 e.preventDefault();
}
function initSprint(){
 const pad=$('sprint');
 pad.addEventListener('pointerdown',e=>{
  if(dash||!active()||e.button!==0||e.pointerType!=='touch')return;
  dash=gesture(e);catchPointer(pad,e);hint();toggleRun(freeRun);
 });
 pad.addEventListener('pointermove',e=>{
  if(e.pointerId===dash?.id&&!look)sampleGesture(e,dash);
 });
 function end(e){
  if(e.pointerId!==dash?.id)return;
  const tap=e.type==='pointerup'&&dash.travel<9&&performance.now()-dash.t<270;
  dash=null;toggleRun(tap?!freeRun:freeRun);
 }
 for(const name of ['lostpointercapture','pointerup','pointercancel'])pad.addEventListener(name,end);
 pad.addEventListener('click',e=>{
  // Pointer events also work for the second thumb while the pad is down.
  // Keep native keyboard activation, but do not process a touch twice.
  if(e.detail&&pointerTouch)return;
  toggleRun(!freeRun);
 });
}
function requestLock(){
 if(!canvas.requestPointerLock)return;
 try{
  const r=canvas.requestPointerLock();
  r?.catch(()=>notify('ドラッグで見回せます'));
 }catch{notify('ドラッグで見回せます')}
}
let ascend=null,descend=null,lastButton=false,lastWet=false;
function doLeap(){
 if(!active())return;
 hint();itinerary?.cancelWalk();
 if(!p.fly&&travel.leap())lastMotion=performance.now();
}
function travelHUD(){
 const flying=p.fly;
 $('hud').classList.toggle('aloft',flying);
 $('leap').setAttribute('aria-label',flying?'上昇':'ジャンプ。空中でもう一度で二段ジャンプ');
 $('flight').textContent=flying?'ここに着地':'空を飛ぶ';
 $('flight').setAttribute('aria-pressed',String(flying));
 $('down').hidden=$('land').hidden=!flying;
 $('mapHint').textContent=highWalk.active?'地図を開く':p.swim>.64?'泳いでいます':'第一層の地図';
 lastWet=p.swim>.64;
}
function soar(){
 if(!started)return;
 itinerary?.end();atlas.end();hint();relax();
 if(p.fly){
  const back=travel.release()==='return';
  notify(back?'着地できる場所が遠いため、出発地点に戻りました':p.swim>.64?'水面に降りました':'着地しました');
 }else{
  if(!travel.lift()){notify('上に屋根があります。開けた場所へ出ると飛べます');return}
  notify(pointerTouch?'矢印で上下　人型で加速　下のボタンで着地':'Space で上昇　C で下降　Shift で加速　G で着地',3400);
 }
 travelHUD();wallButtons();updateHud();dirty=true;engine.invalidate();canvas.focus({preventScroll:true});
}
function initVertical(){
 for(const [id,above] of [['leap',true],['down',false]]){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{
   if(e.button!==0||!active())return;
   e.preventDefault();catchPointer(el,e);hint();
   if(above){ascend=e.pointerId;doLeap()}
   else descend=e.pointerId;
  });
  function lift(e){
   if(e.pointerId===ascend)ascend=null;
   if(e.pointerId===descend)descend=null;
  }
  for(const type of ['lostpointercapture','pointercancel','pointerup'])el.addEventListener(type,lift);
  // A touch click can have detail 0 even though pointerdown already jumped.
  // Leave the click path for keyboard and assistive activation.
  el.addEventListener('click',e=>{if(!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents&&e.detail===0&&above&&!p.fly)doLeap()});
 }
 handle('flight',()=>{pref.close();soar()});
 handle('land',()=>{if(p.fly)soar()});
}
function initController(){
 enableSecondTouch(document);
 initVertical();initSprint();
 document.addEventListener('pointerlockchange',()=>{
  look=null;heading=p.yaw;elevation=p.pitch;
  if(locked()){hint();notify('Esc でマウスを戻す',1550)}
 });
 document.addEventListener('pointerlockerror',()=>notify('ドラッグで見回せます'));
 document.addEventListener('mousemove',e=>{
  if(locked()&&active()&&(e.movementX||e.movementY)){
   itinerary?.cancelWalk();angular(e.movementX,e.movementY);
  }
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||e.button!==0||locked())return;
  itinerary?.cancelWalk();
  canvas.focus({preventScroll:true});catchPointer(canvas,e);
  const entry=gesture(e);
  if(e.pointerType==='touch'&&entry.x<canvas.clientWidth*.465){
   if(!left)startStick(entry);
  }else if(!look)look=entry;
 });
 canvas.addEventListener('pointermove',e=>{
  if(!active()||locked())return;
  if(e.pointerId===left?.id){sampleGesture(e,left);hint();return}
  if(look?.id!==e.pointerId)return;
  sampleGesture(e,look);
 });
 function up(e){
  if(e.pointerId===left?.id)releaseStick();
  if(e.pointerId===look?.id){
   const lock=look.kind==='mouse'&&look.travel<3&&performance.now()-look.t<350&&e.type==='pointerup';
   if(look.kind==='touch'&&e.type==='pointerup'){
    aim(look,e);
    const now=performance.now();
    if(look.travel<5&&now-look.t<235){
     if(lastTap&&now-lastTap.t<330&&hypot(look.x-lastTap.x,look.y-lastTap.y)<38){
      elevation=0;explicitFov=0;lastTap=null;hint();
     }else lastTap={x:look.x,y:look.y,t:now};
    }else lastTap=null;
   }
   look=null;
   if(lock)requestLock();
  }
 }
 for(const n of ['lostpointercapture','pointerup','pointercancel'])canvas.addEventListener(n,up);
 canvas.addEventListener('wheel',e=>{
  if(!active())return;e.preventDefault();
  const delta=e.deltaMode?e.deltaY*27:e.deltaY;
  explicitFov=clamp((explicitFov||viewAngle())*exp(clamp(delta*.0016,-.21,.21)),18,86);hint();
 },{passive:false});
 canvas.addEventListener('dblclick',()=>{explicitFov=0});
 document.addEventListener('pointermove',e=>{
  if(!started||isContextLost()||e.pointerType==='touch')return;
  document.body.classList.remove('idle');clearTimeout(cursorTask);
  cursorTask=setTimeout(()=>document.body.classList.add('idle'),2500);
 },{passive:true});
 const motion=new Set(['KeyW','KeyS','KeyA','KeyD','KeyC','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','PageUp','PageDown']);
 document.addEventListener('keydown',e=>{
  if(!started||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  const panel=modal();
  if(panel){
   if(e.code==='KeyM'&&panel.id==='map'){
    if(!e.repeat)openMap();e.preventDefault();
   }else if(e.code==='KeyN'&&panel.id==='map'||e.code==='KeyI'&&panel===pref){
    if(!e.repeat)panel.close();e.preventDefault();
   }
   return;
  }
  if(day.key(e))return;
  // A held Shift has no repeat of its own when a modal returns to play.
  if(e.shiftKey&&motion.has(e.code))keys.add('ShiftHeld');
  if(e.code==='Space'){
   if(!e.repeat&&e.target?.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
   e.preventDefault();
   if(!e.repeat){keys.add(e.code);doLeap()}
   return;
  }
  if(motion.has(e.code)){
   // A short tap can begin and end between rendered frames. Only Shift
   // changes pace without taking control away from the current walk.
   if(e.code!=='ShiftLeft'&&e.code!=='ShiftRight')itinerary?.cancelWalk();
   e.preventDefault();keys.add(e.code);hint();return;
  }
  if(e.code==='Escape'&&!locked())e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'){
   if(!showing)showUI(true);else if(!locked()&&highWalk.active&&!p.fly)changeWalk(false);else if(!locked())open(pref);
   return;
  }
  const customKeys={KeyG:soar,KeyM:openMap,KeyN:localMap,KeyB:()=>$('overlook').click(),KeyH:()=>showUI(!showing),KeyR:home,KeyI:()=>open(pref),KeyV:toggleSound,KeyF:toggleFull,KeyL:requestLock,Digit0:()=>{explicitFov=0}};
  if(customKeys[e.code]){customKeys[e.code]();e.preventDefault()}
 });
 document.addEventListener('keyup',e=>{keys.delete(e.code);if(!e.shiftKey)keys.delete('ShiftHeld')});
 window.addEventListener('blur',()=>{itinerary?.cancelWalk();relax()});
 window.addEventListener('pageshow',e=>{
  if(isContextLost()){handleContextLost();return}
  lastFrame=0;dirty=true;
  if(e.persisted){clock.reset();budget.reset()}
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   itinerary?.cancelWalk();
   cancelPendingSound();
  }else{
   if(isContextLost()){handleContextLost();return}
   resumeSoundIfNeeded();
   clock.reset();
  }
  relax();lastFrame=0;dirty=true;
 });
}
let padsAllowed=typeof navigator.getGamepads==='function';
function gamepad(){
 let list=[];
 if(padsAllowed){
  // An embedded tour may not have permission to read controllers.
  // Keyboard and touch input must keep working in that case.
  try{list=navigator.getGamepads()||[]}catch{padsAllowed=false}
 }
 const stick=x=>Math.abs(x)>.15?Math.sign(x)*((Math.abs(x)-.15)/.85)**1.35:0;
 for(const dev of list)if(dev?.connected&&dev.mapping==='standard'){
  if(dev.axes.length<4)continue;
  const [x,y,u,v]=dev.axes.map(stick);
  return [x,-y,u,v,dev.buttons[6]?.value>.27,dev.buttons[1]?.pressed,!!dev.buttons[0]?.pressed];
 }
 return [0,0,0,0,false,false,false];
}
function move(dt){
 const [px,py,right,down,fast,duck,hop]=gamepad();
 if(hop&&!lastButton)doLeap();
 const key=k=>Number(keys.has(k));
 let x=key('KeyD')-key('KeyA')+stickAim[0]+px;
 let y=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stickAim[1]+py;
 const axis=max(1,hypot(x,y));x/=axis;y/=axis;
 const raise=(key('PageUp')-key('PageDown')-down),turn=key('ArrowRight')-key('ArrowLeft')+right;
 if(x||y||turn||raise||keys.has('KeyC')||duck)itinerary?.cancelWalk();
 const auto=!highWalk.active&&!p.fly&&!p.airborne&&itinerary?.steer();
 if(auto){
  const target=(auto.look??auto.yaw)-heading,delta=atan2(sin(target),cos(target));
  const angularRate=auto.turning?1.16:auto.look!=null?1.48:2.8;
  heading+=clamp(delta*(1-exp(-dt*(auto.look!=null?4.65:6))),-angularRate*dt,angularRate*dt);
  elevation+=((auto.pitch??-.044)-elevation)*(1-exp(-dt*(auto.look!=null?4:2)));
 }
 if(turn||raise){heading+=turn*dt*1.96*sensitivity;elevation=clamp(elevation+raise*dt*1.19*sensitivity,-1.41,1.47)}
 if((x||y||turn||raise)&&!interactions++)hint();
 const damp=reduced?1:1-exp(-dt*(pointerTouch?62:43));
 p.yaw+=(heading-p.yaw)*damp;p.pitch+=(elevation-p.pitch)*damp;
 if(abs(p.yaw-heading)<.00001)p.yaw=heading;
 if(abs(p.pitch-elevation)<.00001)p.pitch=elevation;
 p.fov+=((explicitFov||viewAngle())-p.fov)*(1-exp(-dt*16));
 if(abs(p.yaw)>30){const rotations=2*PI*Math.round(p.yaw/(2*PI));p.yaw-=rotations;heading-=rotations}
 const running=freeRun||dash||fast||key('ShiftLeft')||key('ShiftRight')||key('ShiftHeld');
 // Swimming has its own stroke. Keep take-off speed through both hops,
 // but stop producing surface wakes and wet footfalls while airborne.
 const wet=p.airborne?(p.jumpWet||0):p.swim;
 const low=!p.fly&&!p.airborne&&wet<.35&&(key('KeyC')||duck);
 const push=auto?1:hypot(x,y),analog=left||px||py;
 const paceScale=low?1:travelScale;
 let speed=low?1.36:running?sprint:walking;
 if(analog&&push&&!low){
  speed=gait(push,autoJog,running)/push;
 }
 if(p.fly){
  const fastAir=running?87:22;
  speed=fastAir*min(1.25,max(.7,travelScale));
 }else speed*=paceScale*(low?1:1-wet+wet*(running?6.5/sprint:3.6/walking));
 const d=sin(p.yaw),b=cos(p.yaw),ox=p.x,oy=p.y;
 // A turn should face the next street before committing to it. Use the
 // actual route tangent for travel, independent of the camera's lag.
 const pace=auto?min(auto.speed!=null?(running&&auto.speed?min(4.18,auto.speed*2.11):auto.speed):p.y<330&&abs(p.x)<160?(running?5.4:2.75):running?8.6:4.62,
  max(.65,auto.distance*3.75),max(.5,auto.stop*2.9))*clamp((cos(auto.yaw-p.yaw)+.10)*1.2,0,1):0;
 const ux=auto?sin(auto.yaw)*pace:(x*b+y*d)*speed;
 const uy=auto?cos(auto.yaw)*pace:(y*b-x*d)*speed;
 // Integrate the damped velocity analytically, including the stopping
 // distance, so low frame rates do not produce lurches or extra skid.
 const rate=p.fly?(!push?25:12):!push?52:vx*ux+vy*uy<0?40:25,follow=1-exp(-dt*rate);
 const dvx=(ux-vx)*follow,dvy=(uy-vy)*follow;
 vx+=dvx;vy+=dvy;
 if(hypot(vx,vy)<.002)vx=vy=0;
 const dx=ux*dt-dvx/rate,dy=uy*dt-dvy/rate;
 crouch+=(Number(!!low)-crouch)*(1-exp(-dt*14));
 const climb=p.fly?Number(ascend!==null||key('Space')||hop)-Number(descend!==null||key('KeyC')||duck):0;
 lastButton=hop;
 travel.move(dx,dy,dt,crouch,running,climb,!!auto,reduced);
 return hypot(p.x-ox,p.y-oy)/max(dt,.0001);
}

function setSoundUI(active){
 const el=$('sound');
 el.setAttribute('aria-pressed',String(active));
 mark('sound',active?'sound':'silent',active?'音を消す　V':'音を入れる　V');
}
function syncSoundState(active,{reason}={}){
 if(!started||contextLost)return;
 if(onAir&&!active&&reason==='interrupted'&&!document.hidden)notify('音声が中断されました。音のボタンで再開できます。');
 onAir=!!active;
 setSoundUI(onAir);
}
function cancelPendingSound(){
 if(!soundPending||onAir)return;
 soundHiddenAbort=true;
 audio.enable(false);
}
async function resumeSoundIfNeeded(){
 if(!onAir||!started||isContextLost())return;
 const op=++soundOp;
 const ok=await audio.enable(true);
 if(op!==soundOp||!started||isContextLost())return;
 if(!ok){
  onAir=false;
  setSoundUI(false);
  notify('音を再開できませんでした。音のボタンで入れ直してください。');
 }
}
async function toggleSound(){
 const el=$('sound');
 if(!started||isContextLost()||el.disabled)return;
 const want=!onAir,op=++soundOp;
 el.disabled=true;
 soundPending=want;
 soundHiddenAbort=false;
 try{
  audio.update(p,t,0);
  const ok=await audio.enable(want);
  if(op!==soundOp||!started||isContextLost()){
   if(!started||isContextLost())audio.enable(false);
   return;
  }
  onAir=!!ok;
  if(want&&!onAir)audio.enable(false);
  setSoundUI(onAir);
  if(want&&!onAir&&!soundHiddenAbort&&!document.hidden){
   notify('再生できませんでした。音のボタンでもう一度お試しください。');
  }
 }finally{
  if(op===soundOp)soundPending=false;
  el.disabled=false;
 }
}
async function toggleFull(){
 if(!started||isContextLost()||fullBusy)return;
 fullBusy=true;
 try{
  if(!document.fullscreenEnabled)return notify('このブラウザの全画面表示は使えません');
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{notify('全画面表示を開始できませんでした')}
 finally{fullBusy=false}
}
function updateSize(){
 resizePending=false;
 if(!engine||!started||isContextLost())return;
 const [w,h]=sizeOf(canvas),turned=portrait!==(innerHeight>innerWidth);
 if(!turned&&w===screenW&&h===screenH&&dpr===devicePixelRatio)return;
 if(turned||!pointerTouch)relax();
 budget.reset();engine.resize(quality);qualityInfo();dirty=true;
 if(!explicitFov)p.fov=viewAngle();
}
function resize(){
 if(!engine||!started||isContextLost())return;
 if(!resizePending){resizePending=true;requestAnimationFrame(updateSize)}
}
function configure(){
 const controls=pref.querySelector('.settings-body'),title=$('preftitle'),label=title.textContent;
 function helpPage(on,focus=true){
  controls.hidden=on;
  $('help').hidden=$('helpBack').hidden=!on;
  $('padHelp').setAttribute('aria-expanded',String(on));
  title.textContent=on?$('padHelp').textContent:label;
  (on?$('help'):controls).scrollTop=0;
  if(focus)$(on?'helpBack':'padHelp').focus({preventScroll:true});
 }
 handle('padHelp',()=>helpPage(true));
 handle('helpBack',()=>helpPage(false));
 for(const d of document.querySelectorAll('dialog')){
  d.addEventListener('close',()=>{
   if(d===pref&&controls.hidden)helpPage(false,false);
   relax();dirty=true;lastFrame=0;
   if(!modal()&&started&&!contextLost)canvas.focus({preventScroll:true});
  });
  d.addEventListener('click',e=>{
   if(d!==e.target||d===$('map'))return;
   const b=d.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();
  });
 }
 document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('full').hidden=!document.fullscreenEnabled;$('capture').hidden=!canvas.requestPointerLock;
 handle('sound',toggleSound);handle('full',toggleFull);
 document.addEventListener('fullscreenchange',()=>{
  fullscreenOrientation();
  mark('full',document.fullscreenElement?'window':'full',document.fullscreenElement?'全画面を解除　F':'全画面　F');resize();
 });
 handle('home',()=>{pref.close();home()});
 handle('menu',()=>open(pref));handle('capture',()=>{pref.close();requestLock()});
 handle('clear',()=>{pref.close();showUI(false);notify(pointerTouch?'右上のボタンで表示を戻せます':'H で表示を戻せます',1500)});
 handle('restore',()=>showUI(true));
 handle('overlook',()=>{
  if(p.fly){
   travel.release();travelHUD();wallButtons();
   if(highWalk.active)return;
  }
  changeWalk();
 });
 for(const n of ['atlas','fromMap','fromTown'])handle(n,openMap);
 handle('defaults',()=>{
  for(const k of [settingKey,'speed','pace','angle','jog','rate']){
   try{localStorage.removeItem('rainy-gate.trial.'+k)}catch{}
  }
  travelScale=sensitivity=1;rawFov=54;explicitFov=0;
  $('angle').value=rawFov;$('sense').value=100;tunePace();toggleRun(false);
  $('autoJog').checked=autoJog=true;$('highRate').checked=highRate=true;
  clock.reset();budget.reset();smoothWalk=false;dirty=true;
  requestQuality(phone?0:engine.defaultQuality??2);
  pref.close();notify('操作と画質の設定を初期値に戻しました');
 });
 function tunePace(){
  $('pace').value=Math.round(travelScale*100);
  $('paceValue').textContent=Math.round(travelScale*100)+'%';
 }
 tunePace();
 $('pace').oninput=()=>{travelScale=clamp(+$('pace').value,65,150)/100;custom.set('pace',Math.round(100*travelScale));tunePace()};
 $('sense').oninput=()=>{sensitivity=Number($('sense').value)/100;custom.set('speed',sensitivity*100)};
 $('angle').oninput=()=>{rawFov=Number($('angle').value);explicitFov=0;custom.set('angle',rawFov)};
 $('switchRun').onchange=e=>toggleRun(e.target.checked);
 $('autoJog').onchange=e=>{autoJog=e.target.checked;custom.set('jog',Number(autoJog))};
 $('highRate').onchange=e=>{highRate=e.target.checked;custom.set('rate',highRate?60:30);clock.reset();budget.reset();qualityInfo()};
 $('quality').onchange=e=>{
  if(!engine||!started||isContextLost())return;
  const val=e.target.value;
  smoothWalk=val==='motion';
  const q=smoothWalk?0:+val;
  budget.reset();warmFrames=0;
  if(q>engine.loaded)guard.arm(q,mode);
  requestQuality(q,{persist:val});
 };
 window.addEventListener('resize',resize);
 if('ResizeObserver' in window)new ResizeObserver(resize).observe($('stage'));
 window.addEventListener('hashchange',()=>{
  const z=destination();
  if(!started)return;
  day.close();
  if(location.hash==='#wall'){modal()?.close();changeWalk(true);return}
  if(location.hash.startsWith('#trail_')&&itinerary?.startTrail(location.hash.slice(1))){modal()?.close();return}
  if(!z)return;
  if(jump(z)){modal()?.close();atlas.end();itinerary.end()}
 });
}
function toggleRun(flag){
 freeRun=!!flag;$('switchRun').checked=freeRun;
 $('sprint').setAttribute('aria-pressed',String(freeRun||!!dash));
 $('sprint').setAttribute('aria-label',freeRun?'ダッシュを解除':'ダッシュ');
}
function qualityInfo(){
 if(!engine)return;
 const hz=phone?budget.recent():0;
 const note=engine.loaded<target?'詳細を読み込み中':hz?'直近の移動 約'+hz+' fps':
  smoothWalk?'移動中のみ負荷を軽減':quality===0?(mode==='reduced'?'復旧用の解像度':phone&&mode!=='lite'?'省メモリ・高精細':'軽量表示'):quality===3?'高精細の反射と影':'水面の反射と動く影';
 $('qualityInfo').textContent='出力 '+canvas.width+' × '+canvas.height+' px　'+note;
}
function stage(s){
 if(!engine||contextLost)return;
 // Do not allocate the reflection pass for a quality switch while its
 // optional meshes are still in transit. Downgrades take effect now.
 const now=phone&&s<target?min(quality,s):min(target,s);
 if(now!==quality){quality=now;engine.resize(quality);dirty=true}
 audio.setScene(engine);qualityInfo();
}
function acceptQuality(persist){
 committedSmooth=smoothWalk;
 if(!recovery&&persist!==null)custom.set(settingKey,persist);
}
async function requestQuality(q,{persist=null}={}){
 if(!engine||!started||isContextLost())return;
 const i=++refiner;
 target=clamp(q|0,0,3);$('quality').value=smoothWalk?'motion':String(target);
 const indicator=$('refining');indicator.hidden=engine.loaded>=target;
 stage(engine.loaded);
 try{
  await engine.refine(target);
  if(i!==refiner||!started||isContextLost()||!engine)return;
  stage(engine.loaded);indicator.hidden=true;
  acceptQuality(persist);
 }catch(err){
  if(i!==refiner||!started||isContextLost()||!engine)return;
  guard.clear();
  const fell=fallbackQuality(target,engine.loaded);
  if(fell===target){
   stage(engine.loaded);indicator.hidden=true;
   acceptQuality(persist);
   return;
  }
  target=fell;
  smoothWalk=target===0&&committedSmooth;committedSmooth=smoothWalk;
  indicator.hidden=true;$('quality').value=smoothWalk?'motion':String(target);stage(engine.loaded);
  if(phone&&engine.loaded>target){
   try{await engine.refine(target)}catch{}
  }
  if(i!==refiner||!started||isContextLost())return;
  notify('一部の素材を取得できなかったため、現在の画質で続けます。');console.warn(err);
 }
}
let drawErrors=0;
function run(now){
 if(!started)return;
 if(isContextLost()){handleContextLost();return}
 loop=requestAnimationFrame(run);
 if(!active()){lastFrame=0;clock.reset();return}
 if(phone){
  const awake=dirty||day.automatic||p.fly||p.airborne||keys.size||left||look||dash||now-lastMotion<850||abs(p.yaw-heading)+abs(p.pitch-elevation)>.00001||
    (mode!=='lite'&&engine.stats.settled<10);
  if(!clock.ready(now,awake?(highRate?60:30):20))return;
 }
 const elapsed=lastFrame?(now-lastFrame)/1000:1/60;
 const dt=clamp(elapsed,.0002,.185);
 lastFrame=now;
 const oldYaw=p.yaw,oldPitch=p.pitch,oldZ=p.eye;
 const actualSpeed=move(dt);
 const travel=abs(p.eye-oldZ)>.00005||abs(p.yaw-oldYaw)+abs(p.pitch-oldPitch)+abs(p.fov-(explicitFov||viewAngle()))>.00006||actualSpeed>.001;
 // A slow GPU need not invalidate a perfectly stationary camera. Long
 // jumps in real time and explicit cuts still reset temporal history.
 if(travel||dirty)lastMotion=now;
 t+=dt;
 const moving=now-lastMotion<145;
 const automatic=phone?budget.sample(now,elapsed,moving,dirty||engine.loaded<target,highRate?60:30,clock.faster):0;
 // A temporary link can ask for predictable headroom from the very first
 // swipe. The detail bank and nine-sample still view remain unchanged.
 const load=smoothWalk&&moving?max(2,automatic):automatic;
 // A missed frame invalidates the image history, not the load estimate.
 // Otherwise a slow phone keeps jumping to full load on its worst frames.
 if(elapsed>.26&&travel)dirty=true;
 try{
  engine.draw(p,0,{time:t,hour:day.tick(dt),walk:true,movement:true,cut:dirty,load});
  drawErrors=0;
 }catch(e){
  if(isContextLost()){handleContextLost();return}
  console.error(e);dirty=true;
  if(++drawErrors>=3){
   guard.arm(target,mode,true);
   stop('描画を続けられませんでした。軽量表示で開くか、読み直してください。');
  }
  return;
 }
 if(isContextLost()){handleContextLost();return}
 if(guard.pending&&engine.loaded>=target&&++warmFrames>=18)guard.clear();
 dirty=false;audio.update(p,t,actualSpeed,day.automatic);if(!highWalk.active&&!p.fly)atlas.update(t);if(!highWalk.active||p.fly)itinerary.update()
 if(now-lastDevice>76||travel){lastDevice=now;updateHud()}
 if(showTime&&now-showTime>19500&&!$('lesson').hidden){showTime=0;hint()}
}
function progress(s){
 if(contextLost)return;
 $('status').textContent=s;
 const match=s.match(/(\d+)%/);
 const percent=match?Math.max(1,Math.min(98,Number(match[1]))):1;
 $('meter').style.width=max(parseFloat($('meter').style.width)||0,percent)+'%';
}
function disposeEngine(targetEngine){
 if(!targetEngine)return;
 if(targetEngine===engine)engine=null;
 try{targetEngine.dispose()}catch{}
}
function stop(msg,{showEconomy=true,resetMeter=true}={}){
 started=false;refiner++;soundOp++;soundPending=false;lifetime.abort();
 if(loop){cancelAnimationFrame(loop);loop=0}
 clearTimeout(veilTimer);veilTimer=0;
 clearTimeout(messageTask);$('notice').classList.remove('alive');$('notice').textContent='';
 clearTimeout(cursorTask);document.body.classList.remove('idle');
 if(locked())try{document.exitPointerLock()}catch{}
 relax();
 audio.enable(false);audio.dispose?.();onAir=false;
 $('sound').disabled=false;setSoundUI(false);
 for(let n=0;n<8;n++){const d=modal();if(!d)break;d.close()}
 day.close();itinerary?.end();atlas.end();
 disposeEngine(engine);
 $('hud').hidden=true;
 $('restore').hidden=true;
 $('refining').hidden=true;

 if(resetMeter)$('meter').style.width='0%';
 $('veil').hidden=false;$('veil').classList.remove('open');
 $('retry').hidden=false;$('retry').disabled=false;
 $('economy').hidden=!showEconomy;$('economy').disabled=false;
 $('status').textContent=msg;
}
function handleContextLost(extraEngine=null){
 const first=!contextLost;
 contextLost=true;
 const q=max(quality,target,chosenQuality,engine?.quality||0,extraEngine?.quality||0);
 if(first)guard.arm(q,mode,true);
 if(extraEngine&&extraEngine!==engine)disposeEngine(extraEngine);
 if(first||engine||started||$('veil').hidden||$('veil').classList.contains('open')){
  stop(CONTEXT_LOST_MESSAGE,{showEconomy:true,resetMeter:true});
 }
}
async function init(){
 handle('retry',()=>{$('retry').disabled=$('economy').disabled=true;location.reload()});
 handle('economy',()=>{$('retry').disabled=$('economy').disabled=true;reloadEconomy(location)});
 $('retry').hidden=true;$('economy').hidden=true;
 canvas.addEventListener('webglcontextlost',()=>{
  // CPU-side image and vertex buffers are released after upload; recover cleanly by reload.
  handleContextLost();
 });
 if(pointerTouch)canvas.setAttribute('aria-label','街の三次元ビュー。左側をなぞって移動、右側で見回す。');
 if(phone&&mode!=='lite')$('quality').options[0].textContent='省メモリ';
 dimensions();p.fov=viewAngle();

 const saved=custom.get(settingKey,null);
 if(phone&&mode!=='lite'&&mode!=='reduced'){
  const select=$('quality');
  select.add(new Option('動き優先','motion'),select.options[1]);
  $('motionHelp').hidden=false;
  if(!recovery&&saved==='motion')smoothWalk=true;
 }
 // Do not start fetching the entire optional desktop mesh library
 // behind a first-time phone visitor while they are already walking.
 const choice=recovery||smoothWalk?0:saved!==null&&/^[0-3]$/.test(saved)?Number(saved):phone?0:undefined;
 chosenQuality=choice??2;committedSmooth=smoothWalk;
 try{
  guard.arm(chosenQuality,mode);
  const opts={signal:lifetime.signal,progressive:phone,stage,ultra:!!window.__ultra,quality:choice,
   screenSize:dimensions,handheld:phone,compact:phone,lite:mode==='lite',reduced:mode==='reduced',
   progress(s,i,f){if(engine&&started&&!contextLost&&engine.loaded<target)$('refining').textContent=['街の形','石と木の質感','草花と装飾'][s]+'　'+Math.round(f*100)+'%'}};
  const created=await makeView(canvas,progress,opts);
  if(contextLost||isEngineContextLost(created)){handleContextLost(created);return}
  engine=created;
  travel=createTravel(engine,p,highWalk,createOverhead(engine));
  places=regionalPlaces(engine.walker.villages.sites);
  itinerary=createItinerary({p,places,roads:engine.walker.world.roads,jump,open,notify,localMap,stopLocal:()=>atlas.end(),needRoad:()=>highWalk.active||p.fly||p.airborne||p.swim>.64||!engine?.walker.free(p.x,p.y),leaveWall:()=>{if(highWalk.active&&!p.fly)changeWalk(false,true)}});
  const start=destination();if(start)jump(start,true);
  else if(location.hash.startsWith('#trail_'))itinerary.startTrail(location.hash.slice(1),true);
  target=engine.quality;
  quality=min(target,engine.loaded);engine.resize(quality);$('quality').value=smoothWalk?'motion':String(target);progress('街の光を整えています　97%');
  await next();
  if(isContextLost()||!engine){handleContextLost();return}
  engine.draw(p,0,{time:0,hour:day.tick(0),walk:true,movement:true,cut:true});
  if(isContextLost()){handleContextLost();return}
  if(comparison){
   $('veil').hidden=true;
   const result=await checkWalk(engine,canvas,()=>{
    if(isContextLost()||!engine)return;
    p.fov=viewAngle();
    engine.draw(p,0,{time:0,hour:day.tick(0),walk:true,movement:true,cut:true});
   });
   if(isContextLost()){handleContextLost();return}
   if(!engine)return;
   committedSmooth=smoothWalk=result==='motion';
   if(result&&result!=='skip')highRate=$('highRate').checked=true;
   $('quality').value=smoothWalk?'motion':'0';
   engine.resize(0);p.fov=viewAngle();
   engine.draw(p,0,{time:0,hour:day.tick(0),walk:true,movement:true,cut:true});
   if(isContextLost()){handleContextLost();return}
  }
  configure();initController();updateHud();audio.setScene(engine);
  $('meter').style.width='100%';
  $('hud').hidden=false;started=true;showTime=performance.now();
  await next(true);
  if(!started||isContextLost()||!engine)return;
  canvas.focus({preventScroll:true});loop=requestAnimationFrame(run);
  $('veil').classList.add('open');
  veilTimer=setTimeout(()=>{
   veilTimer=0;
   if(!started||isContextLost())return;
   $('veil').hidden=true;
   if(retryMode)notify('前回の読み込みが中断されたため、今回は負荷を下げて開きました。',4800);
  },710);
  qualityInfo();
  if(phone&&target>engine.loaded){
   await next();await next();
   if(started&&!isContextLost()&&engine)requestQuality(target);
  }
 }catch(e){
  console.error(e);
  const info=classifyBootError(e,{contextLost:isContextLost(),hasEngine:!!engine});
  if(info.keepGuard){handleContextLost();return}
  guard.clear();
  stop(info.message,{showEconomy:info.showEconomy,resetMeter:true});
 }
}
init();


