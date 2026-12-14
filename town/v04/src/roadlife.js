import {schedule} from './roadlife-schedule.js';
import {cornerHeading,createTurnState,resetTurn,divertHeading,stepHeading,stepDiversion,guardCircle,stepSway,wrap} from './roadlife-turn.js';
import {stopMagnitude,stopTurnOffset,createStopState,resetStop,updateWaitState,resolveClip} from './roadlife-turn-stop.js';
import {pivotSteps} from './roadlife-turn-steps.js';
// Walking visitors use the clock square's gait, but their paths live in the
// districts, not on the square's two rings. A closed quadratic spline keeps
// the tangent continuous through the turns at each end of an errand.
const {cos,sin,hypot,atan2,min,max,abs,ceil,floor,PI}=Math;
const tau=PI*2;
const clamp=v=>max(0,min(1,v));
const smooth=v=>{const a=clamp(v);return a*a*(3-2*a)};

export function circuit(points){
 const path=[];
 let length=0;
 for(let i=0,n=points.length;i<n;i++){
  const [x,y]=points[i],[x0,y0]=points[(i+n-1)%n],[x1,y1]=points[(i+1)%n];
  const ax=x-x0,ay=y-y0,bx=x1-x,by=y1-y;
  const count=ceil(max(hypot(ax,ay),hypot(bx,by))/.22);
  for(let j=0;j<count;j++){
   const t=j/count,h=1-t;
   const u=x+.5*(t*t*bx-h*h*ax),v=y+.5*(t*t*by-h*h*ay);
   const dx=h*ax+t*bx,dy=h*ay+t*by,norm=hypot(dx,dy);
   const last=path[path.length-1];
   if(last)length+=hypot(u-last.x,v-last.y);
   path.push({x:u,y:v,fx:dx/norm,fy:dy/norm,s:length});
  }
 }
 const a=path[0],b=path[path.length-1];
 length+=hypot(a.x-b.x,a.y-b.y);
 path.push({...a,s:length});
 function at(m,out={}){
  const s=m-floor(m/length)*length;
  let lo=0,hi=path.length-1;
  while(lo+1<hi){
   const mid=(lo+hi)>>1;
   if(path[mid].s<=s)lo=mid;else hi=mid;
  }
  const p=path[lo],q=path[hi],f=(s-p.s)/(q.s-p.s);
  out.x=p.x+(q.x-p.x)*f;out.y=p.y+(q.y-p.y)*f;
  out.turn=atan2(p.fx+(q.fx-p.fx)*f,-p.fy-(q.fy-p.fy)*f);
  return out;
 }
 return {path,length,at};
}

// Do not start a trip if the scenery changes underneath any part of it.
// Include the sweep between probes and the width of a carried basket.
export function openCircuit(route,walker,r){
 const {path}=route;
 let prev=walker.ground(path[0].x,path[0].y);
 for(const {x,y} of path){
  if(!walker.free(x,y,r+.11)||walker.world?.road?.(x,y)<1.55)return false;
  const z=walker.ground(x,y);
  if(!Number.isFinite(z)||abs(z-prev)>.026)return false;
  prev=z;
 }
 return true;
}

// The lateral excursion is in world space. A visitor standing right at a
// bend must not suddenly end up on the opposite side of the passing actor.
const weight=(s,centre)=>smooth((3.6-abs(s-centre))/2.84);
function passing(route,s,p,gap,clear){
 const sample={};
 let best=gap,at=null,turn=0;
 for(let i=0;i<=36;i++){
  const m=s+i*.125;
  const {x,y,turn:a}=route.at(m,sample),r=hypot(x-p.x,y-p.y);
  if(r<best){at=m;best=r;turn=a}
 }
 if(at===null)return null;
 const near=route.at(at,sample),dx=p.x-near.x,dy=p.y-near.y;
 const side=dx*cos(turn)+dy*sin(turn)>0?-1:1;
 let result=null,cost=Infinity;
 // At an arch or bollard, test the longer side as well. Short diagonals
 // provide a way round the tip of a hairpin without stepping off the verge.
 for(const angle of [0,PI,.68,-.68,PI+.68,PI-.68,1.46,-1.46]){
  const c=side*cos(turn+angle),sn=side*sin(turn+angle);
  const width=gap+.035+dx*c+dy*sn;
  if(width>=cost)continue;
  const u=c*width,v=sn*width;
  let open=true;
  for(let n=0;n<=46;n++){
   const m=at-3.6+n*.157;
   if(m<s-.001)continue;
   const a=route.at(m,sample),w=weight(m,at),x=a.x+u*w,y=a.y+v*w;
   if(hypot(x-p.x,y-p.y)<gap-.027||!clear(x,y,.083)){open=false;break}
  }
  if(open){result={at,u,v,x:p.x,y:p.y};cost=width}
 }
 return result;
}

