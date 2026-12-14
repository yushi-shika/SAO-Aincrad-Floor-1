// Production CPU facial expression & human eye-lead controller.
//
// Works alongside `attention.js` without modifying existing clips, scenes, or
// reply scripts. Computes realistic vestibulo-ocular eye-lead (eyes saccade
// ahead of head turns for work, partners, visitors, and ambient glances),
// delicate brow/cheek/smile pacing with genuine neutral rest, and restrained
// speech articulation synced via `expression-speech.js`.
//
// Writes packed 24-bit state into `ob.pose[19]` (`motion.w`), strictly
// preserving bits 0..1 = original stance mode (0=stand, 1=walk, 2=sit).
//
// Parent hook (2 lines in `S/ensemble.js`, or inside `S/attention.js`):
//   import {createExpression} from './expression.js';
//   const expr = createExpression(gaze);
//   // Right after `gaze.update(t, visitor, flips > 0)`:
//   expr.update(t, visitor);

import {REST,AMBIENT,WORK,NEAR,PARTNER,GLANCE} from './attention.js';
import {packLid} from './attention-glsl.js';
import {hash} from './attention-blink.js';
import {eyeReach,packFace,unpackFace,rigLandmarks,rigLandmarkOf,faceVertex,faceInputs} from './expression-glsl.js';
import {speechAt,seatedTurnAt,speechMouth,hasRecipient,SPEECH_RANK} from './expression-speech.js';

export {eyeReach,packFace,unpackFace,rigLandmarks,rigLandmarkOf,faceVertex,faceInputs};
export {speechAt,seatedTurnAt,speechMouth,hasRecipient,SPEECH_RANK};

const {sin,cos,atan2,hypot,min,max,abs,exp,floor,PI}=Math,tau=2*PI;
const clamp=(v,a,b)=>max(a,min(b,v));
const wrap=a=>atan2(sin(a),cos(a));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

import {fixateHands} from './gaze-focus.js';

