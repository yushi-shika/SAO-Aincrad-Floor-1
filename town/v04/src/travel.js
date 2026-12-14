// Field travel in metres. The navigation solver keeps its dry route for
// escorts and the atlas; only a manually controlled visitor can leave it.
import {R,CY} from './region.js';
import {spireXY,spireRadius} from './spire-clearance.js';
import {wallFloor,bounds} from './rampart.js';
const {abs,ceil,cos,exp,hypot,max,min,sin,PI}=Math;
const clamp=(a,lo,hi)=>max(lo,min(hi,a));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3.-2.*v)};
const head=1.62,gravity=17.32;
export const walking=3.92,sprint=11.4;

// Do not extrapolate through the discarded crescent at the southern wall.
// Two oblique wing walls meet its straight front at ±451.6 metres.
export function contain(x,y,edge=.76){
 const d=hypot(x,y-CY),k=min(1,(R-edge)/max(1,d));
 x*=k;y=CY+(y-CY)*k;
 const south=-172.7+min(13,max(0,abs(x)-451.6)*.615)+edge;
 return [x,max(south,y)];
}
function empty(people,x,y,r=.375){
 if(people)for(const a of people){
  if(a.away)continue;
  const p=a.pose;
  if(p&&abs(p[0]-x)<1.82&&abs(p[1]-y)<1.82&&
    (x-p[0])**2+(y-p[1])**2<(r+(a.reach??.295))**2)return false;
 }
 return true;
}
export function nearby(nav,people,x,y,reach=6,dry=false){
 const free=dry?nav.free:nav.amphibious;
 const clear=(a,b)=>free(a,b,.308)&&empty(people,a,b);
 if(clear(x,y))return {x,y};
 for(let r=.23;r<=reach;r+=min(.618,.187+r*.088)){
  const n=min(80,max(9,ceil(8*r)));
  for(let j=0;j<n;j++){
   const a=PI*2*(j/n+r*.17711),u=x+r*sin(a),v=y+r*cos(a);
   if(clear(u,v))return {x:u,y:v};
  }
 }
 return null;
}
export function createTravel(engine,p,wall,overhead=null){
 const nav=engine.walker,actors=engine.models?.onStreet??engine.models?.people;
 const ceiling=(x,y,z)=>Math.min(overhead?.ceiling(x,y,z)??Infinity,nav.bastion?.ceiling(x,y,z)??Infinity);
 const top=()=>wall.active?wallFloor(p.x,p.y):nav.support(p.x,p.y);
 const depth=()=>wall.active?0:nav.depth(p.x,p.y);
 const damp=(a,b,dt,k)=>a+(b-a)*(-Math.expm1(-dt*k));
 // Vertical coordinates are absolute. A downhill jump keeps its arc.
 let vertical=0,feet=null,queued=0,shake=0,bob=0,flightV=0,takeoff=null;
 let rising=0,airStart=0;
 function groundState(){
  const d=depth();
  p.wade=d;p.swim=smooth((d-.48)/.63);
  if(!p.swim)p.stroke=0;
 }
 function reset(){
  p.fly=false;p.airborne=false;p.hops=0;p.jumpWet=p.wade=p.swim=p.stroke=0;
  vertical=flightV=rising=airStart=bob=queued=shake=0;
  takeoff=feet=null;p.altitude=0;
  groundState();p.eye=top()+head;
 }
 function leap(){
  if(p.fly||p.hops>=2||queued)return false;
  if(p.airborne&&p.hops===1&&airStart<.098){
   // A very quick second tap is buffered, not swallowed by the first frame.
   queued=.12;return true;
  }
  const under=top();
  if(!p.airborne){feet=under;airStart=0;p.jumpWet=p.swim}
  const wet=p.jumpWet;
  p.airborne=true;p.hops++;queued=0;
  vertical=p.hops===1?6.79-2.39*wet:6.23;
  p.wade=p.swim=p.stroke=0;
  bob=0;shake=0;
  return true;
 }
 function onWall(x,y,r=0){
  return x>=bounds.x0-r&&x<=bounds.x1+r&&y>=bounds.y0-r&&y<=bounds.y1+r;
 }
 function release(){
  if(!p.fly)return null;
  if(wall.active&&onWall(p.x,p.y,.6)){
   wall.step(p,0,0);reset();return 'wall';
  }
  const landing=nearby(nav,actors,p.x,p.y,42);
  if(wall.active){
   if(!landing){
    p.x=takeoff.x;p.y=takeoff.y;reset();return 'return';
   }
   const {yaw,pitch}=p;
   wall.exit(p);p.yaw=yaw;p.pitch=pitch;
  }
  if(!landing&&takeoff){
   const h=takeoff;
   takeoff=null;
   const alt=nearby(nav,actors,h.x,h.y,7);
   Object.assign(p,alt||h);
  }else if(landing)Object.assign(p,landing);
  reset();
  return landing?'here':'return';
 }
 function lift(){
  if(p.fly)return false;
  const z=top()+head;
  const under=ceiling(p.x,p.y,z);
  if(Number.isFinite(under))return false;
  const old={x:p.x,y:p.y},jumpHeight=p.airborne?p.eye:z;
  reset();p.eye=max(z,jumpHeight);p.fly=true;
  takeoff=old;
  rising=3.24;flightV=0;
  return true;
 }
 function groundHere(x,y){
  const z=nav.ground(x,y),liquid=nav.world.level(x,y);
  // In free flight the water surface, including a lake below z=0, is a floor.
  return max(z,liquid> -1?liquid:-Infinity);
 }
 function clearance(x,y){
  const s=groundHere(x,y);
  let roof=max(overhead?.roof(x,y)??-Infinity,nav.bastion?.roof(x,y)??-Infinity);
  if(onWall(x,y))roof=max(roof,wallFloor(x,y));
  if(!nav.amphibious(x,y,.26)){
   // The archive contains visual town houses beyond street bounds. Their
   // courtyards are valid airspace, but may never become landing pads.
   const street=y<306&&x*x+(y+154)**2<471**2;
   roof=max(roof,s+(street?(abs(x)<20&&abs(y)<20?55:18):5.3));
  }
  return max(roof+.586,s+1.14);
 }
 function excludeTower(eye){
  if(p.y<spireXY[1]-153)return;
  const dx=p.x-spireXY[0],dy=p.y-spireXY[1];
  const limit=spireRadius(eye),d=hypot(dx,dy);
  if(d>=limit)return;
  if(!d){p.y=spireXY[1]-limit;return}
  p.x=spireXY[0]+dx*limit/d;p.y=spireXY[1]+dy*limit/d;
 }
 // Projection onto the oblique stonework can add northward motion.
 // Bound the complete displacement, including that correction. Re-test
 // the bend where the oblique walls join the perimeter after clipping.
 function airStep(dx,dy,limit){
  const [x,y]=contain(p.x+dx,p.y+dy);
  const d=hypot(x-p.x,y-p.y);
  if(d<=limit+1.e-9)return [x,y];
  const s=limit/d;
  const trial=contain(p.x+s*(x-p.x),p.y+s*(y-p.y));
  if(hypot(trial[0]-p.x,trial[1]-p.y)<=limit+1.e-9)return trial;
  let l=0,r=s,best=[p.x,p.y];
  for(let k=0;k<14;k++){
   const m=(l+r)*.5,a=contain(p.x+m*(x-p.x),p.y+m*(y-p.y));
   if(hypot(a[0]-p.x,a[1]-p.y)<=limit){l=m;best=a}else r=m;
  }
  return best;
 }
 function fly(dx,dy,dt,climb,boost){
  // Integrate the lift analytically. A late frame should end at the same
  // hover height as a run of short frames, even on the first take-off.
  let change;
  if(!climb&&rising>0){
   const k=6.68,v=k*rising-flightV,f=exp(-k*dt);
   const next=(rising+v*dt)*f;
   flightV=(flightV+k*v*dt)*f;
   if(next<.0001){change=rising;rising=flightV=0}
   else {change=rising-next;rising=next}
  }else{
   const target=climb*(boost?83:18),k=climb?9:16,prev=flightV;
   rising=0;
   flightV=damp(prev,target,dt,k);
   change=target*dt+(prev-flightV)/k;
   if(!climb&&abs(flightV)<.001)flightV=0;
  }
  // Sweep the low part of a flight. Neither a slow frame nor a diagonal
  // key combination can skip the limit or send the player below the floor.
  let z=p.eye;
  const steps=max(1,ceil(hypot(dx,dy)/.58)),stepLength=hypot(dx,dy)/steps;
  for(let j=0;j<steps;j++){
   const [x,y]=airStep(dx/steps,dy/steps,stepLength);
   const current=clearance(p.x,p.y),next=clearance(x,y);
   const v=max(current,z+change/steps);
   if(next<=v+.693){
    p.x=x;p.y=y;z=max(v,next);
   }else{
    // Each slide is a new projected candidate. Taking one safe axis
    // from each of two candidates can move through a diagonal wall.
    const [ax,ay]=airStep(x-p.x,0,stepLength),[bx,by]=airStep(0,y-p.y,stepLength);
    const a=clearance(ax,ay),b=clearance(bx,by);
    if(a<=v+.693&&(ax!==p.x||ay!==p.y)&&(b>v+.693||abs(dx)>abs(dy)||by===p.y)){
     p.x=ax;p.y=ay;z=max(a,v);
    }else if(b<=v+.693){p.x=bx;p.y=by;z=max(v,b)}else z=v;
   }
   excludeTower(z);
  }
  p.eye=min(3600,z);
  p.altitude=max(0,p.eye-groundHere(p.x,p.y));
 }
 function move(dx,dy,dt,bend,fast,climb,escort=false,reduced=false){
  if(p.fly){fly(dx,dy,dt,climb,fast);return}
  const ox=p.x,oy=p.y,before=top(),oldEye=p.eye;
  const count=p.airborne?max(1,ceil(max(hypot(dx,dy)/.143,dt*63))):1;
  const h=dt/count;
  let floor=before;
  for(let i=0;i<count;i++){
   const x=p.x,y=p.y;
   if(dx||dy){
    if(wall.active)wall.step(p,dx/count,dy/count);
    else nav.step(p,dx/count,dy/count,actors,!escort);
   }
   floor=top();
   if(p.airborne){
    airStart+=h;
    if(queued&&airStart>=.098){queued=0;leap()}
    const under=ceiling(p.x,p.y,floor+head);
    const crown=under-.186-head;
    if(crown<feet-.033&&feet>floor+.033){
     // Do not enter the side of a low arch high in the second leap.
     p.x=x;p.y=y;floor=top();
    }
    const limit=x===p.x&&y===p.y&&crown<feet-.033?
       ceiling(x,y,floor+head)-.186-head:crown;
    feet+=vertical*h-gravity*h*h*.5;
    vertical-=gravity*h;
    if(feet>limit){feet=limit;vertical=min(vertical,0)}
    if(feet<=floor+.0002&&vertical<=0){
     p.airborne=false;p.hops=0;p.jumpWet=0;
     shake=reduced?0:min(.062,max(0,-vertical-3)*.009);
     queued=0;feet=null;airStart=vertical=0;
    }else feet=max(feet,floor);
   }
  }
  if(p.airborne){
   const surface=nav.world.level(p.x,p.y);
   p.eye=max(feet+head,surface> -1?surface+.409:-Infinity);
   return;
  }
  groundState();
  const distance=hypot(ox-p.x,oy-p.y);
  if(p.swim>.02){
   p.stroke+=distance/(fast?6.5*.47:3.6*.72);
   bob=damp(bob,sin(2*PI*p.stroke)*.032*p.swim*min(1,distance/(dt*.84)),dt,12);
  }else bob=damp(bob,0,dt,14);
  const low=bend*(1.-smooth((p.wade-.106)/.722));
  const delta=shake*(1-p.swim);
  shake*=exp(-17.8*dt);
  const wanted=floor+head-.65*low+(reduced?0:bob)-delta;
  p.eye=damp(clamp(oldEye,wanted-.18,wanted+.178),wanted,dt,22);
  if(p.wade>0)p.eye=max(p.eye,nav.world.level(p.x,p.y)+.446);
  p.eye=max(p.eye,floor+.89);
 }
 reset();
 return {reset,move,leap,lift,release};
}