// The town's raised setts are fine decoration outside the collision mesh.
// Each triple gives an interval along the trip in metres and the height of
// the stones. Soften the last half step at each kerb, including the seam.
function pavingLift(row,s){
 if(!row.paving)return 0;
 const length=row.route.length;
 let height=0;
 for(const [a,b,h] of row.paving){
  // Lift as the leading shoe reaches a high kerb, before the hips cross.
  const lead=h>=.020 ? .55 : .17,trail=.17;
  const u=s-a+.38+lead,m=u-length*floor(u/length);
  height=max(height,h*smooth(min(m,b-a+.76+lead+trail-m)/.76));
 }
 return height;
}

// Closest approach of two moving bodies over a short horizon. Each
// interval uses the actual curve and the upcoming stop, with a continuous
// minimum inside it. A 12 m/s runner can cover a person in one slow frame.
export function crossing(p,vx,vy,at,out){
 let x0,y0,t0,nearest=Infinity;
 for(let i=0;i<=8;i++){
  const t=i*.21875,q=at(t);
  const x=q.x-p.x-t*vx,y=q.y-p.y-t*vy;
  if(i){
   const dx=x-x0,dy=y-y0;
   const k=clamp(-(dx*x0+dy*y0)/max(dx*dx+dy*dy,.000001));
   const u=x0+k*dx,v=y0+k*dy,d=u*u+v*v;
   if(d<nearest){
    nearest=d;out.time=t0+(t-t0)*k;
    out.x=u;out.y=v;
    const len=hypot(dx,dy)||1;
    out.nx=-dy/len;out.ny=dx/len;
   }
  }
  x0=x;y0=y;t0=t;
 }
 return Math.sqrt(nearest);
}

// Fast traffic needs room perpendicular to the *relative* velocity. Take
// one committed side, checking the verge at both departure and encounter.
const shoulders=[[.174,0],[.014,0],[.022,.48],[.022,-.48],[.025,.86],[.025,-.86]];
function makeRoom(p,vx,vy,at,gap,clear,previous,t,hit){
 if(crossing(p,vx,vy,at,hit)>gap+.185||hit.time<.03)return;
 const {nx,ny,x,y,time}=hit;
 let side=x*nx+y*ny<0?-1:1;
 // If a runner is already a step away and has no time for a full
 // preview, prefer the shoulder they are leaving as they slide past.
 if(time<.78&&abs(x*nx+y*ny)<.33)side=(abs(nx)>abs(ny)?nx*vx:ny*vy)>0?-1:1;
 if(previous&&previous.until>t&&abs(x*nx+y*ny)<.51)side=previous.u*nx+previous.v*ny<0?-1:1;
 // In front of a stall there may be less room than the full buffer.
 // Check the narrower shoulder, then the openings either side of a post.
 for(const [extra,along] of shoulders)for(const sign of [side,-side]){
  const distance=gap+extra-sign*(nx*x+ny*y);
  const u=sign*distance*nx-along*ny,v=sign*distance*ny+along*nx;
  if(distance<=0||u*u+v*v>1.78**2)continue;
  let open=true;
  for(let j=0;j<=5;j++){
   const a=at(time*j/5);
   if(!clear(a.x+u,a.y+v,extra>.1?.042:.014)){open=false;break}
  }
  if(open)return {u,v,until:t+time+.083};
 }
}

