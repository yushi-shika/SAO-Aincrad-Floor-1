// Scene clocks use metres and seconds, Z up, plus Y north. The people in
// the walk use the same metres per stride and phase offsets as the film.
import {Vector3,Quaternion,Euler} from '../../../work/node_modules/three/build/three.module.js';
import {free,step} from './traverse.js';
import {cityStock} from './city-stock.js';
import {residentHours} from './resident-hours.js';
import {flock} from './flock.js';
import {crossing} from './roadlife.js';
import {attention} from './attention.js';
import {createVoices} from './companion-voice.js';
import {createExpression} from './expression.js';
import {regait} from './gait.js';
import {gestures,handPose} from './roadlife-gestures.js';
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin,clamp=x=>Math.max(0,Math.min(1,x));
const fraction=x=>x-Math.floor(x);
const angleY=new Vector3(0,1,0),angleZ=new Vector3(0,0,1);
const p3=new Vector3(),qa=new Quaternion(),qb=new Quaternion(),euler=new Euler();
const recoil=[[-.73,0],[-.424,-.173],[-.216,.032],[-.074,.423],[0,.529],[.084,.361],[.422,-.153],[.746,.068],[1.13,-.022],[1.459,0]];
function striker(sec){
 let s=(sec+900-33)%900;
 if(s>898.6)s-=900;
 const d=s-2.35*Math.max(0,Math.min(2,Math.floor((s+.73)/2.35)));
 if(d<=-.73||d>=1.459)return 0;
 let i=1;
 while(i<recoil.length-1&&d>recoil[i][0])i++;
 const [a,v]=recoil[i-1],[b,w]=recoil[i];
 const u=clamp((d-a)/(b-a));
 return v+(w-v)*u*u*(3-2*u);
}
// Rather than resetting pedestrians after the camera cut, continue the two
// lanes around a turn at either end. Position and tangent are continuous.
const left=-112.88,right=-54.76,m=1.941,r=1.671,norm=right-left,arc=pi*r,lap=2*(norm+arc);
function roadPose(a,d){
 let h;
 if(d<norm){a[0]=left+d;a[1]=m+r;h=pi/2}
 else if(d<norm+arc){
  let f=(d-norm)/r;a[0]=right+r*sin(f);a[1]=m+r*cos(f);h=pi/2-f;
 }else if(d<2*norm+arc){a[0]=right-(d-norm-arc);a[1]=m-r;h=-pi/2}
 else {
  let f=(d-2*norm-arc)/r;a[0]=left-r*sin(f);a[1]=m-r*cos(f);h=-pi/2-f;
 }
 a[6]=sin(h/2);a[7]=cos(h/2);
 return h;
}
function person(ob,t){
 const {pose:a,props:q,rig,motion}=ob;
 const duration=q.beat||q.cycle[0],phase=q.beat?q.offset/tau:q.cycle[1]/duration;
 const walk=q.role==='walk'&&!q.roadlife,pace=q.pace;
 // The lanes share a cruising speed after the film finishes. Keep stride
 // length constant through the gradual change of cadence.
 let age=t;
 if(q.roadwalk){
  const dt=Math.max(0,t-48),ramp=Math.min(1,dt/12);
  age+=(.962/Math.abs(pace)-1)*(Math.min(dt,12)*ramp*ramp*(1-ramp*.5)+Math.max(0,dt-12));
 }
 const unit=fraction(age/duration+phase),angle=unit*tau;
 a[3]=angle;
 if(walk){
  const [x,y,z,yaw]=q.bind;
  const d=pace*age;
  if(q.roadwalk){
   ob.track=(Math.abs(d)+(q.roadwalk[0]>0?x-left:right-x+norm+arc))%lap;
   if(ob.track<0)ob.track+=lap;
   ob.heading=roadPose(a,ob.track);
  }else {
   const f=d/ob.radius,theta=f+yaw;
   ob.heading=theta;
   a[0]=x*cos(f)-y*sin(f);a[1]=x*sin(f)+y*cos(f);
   a[6]=sin(theta*.5);a[7]=cos(theta*.5);
  }
 }
 if(rig){
  const [base,count]=motion;
  a[11]=base+unit*count;
  let s=(unit-rig.blink)*duration-.013;
  a[16]=.94*Math.exp(-Math.pow(s/(s<0?.045:.068),2));
  a[17]=rig.pelvis;a[18]=rig.gown?1:0;
  a[19]=walk?1:'sit read talk listen'.split(' ').includes(q.role)?2:0;
 }
}
// Distances are measured along each authored path. At a bend the side
// chosen to pass a stationary visitor therefore stays the same, even as
// the character's forward vector turns through 180 degrees.
function relativeToPath(ob,p) {
 const {pose:a,props:q}=ob;
 if(q.roadwalk) {
  const y=p.y-m, beyond=p.x>right?p.x-right:p.x<left?p.x-left:0;
  let at;
  if(beyond>0) at=norm+r*Math.atan2(beyond,y);
  else if(beyond<0) at=2*norm+arc+r*Math.atan2(-beyond,-y);
  else at=y>=0?p.x-left:norm+arc+right-p.x;
  return [(at-ob.track+1.5*lap)%lap-.5*lap,Math.hypot(beyond,y)-r];
 }
 const sign=Math.sign(q.pace);
 const along=sign*Math.atan2(a[0]*p.y-a[1]*p.x,a[0]*p.x+a[1]*p.y)*ob.radius;
 return [along,sign*(ob.radius-Math.hypot(p.x,p.y))];
}

