// Planned-stop turn profile, diverted-stop clip continuity, double-support
// foot settling when stopped unexpectedly, and natural wait/resume timing.
const {abs,min,max,floor,round,hypot,atan2,sin,cos,PI}=Math;
const tau=2*PI;
const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v));
// C2-continuous quintic smootherstep: zero velocity AND zero acceleration at
// both ends of a stop turn, removing the turn-onset / plateau acceleration cusps.
const smoother=v=>{const a=clamp(v);return a*a*a*(a*(a*6-15)+10)};
const wrap=a=>atan2(sin(a),cos(a));

// Nearest double-support stance frames in the 28-frame walk cycle:
// frame 1 (1/28) and frame 15 (15/28) both have both soles on the cobbles.
const DOUBLE_A=1/28,DOUBLE_B=15/28;

export function stopMagnitude(row,neighbours){
 const stop=row.stop;
 if(!stop)return 0;
 if(stop.host&&neighbours){
  const host=neighbours.find(p=>p.name===stop.host);
  if(host){
   const at=row.route.at(stop.at);
   const toHost=atan2(host.x-at.x,at.y-host.y);
   const delta=abs(wrap(toHost-at.turn));
   // Preserve gestures.js neck yaw budget (~0.712 rad) and audit/gestures bounds.
   return clamp(delta-0.712,0.74,0.96);
  }
 }
 return 0.78;
}

// The body turns to the stall over the first third of a visit and back over
// the last third, while the feet take two steps each way. Those steps are
// keyed on the visit clip's thirteen rows (roadlife-turn-steps.js), so the
// turn keeps an even rate between the keys and changes its rate around them:
// a foot that stays down then holds its place between two rows. The steps
// are laid out for a turn of STOP_TURN. Whatever a host asks beyond that is
// added in the even middle of the turn, so the two never speed up together.
export const STOP_TURN=0.78,STOP_SPAN=1/3;
export function stopTurnShape(u){
 const x=min(u,1-u)/STOP_SPAN;
 if(!(x>0))return 0;
 if(x>=1)return 1;
 if(x<.25){const t=4*x;return t*t*t*(1-.5*t)/3}
 if(x<=.75)return 1/6+(x-.25)/.75;
 const t=4*(1-x);return 1-t*t*t*(1-.5*t)/3;
}
export function stopTurnOffset(side,mag,u){
 if(!(u>0&&u<1))return 0;
 return side*(STOP_TURN*stopTurnShape(u)+(mag-STOP_TURN)*smoother(2*min(u,1-u)/STOP_SPAN-.5));
}

export function createStopState(){
 return {
  beat:0,
  wasDiverted:false,
  phaseShift:0,
  waitHold:0,
  pausedTime:0,
  resume:1
 };
}

export function resetStop(st,timing,diverted){
 st.beat=!diverted&&timing.rest>0?timing.beat:0;
 st.wasDiverted=diverted;
 st.phaseShift=0;
 st.waitHold=0;
 st.pausedTime=0;
 st.resume=1;
}

// Manage brief wait hysteresis ("相手待ちの間") and smooth departure ramp
// when blocked by a visitor or peer, without ever exceeding stall budgets
// or delaying emergency collision avoidance.
export function updateWaitState(st,blocked,urgent,dt){
 if(!(dt>0))return 1;
 if(urgent){
  st.waitHold=0;
  st.pausedTime=0;
  st.resume=1;
  return 1;
 }
 if(blocked){
  st.pausedTime+=dt;
  // Hold a brief beat (~0.14 s) on initial block so alternating blocked/free
  // frames do not cause stop-go-stop-go jitter, capped well below 0.45 s.
  if(st.pausedTime<0.18&&st.waitHold<=0){
   st.waitHold=min(0.14,0.28-st.pausedTime);
  }
  st.resume=0.28;
  return 0;
 }
 if(st.waitHold>0){
  st.waitHold=max(0,st.waitHold-dt);
  st.pausedTime+=dt;
  if(st.waitHold>0)return 0;
 }
 st.pausedTime=0;
 if(st.resume<1){
  st.resume=min(1,st.resume+dt*3.4);
 }
 return 0.25+0.75*smoother(st.resume);
}