function protect(row,next,p,gap,clear,plan,out){
 // A cut can put the camera exactly on a delivery. Try the passing side
 // first, then the opposite shoulder or an open arc round the visitor.
 const q=row.route.at(next,out),x=q.x,y=q.y;
 if(plan&&clear(x+plan.u,y+plan.v)&&hypot(x+plan.u-p.x,y+plan.v-p.y)>=gap-.055)return plan;
 const a=atan2(y-p.y,x-p.x);
 for(let i=0;i<24;i++){
  const angle=a+(i%2?-1:1)*ceil(i/2)*PI/12;
  const u=p.x+(gap+.057)*cos(angle),v=p.y+(gap+.057)*sin(angle);
  if(clear(u,v,.012))return {at:next,u:u-x,v:v-y,x:p.x,y:p.y};
 }
 return plan;
}

// Called after the standing pose, before hand loads, both shadow passes
// and culling. Preserve that pose's slower, independent blink.
export function errand(row,walker,stride,neighbours){
 const {route,speed,phase,scale,start}=row;
 const step=stride*scale,wide=row.actor==='linen',crate=row.load==='crate';
 const radius=wide?.68:crate?.512:.47,gap=wide?1.086:crate?.962:.873;
 const target={},forecast={},ahead={},timing={},hit={},pending={},lookSample={},sway={};
 const stopMag=stopMagnitude(row,neighbours);
 const turnState=createTurnState(),stopState=createStopState();
 let last,clock=0,progress=0,odometer=0,u=0,v=0,plan=null,run=null,retry=0,side=0,px,py;
 let who,others,cut,sprintUntil=-Infinity,runX=0,runY=0,visVx=0,visVy=0,stepped,facing,fed=0,inside=0,swayed=0,swaying=0,fedA=0,fedB=0;
 const clear=(x,y,margin=0)=>{
  if(!walker.free(x,y,radius+margin)||walker.world?.road?.(x,y)<1.04+margin)return false;
  for(const p of neighbours)if((p.x-x)**2+(p.y-y)**2<((wide?1.24:1.056)+margin)**2)return false;
  return unoccupied(x,y,margin);
 };
 function unoccupied(x,y,margin,changedOnly=false){
  // A courier who has departed from the timetable stays in the local
  // collision test until back on it, even after the camera has passed.
  const check=changedOnly?others?.diverted:others;
  if(!check)return true;
  for(const ob of check){
   if(ob===who||ob.away)continue;
   // On a camera cut the first actor processed must also reserve the
   // space of companions whose turn has not come yet.
   const q=cut&&ob.frame!==last?ob.props.roadlife.nominal(last,pending):null;
   const dx=(q?q.x:ob.pose[0])-x,dy=(q?q.y:ob.pose[1])-y;
   if(abs(dx)>1.6||abs(dy)>1.6)continue;
   const minDist=(wide?.67:crate?.513:.47)+(ob.trug?.67:ob.props.load==='crate'?.513:.47)+margin;
   if(dx*dx+dy*dy<minDist*minDist)return false;
  }
  return true;
 }
 const predict=h=>route.at(schedule(row,clock+h*speed,ahead).s,ahead);
 function advance(actor,t,visitor,peers){
  const pose=actor.pose,walk=actor.rig.motions.walk;
  if(!walk)return;
  // The visit clip is made after this errand. Give its legs their steps
  // the first time the person is moved.
  if(stepped!==actor){stepped=actor;pivotSteps(actor)}
  const dt=t-last;
  const arrival=visitor&&(px===undefined||hypot(visitor.x-px,visitor.y-py)>max(1.,dt*18.));
  cut=actor.away||last===undefined||dt<=0||dt>.55||arrival&&hypot(visitor.x-pose[0],visitor.y-pose[1])<gap;
  last=t;who=actor;others=peers;actor.frame=t;
  if(cut){
   clock=start*route.length+t*speed;
   progress=schedule(row,clock,timing).s;
   odometer=progress-start*route.length;
   u=v=retry=side=0;plan=run=null;sprintUntil=-Infinity;visVx=visVy=0;
  }
  // Recover time lost at a narrow passing place very gradually, so that
  // companions meet again and a follower never inherits a permanent delay.
  const late=start*route.length+t*speed-clock-dt*speed;
  const rawAdvance=cut?0:dt*speed+min(.174*dt,max(0,late));
  const nearVis=!cut&&visitor&&hypot(visitor.x-pose[0],visitor.y-pose[1])<gap+.22;
  const holding=!cut&&stopState.waitHold>0&&!nearVis&&!run;
  const resumeMul=!cut&&stopState.resume<1&&!nearVis&&!run?(0.25+0.75*stopState.resume*stopState.resume*(3-2*stopState.resume)):1;
  let nextClock=cut?clock:holding?clock:clock+rawAdvance*resumeMul;
  let next=schedule(row,nextClock,timing).s,ds=next-progress;
  route.at(next,target);
  if(plan&&next>plan.at+3.6)plan=null;
  let proximity=visitor?hypot(visitor.x-target.x,visitor.y-target.y):Infinity;
  if(visitor&&!cut&&(u||v))proximity=min(proximity,hypot(visitor.x-pose[0],visitor.y-pose[1]));
  if(run&&(run.until<t||!visitor)){
   if(visitor&&proximity<4.5)retry=min(retry,t);
   run=null;
  }
  if(!cut&&visitor&&px!==undefined&&dt>0){
   visVx=(visitor.x-px)/dt;visVy=(visitor.y-py)/dt;
  }else if(!visitor||cut){visVx=visVy=0;}
  if(visitor&&proximity<25&&(t>=retry||proximity<gap+.56||arrival)){
   const inverse=!cut&&px!==undefined?1/dt:0;
   const vx=(visitor.x-(px??visitor.x))*inverse,vy=(visitor.y-(py??visitor.y))*inverse,pace=hypot(vx,vy);
   if(pace>2.75&&pace<17.5){
    if(t>=sprintUntil||pace>6.5){runX=vx;runY=vy}
    sprintUntil=t+.893;
    const nextRun=makeRoom(visitor,vx,vy,predict,gap,clear,run,t,hit);
    if(nextRun){run=nextRun;plan=null}
    retry=t+.061;
   }else if(proximity<9){
    let lead=0;
    if(pace>.16&&pace<2.76&&crossing(visitor,vx,vy,predict,hit)<gap+.11)lead=hit.time;
    forecast.x=visitor.x+vx*lead;
    forecast.y=visitor.y+vy*lead;
    if(!plan||hypot(forecast.x-plan.x,forecast.y-plan.y)>.28){
     plan=passing(route,next,forecast,gap,clear);
     retry=t+.13;
    }
   }
  }
  if(visitor&&(arrival||cut)&&proximity<gap)plan=protect(row,next,visitor,gap,clear,plan,ahead);
  px=visitor?.x;py=visitor?.y;
  let w=plan?weight(next,plan.at):0;
  if(run)w=smooth((1.847-(run.until-t))/1.386);
  let aimX=(run||plan)?.u||0,aimY=(run||plan)?.v||0;
  if(timing.rest&&visitor&&!run&&proximity<gap+.63&&plan)w=1;
  if(!visitor){w=0;plan=run=null}
  const urgent=Boolean(run)||(visitor&&proximity<gap+.38);
  let nx=0,ny=0;
  if(u||v||aimX*w||aimY*w){
   [nx,ny]=stepDiversion(turnState,u,v,aimX*w,aimY*w,dt,Boolean(run),urgent,cut);
  }else{
   turnState.vu=turnState.vv=0;
  }
  let x=target.x+nx,y=target.y+ny;
  if(!cut&&(u||v||nx||ny)){
   const dx=x-pose[0],dy=y-pose[1],d=hypot(dx,dy),limit=dt*(run?2.176:speed+.46);
   if(d>limit){
    x=pose[0]+dx*limit/d;y=pose[1]+dy*limit/d;
    nx=x-target.x;ny=y-target.y;
    if(dt>0){turnState.vu=(nx-u)/dt;turnState.vv=(ny-v)/dt;}
   }
  }
  // A late crossing is a constraint on relative motion. Follow the
  // tangent of the visitor's circle, retaining the side through a stop.
  if(visitor&&!cut&&proximity<3.67){
   const ax=pose[0]-visitor.x,ay=pose[1]-visitor.y,d=hypot(ax,ay);
   if(d>gap+.28)side=0;
   const closing=d>.00001?-(ax*visVx+ay*visVy)/d:0;
   const hurry=d<gap-.022&&t<sprintUntil&&(closing>.35||d<gap-.065);
   if(d>.00001&&(hurry||hypot(x-visitor.x,y-visitor.y)<min(gap-.066,d)||
      d<gap+.09&&!clear(x,y))){
    const mx=ax/d,my=ay/d;
    const tangent=mx*(y-pose[1])-my*(x-pose[0]);
    if(!side){
     // A glancing encounter only needs one more step to the near edge.
     // At the centre of a head-on pass choose the vacated shoulder.
     const edge=my*runX-mx*runY;
     const away=abs(edge)>.29*hypot(runX,runY)?edge:abs(runY)>abs(runX)?my*runX:-mx*runY;
     side=(hurry&&abs(away)>.25?away:tangent)<0?-1:1;
    }
    const stride=hurry?1.926*dt:min(dt*(speed+.24),max(.764*dt,abs(tangent)));
    const out=min((hurry?.54:.451)*dt,max(0,gap-d));
    for(let i=0;i<4;i++){
     const sign=i%2?-side:side,push=i<2?out:0;
     const tx=pose[0]+mx*push-my*stride*sign,ty=pose[1]+my*push+mx*stride*sign;
     if(!clear(tx,ty))continue;
     side=sign;x=tx;y=ty;nx=x-target.x;ny=y-target.y;
     if(dt>0){turnState.vu=(nx-u)/dt;turnState.vv=(ny-v)/dt;}
     break;
    }
   }else if(d>.00001&&d<gap+.12){
    const guarded=guardCircle(x,y,pose[0],pose[1],visitor.x,visitor.y,gap,side,dt,speed,clear);
    if(guarded){
     x=guarded.x;y=guarded.y;side=guarded.side;nx=x-target.x;ny=y-target.y;
     if(dt>0){turnState.vu=(nx-u)/dt;turnState.vv=(ny-v)/dt;}
    }
   }
  }
  let available=nx||ny?clear(x,y):unoccupied(x,y,.009,proximity>5&&!(late>.001||u||v));
  // On leaving a crossing the next step may meet a post or the corner
  // of a stall. Recover sideways towards the open lane before proceeding.
  if(!available&&!cut&&(u||v)){
   const shift=min(1,dt*1.12/hypot(u,v));
   for(const angle of [0,.57,-.57,1.12,-1.12]){
    const tx=pose[0]-shift*(u*cos(angle)-v*sin(angle));
    const ty=pose[1]-shift*(u*sin(angle)+v*cos(angle));
    if(!clear(tx,ty)||visitor&&hypot(tx-visitor.x,ty-visitor.y)<gap-.072)continue;
    nextClock=clock;next=schedule(row,clock,timing).s;ds=0;
    route.at(next,target);x=tx;y=ty;nx=x-target.x;ny=y-target.y;
    if(dt>0){turnState.vu=(nx-u)/dt;turnState.vv=(ny-v)/dt;}
    available=true;run=plan=null;break;
   }
  }
  const dx=x-pose[0],dy=y-pose[1],delta=hypot(dx,dy);
  const safe=!visitor||proximity>3.67||hypot(x-visitor.x,y-visitor.y)>=min(gap-.085,hypot(pose[0]-visitor.x,pose[1]-visitor.y))-.00001;
  const blocked=!cut&&!(safe&&available);
  if(!cut)updateWaitState(stopState,blocked,Boolean(nearVis||run),dt);
  const moved=cut||(safe&&available&&!holding);
  const divert=Boolean(u||v||nx||ny);
  if(moved){
   if(!cut)odometer+=divert?delta:ds;
   pose[0]=x;pose[1]=y;pose[2]=walker.ground(x,y)+pavingLift(row,next);
   clock=nextClock;progress=next;u=nx;v=ny;
  }else{
   turnState.vu*=0.5;turnState.vv*=0.5;
  }
  if(peers){
   if(u||v||start*route.length+t*speed-clock>.001)(peers.diverted??=new Set()).add(actor);
   else peers.diverted?.delete(actor);
  }
  const movingSpeed=cut?speed:(moved&&dt>0?delta/dt:0);
  if(cut)resetStop(stopState,timing,Boolean(u||v));
  const clip=resolveClip(stopState,row,timing,odometer,step,progress,clock,dt,Boolean(u||v),movingSpeed,cut);
  odometer=clip.odometer;
  actor.stopBeat=clip.stopBeat;
  // The turn to the stall is keyed to the steps of the visit clip, so it
  // is added as it stands. Only the heading along the street is smoothed:
  // a lag here would drag both planted shoes round with the body.
  // On a bend the body turns over the standing foot (stepSway). Not at
  // a stop, where the footing is exact, and not while stepping aside.
  // Its strength follows the bends through two easy stages, so that
  // neither a corner in the street nor a step aside shows as a start.
  stepSway(route,progress,step,speed,clip.f,lookSample,sway);
  const strength=divert?0:sway.bend,ease=cut?1:1-Math.exp(-6*dt);
  swaying+=(strength-swaying)*ease;swayed+=(swaying-swayed)*ease;
  const bend=(1-timing.rest)*swayed;
  const gait=bend?clip.f+bend*sway.phase:clip.f,cycle=gait-floor(gait);
  const lean=stopTurnOffset(row.stop?.side||0,stopMag,clip.stopBeat)+bend*sway.yaw;
  let turn;
  if(cut){
   resetTurn(turnState,target.turn);
   fed=fedA=fedB=lean;inside=0;
   turn=facing=target.turn+lean;
  }else{
   const baseYaw=cornerHeading(route,progress,speed,timing.rest,lookSample);
   // Off the timetable the visit's beat is eased, not exact: whatever the
   // turn then asks beyond what is already shown goes through the same
   // smoothing as the heading, and comes out of it again once back.
   // It stays there until the smoothing has settled: only then are the
   // two the same heading, and nothing shows when it changes hands.
   if(divert||stopState.wasDiverted||inside&&(abs(wrap(baseYaw+inside-turnState.yaw))>.003||abs(turnState.omega)>.02)){
    // The smoothing takes the turn over at the rate it was going.
    if(!inside&&dt>0){turnState.omega+=(fedA-fedB)/dt;fedA=fedB=fed}
    inside=lean-fed||1e-9;
   }else{turnState.yaw=wrap(turnState.yaw-inside);inside=0;fed=lean}
   const spent=abs(fed-2*fedA+fedB)/(dt*dt);
   fedB=fedA;fedA=fed;
   let desiredYaw=baseYaw+inside;
   if(divert){
    turnState.yaw+=fed;
    desiredYaw=divertHeading(turnState,moved?dx:0,moved?dy:0,baseYaw+lean,dt,!moved||movingSpeed<0.06)-fed;
    turnState.yaw-=fed;
   }else{
    turnState.vx=0;turnState.vy=0;
   }
   // A last guard on the rate of the sum. It does not come into play on
   // the timetable: the stop turn and the sway keep well inside it.
   const swing=wrap(stepHeading(turnState,desiredYaw,dt,urgent,spent)+fed-facing),most=2.95*dt;
   turn=facing=wrap(facing+max(-most,min(most,swing)));
  }
  pose[6]=sin(turn*.5);pose[7]=cos(turn*.5);
  pose[3]=tau*cycle;pose[11]=walk[0]+cycle*walk[1];pose[19]=1;
 }
 advance.nominal=(t,out)=>route.at(schedule(row,start*route.length+t*speed,out).s,out);
 return advance;
}