// Position and local X at a signed distance down the route.
// Evaluate before any displacements, so the cast order cannot affect it.
function predicted(ob,travel) {
 const {pose:a,props:q}=ob;
 if(q.roadwalk) {
  const v=[];
  const h=roadPose(v,(ob.track+travel+lap)%lap);
  return [v[0],v[1],cos(h),sin(h)];
 }
 const f=Math.sign(q.pace)*travel/ob.radius;
 return [a[0]*cos(f)-a[1]*sin(f),a[0]*sin(f)+a[1]*cos(f),
         cos(ob.heading+f),sin(ob.heading+f)];
}
function curve(u) {
 const s=clamp((3.18-Math.abs(u))/2.64);
 return s*s*(3-2*s);
}

// The walking actors swing their arms outside the radius of their
// standing pose. The three hand baskets need additional clearance.
const personal=ob=>ob.trug?1.15:.85;
const space=(a,b)=>1.15+(a.trug?.13:0)+(b.trug?.13:0);
const shoulder=ob=>ob.trug?.63:.50;
// Try the short side first, but prefer a clear path over squeezing between
// someone and a bench. The choice is latched until the encounter is over.
function choose(ob,walkers,along,lateral) {
 const preferred=lateral>0?-1:1;
 let best=Infinity,chosen=preferred;
 const peers=[];
 for(const other of walkers) {
  if(other===ob || Math.hypot(other.pose[0]-ob.pose[0],other.pose[1]-ob.pose[1])>14)continue;
  peers.push(other);
 }
 for(const sign of [preferred,-preferred]) {
  const shift=sign*Math.min(ob.trug?1.43:1.16,Math.max(0,personal(ob)+sign*lateral))*curve(Math.abs(lateral)+.95);
  if(sign!==preferred && Math.abs(shift-lateral)<.72)continue;
  let cost=Math.abs(shift);
  for(let n=-6;n<=6;n++) {
   const d=n*.34;
   const [x,y,nx,ny]=predicted(ob,along+d);
   const offset=shift*curve(d-.21),px=x+nx*offset,py=y+ny*offset;
   if(!free(px,py,shoulder(ob)))cost+=3;
   const time=(along+d)/Math.abs(ob.props.pace);
   if(time>0)for(const peer of peers){
    const [u,v]=predicted(peer,Math.abs(peer.props.pace)*time);
    cost+=10*Math.max(0,space(ob,peer)-Math.hypot(px-u,py-v));
   }
  }
  cost+=12*Math.max(0,.72-Math.abs(shift-lateral));
  if(cost<best){best=cost;chosen=sign}
 }
 return chosen;
}