// Compute smooth gait phase & stopBeat.
// 1. Unobstructed planned stop: matches exact 1/28 footing & timing.beat.
// 2. Diverted during a planned stop: smoothly ramps stopBeat & phaseShift
//    instead of snapping clip rows or legs in one frame.
// 3. Unplanned wait / diverted halt: finishes the half-step onto the nearest
//    double-support stance (1/28 or 15/28) so the walker stands on both feet
//    rather than freezing mid-stride with a foot in the air.
export function resolveClip(st,row,timing,odometer,step,progress,clock,dt,diverted,movingSpeed,cut){
 // A visitor's lap holds a whole number of walk cycles, counted from the
 // stop: every arrival then finds the left heel on the mark by itself. The
 // stride differs from the clip's by at most half a step in a lap, where
 // the old way slid the feet by up to half a cycle within two metres of
 // each stop, in and out again.
 const lap=row.route.length;
 const pace=row.stop?max(1,round(lap/step))/lap:1/step;
 const origin=row.stop?DOUBLE_A-(row.stop.at-(row.start||0)*lap)*pace:row.phase/tau;
 let nextOdo=odometer;

 // Target planned-stop footing shift (zero outside planned stop rest window).
 let wantShift=0;
 let wantBeat=0;
 let arriving=false;
 if(timing.rest>0&&!diverted&&row.stop){
  if(timing.beat<1){
   const toStop=(clock-row.stop.at)/row.route.length;
   const stopAt=row.stop.at+round(toStop)*row.route.length;
   const onMark=nextOdo*pace+origin+(stopAt-progress)*pace;
   wantShift=timing.rest*(round(onMark-DOUBLE_A)+DOUBLE_A-onMark);
   arriving=true;
  }
  wantBeat=timing.beat;
 }
 // A shift is only ever slid in, on the way to the mark after a detour.
 // Leaving the stop, or stepping aside, the walk goes on from the footing
 // it has: the shift joins the distance walked and nothing slides back.
 if(!arriving&&!cut&&dt>0&&st.phaseShift){nextOdo+=st.phaseShift/pace;st.phaseShift=0}

 if(cut||!(dt>0)){
  st.phaseShift=wantShift;
  st.beat=wantBeat;
  st.wasDiverted=diverted;
 }else if(!diverted&&!st.wasDiverted){
  // Normal unobstructed travel & planned stop: exact schedule-locked footing.
  st.phaseShift=wantShift;
  st.beat=wantBeat;
 }else{
  // Smooth transition into/out of diversion near a planned stop so neither
  // stopBeat nor walk phase ever snaps discontinuously.
  const maxShiftStep=0.9*dt;
  st.phaseShift+=clamp(wantShift-st.phaseShift,-maxShiftStep,maxShiftStep);
  if(wantBeat>0&&wantBeat<1){
   // Only re-enter the shop visit gesture if enough of the visit remains.
   const targetBeat=st.beat>0||wantBeat<0.65?wantBeat:0;
   const maxBeatStep=2.2*dt;
   st.beat+=clamp(targetBeat-st.beat,-maxBeatStep,maxBeatStep);
  }else if(st.beat>0){
   // Ease out of an interrupted visit gesture cleanly toward nearest end (0 or 1).
   const goal=st.beat>0.55?1:0;
   const maxBeatStep=2.6*dt;
   st.beat+=clamp(goal-st.beat,-maxBeatStep,maxBeatStep);
   if(st.beat<=0.001||st.beat>=0.999)st.beat=0;
  }else{
   st.beat=0;
  }
  if(!diverted&&abs(st.phaseShift-wantShift)<0.002&&abs(st.beat-wantBeat)<0.002){
   st.phaseShift=wantShift;
   st.beat=wantBeat;
   st.wasDiverted=false;
  }else if(diverted){
   st.wasDiverted=true;
  }
 }

 const inArrival=st.beat>0&&st.beat<1;

 // Unplanned wait or diverted stop: settle the swinging foot smoothly onto
 // double-support (1/28 or 15/28) so the walker does not freeze mid-stride.
 if(!cut&&!inArrival&&dt>0&&movingSpeed<0.075){
  const curK=nextOdo*pace+origin+st.phaseShift;
  const f=curK-floor(curK);
  // Signed phase delta to each double-support stance, preferring finishing
  // the current half-step forward over pulling the foot backward.
  const deltaTo=target=>{
   let d=target-f;
   if(d>0.5)d-=1;
   if(d<-0.5)d+=1;
   return d;
  };
  const dA=deltaTo(DOUBLE_A),dB=deltaTo(DOUBLE_B);
  const score=d=>d>=-0.06?abs(d):abs(d)+0.18;
  const err=score(dA)<=score(dB)?dA:dB;
  if(abs(err)>0.004){
   const rate=min(1.55,abs(err)*10.5);
   const dK=Math.sign(err)*min(abs(err),rate*dt);
   nextOdo+=dK/pace;
  }
 }

 const k=nextOdo*pace+origin+st.phaseShift;
 const f=k-floor(k);
 return {f,stopBeat:st.beat,odometer:nextOdo};
}
