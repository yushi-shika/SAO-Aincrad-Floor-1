// Corner anticipation, rate/acceleration-limited heading control, and
// smooth anti-oscillation avoidance steering for district roadlife walkers.
const {cos,sin,hypot,atan2,min,max,abs,sqrt,exp}=Math;
const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v));
const smooth=v=>{const a=clamp(v);return a*a*(3-2*a)};
export const wrap=a=>atan2(sin(a),cos(a));

// Symmetric curvature-aware tangent look-ahead along a closed route.
// On straightaways and gentle bends this matches route.at(s).turn closely;
// approaching sharp corners and hairpins it starts rotating before the apex
// so the walker never slams into the yaw clamp or walks sideways past the bend.
const TAPS=[-1,-.67,-.33,0,.33,.67,1];
const WEIGHTS=[.08,.14,.18,.20,.18,.14,.08];
export function cornerHeading(route,s,speed,rest,sample){
 const base=route.at(s,sample);
 const baseTurn=base.turn;
 const probe=0.45;
 const fwd=route.at(s+probe,sample).turn;
 const bwd=route.at(s-probe,sample).turn;
 const bend=abs(wrap(fwd-bwd));
 // Restore exact route.at(s) alignment when resting at a planned stop.
 const stopFade=1-0.90*clamp(rest);
 if(bend<0.04||stopFade<0.05)return baseTurn;
 // Compensate for stepHeading's causal lag (~0.16 s) and symmetrically spread
 // sharp corners/hairpins so the walker rotates smoothly through the apex.
 const lead=0.17*speed*smooth((bend-0.05)/0.35)*stopFade;
 const span=(0.14+0.30*smooth((bend-0.14)/1.05))*stopFade;
 const center=s+lead;
 let sx=0,sy=0;
 for(let i=0;i<TAPS.length;i++){
  const a=route.at(center+TAPS[i]*span,sample).turn;
  const w=WEIGHTS[i];
  sx+=w*sin(a);
  sy+=w*cos(a);
 }
 return hypot(sx,sy)>1e-5?atan2(sx,sy):baseTurn;
}

// Turning over the planted foot. With the heading on the tangent, a bend
// drags both shoes sideways while both are down, a stride apart. So on a
// bend the heading holds while the weight changes feet and turns at twice
// the rate as the hips pass over the one standing foot. The cadence gives
// way likewise: slower on the inner foot, quicker on the outer one, which
// has further to go. Both are plain sinusoids of the step, in proportion to
// the curvature, fitted on a circle for the least sole slip
// (worldgen/pivot-steps/turnsim.mjs). f counts from the left heel strike.
// The sway stays under 3 degrees, and under SWAY_PUSH rad/s2 whatever the
// cadence. Before a sharp corner, where the heading already turns as fast
// as it may, it fades out, and the caller lets its strength change only
// gradually. SWAY=0 switches it off altogether.
const SWAY=.65,SWAY_PUSH=8,SWAY_FROM=1.2,SWAY_TO=2.2,SWAY_AT=[-.35,-.117,.117,.35,.625,.9];
export function stepSway(route,s,step,speed,f,sample,out){
 let turned=0,sharp=0,last=route.at(s+SWAY_AT[0],sample).turn;
 for(let i=1;i<SWAY_AT.length;i++){
  const next=route.at(s+SWAY_AT[i],sample).turn,d=wrap(next-last);
  if(i<4)turned+=d;
  sharp=max(sharp,abs(d)/(SWAY_AT[i]-SWAY_AT[i-1]));
  last=next;
 }
 const gentle=smooth((SWAY_TO-sharp*speed)/(SWAY_TO-SWAY_FROM)),p=4*Math.PI*f,q=2*Math.PI*f;
 const beat=4*Math.PI*speed/step,most=min(SWAY,SWAY_PUSH/(.0752*beat*beat));
 // Strength wanted here, then the two sways for a strength of one.
 out.bend=SWAY?gentle*most*Math.tanh(turned/.7*step/most):0;
 out.yaw=.049*cos(p)-.057*sin(p);
 out.phase=.017*cos(q)+.005*sin(q);
 return out;
}

export function createTurnState(){
 return {
  yaw:0,
  omega:0,
  vx:0,
  vy:0,
  vu:0,
  vv:0,
  sideLatch:0,
  inited:false
 };
}

export function resetTurn(state,yaw){
 state.yaw=yaw;
 state.omega=0;
 state.vx=0;
 state.vy=0;
 state.vu=0;
 state.vv=0;
 state.sideLatch=0;
 state.inited=true;
}

// Track filtered step velocity to avoid single-frame direction whip during
// lateral avoidance or micro-adjustments, while still aligning naturally with
// sustained sideways/around-visitor travel.
export function divertHeading(state,dx,dy,routeYaw,dt,waiting){
 const alpha=dt>0?1-exp(-dt*16):1;
 const ivx=dt>1e-5?dx/dt:0,ivy=dt>1e-5?dy/dt:0;
 state.vx+=(ivx-state.vx)*alpha;
 state.vy+=(ivy-state.vy)*alpha;
 const spd=hypot(state.vx,state.vy);
 if(waiting||spd<0.12)return routeYaw;
 const moveYaw=atan2(state.vx,-state.vy);
 const fromRoute=wrap(moveYaw-routeYaw);
 const fromCur=wrap(moveYaw-state.yaw);
 // Only damp abrupt backwards micro-reversals at low speed; otherwise follow
 // the true travel direction so the walker does not crab sideways.
 let target=moveYaw;
 if(spd<0.45&&abs(fromCur)>2.1){
  target=routeYaw;
 }else{
  const blend=smooth((spd-0.12)/0.24);
  target=wrap(routeYaw+fromRoute*blend);
 }
 return target;
}