function makeWay(ob,walkers,visitor,dt,cut,velocity) {
 const a=ob.pose;
 let state=cut?null:ob.passing;
 const fast=!cut&&velocity.x**2+velocity.y**2>6.25;
 if(!state && Math.hypot(visitor.x-a[0],visitor.y-a[1])>(fast?25:3.6))return null;
 let [along,lateral]=relativeToPath(ob,visitor);
 if(fast){
  const hit={},future={};
  const d=crossing(visitor,velocity.x,velocity.y,t=>{
   const [x,y,nx,ny]=predicted(ob,t*Math.abs(ob.props.pace));
   future.x=x;future.y=y;future.nx=nx;future.ny=ny;return future;
  },hit);
  if(hit.time>0&&d<personal(ob)+.11){
   const s=hit.time*Math.abs(ob.props.pace);
   const [,,nx,ny]=predicted(ob,s);
   along=s;lateral=-hit.x*nx-hit.y*ny;
  }
 }
 if(!state) {
  if(along>3.18 || along< -personal(ob) || Math.abs(lateral)>personal(ob))return null;
  // If someone is crossing the lane, step towards the side they will
  // have left by the time the two paths meet.
  const nx=cos(ob.heading),ny=sin(ob.heading);
  const closing=Math.abs(ob.props.pace)-velocity.x*ny+velocity.y*nx;
  const lead=Math.min(.58,Math.max(0,along/Math.max(.1,closing)));
  const crossing=lateral+lead*(velocity.x*nx+velocity.y*ny);
  state={side:choose(ob,walkers,along,crossing),offset:0,rate:0,turn:0,dx:0,dy:0,phase:0};
  if(!cut){
   state.x=state.ax=ob.prevX;
   state.y=state.ay=ob.prevY;
  }
 }
 const {side}=state;
 const width=Math.min(ob.trug?1.43:1.16,Math.max(0,personal(ob)+side*lateral));
 const influence=curve(along)*curve(Math.abs(lateral)+.95);
 const target=side*width*influence;
 const old=state.offset;
 // Critical damping keeps passing trajectories continuous while the player
 // is also walking. Cap the lateral speed if the visitor suddenly sprints.
 if(cut)state.offset=target;
 else {
  const omega=7.35,k=Math.exp(-omega*dt);
  const delta=old-target,b=state.rate+omega*delta;
  const update=target+(delta+b*dt)*k;
  const speed=fast?1.35:.74,accel=(fast?4.2:2.6)*dt;
  const v=Math.max(-speed,Math.min(speed,(state.rate-b*omega*dt)*k));
  const next=state.rate+Math.max(-accel,Math.min(accel,v-state.rate));
  const limit=Math.max(.5*accel,Math.abs(.5*(next+state.rate)))*dt;
  state.offset=old+Math.max(-limit,Math.min(limit,update-old));
  state.rate=next;
 }
 const nx=cos(ob.heading),ny=sin(ob.heading);
 // Near scenery, never move someone through a wall to make room. Stop the
 // side step at the available clearance, independent of the visitor's body.
 if(!free(a[0]+nx*state.offset,a[1]+ny*state.offset,shoulder(ob))) {
  let low=0,high=state.offset;
  for(let n=0;n<11;n++) {
   const mid=(low+high)*.5;
   if(free(a[0]+nx*mid,a[1]+ny*mid,shoulder(ob)))low=mid;else high=mid;
  }
  state.offset=low;
  if(state.rate*side>0)state.rate=0;
 }
 if(!influence && Math.abs(state.offset)+Math.abs(state.rate)+Math.abs(state.turn)+
    Math.abs(state.dx)+Math.abs(state.dy)+Math.abs(state.phase)<.0002)return null;
 return state;
}

