// A form is at the grassy lip of a lane. Measured in metres from the town,
// heading clockwise from north. Each form opens into a surveyed 15 m glade.
// The last two columns are adult size and a warm/cool coat bias.
import {ground as orchard} from './traverse.js';
import {cover} from './wildwood-shelter.js';
const {sin,cos,hypot,atan2,abs,PI,min,max,sqrt,floor}=Math;
export const forms=[
 // east, north, bearing INTO the glade, resting bearing, size, coat
 [13.095,420.209,-1.342,-3.17,1.068,.36],     // first opening after the fruit trees
 [49.052,642.632,1.565,3.35,.964,-.58],      // long grass before the crest
 [-101.382,863.984,-.002,-1.87,1.014,-.12],  // west branch, grass bank
 [107.044,863.475,2.821,4.49,1.03,.67],      // east branch, sunward lip
 [-62.398,955.253,.979,2.65,.952,.24],       // drovers' path at the barley
 [32.892,1104.242,-1.456,-3.29,1.096,-.32],  // central road, flax
 [-325.939,863.568,-2.713,1.36,.994,.68],    // western fields
 [447.789,851.63,2.859,4.27,1.016,-.26],    // across the cart track
 [244.923,1035.464,-2.142,-.29,1.047,-.82],  // below the apiary
 [-639.984,683.798,1.103,2.61,.969,.48],      // harvested rows
 [580.703,654.043,-.962,-2.57,1.022,.06],
 [-101.323,1356.272,.083,1.84,1.03,.88],    // up the flax slope
 [77.89,1513.652,2.793,4.28,1.059,-.52],    // path across the little valley
 [55.558,1676.473,-.93,-2.57,.95,.56],
 [1277.293,2160.523,-3.61,-2.13,1.054,-.75],// lavender hill
 [-302.06,2489.86,-.52,1.31,1.006,.093],   // mountain turn
 [58.8,2545.869,.016,-1.85,.973,-.41],
 [5.995,857.677,-1.799,3.082,1.084,.12]     // centre fork, by the meadow flowers
];
export function ease(t){t=min(1,max(0,t));return t*t*(3-2*t)}
const turn=a=>atan2(sin(a),cos(a));
export function newHare(ctx,form,i){
 const [x,y,bearing,yaw,size,coat]=form;
 // These two clearings lie entirely on the orchard's original triangle
 // ribbon. The polar landscape is buried under that ribbon for the join.
 const ground=y<734&&abs(x)<76?orchard:ctx.world.height;
 return {x,y,z:ground(x,y),ground,yaw,size,coat,seed:3.72+i*8.137,cover:cover[i],
   homeX:x,homeY:y,homeYaw:yaw,cx:x+7.27*sin(bearing),cy:y+7.27*cos(bearing),
   still:0,bite:-10,nip:-10,rest:-10,last:NaN,vx:0,vy:0,pace:0,accel:0,watch:0,look:0,face:0,run:null,quiet:-10,alert:-10,bouts:0};
}
// Pivot about the inside hind foot. Pick one landing line, entirely
// within the open disc. Score passing clearance as well as final distance:
// on a fast approach a transverse escape clears the trail much sooner.
function depart(ctx,h,t,eye,speed,dt){
 const {x,y,cx,cy,seed,size,vx,vy}=h;
 const dx=x-eye.x,dy=y-eye.y,az=atan2(dx,dy);
 const fast=ease((speed-2.1)/7.7),n=seed+7.391*h.bouts;
 // A dash from a standing start needs a quick, low first bound. Let
 // the initial reaction start inside this frame when the visitor lunges.
 const rush=ease((speed-3.1)/5.1)*ease((.589*speed-hypot(dx,dy))/max(.1,.284*speed));
 const early=min(.028,.419*dt)*rush;
 const bounds=3+(sin(n*.91)>.18||fast>.52?1:0);
 const stride=(1.32+.146*sin(n)+fast*.456+.532*rush)*size;
 const goal=bounds*stride;
 const passing=ease((speed-.198)/1.34);
 const baseAir=(.248+.021*cos(n*1.21)+.017*fast)*sqrt(size)*(1-.26*rush);
 // The long hind feet keep pushing as the body passes them. The hands
 // have a much shorter period of contact at the other end of a bound.
 const drive=.244*size,catching=.113*size;
 const airborne=l=>l-drive-catching;
 const airTime=l=>baseAir*min(1.09,sqrt(l/1.25));
 const pivotTime=a=>(.128+.053*abs(a))*(1.-.46*fast)*(1.-.59*rush);
 const hops=d=>max(1,min(bounds,Math.round(d/stride)));
 const sin0=sin(h.yaw),cos0=cos(h.yaw),stones=h.cover;
 let best=-1e5,a=0,d=0,startX=x,startY=y;
 for(let i=0;i<48;i++){
  const b=az+i*PI/24+.114*cos(n),u=sin(b),v=cos(b);
  const change=turn(b-h.yaw),side=change>0?1:-1;
  const fx=x-cx+size*(side*.055*(cos0-v)-.047*(sin0-u));
  const fy=y-cy-size*(side*.055*(sin0-u)+.047*(cos0-v));
  const s=u*fx+v*fy,room=sqrt(max(0,7.27**2-fx*fx-fy*fy+s*s))-s;
  let travel=min(goal,room);
  // Human colliders omit the little stones on the shoulder of the road.
  // Sweep the body along the actual take-off line, including the pivot.
  for(let k=0;k<stones.length;k+=3){
   const X=.001*stones[k]-fx,Y=.001*stones[k+1]-fy;
   const radius=.001*stones[k+2],along=X*u+Y*v;
   const end=radius+size*.464;
   if(along<0||along>travel+end)continue;
   const across=X*v-Y*u;
   // Allow a narrow side-on passage, leaving extra room to turn or
   // lower the head at the end of it.
   if(abs(across)<radius+.183*size)travel=min(travel,along-sqrt(end*end-across*across)-.082);
  }
  if(travel<1.25)continue;
  let clear=true;
  for(let k=0;k<stones.length;k+=3){
   const X=.001*stones[k]-fx-travel*u,Y=.001*stones[k+1]-fy-travel*v;
   const r=.001*stones[k+2]+size*.464;
   if(X*X+Y*Y<r*r){clear=false;break}
  }
  if(!clear)continue;
  const k=min(1,travel/goal);
  // Account for turning and the first compression before the leap.
  // Minimise separation along the moving segment, then past its end.
  const span=travel/hops(travel),velocity=airborne(span)/airTime(span);
  const delay=pivotTime(change)+drive/velocity-early;
  const X=cx+fx-eye.x-vx*delay,Y=cy+fy-eye.y-vy*delay;
  const du=velocity*u-vx,dv=velocity*v-vy,duration=travel/velocity;
  const eta=min(duration,max(0,-(X*du+Y*dv)/max(.0001,du*du+dv*dv)));
  const wait=min(delay,max(0,(dx*vx+dy*vy)/max(.01,speed*speed)));
  const gap=min(hypot(dx-wait*vx,dy-wait*vy),hypot(X+du*eta,Y+dv*eta));
  const qx=X+du*duration,qy=Y+dv*duration;
  const past=max(0,(qx*vx+qy*vy)/max(.0001,speed*speed));
  const final=hypot(qx-vx*past,qy-vy*past);
  const away=cos(b-az);
  const score=passing*min(3.26,final)*.674+away*(1.73-1.09*fast)+min(gap,5.1)*(.23+.51*fast)+
   .427*cos(b-h.yaw)+2.17*k-.056*hypot(fx+travel*u,fy+travel*v)+
   .245*sin(n*.763+3*b)-15*max(0,1.35-gap)-passing*8*max(0,1.81-final);
  if(score<=best)continue;
  best=score;a=b;d=travel;startX=cx+fx;startY=cy+fy;
 }
 if(!d)return;
 const u=sin(a),v=cos(a),{world,karst,forest,craft,villages,signs}=ctx;
 // Guard a changed map as well. No obstacle queries on an ordinary frame.
 for(let j=1;j<=Math.ceil(d/.59);j++){
  const l=min(d,j*.59),p=startX+u*l,q=startY+v*l;
  if(world.water(p,q)||world.road(p,q)<2.38||world.verge(p,q)<1.03||
     karst?.blocked(p,q,.63)||forest.blocked(p,q,.63)||craft.blocked(p,q,.63)||
     signs?.blocked(p,q,.63)||villages.blocked(p,q,.63)||villages.deck(p,q)){
   d=l-.78;break;
  }
 }
 if(d<1.05)return;
 const count=hops(d);
 const length=d/count,change=turn(a-h.yaw);
 const pivot=pivotTime(change);
 const side=change>0?1:-1;
 const footX=x+size*(side*.055*cos0-.047*sin0);
 const footY=y-size*(side*.055*sin0+.047*cos0);
 // The central, unsupported interval is ballistic. Short fore and hind
 // support intervals straddle it. Double the first and last intervals
 // for acceleration from rest and braking to a standstill.
 const air=airTime(length);
 const velocity=airborne(length)/air;
 const pushTime=drive/velocity,catchTime=catching/velocity;
 const cycle=air+pushTime+catchTime;
 h.run={x:startX,y:startY,
   footX,footY,side,u,v,at:t-early,yaw:h.yaw,change,count,length,pivot,air,pushTime,catchTime,drive,catching,
   cycle,end:t-early+pivot+count*cycle+pushTime+catchTime};
 h.bouts++;
 if(early>0){course(h,t);h.z=h.ground(h.x,h.y)}
}
// All phase/sample data is absolute-time. A repeated sample during temporal
// refinement or a low rate while standing still cannot advance a gait twice.
function course(h,t){
 const r=h.run;
 if(!r)return;
 if(t>=r.end){
  h.x=r.x+r.u*r.length*r.count;h.y=r.y+r.v*r.length*r.count;
  h.yaw=r.yaw+r.change;h.run=null;
  h.rest=r.end;h.quiet=r.end+.259;h.alert=r.end+2.22;
  return;
 }
 const u=t-r.at;
 h.pivot=ease(u/r.pivot);
 h.yaw=r.yaw+r.change*h.pivot;
 if(u<r.pivot){
  h.x=r.footX-h.size*(r.side*.055*cos(h.yaw)-.047*sin(h.yaw));
  h.y=r.footY+h.size*(r.side*.055*sin(h.yaw)+.047*cos(h.yaw));
  h.gather=h.pivot;h.step=sin(PI*h.pivot);return;
 }
 const local=u-r.pivot-r.pushTime;
 const j=max(0,min(r.count-1,floor(local/r.cycle)));
 h.first=j===0;h.final=j===r.count-1;
 const a=local-j*r.cycle-r.pushTime;
 const pre=h.first?2*r.pushTime:r.pushTime,post=h.final?2*r.catchTime:r.catchTime;
 h.push=min(1,max(0,1+a/pre));h.fly=min(1,max(0,a/r.air));
 h.land=min(1,max(0,(a-r.air)/post));
 const lead=r.drive*h.push*(h.first?h.push:1);
 const brake=r.catching*h.land*(h.final?2-h.land:1);
 const span=r.length-r.drive-r.catching;
 const offset=lead+h.fly*span+brake;
 const distance=j*r.length+offset;
 h.x=r.x+r.u*distance;h.y=r.y+r.v*distance;
 h.lead=lead/h.size;h.brake=brake/h.size;
 h.gather=1-ease(h.push);h.brace=ease(h.land);
 const b=sin(h.fly*PI);
 h.reach=b;h.bound=ease(h.push)*(1.-h.brace);
 if(a>0&&a<r.air){
  const q=j*r.length+r.drive;
  const z0=h.ground(r.x+q*r.u,r.y+q*r.v);
  const z1=h.ground(r.x+(q+span)*r.u,r.y+(q+span)*r.v);
  h.air=(z0+(z1-z0)*h.fly+.5*9.81*a*(r.air-a)-h.ground(h.x,h.y))/h.size;
 }
}