export function createExpression(gaze,options={}){
 const records=Array.isArray(gaze)?gaze:(gaze?.records||[]);
 const guest=options.guest??gaze?.guest??null;
 const querySpeech=typeof options.speechAt==='function'?options.speechAt:speechAt;
 const nearRange=options.nearRange??24;
 const farRange=options.farRange??40;
 const eyeRange=options.eyeRange??48;
 const lidFollow=options.lidFollow??true;

 const state=new Map();
 for(let i=0;i<records.length;i++){
  const g=records[i];
  const seed=g.seed|0;
  // Individual temperament: subtle resting tone (mostly neutral 0.00..0.05) and
  // organic expressiveness range so crowds never look cloned or permanently grinning.
  const uRest=hash(seed,101);
  const restSmile=uRest<0.45?0:0.055*(uRest-0.45)/0.55;
  const expressive=0.78+0.40*hash(seed,102);
  const moodFreq=0.22+0.18*hash(seed,103);
  const moodPhase=tau*hash(seed,104);
  const fixSpan=3.2+2.6*hash(seed,105);
  state.set(g,{
   eyeYaw:0,eyePitch:0,vergence:0,smile:restSmile,brow:0,mouth:0,lid:0,
   goalEyeYaw:0,goalEyePitch:0,
   restSmile,expressive,moodFreq,moodPhase,fixSpan,
   speaking:false,listening:false,bowing:false,working:false,hefting:false,
   faceWeight:0,eyeWeight:0,active:false
  });
 }

 const sp={
  speaking:false,listening:false,bowing:false,working:false,hefting:false,easing:false,
  phraseU:0,stroke:0,t0:0,t1:0,ts:0,recipient:null,source:'none'
 };

 // Transform a body-frame target vector (dx,dy,dz) into the animated neck frame
 // and write desired eyeball residual angles (eye leads head while neck turns).
 function eyeFromLocal(g,dx,dy,dz,out){
  const m=g.m;
  const nx=m[0]*dx+m[4]*dy+m[8]*dz;
  const ny=m[1]*dx+m[5]*dy+m[9]*dz;
  const dH=hypot(dx,dy);
  if(dH<1e-4&&abs(dz)<1e-4){out.yaw=0;out.pitch=0;return false}
  const trueAz=atan2(nx,-ny);
  const trueEl=atan2(-dz,dH);
  // Residual = true target minus current animated+turned head orientation.
  // Because head spring lags target changes, fast eye saccades naturally lead the head.
  out.yaw=clamp(wrap(trueAz-(g.faz+g.yaw)),-eyeReach.yaw,eyeReach.yaw);
  out.pitch=clamp(trueEl-(g.fel+g.pitch),-eyeReach.pitchUp,eyeReach.pitchDown);
  return true;
 }

 const aimOut={yaw:0,pitch:0,vergence:0};

 function computeEyeGoal(g,s,t,speech){
  aimOut.vergence=0;
  const ob=g.ob,a=ob.pose;
  // Rigid target on the counter, a tool, a moving rim or the ground.
  if(g.kind===WORK||speech.working||speech.hefting){
   let wx=g.wx,wy=g.wy,wz=g.wz;
   if(g.bench){
    const [x,y,z]=g.bench.look;wx=x*.01;wy=-y*.01;wz=z*.01;
   }else if(!g.cargo&&speech.hefting&&g.carrier){wx=0;wy=-.28;wz=.62*a[10]}
   else if(g.kind!==WORK&&!g.cargo&&(g.type==='sell'||g.type==='work')){wx=0;wy=-.5;wz=.60*a[10]}
   fixateHands(g,wx,wy,wz,aimOut);
   aimOut.yaw=clamp(aimOut.yaw,-eyeReach.yaw,eyeReach.yaw);
   aimOut.pitch=clamp(aimOut.pitch,-eyeReach.pitchUp,eyeReach.pitchDown);
   return aimOut;
  }
  // 3. Looking at a person, partner, passerby, or the visitor!
  if(g.kind>=NEAR&&g.ref&&!g.ref.ob?.away){
   const o=g.ref;
   // CRITICAL: `guest` (visitor) carries world (x,y,ez), NOT (ex,ey)!
   const ox=o.visitor?o.x:o.ex;
   const oy=o.visitor?o.y:o.ey;
   const oz=o.ez;
   if(Number.isFinite(ox+oy+oz)){
    const dx=ox-g.ex,dy=oy-g.ey,dz=oz-g.ez;
    const c=cos(g.th),sn=sin(g.th);
    const lx=c*dx+sn*dy,ly=-sn*dx+c*dy;
    if(eyeFromLocal(g,lx,ly,dz,aimOut)){
     aimOut.vergence=atan2(.0175*a[8],hypot(lx,ly,dz));
     // During sustained conversation, gentle eye-to-face micro-shifts (~±1.5°)
     // prevent robotic laser-staring while keeping clear eye contact.
     if(g.kind===PARTNER){
      const slot=floor(t/2.9+hash(g.seed,111)*7);
      const sx=(hash(g.seed,slot*5+112)-0.5)*0.052;
      const sy=(hash(g.seed,slot*5+113)-0.5)*0.036;
      aimOut.yaw=clamp(aimOut.yaw+sx,-eyeReach.yaw,eyeReach.yaw);
      aimOut.pitch=clamp(aimOut.pitch+sy,-eyeReach.pitchUp,eyeReach.pitchDown);
     }
     return aimOut;
    }
   }
  }
  // 4. AMBIENT look: track actual ambient goal so eyes lead ambient head turns,
  //    with a gentle comfort floor so resting sellers/waiters don't stare at the sky.
  if(g.kind===AMBIENT){
   const az=g.az+(g.walker?clamp(0.4*g.spin,-0.4,0.4):0);
   const el=max(g.el,-0.015)+0.03;
   const ce=cos(el);
   if(eyeFromLocal(g,sin(az)*ce,-cos(az)*ce,-sin(el),aimOut))return aimOut;
  }
  // 5. REST: sparse, natural stepped micro-fixations (non-periodic) + slight
  //    corner-anticipation while walking, with calm resting downward comfort bias.
  const k=floor(t/s.fixSpan+hash(g.seed,115)*13);
  const ry=(hash(g.seed,k*3+116)-0.5)*0.115;
  const rp=0.038+(hash(g.seed,k*3+117)-0.5)*0.065;
  const turnLead=g.walker?clamp(0.22*g.spin,-0.14,0.14):0;
  aimOut.yaw=clamp(ry+turnLead,-eyeReach.yaw,eyeReach.yaw);
  aimOut.pitch=clamp(rp,-eyeReach.pitchUp,eyeReach.pitchDown);
  return aimOut;
 }

 function stepOne(g,s,t,dt,cut,obsX,obsY,hasObs){
  const ob=g.ob;
  const speech=querySpeech(g,t,sp);
  s.speaking=speech.speaking;
  s.listening=speech.listening;
  s.bowing=speech.bowing;
  s.working=speech.working||g.kind===WORK;
  s.hefting=speech.hefting;

  // Distance-based LOD fade: full facial fidelity up close, cleanly fading
  // to neutral before coarse LOD3/LOD4 while remaining 0-flip safe at all weights.
  let fW=g.weight,eW=g.weight;
  if(hasObs){
   const d=hypot(ob.pose[0]-obsX,ob.pose[1]-obsY);
   fW*=1-smooth((d-nearRange)/max(1,farRange-nearRange));
   eW*=1-smooth((d-nearRange)/max(1,eyeRange-nearRange));
  }
  s.faceWeight=fW;
  s.eyeWeight=eW;

  // 1. Target eyeball angles (eye-lead + work + visitor + ambient + quiet rest).
  const eg=computeEyeGoal(g,s,t,speech);
  s.goalEyeYaw=eg.yaw;
  s.goalEyePitch=eg.pitch;

  // 2. Target smile, brow, and mouth — delicate human pacing with neutral rest!
  const expScale=s.expressive;
  // Slow non-periodic conversational mood modulation (0..1) so faces ebb and flow.
  const mood=0.5+0.32*sin(t*s.moodFreq+s.moodPhase)+0.18*sin(t*s.moodFreq*1.73+g.p2);
  const isVisitorTarget=Boolean(g.ref?.visitor||(guest&&g.customer===guest));
  const withPerson=g.kind===PARTNER||Boolean(g.customer)||Boolean(speech.recipient);
  const briefLook=g.kind===GLANCE||g.kind===NEAR;

  let goalSmile=s.restSmile;
  let goalBrow=0;
  let goalMouth=0;

  if(speech.bowing){
   // Polite warm smile during 会釈 (bow/dip); mouth stays softly closed.
   const peak=0.45+0.55*speech.stroke;
   goalSmile=clamp((0.36+0.26*peak)*expScale,0,0.68);
   goalBrow=clamp((0.14+0.18*peak)*expScale,-0.6,0.45);
   goalMouth=0;
  }else if(speech.speaking){
   // Live speech turn: restrained syllable articulation, dynamic brow inflection,
   // and natural smile ebb-and-flow (NOT a frozen permanent grin).
   goalMouth=speechMouth(t,speech,g.seed,g.f1,g.f2);
   const warmth=0.10+0.28*mood+0.12*speech.stroke;
   goalSmile=clamp(warmth*expScale,0,0.52);
   const browLift=0.05+0.26*speech.stroke+0.10*sin(t*1.65+g.p2);
   goalBrow=clamp(browLift*expScale,-0.35,0.48);
  }else if(speech.listening){
   // Attentive listener: mouth strictly closed; responsive smile & subtle brow
   // lift rise around the answer stroke and relax softly afterward.
   const resp=0.30+0.70*speech.stroke;
   goalSmile=clamp((0.12+0.32*resp*(0.65+0.35*mood))*expScale,0,0.54);
   goalBrow=clamp((0.06+0.22*resp)*expScale,-0.3,0.42);
   goalMouth=0;
  }else if(speech.hefting){
   // Brief physical effort while hefting a crate/sack/jug.
   const effort=0.45+0.55*speech.stroke;
   goalSmile=0;
   goalBrow=-clamp(0.38*effort*expScale,0,0.50);
   goalMouth=0;
  }else if(s.working){
   // Focused craftsman concentration: gentle knit brow, calm neutral mouth.
   const focus=g.bench?0.36:0.28;
   goalSmile=s.restSmile*0.4;
   goalBrow=-clamp((focus+0.06*sin(t*0.55+g.p3))*expScale,0,0.48);
   goalMouth=0;
  }else if(isVisitorTarget){
   // Visitor recognition: genuine welcoming warmth on arrival / initial eye
   // contact, settling gracefully to calm attentiveness after ~2.2s.
   const since=max(0,t-g.since);
   const greetWave=smooth(since/0.35)*(1-0.62*smooth((since-1.4)/1.6));
   goalSmile=clamp((0.12+0.30*greetWave)*expScale,0,0.48);
   goalBrow=clamp((0.06+0.18*greetWave)*expScale,-0.2,0.34);
   goalMouth=0;
  }else if(withPerson){
   // Quiet pause in conversation: calm, open resting face so expressions breathe.
   goalSmile=clamp((0.06+0.14*mood)*expScale,0,0.26);
   goalBrow=clamp((0.02+0.08*(mood-0.3))*expScale,-0.15,0.18);
   goalMouth=0;
  }else if(briefLook){
   // Brief glance at a passerby or walking companion (`g.mate`).
   const friendly=g.ref===g.mate||g.ref?.visitor;
   const since=max(0,t-g.since);
   const pulse=smooth(since/0.25)*(1-0.5*smooth((since-0.9)/0.9));
   goalSmile=clamp((friendly?0.22:0.10)*pulse*expScale,0,0.32);
   goalBrow=clamp((friendly?0.12:0.06)*pulse*expScale,-0.15,0.22);
   goalMouth=0;
  }else if(g.carrier){
   // Walking or standing alone with a carried load: calm purposeful focus.
   goalSmile=s.restSmile*0.5;
   goalBrow=-0.12*expScale;
   goalMouth=0;
  }else{
   // Calm resting neutral (subtle alive breathing tone, zero mannequin grin).
   goalSmile=clamp(s.restSmile+0.025*max(0,sin(t*0.31+g.p1)),0,0.09);
   goalBrow=0.03*sin(t*0.26+g.p2);
   goalMouth=0;
  }

  // Soften brow lift slightly during an active full blink (CPU-side synergy;
  // vertex blink morph itself remains 100% pure).
  if(g.lid>0.25&&goalBrow>0)goalBrow*=1-0.35*smooth((g.lid-0.25)/0.65);

  // 3. Natural temporal response:
  //    - Saccadic eye snap (omega=30) on large jumps (>4.5°), smooth pursuit (omega=12) otherwise
  //    - Asymmetric facial muscles (smiles ease in ~0.3s, fade gently ~0.55s)
  //    - Crisp mouth articulation (omega=22)
  if(cut||!s.active||dt<=0){
   s.eyeYaw=eg.yaw;s.eyePitch=eg.pitch;s.vergence=eg.vergence;
   s.smile=goalSmile;s.brow=goalBrow;s.mouth=goalMouth;
  }else{
   const eyeJump=abs(eg.yaw-s.eyeYaw)+abs(eg.pitch-s.eyePitch)>0.08;
   const kEye=1-exp(-(eyeJump?30:12)*dt);
   const kSmile=1-exp(-(goalSmile>s.smile?5.8:3.4)*dt);
   const kBrow=1-exp(-(abs(goalBrow)>abs(s.brow)?7.5:4.8)*dt);
   const kMouth=1-exp(-22*dt);
   s.eyeYaw+=(eg.yaw-s.eyeYaw)*kEye;
   s.eyePitch+=(eg.pitch-s.eyePitch)*kEye;
   s.vergence+=(eg.vergence-s.vergence)*(1-exp(-12*dt));
   s.smile+=(goalSmile-s.smile)*kSmile;
   s.brow+=(goalBrow-s.brow)*kBrow;
   s.mouth+=(goalMouth-s.mouth)*kMouth;
   // Close on the hand-off. Even the last relaxation sample must
   // not articulate an answer to an empty stall or over the next speaker.
   if(!speech.speaking&&(s.mouth<.015||!speech.recipient||speech.recipient.voice?.speaking))s.mouth=0;
  }
  // Guard against any non-finite input ever reaching the packed buffer.
  if(!Number.isFinite(s.eyeYaw))s.eyeYaw=0;
  if(!Number.isFinite(s.eyePitch))s.eyePitch=0;
  if(!Number.isFinite(s.smile))s.smile=0;
  if(!Number.isFinite(s.brow))s.brow=0;
  if(!Number.isFinite(s.mouth))s.mouth=0;

  // 4. Natural upper-eyelid follow on downward eye gaze (100% preserves blink pulses).
  const downAngle=g.pitch+s.eyePitch*eW;
  const gazeLid=.22*smooth((downAngle-.10)/.34)+.22*smooth((s.eyePitch*eW-.20)/.22);
  s.lid=max(g.lid,gazeLid);
  s.active=true;
 }

 let lastT=NaN;

 function write(){
  for(let i=0;i<records.length;i++){
   const g=records[i],s=state.get(g),a=g.ob.pose;
   const mode=a[19]&3;
   if(!g.live||g.ob.away||!s?.active){
    a[19]=mode;
    continue;
   }
   const fW=s.faceWeight,eW=s.eyeWeight;
   a[19]=packFace(mode,s.eyeYaw*eW,s.eyePitch*eW,s.smile*fW,s.brow*fW,s.mouth*fW);
   a[16]=packLid(lidFollow?s.lid:g.lid,g.tilt*g.weight,s.vergence*eW);
  }
 }

 function update(t,visitor=null,camera=null){
  if(visitor?.fly)visitor=null;
  const dt=t-lastT;
  const cut=!(dt>0&&dt<=1.2);
  lastT=t;

  const obs=camera&&Number.isFinite(camera.x+camera.y)?camera
   :(visitor&&Number.isFinite(visitor.x+visitor.y)?visitor:null);
  const hasObs=Boolean(obs);
  const obsX=hasObs?obs.x:0,obsY=hasObs?obs.y:0;

  for(let i=0;i<records.length;i++){
   const g=records[i],s=state.get(g);
   if(!g.live||g.ob.away){
    s.active=false;
    s.speaking=s.listening=s.bowing=s.working=s.hefting=false;
    s.mouth=0;
    continue;
   }
   stepOne(g,s,t,cut?0:dt,cut,obsX,obsY,hasObs);
  }
  write();
 }

 function reset(){
  lastT=NaN;
  for(const s of state.values())s.active=false;
 }

 function speechOf(record,t,out){return querySpeech(record,t,out)}
 function stateOf(record){return state.get(record)||null}

 return {update,write,reset,speechOf,stateOf,state,records};
}