// Yield ahead of contact, filtering acceleration in the same world units
// as the player's walking controls. When stopped by an unexpected crossing,
// the forward stride winds down instead of skating into the observer.
function advanceWalker(ob,s,x,y,nx,ny,visitor,velocity,body,dt) {
 const {pose:a,props:q,motion}=ob;
 const px=s.x,py=s.y;
 const keep=1-Math.min(1-Math.exp(-5*dt),.33*dt/Math.max(.001,Math.hypot(s.dx,s.dy)));
 let vx=(x+s.dx*keep-px)/dt,vy=(y+s.dy*keep-py)/dt;
 const dx=visitor.x-px,dy=visitor.y-py,d=Math.hypot(dx,dy);
 if(d>.0001&&d<2.45) {
  const closing=(vx-velocity.x)*dx+(vy-velocity.y)*dy;
  const approach=(vx*dx+vy*dy)/d;
  if(closing>0 && approach>0) {
   const eta=(d-(ob.trug?.955:.61))*d/closing;
   const closest=closing/((vx-velocity.x)**2+(vy-velocity.y)**2);
   const gap=Math.hypot(dx-(vx-velocity.x)*closest,dy-(vy-velocity.y)*closest);
   const caution=clamp(1-eta/.42)*clamp(((ob.trug?1.24:.90)-gap)/.37);
   vx-=approach*caution*dx/d;vy-=approach*caution*dy/d;
  }
 }
 if(s.vx!==undefined) {
  const dv=Math.hypot(vx-s.vx,vy-s.vy);
  if(dv>dt*3.2) {
   vx=s.vx+(vx-s.vx)*dt*3.2/dv;
   vy=s.vy+(vy-s.vy)*dt*3.2/dv;
  }
 }
 step(s,vx*dt,vy*dt,body);
 s.vx=(s.x-px)/dt;s.vy=(s.y-py)/dt;
 s.dx=s.x-x;s.dy=s.y-y;
 // Remove the authored bend itself from the additional passing turn.
 const ux=s.vx-(a[0]-s.ax)/dt,uy=s.vy-(a[1]-s.ay)/dt;
 const turn=Math.atan2(ux*nx+uy*ny,Math.abs(q.pace));
 const rotate=(turn-s.turn)*(1-Math.exp(-dt*6));
 s.turn+=Math.max(-1.47*dt,Math.min(1.47*dt,rotate));

 // Match the gait and hand load to the distance actually covered. Recover
 // the original cycle gently after passing and keep sample times repeatable.
 const odometer=Math.hypot(s.x-px,s.y-py)-Math.hypot(a[0]-s.ax,a[1]-s.ay);
 const stride=Math.abs(q.pace)*(q.beat||q.cycle[0]);
 s.phase+=odometer/stride;
 s.phase-=Math.round(s.phase);
 const sync=dt*(.014+.247*clamp((d-1.1)/2.4));
 s.phase-=Math.max(-sync,Math.min(sync,s.phase));
 if(s.phase!==0){
  const unit=fraction(a[3]/tau+s.phase);
  a[3]=unit*tau;a[11]=motion[0]+unit*motion[1];
 }
}

// A preview can be invalid once both neighbours change course in the
// same tick. Resolve against their actual foot positions and feed the
// correction into the damped motion so it persists through the next tick.
function separate(walkers,crowd,observer){
 const body=[observer];
 function shift(ob,x,y){
  const a=ob.pose;
  const side=x*cos(ob.heading)+y*sin(ob.heading)<0?-1:1;
  const s=ob.passing??={side,offset:0,rate:0,turn:0,dx:0,dy:0,phase:0,x:a[0],y:a[1],ax:a[0],ay:a[1]};
  observer.reach=ob.reach;
  const u=s.x,v=s.y;
  step(s,x,y,body);
  s.dx+=s.x-u;s.dy+=s.y-v;
  ob.pose[0]=s.x;ob.pose[1]=s.y;
 }
 for(let pass=0;pass<7;pass++){
  let clear=true;
  for(const a of walkers){
   if(!a.passing)continue;
   const ux=a.pose[0]-observer.pose[0],uy=a.pose[1]-observer.pose[1];
   const d0=Math.hypot(ux,uy),skin=(a.reach??.32)+.290025;
   // Float32 render poses can round a touch inwards. Retain a sub-pixel
   // buffer so the next moving circle starts on the outside of its arc.
   if(d0<skin&&d0>.00001){
    const n=(skin-d0)/d0;
    shift(a,ux*n,uy*n);
   }
   for(const b of crowd){
    if(a===b || (b.passing&&b.row<a.row))continue;
    const dx=a.pose[0]-b.pose[0],dy=a.pose[1]-b.pose[1];
    if(Math.abs(dx)>1.42||Math.abs(dy)>1.42)continue;
    const moving=b.props.role==='walk';
    const d=Math.hypot(dx,dy);
    // Two laden walkers can start abreast in their original lanes.
    // Blend in extra room as their sidestep develops.
    const ease=Math.max(a.passing.room||0,b.passing?.room||0);
    const clearance=moving ? 1.07+(space(a,b)-1.07)*ease : a.trug?1.072:.94;
    const gap=clearance-d;
    if(gap<.00001||d<.00001)continue;
    const f=gap/(moving?2*d:d);
    shift(a,dx*f,dy*f);
    if(moving)shift(b,-dx*f,-dy*f);
    clear=false;
   }
  }
  if(clear)break;
 }
}