export function follow(ctx,h,t,eye){
 const elapsed=t-h.last;
 if(elapsed<0){
  h.run=null;h.x=h.homeX;h.y=h.homeY;h.yaw=h.homeYaw;
  h.bite=h.nip=h.alert=h.rest=h.quiet=-10;h.still=0;h.watch=h.look=h.face=h.bouts=0;
 }
 const dt=elapsed>0&&elapsed<.34?elapsed:0;
 if(dt>0&&hypot(eye.x-h.ex,eye.y-h.ey)<16*dt+.13){
  const response=1-Math.exp(-dt*19.1);
  const ax=(eye.x-h.ex)/dt,ay=(eye.y-h.ey)/dt,pace=hypot(ax,ay);
  h.vx+=(ax-h.vx)*response;
  h.vy+=(ay-h.vy)*response;
  // walk.js integrates its damped ground velocity at 25/s. During
  // acceleration the first frame's mean speed understates the closing
  // speed. Estimate the target only for sharp starts, capped at a run.
  const accel=(pace-h.pace)/dt;
  if(pace>1.07&&accel>9&&hypot(eye.x-h.x,eye.y-h.y)<4.86){
   const lag=-Math.expm1(-25*dt)/(25*dt);
   const target=pace/max(.09,1-lag);
   const ramp=accel>16&&abs(h.accel-accel)<.31*accel||h.pace<.05&&accel>30&&target>4.64;
   const dash=min(12.4,pace+accel*(ramp?.249:dt*lag/max(.09,1-lag)));
   if(dash>4.64){h.vx=ax*dash/pace;h.vy=ay*dash/pace}
  }
  h.pace=pace;h.accel=accel;
 }else if(elapsed!==0)h.accel=h.pace=h.vx=h.vy=0;
 h.ex=eye.x;h.ey=eye.y;h.last=t;
 h.pivot=h.step=h.gather=h.brace=h.lead=h.brake=h.reach=h.bound=h.air=h.land=h.push=h.fly=0;
 h.first=h.final=true;
 course(h,t);
 h.z=h.ground(h.x,h.y);
 const x=eye.x-h.x,y=eye.y-h.y,d=hypot(x,y);
 const speed=hypot(h.vx,h.vy);
 const approach=max(0,-(x*h.vx+y*h.vy)/max(.01,d));
 const miss=abs(x*h.vy-y*h.vx)/max(.01,speed);
 const direct=1-ease((miss-2.45)/1.88);
 const reach=1.68+.21*sin(h.seed)+direct*(.29+(.484+.143*ease((approach-2.5)/4.5))*approach);
 // A walker who waits quietly is rewarded with a second grazing bout.
 if(speed>.119||d>7.6||h.run)h.still=0;else h.still+=dt;
 const trust=ease((h.still-2.63)/1.862)*ease((d-2.07)/.492);
 const notice=ease((7.35+.39*approach-d)/3.63)*(1.-trust);
 const aim=sin(atan2(x,y)-h.yaw);
 const watch=h.run||t<h.alert?1:notice;
 if(elapsed!==0){
  h.watch+=(watch-h.watch)*(dt?1-Math.exp(-dt*(watch>h.watch?10.9:1.23)):1);
  h.look+=(aim*h.watch-h.look)*(dt?1-Math.exp(-dt*6.88):1);
  h.face+=(h.watch-h.face)*(dt?1-Math.exp(-dt*5.1):1);
 }
 if(!h.run&&t>h.quiet&&d<reach&&abs(eye.z-h.z)<3.7)depart(ctx,h,t,eye,speed,dt);
}
