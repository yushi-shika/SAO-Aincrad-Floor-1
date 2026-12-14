import * as T from '../../../work/node_modules/three/build/three.module.js';
import {ease} from './wildwood-track.js';

const {sin,cos,abs,min,max,hypot,sqrt,floor,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const windowed=(t,rise,hold,end)=>ease(t/rise)*ease((end-t)/(end-hold));
// A cue can fall early or late in its own period. It never wraps while
// active, and the left and right ears do not share a clock.
function cue(t,period,phase){
 const n=floor(t/period);
 return t-(n+.143+.104*sin(phase+3.779*n))*period;
}
// The armature faces positive Y, with the lateral axis along X. The two
// body frames are both expressed in bind-space so their skins can overlap.
// All smaller structures use metres measured from their own joint.
export const hip=0,ribs=1,neck=2,head=3,jaw=4,nose=5,tail=6,ear=7,eye=9,limb=11,sprig=25,bones=26;

export function skeleton(){
 const joint=Array.from({length:bones},()=>new T.Matrix4());
 const tilt=new T.Matrix4(),tmp=new T.Matrix4(),rotation=new T.Euler();
 const muzzle=new T.Vector3();
 const p={joint,tilt,muzzle};
 function frame(k,x,y,z,pitch=0,roll=0,yaw=0,parent=-1){
  const m=joint[k].makeRotationFromEuler(rotation.set(pitch,roll,-yaw,'ZXY')).setPosition(x,y,z);
  if(parent>=0)m.premultiply(joint[parent]);
  return m;
 }
 function body(k,y,z,bind,pitch,breath){
  const m=frame(k,0,y,z,pitch);
  m.elements[0]+=breath;m.elements[10]+=.41*breath;
  m.multiply(tmp.makeTranslation(0,-bind,0));
 }
 function link(k,x,y,z,v,w,span){
  const a=v-y,b=w-z,l=max(.0001,hypot(a,b));
  joint[k].set(1,0,0,x,0,a/span,-b/l,y,0,b/span,a/l,z,0,0,0,1);
 }
 function chain(k,x,y,z,v,w,l1,l2,sign){
  const u=v-y,r=w-z,d=max(.0001,hypot(u,r)),e=min(d,l1+l2);
  const axial=(l1*l1-l2*l2+e*e)/(2*e);
  const flex=sign*sqrt(max(0,l1*l1-axial*axial));
  const a=y+u*axial/e-r*flex/d,b=z+r*axial/e+u*flex/d;
  link(k,x,y,z,a,b,l1);
  link(k+1,x,a,b,v,w,l2);
 }
 function pose(h,time){
  const {x,y,z,yaw,size,seed,watch,look,face,gather,step,reach,brace,fly,air,land,push}=h;
  const t=time+seed;
  const f=sin(yaw),c=cos(yaw);
  const dx=(h.ground(x+.175,y)-h.ground(x-.175,y))/.35;
  const dy=(h.ground(x,y+.175)-h.ground(x,y-.175))/.35;
  const right=c*dx-f*dy,forward=f*dx+c*dy;
  tilt.set(size*c,size*f,0,0,-size*f,size*c,0,0,size*right,size*forward,size,0,0,0,0,1);
  p.dx=dx;p.dy=dy;
  // Only a planted foot samples a crease in the ground. In flight the
  // feet follow the spine, not the undulation of every triangle below it.
  function floorAt(u,v){
   return (h.ground(x+size*(u*c+v*f),y+size*(-u*f+v*c))-z)/size-right*u-forward*v;
  }
  const recover=1-ease((time-h.rest)/.209);
  const stretch=h.run?h.pivot:recover;
  const flying=ease(push)*(1-ease(land));
  const listen=windowed(cue(t,8.843+.541*sin(seed),seed),.491,1.798,2.751);
  const foodTime=cue(t+2.16,6.523+.384*cos(seed),seed+1.264);
  const forage=windowed(foodTime,.78,3.516,4.052);
  const breath=sin(4.768*t+.323*sin(.84*t))+.141*sin(9.536*t+.319);
  const eating=forage*(1-listen)*(1-face)*(1-stretch);
  const scan=max(listen*.888,face)*(1-.934*stretch);
  const bite=windowed(cue(t+1.372,2.213,seed*.54),.19,1.153,1.579);
  const chew=(.5-.5*cos(21.85*t+.531*sin(3.23*t)))*(.38+.62*bite)*(1-stretch)*(1-.91*watch);
  const scent=sin(t*18.55+.926*sin(t*4.73))*(.33+.67*windowed(cue(t,2.931,3.141),.31,1.352,1.989));
  const bend=eating*(.921+.064*chew+.015*sin(t*3.419));
  const load=gather+brace+recover;
  const bow=flying*(1.-2.14*fly);
  const float=air+.051*flying;
  const backY=-.113-.039*reach+.01*bend+.021*load;
  const backZ=.157+.006*scan+.003*breath-.011*load+float-.019*bow;
  const shoulderY=.106-.007*scan+.012*bend+.021*stretch+.028*reach-.018*load;
  const shoulderZ=.17+.034*scan-.042*bend+.0034*breath-.031*load+float+.027*bow;
  body(hip,backY,backZ,-.117,-.074+.111*scan-.078*stretch,.005*breath);
  body(ribs,shoulderY,shoulderZ,.104,.057+.204*scan-.19*bend+.085*bow,.021*breath);
  const sag=.036*load;
  const headY=shoulderY+.079-.017*scan+.046*bend+.031*stretch;
  let headZ=shoulderZ+.076+.022*scan-.114*bend-.017*stretch+.011*bow+.0023*sin(2.732*t)+.16*sag;
  const pitch=-.046+.114*scan-.414*bend+.013*sin(1.822*t)+.018*chew+.076*bow-.022*stretch;
  const earCue=.119*sin(t*1.319)+.046*cos(t*3.313);
  const swivel=(.451*look+(.095+.156*listen)*sin(.919*t+.23*sin(1.653*t))+
     .066*cos(2.682*t)+.121*bend*sin(2.143*t))*(1-.863*stretch);
  frame(head,0,headY,headZ,pitch,.037*sin(1.141*t)+.055*look,swivel);
  joint[head].multiply(tmp.makeScale(1.055,.927,1.053));
  if(bend>.54){
   // Follow the ground at the chin and both whisker tips. The muzzle can
   // reach a different triangle from the shoulders on a sloping verge.
   let clearance=1;
   for(let i=-1;i<=1;i++){
    muzzle.set(.094*i,i?.094:.106,i?-.054:-.056).applyMatrix4(joint[head]);
    clearance=min(clearance,muzzle.z-floorAt(muzzle.x,muzzle.y));
   }
   const correction=max(0,.009-clearance);
   joint[head].elements[14]+=correction;headZ+=correction;
  }
  link(neck,0,shoulderY,shoulderZ,headY,headZ,.111);
  joint[neck].multiply(tmp.makeTranslation(0,-.104,0));
  frame(jaw,.0023*sin(21.85*t)*chew,-.0019*chew,-.0024*chew,-.023*chew,0,0,head);
  frame(nose,0,.0019*scent,.0026*scent+.00071*chew,0,0,0,head);
  // A stem is caught only once the mouth reaches the turf. A pause to
  // listen can pre-empt an entire grazing bout. Retain the blade for
  // the first few chews as the head rises again.
  if(bend>.821){
   if(time-h.nip>.49)h.bite=time;
   h.nip=time;
  }
  const pluck=ease((time-h.bite)/.192)*ease((.916+h.nip-time)/.763);
  const green=max(.0001,pluck*(1-face)*(1-stretch)*(.901+.117*chew));
  frame(sprig,0,.116,-.037,-.094-.084*scent+.159*chew,.053,0,jaw)
   .multiply(tmp.makeScale(green,green,green));
  const swish=windowed(cue(t+2.815,6.81,1.227*seed),.091,.143,.311);
  frame(tail,0,backY-.095,backZ-.014,.736+.215*stretch-.164*swish,0,.091*sin(2.685*t)+.229*swish);
  for(let j=0;j<2;j++){
   const s=j*2-1;
   const a=cue(t+s*1.114,4.276+.497*sin(seed+1.7*s),seed+4.13*s);
   const flick=windowed(a,.08,.116,.298)-.43*windowed(a-.203,.089,.128,.26);
   const settle=windowed(cue(t+1.865*s,7.465+.482*s,seed),.397,1.071,1.743);
   const fold=.378-.25*scan+.371*bend+.067*sin(2.375*t+s)+s*.083+.293*flick+.32*settle;
   const angle=mix(fold,1.263+.084*s+.098*cos(6.28*fly),stretch)-pitch;
   const cant=s*mix(.151+.045*sin(t*1.825+s)+.157*flick+.173*settle-.051*scan,.092,stretch);
   const turn=s*(.531+.168*settle+.19*flick)+earCue+.181*look;
   // Swivel round the pinna's own long axis. Turning at the skull
   // would make the tips cross as soon as the ears folded backwards.
   frame(ear+j,s*.024,-.001,.038,angle,cant,0,head).multiply(tmp.makeRotationZ(-turn));
   const blink=windowed(cue(t+1.318+s*.0036,6.742+.545*sin(seed),seed),.07,.106,.216)*(1-stretch);
   const socket=frame(eye+j,s*.0498,.0381,.0179,.233,0,s*1.196,head);
   socket.multiply(tmp.makeScale(1,1-.813*blink,1-.974*blink));
   // The two hind feet push together. The forefeet are offset: one
   // reaches for the ground a fraction of a stride before the other.
   const k=limb+7*j,side=s*.055,hand=s*.034;
   const tuck=ease((fly-.268)/.724);
   const extension=ease(fly/.219);
   const last=h.final?-.047:-.029,first=h.first?-.047:-.029;
   const sweep=h.run?h.run.catching/size:0;
   const trailing=-.482-.018*s;
   let toe=mix(first-h.lead,trailing,extension);
   toe=mix(toe,last+sweep-h.brake,tuck);
   const heelAngle=mix(mix(.074+(h.first?0:.26),2.061,ease(push*sqrt(push))),2.764,extension);
   const heel=mix(heelAngle,.074+(h.final?0:.26),ease((fly-.217)/.666));
   const over=ease((fly-.635)/.365);
   const ground=floorAt(side,toe);
   const pivoting=h.run&&s!==h.run.side;
   const foot=.0101+(ground+(pivoting?.032*step:0))*(1-reach)+
      reach*(.082+.047*extension)+.031*over*(1-brace);
   const ankleY=toe-.118*cos(heel),ankleZ=foot+.118*sin(heel);
   chain(k,side,backY,backZ,ankleY,ankleZ,.12,.137,1);
   link(k+2,side,ankleY,ankleZ,toe,foot,.118);
   frame(k+3,side,toe,foot,-2.467*extension*(1.-ease((fly-.324)/.422)));
   const before=(h.first?.148:.111)+s*.013;
   const after=(h.final?.148:.111)+s*.013;
   const lift=ease((fly-.131+s*.056)/.519);
   const leave=ease(push);
   const gatherY=.181+.023*s;
   const palm=mix(mix(before-h.lead,gatherY,leave),after+sweep-h.brake,lift);
   const touch=1-ease((fly-.716+s*.034)/.25);
   const pad=.0098+floorAt(hand,palm)*(1-reach)+.046*step+.114*leave*touch+.059*reach;
   const wristAngle=.87*leave*touch-.029-.87*reach*lift;
   const by=palm-.047*cos(wristAngle),bz=pad+.047*sin(wristAngle)+.0082;
   chain(k+4,hand,shoulderY+.015,shoulderZ-.008,by,bz,.087,.112,-1);
   frame(k+6,hand,palm,pad,-wristAngle);
  }
  for(let i=0;i<bones;i++)joint[i].premultiply(tilt);
  muzzle.set(0,.121,-.024).applyMatrix4(joint[nose]);
  return p;
 }
 p.pose=pose;
 return p;
}