function passVisitor(walkers,crowd,visitor,dt,cut,velocity) {
 for(const ob of walkers)ob.passing=makeWay(ob,walkers,visitor,dt,cut,velocity);
 const observer={props:{role:'walk'},pose:[visitor.x,visitor.y]};
 const body=[observer];
 for(const ob of walkers){
  const {pose:a,heading,passing:s}=ob;
  ob.prevX=a[0];ob.prevY=a[1];
  if(!s)continue;
  observer.reach=ob.reach;
  s.room=cut?1:Math.min(1,(s.room||0)+dt*4.35);
  const nx=cos(heading),ny=sin(heading);
  const x=a[0]+s.offset*nx,y=a[1]+s.offset*ny;
  if(s.x===undefined){s.x=x;s.y=y}
  else advanceWalker(ob,s,x,y,nx,ny,visitor,velocity,body,dt);
  s.ax=a[0];s.ay=a[1];
  a[0]=s.x;a[1]=s.y;
  const angle=(heading+s.turn)*.5;
  a[6]=sin(angle);a[7]=cos(angle);
 }
 separate(walkers,crowd,observer);
}
const key=new Float64Array(6);
function basket(ob,t){
 const a=ob.pose,h=ob.props.hand_keys,p=ob.parent.pose;
 if(ob.props.parcel){
  const n=Math.floor(p[11]),w=p[11]-n;
  const k=ob.parent.stock[n],l=ob.parent.stock[n+1]||k;
  for(let i=0;i<5;i++)key[i]=k[i]+(l[i]-k[i])*w;
  qa.fromArray(p,4);
  p3.set(key[0],key[1],key[2]).multiplyScalar(p[8]).applyQuaternion(qa);
  a[0]=p[0]+p3.x;a[1]=p[1]+p3.y;a[2]=p[2]+p3.z;
  qa.multiply(qb.setFromEuler(euler.set(key[3],0,0))).toArray(a,4);
  a[8]=a[9]=a[10]=key[4]*p[8];
  return;
 }
 const u=p[3]/tau*(h.length/6),l=6*Math.floor(u),r=(l+6)%h.length,w=fraction(u);
 for(let j=0;j<6;j++)key[j]=h[l+j]+w*(h[r+j]-h[l+j]);
 qa.fromArray(p,4);
 p3.set(key[0]*p[8],key[1]*p[9],key[2]*p[10]).applyQuaternion(qa);
 a[0]=p[0]+p3.x;a[1]=p[1]+p3.y;a[2]=p[2]+p3.z;
 qb.setFromEuler(euler.set(key[3],key[4],key[5]));
 qa.multiply(qb).toArray(a,4);
 a[8]=a[9]=a[10]=1;
}
function civic(ob,t,localHour){
 const a=ob.pose,p=ob.props;
 if(ob.k==='T12'){
  const initial=ob.yaw,theta=initial+.234*t,phase=2*initial;
  a[2]=ob.base[2]+.022*(sin(phase+tau*t/3.75)-sin(phase));
  a[6]=sin(theta/2);a[7]=cos(theta/2);
 }else if(ob.k==='T13'){
  const seconds=localHour==null?16*3600+2700-33+t:localHour*3600;
  const h=(seconds*p.turns_per_day/86400)*tau;
  qa.setFromAxisAngle(angleZ,p.dial_yaw).multiply(qb.setFromAxisAngle(angleY,h)).toArray(a,4);
 }else qa.setFromAxisAngle(angleY,striker(t)).toArray(a,4);
}
export function cast(models,motions,sun=null){
 const shafts=[],axisX=new Vector3(1,0,0);
 const clock=[],people=[],birds=[],carried=[],names=new Map(),objects=[],groups=new Map();
 for(const o of models){
  const id=o.i,k=o.k,rig=motions.cast.find(v=>v.number===id);
  const rows=[];
  for(const p of o.instances){
   const props=p[14],a=new Float32Array(k==='C01'?20:16);
   a.set(p.slice(0,3),0);a.set(p.slice(3,7),4);a.set(p.slice(7,10),8);a.set(p.slice(10,13),12);
   if(props.counter){
    a[3]=-props.counter[0];a[11]=props.counter[1];
   }
   const row=objects.length;
   const item={k,id,base:p,pose:a,props,rig,row,yaw:2*Math.atan2(p[5],p[6]),radius:Math.hypot(p[0],p[1]),moving:false};
   if(k==='C01'||k==='C02'){
    item.moving=true;
    if(k==='C01'){
     if(props.district&&['sit','talk','listen'].includes(props.role))item.reach=.75;
     item.motion=rig.motions[props.role];people.push(item);names.set(props.name,item);
    }else birds.push(item);
   }else if(k==='C06'){carried.push(item);item.moving=true}
   else if(k==='T12'||k==='T13'||k==='T14'){clock.push(item);item.moving=true}
   else if(k==='F32'){shafts.push(item);item.moving=true}
   else if(props.sway){
    const [amp,period,phase,bias]=props.sway;
    a[3]=period;a[11]=phase;
    item.amp=amp;item.bias=bias;
   }else if(props.wave||o.props.wave){
    const [period,phase]=props.wave||o.props.wave;
    a[3]=period;a[11]=phase;
   }else if(k[0]==='G'||k==='V04'){
    const j=sin(row*.6841+id*.0318)*.5+.5;
    a[3]=3.14+2.38*j;a[11]=sin(.317*row+2.37*id)*pi;
   }else if(k==='V06'||k==='BG04'){
    a[3]=8.75;a[11]=(row*.643)%tau;
   }
   rows.push(item);objects.push(item);
  }
  groups.set(id,rows);
 }
 regait(motions,people,{own:true});
 gestures(motions,people,{rows:4094});
 for(const b of carried){
  b.parent=names.get(b.props.parent);
  if(!b.parent)throw Error('Detached trug');
  if(b.props.parcel)b.parent.reach=b.props.parcel==='crate'?.50:.458;
  else {b.parent.trug=true;b.parent.reach=.665}
 }
 const hours=residentHours(people,{sun}),stock=cityStock(objects);
 const onStreet=people.slice();
 const walkers=people.filter(a=>a.props.role==='walk'&&!a.props.roadlife);
 const doves=flock(birds,people.filter(a=>a.props.role==='walk'));
 const crowd=walkers.concat(people.filter(p=>p.props.role==='wait'&&!p.props.district));
 let walking=walkers,passing=crowd;
 // Keep onStreet stable: the navigation solver and landing tests retain
 // it across a frame. Selection changes only at a household boundary.
 function attendance(){
  onStreet.length=0;
  for(const a of people){
   if(!a.away)onStreet.push(a);
   else{a.passing=null;a.peers?.diverted?.delete(a)}
  }
  walking=walkers.filter(a=>!a.away);
  passing=crowd.filter(a=>!a.away);
 }
 const districts=new Map();
 const replies=new Map();
 for(const a of people)if(a.props.roadlife){
  const district=a.props.district;
  if(!districts.has(district))districts.set(district,[]);
  a.peers=districts.get(district);
  a.peers.push(a);
  if(a.props.stop?.host){
   const host=names.get('Road / '+district+' / '+a.props.stop.host);
   if(!host)continue;
   if(!replies.has(host))replies.set(host,[]);
   replies.get(host).push(a);
  }
 }
 const gaze=attention(people,motions,{replies,carried});
 const voices=createVoices(people,{attach:true}),expr=createExpression(gaze);
 const stage=people.find(a=>a.stage)?.stage;
 let now=-1,visiting=false,px=0,py=0,shownHour=null;
 const velocity={x:0,y:0};
 function advance(t,visitor=null,localHour=null){
  const flips=hours.update(t,localHour,visitor);
  if(flips){stock.sync(hours.closed);attendance();if(stage)stage.now=NaN}
  if(visitor?.fly)visitor=null;
  if(!flips&&t===now&&visiting===Boolean(visitor)&&(!visitor||visitor.x===px&&visitor.y===py)){
   if(localHour!==shownHour)for(const a of clock)if(a.k==='T13')civic(a,t,localHour);
   shownHour=localHour;return;
  }
  for(const a of people){
   person(a,t);
   if(a.props.roadlife){a.props.roadlife(a,t,a.away?null:visitor,a.away?null:a.peers);handPose(a,t)}
  }
  // A merchant acknowledges the actual arrival, even if the visitor had
  // to give way on the way in. The goods and shadows use this same pose.
  for(const [host,customers] of replies){
   if(host.away)continue;
   const p=host.pose,base=host.props.bind[3];
   let response=0,total=0;
   for(const guest of customers){
    if(guest.away)continue;
    const u=guest.stopBeat;
    if(!(u>0&&u<1))continue;
    const q=guest.pose,d=Math.atan2(q[0]-p[0],p[1]-q[1])-base;
    const w=clamp(Math.min((u-.076)/.25,(1-u)/.26));
    const angle=Math.max(-1.1,Math.min(1.1,Math.atan2(sin(d),cos(d))));
    const weight=w*w*(3-2*w);
    response+=angle*weight;total+=weight;
   }
   // Two callers can arrive at the same stall. Keep their joint
   // target between them, with the original ease for a single visit.
   const f=.5*(base+response/Math.max(1,total));
   p[6]=sin(f);p[7]=cos(f);
  }
  if(visitor){
   const dt=t-now;
   const cut=!visiting||dt<=0||dt>1.2||Math.hypot(visitor.x-px,visitor.y-py)>Math.max(3.2,18*dt+.4);
   if(cut)velocity.x=velocity.y=0;
   else {
    const mix=1-Math.exp(-dt*12);
    velocity.x+=((visitor.x-px)/dt-velocity.x)*mix;
    velocity.y+=((visitor.y-py)/dt-velocity.y)*mix;
   }
   passVisitor(walking,passing,visitor,cut?0:dt,cut,velocity);
   doves.update(t,cut?0:dt,visitor,velocity,cut);
   px=visitor.x;py=visitor.y;
  }else if(visiting)doves.update(t,0,null,null,true);
  visiting=Boolean(visitor);
  for(const a of birds)person(a,t);
  for(const a of carried)basket(a,t);
  for(const a of clock)civic(a,t,localHour);
  shownHour=localHour;
  for(const a of shafts){
   const [speed,phase]=a.props.spin;
   const angle=phase+speed*t+.037*sin(.438*t+phase)-.037*sin(phase);
   qa.setFromAxisAngle(angleZ,a.yaw).multiply(qb.setFromAxisAngle(axisX,angle)).toArray(a.pose,4);
  }
  // The dial can change without advancing scene time (paused or a cut).
  // Release previous customers and watchers before reusing a frozen pose.
  voices.update(t);
  gaze.update(t,visitor,flips>0);
  expr.update(t,visitor);
  now=t;
 }
 advance(0);
 return {groups,objects,people,birds,carried,clock,advance,gaze,expr,voices,hours,stock,onStreet};
}