// Critically-damped, acceleration- and rate-limited heading step.
// Keeps |omega| strictly below the 3.01 rad/s audit bound at all frame rates
// while eliminating step-function angular velocity jumps.
// `spare` is angular acceleration already spent outside this smoothing (the
// turn to a stall and the step sway are added to its result as they are):
// the two together then stay inside the same limit. The braking curve keeps
// the full limit, so the heading does not hang back while the sway turns.
export function stepHeading(state,targetYaw,dt,urgent=false,spare=0){
 if(!state.inited||!(dt>0)){
  state.yaw=targetYaw;
  state.omega=0;
  state.inited=true;
  return targetYaw;
 }
 let err=wrap(targetYaw-state.yaw);
 // Avoid reversing spin direction across the +/-180 deg branch cut mid-turn.
 if(abs(err)>2.35&&abs(state.omega)>0.6&&err*state.omega<0){
  err+=state.omega>0?2*Math.PI:-2*Math.PI;
 }
 const maxOmega=urgent?2.92:2.82;
 const maxAlpha=urgent?18.0:12.0;
 const kp=urgent?8.5:6.8;
 const brake=sqrt(2*0.86*maxAlpha*abs(err));
 const want=Math.sign(err)*min(maxOmega,brake,abs(err)*kp);
 const maxDelta=max(0,maxAlpha-spare)*dt;
 state.omega+=clamp(want-state.omega,-maxDelta,maxDelta);
 // Hard rate guarantee across arbitrary dt (including 0.131 s).
 const dYaw=clamp(state.omega*dt,-2.95*dt,2.95*dt);
 state.yaw=wrap(state.yaw+dYaw);
 if(abs(dYaw)<abs(state.omega*dt))state.omega=dYaw/dt;
 return state.yaw;
}

// Acceleration-limited lateral diversion tracking so sidesteps ease in and
// out smoothly instead of snapping between 0 and 1.65 m/s in one frame.
export function stepDiversion(state,u,v,goalU,goalV,dt,run,urgent,cut){
 if(cut||!(dt>0)){
  state.vu=0;state.vv=0;
  return [goalU,goalV];
 }
 const du=goalU-u,dv=goalV-v,dist=hypot(du,dv);
 const maxRate=run?1.654:1.04;
 // Smooth deceleration into the target offset (no kink on reaching aim or 0).
 const wantRate=dist>1e-5?min(maxRate,dist*(run?7.5:5.5)):0;
 const wantVu=dist>1e-5?du/dist*wantRate:0;
 const wantVv=dist>1e-5?dv/dist*wantRate:0;
 const maxAcc=urgent?14.5:run?9.8:5.8;
 const dvx=wantVu-state.vu,dvy=wantVv-state.vv,dvLen=hypot(dvx,dvy);
 const maxDv=maxAcc*dt;
 if(dvLen>maxDv&&dvLen>1e-6){
  state.vu+=dvx*maxDv/dvLen;
  state.vv+=dvy*maxDv/dvLen;
 }else{
  state.vu=wantVu;
  state.vv=wantVv;
 }
 let nx=u+state.vu*dt,ny=v+state.vv*dt;
 // Avoid overshooting the target offset on coarse dt.
 if(dist>1e-6){
  const stepX=nx-u,stepY=ny-v;
  if(stepX*du+stepY*dv>dist*dist){
   nx=goalU;ny=goalV;
   state.vu=(nx-u)/dt;state.vv=(ny-v)/dt;
  }
 }
 if(goalU===0&&goalV===0&&hypot(nx,ny)<0.002&&hypot(state.vu,state.vv)<0.06){
  nx=0;ny=0;state.vu=0;state.vv=0;
 }
 return [nx,ny];
}

// Prevent radial inward pull back into a nearby visitor's exclusion circle
// (eliminates the 15 Hz ping-pong oscillation when a runner halts right in
// front of a walker). Projects inward motion onto the latched tangent side.
export function guardCircle(x,y,poseX,poseY,visX,visY,gap,side,dt,speed,clear){
 const ax=poseX-visX,ay=poseY-visY,d=hypot(ax,ay);
 if(d<1e-5||d>gap+0.12)return null;
 const nextD=hypot(x-visX,y-visY);
 // Only intervene if candidate step is pulling inward toward the visitor
 // inside the buffer band.
 if(nextD>=d-1e-4||nextD>=gap+0.04)return null;
 const mx=ax/d,my=ay/d;
 const stepX=x-poseX,stepY=y-poseY;
 const rad=stepX*mx+stepY*my;
 if(rad>=0)return null;
 const tang=-stepX*my+stepY*mx;
 const chosenSide=side||(tang<0?-1:1);
 // Keep tangent progress smooth in the committed direction; never pull closer.
 const wantTang=chosenSide*max(abs(tang),dt*min(speed*0.85,0.72));
 const push=max(0,min(dt*0.32,gap+0.01-d));
 for(const sign of [chosenSide,-chosenSide]){
  const tx=poseX+mx*push-my*abs(wantTang)*sign;
  const ty=poseY+my*push+mx*abs(wantTang)*sign;
  if(clear(tx,ty)&&hypot(tx-visX,ty-visY)>=min(d,gap-0.01))return {x:tx,y:ty,side:sign};
 }
 return null;
}
