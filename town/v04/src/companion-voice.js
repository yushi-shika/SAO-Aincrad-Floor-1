// Per-frame speaker/listener/bow contract for every resident (427 people).
// Unifies:
//  1) troupe() standing conversations and host/customer exchanges (roadlife-replies.js)
//  2) seated bench pairs (talk/listen) with continuous deterministic back-and-forth turns
//  3) city standing pairs (wait/wait) not managed by troupe()
//  4) walking companion pairs travelling abreast (and pausing at windows together)
//
// Zero per-frame allocations, deterministic and order-independent in `t`.
// Strictly guarantees:
//  - `away` residents are always SILENT (speaking=false, listening=false, bowing=false)
//  - nobody speaks, listens, or bows without a live present partner/host/customer
//  - no simultaneous speaking within any pair or host-customer exchange
import {seedOf,chance} from './roadlife-replies.js';

const {abs,atan2,cos,floor,hypot,max,min,sin}=Math;
const wrap=a=>atan2(sin(a),cos(a));
const clamp=(v,a,b)=>max(a,min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

export const SILENT=0,SPEAKING=1,LISTENING=2,BOWING=3;

const SEATED_ROLES=new Set(['sit','talk','listen','read']);
const isWalker=ob=>Boolean(ob.props?.roadlife)||ob.props?.role==='walk';
const isSeated=ob=>SEATED_ROLES.has(ob.props?.role);
const headingOf=ob=>2*atan2(ob.pose[6],ob.pose[7]);

function makeFrame(){
 return {
  mode:SILENT,
  speaking:false,
  listening:false,
  bowing:false,
  nodding:false,
  working:false,
  engaged:false,
  intensity:0,
  phraseU:0,
  partner:null,
  source:'none'
 };
}

function resetFrame(v){
 v.mode=SILENT;
 v.speaking=false;
 v.listening=false;
 v.bowing=false;
 v.nodding=false;
 v.working=false;
 v.engaged=false;
 v.intensity=0;
 v.phraseU=0;
 v.partner=null;
 v.source='none';
}

// Smooth utterance envelope (0..1) inside [t0, t1], strictly 0 outside.
function phraseEnvelope(t,t0,t1){
 if(!(t>=t0&&t<t1))return 0;
 const dur=max(1e-4,t1-t0),edge=min(.18,dur*.25);
 const a=smooth((t-t0)/edge),b=smooth((t1-t)/edge);
 return a*b;
}

// Structured deterministic back-and-forth exchange round for non-troupe pairs
// (seated bench pairs, city standing pairs, and walking companion pairs).
// Unlike a stateless per-slot coin flip, every active round carries an actual
// speaker->listener->reply exchange with short handoff beats and bounded quiet
// pauses, so seated and standing conversations naturally continue.
function evaluateExchange(pair,t){
 const {seed,roundLen,leadBias,quietChance,walkMode}=pair;
 const rIdx=floor(t/roundLen);
 const u=t-rIdx*roundLen;

 // Determine who initiates this round without long same-speaker runs.
 // Alternate baseline every round, modulated gently by leadBias so the
 // declared 'talk' partner leads slightly more (~60%) without monologuing.
 const rInit=chance(seed,rIdx,1);
 const prevInit=chance(seed,rIdx-1,1);
 const baseBias=leadBias; // 0.50 for peers, 0.62 for talk/listen or free/load
 let first=rInit<baseBias?0:1;
 const prevFirst=prevInit<baseBias?0:1;
 const prev2First=chance(seed,rIdx-2,1)<baseBias?0:1;
 // Never let the same side initiate 3 rounds in a row.
 if(first===prevFirst&&first===prev2First)first=1-first;
 const second=1-first;

 // Occasional calm quiet round (only for walking companions; seated/standing
 // pairs keep breathing pauses inside every round so they never stall >6s).
 if(quietChance>0&&chance(seed,rIdx,2)<quietChance){
  return {speaker:-1,listener:-1,nodding:false,intensity:0};
 }

 // Jittered durations within roundLen (all strictly ordered and bounded).
 const j0=chance(seed,rIdx,3),j1=chance(seed,rIdx,4),j2=chance(seed,rIdx,5),j3=chance(seed,rIdx,6);
 const leadIn=.25+.45*j0;
 const d1=walkMode?(2.0+1.4*j1):(2.7+1.6*j1);       // first speaker turn
 const gap1=.35+.30*j2;                              // natural handoff beat
 const d2=walkMode?(1.6+1.1*j3):(2.1+1.4*j3);       // partner reply turn
 const hasCoda=!walkMode&&chance(seed,rIdx,7)<.36;  // occasional brief follow-up
 const gap2=.30+.25*chance(seed,rIdx,8);
 const d3=hasCoda?(1.2+.8*chance(seed,rIdx,9)):0;

 const t1a=leadIn,t1b=min(roundLen-2.2,t1a+d1);
 const t2a=t1b+gap1,t2b=min(roundLen-1.1,t2a+d2);
 const t3a=t2b+gap2,t3b=hasCoda?min(roundLen-.5,t3a+d3):t3a;

 if(u>=t1a&&u<t1b){
  const frac=(u-t1a)/max(1e-4,t1b-t1a);
  return {speaker:first,listener:second,nodding:frac>.58&&frac<.88,phraseU:frac,intensity:phraseEnvelope(u,t1a,t1b)};
 }
 if(u>=t2a&&u<t2b){
  const frac=(u-t2a)/max(1e-4,t2b-t2a);
  return {speaker:second,listener:first,nodding:frac>.55&&frac<.85,phraseU:frac,intensity:phraseEnvelope(u,t2a,t2b)};
 }
 if(hasCoda&&u>=t3a&&u<t3b){
  const frac=(u-t3a)/max(1e-4,t3b-t3a);
  return {speaker:first,listener:second,nodding:frac>.50&&frac<.85,phraseU:frac,intensity:phraseEnvelope(u,t3a,t3b)};
 }
 return {speaker:-1,listener:-1,nodding:false,intensity:0};
}

// Discover non-troupe conversation pairs using the exact same geometric rules
// as attention.js (seated & standing) and resident-hours.js (walking companions).
function discoverPairs(people){
 const pairs=[],used=new Set();

 // 1. Non-troupe seated & city standing pairs
 const still=people.filter(ob=>!isWalker(ob)&&!ob.act);
 const cand=[];
 for(let i=0;i<still.length;i++)for(let j=i+1;j<still.length;j++){
  const a=still[i],b=still[j];
  const da=a.props?.district??null,db=b.props?.district??null;
  if(da!==db)continue;
  const dx=b.pose[0]-a.pose[0],dy=b.pose[1]-a.pose[1],d=hypot(dx,dy);
  const bothSeated=isSeated(a)&&isSeated(b);
  if(d<.3||d>(bothSeated?1.7:2.6))continue;
  const open=bothSeated?1.75:1.4;
  const ba=abs(wrap(atan2(dx,-dy)-headingOf(a)));
  const bb=abs(wrap(atan2(-dx,dy)-headingOf(b)));
  if(ba>open||bb>open)continue;
  const qa=a.props||{},qb=b.props||{};
  const talking=qa.role==='talk'||qa.role==='listen'||qb.role==='talk'||qb.role==='listen'||
   qa.gesture==='chat'||qa.gesture==='nod'||qb.gesture==='chat'||qb.gesture==='nod';
  const trade=(qa.role==='counter')!==(qb.role==='counter');
  if(!(talking||trade||d<1.9))continue;
  cand.push({a,b,d,bothSeated,score:d+.5*(ba+bb)});
 }
 cand.sort((p,q)=>p.score-q.score||(p.a.props.name<q.a.props.name?-1:1));
 for(const c of cand){
  if(used.has(c.a)||used.has(c.b))continue;
  used.add(c.a).add(c.b);
  // Order deterministically: 'talk' leads over 'listen', else lexicographic name.
  const wa=c.a.props.role==='talk'?2:c.a.props.role==='listen'?0:1;
  const wb=c.b.props.role==='talk'?2:c.b.props.role==='listen'?0:1;
  const flip=wb>wa||(wa===wb&&c.b.props.name<c.a.props.name);
  const A=flip?c.b:c.a,B=flip?c.a:c.b;
  const seed=seedOf(A.props.name+'&'+B.props.name);
  const kind=c.bothSeated?'seated':'standing';
  const roundLen=c.bothSeated?(9.4+2.2*chance(seed,19,1)):(9.0+2.4*chance(seed,19,1));
  const leadBias=wa!==wb?.64:.52;
  pairs.push({kind,a:A,b:B,seed,roundLen,leadBias,quietChance:0,walkMode:false});
 }

 // 2. Walking companions travelling abreast on paired laps (same check as resident-hours.js)
 const sampleTimes=[0,31.3,67.9,104.1,151.7,203.3];
 const probe={};
 const guided=people.filter(ob=>Boolean(ob.props?.roadlife?.nominal));
 const tracks=new Map();
 for(const ob of guided){
  const pts=[];
  for(const st of sampleTimes){
   const p=ob.props.roadlife.nominal(st,probe);
   pts.push([p.x,p.y]);
  }
  tracks.set(ob,pts);
 }
 const walkUsed=new Set();
 for(let i=0;i<guided.length;i++)for(let j=i+1;j<guided.length;j++){
  const a=guided[i],b=guided[j];
  if(walkUsed.has(a)||walkUsed.has(b))continue;
  if((a.props?.district??null)!==(b.props?.district??null))continue;
  const ta=tracks.get(a),tb=tracks.get(b);
  if(!ta.every((p,k)=>hypot(p[0]-tb[k][0],p[1]-tb[k][1])<2.3))continue;
  walkUsed.add(a).add(b);
  // Free-handed companion leads slightly over load-carrying companion.
  const wa=a.props.load?0:1,wb=b.props.load?0:1;
  const flip=wb>wa||(wa===wb&&b.props.name<a.props.name);
  const A=flip?b:a,B=flip?a:b;
  const seed=seedOf(A.props.name+'&'+B.props.name);
  pairs.push({
   kind:'companion',a:A,b:B,seed,
   roundLen:10.5+2.5*chance(seed,29,1),
   leadBias:wa!==wb?.62:.52,
   quietChance:.24,
   walkMode:true
  });
 }

 return pairs;
}

// Check if a troupe actor's phrase is a spoken utterance (vs nod/bow/work/load-ease).
function isTroupeSpeech(it,ranks){
 if(!it)return false;
 const e=it.E;
 if(e.kind==='work'||e.kind==='ease')return false;
 if(e.name==='tidy'||e.name==='sort'||e.name==='heft'||e.name==='tilt')return false;
 if(it.rank===ranks.REPLY)return e.kind==='talk'||(e.kind==='small'&&e.to);
 if(it.rank===ranks.PHRASE)return e.kind==='talk'||(e.kind==='small'&&e.to)||(e.kind==='head'&&e.to&&!e.grace);
 return false;
}

// Check if a customer is physically present at the host (live, not away, and stopped/nearby).
function isGuestAtHost(hostOb,guestOb,E,t){
 if(!hostOb||!guestOb||hostOb.away||guestOb.away)return false;
 const u=guestOb.stopBeat||0;
 if(u>0.04&&u<0.97)return true;
 // Allow brief parting bow window right as guest begins turning away, if still close.
 if(E&&t>=E.start-.1&&t<=E.end+.75){
  const d=hypot(hostOb.pose[0]-guestOb.pose[0],hostOb.pose[1]-guestOb.pose[1]);
  if(d<=4.3)return true;
 }
 return false;
}

export function createVoices(people,options={}){
 const states=new Map();
 const attach=Boolean(options.attach);
 for(const ob of people){
  const v=makeFrame();
  states.set(ob,v);
  if(attach)ob.voice=v;
 }

 const stage=people.find(ob=>ob.stage)?.stage||null;
 const ranks=stage?.cast?.ranks||{REPLY:3,PHRASE:2,ANSWER:1,IDLE:0};
 const troupeActors=people.filter(ob=>Boolean(ob.act));
 const troupePairs=stage?.cast?.pairs||[];
 const troupeHosts=troupeActors.filter(ob=>ob.act.guests&&ob.act.guests.length>0);
 const extraPairs=discoverPairs(people);

 const fallback=makeFrame();

 function update(t){
  // Reset every resident to SILENT before populating live interactions.
  for(const v of states.values())resetFrame(v);

  // --- 1. Troupe solo work / chore status (always respects away)
  for(const ob of troupeActors){
   if(ob.away)continue;
   const X=ob.act,it=X.item,v=states.get(ob);
   if(it&&(it.E.kind==='work'||it.E.name==='tidy'||it.E.name==='sort')){
    v.working=true;
   }
  }

  // --- 2. Troupe standing pairs (33 pairs) — strictly gated on BOTH present
  for(const pair of troupePairs){
   const A=pair.A,B=pair.B;
   if(A.body.away||B.body.away)continue;
   const vA=states.get(A.body),vB=states.get(B.body);
   vA.engaged=true;vA.partner=B.body;vA.source='troupe';
   vB.engaged=true;vB.partner=A.body;vB.source='troupe';

   const itA=A.item,itB=B.item;
   const speakA=itA&&itA.rank===ranks.PHRASE&&isTroupeSpeech(itA,ranks);
   const speakB=itB&&itB.rank===ranks.PHRASE&&isTroupeSpeech(itB,ranks);

   // Mutual exclusion guard (roadlife-replies already prevents overlap; guard defensively)
   if(speakA&&!speakB){
    vA.mode=SPEAKING;vA.speaking=true;vA.intensity=phraseEnvelope(t,itA.t0,itA.t1);
    vA.phraseU=clamp((t-itA.t0)/max(.001,itA.t1-itA.t0),0,1);
    vB.mode=LISTENING;vB.listening=true;
   }else if(speakB&&!speakA){
    vB.mode=SPEAKING;vB.speaking=true;vB.intensity=phraseEnvelope(t,itB.t0,itB.t1);
    vB.phraseU=clamp((t-itB.t0)/max(.001,itB.t1-itB.t0),0,1);
    vA.mode=LISTENING;vA.listening=true;
   }

   // Listener answer nods / bows (only when dep is live and partner is present)
   if(itA&&itA.rank===ranks.ANSWER&&itA.dep){
    vA.listening=true;vA.nodding=true;
    if(itA.E.grace){vA.bowing=true;vA.mode=BOWING}
    else if(vA.mode===SILENT)vA.mode=LISTENING;
   }
   if(itB&&itB.rank===ranks.ANSWER&&itB.dep){
    vB.listening=true;vB.nodding=true;
    if(itB.E.grace){vB.bowing=true;vB.mode=BOWING}
    else if(vB.mode===SILENT)vB.mode=LISTENING;
   }
  }

  // --- 3. Troupe hosts & walking customers (30 hosts, 83 customers)
  // Overrides pair state while a customer is actively at the counter/host.
  for(const hostOb of troupeHosts){
   if(hostOb.away)continue;
   const X=hostOb.act,vH=states.get(hostOb);
   const it=X.item;

   // Identify active live meeting (prefer the meeting owning the active REPLY phrase,
   // else the customer with the highest current stop weight).
   let activeE=null,activeGuest=null;
   if(it&&it.rank===ranks.REPLY&&it.meeting&&isGuestAtHost(hostOb,it.meeting.g.body,it.meeting,t)){
    activeE=it.meeting;activeGuest=it.meeting.g.body;
   }else{
    let bestW=0;
    for(const E of X.meetings){
     const gOb=E.g.body;
     if(!isGuestAtHost(hostOb,gOb,E,t))continue;
     const u=gOb.stopBeat||0;
     const w=u>0&&u<1?min((u-.076)/.25,(1-u)/.26):.01;
     if(w>bestW){bestW=w;activeE=E;activeGuest=gOb}
    }
   }
   if(!activeE||!activeGuest)continue;

   const vG=states.get(activeGuest);
   // Clear any prior pair speech on host (and host's standing partner stops listening to host)
   if(X.partner&&!X.partner.body.away){
    const vP=states.get(X.partner.body);
    if(vP.partner===hostOb)resetFrame(vP);
   }
   vH.engaged=true;vH.partner=activeGuest;vH.source='customer';
   vH.speaking=false;vH.listening=false;vH.bowing=false;vH.nodding=false;vH.intensity=0;vH.mode=SILENT;
   vG.engaged=true;vG.partner=hostOb;vG.source='customer';
   vG.speaking=false;vG.listening=false;vG.bowing=false;vG.nodding=false;vG.intensity=0;vG.mode=SILENT;

   const u=activeGuest.stopBeat||0;
   const hostSpeaks=it&&it.rank===ranks.REPLY&&isTroupeSpeech(it,ranks)&&t<=activeE.end+.35;
   const hostHead=it&&it.rank===ranks.REPLY&&it.E.kind==='head'&&t<=activeE.end+(it.E.grace?.75:.35);
   const guestGreets=u>=.12&&u<=.54&&!hostSpeaks;

   if(hostSpeaks){
    vH.mode=SPEAKING;vH.speaking=true;vH.intensity=phraseEnvelope(t,it.t0,it.t1);
    vH.phraseU=clamp((t-it.t0)/max(.001,it.t1-it.t0),0,1);
    vG.mode=LISTENING;vG.listening=true;
   }else if(guestGreets){
    vG.mode=SPEAKING;vG.speaking=true;vG.intensity=phraseEnvelope(u,.12,.54);
    vG.phraseU=clamp((u-.12)/.42,0,1);
    vH.mode=LISTENING;vH.listening=true;
    if(hostHead){
     vH.nodding=true;
     if(it.E.grace){vH.bowing=true;vH.mode=BOWING}
    }
   }else if(hostHead){
    vH.listening=true;vH.nodding=true;
    if(it.E.grace){vH.bowing=true;vH.mode=BOWING}
    else vH.mode=LISTENING;
   }
  }

  // --- 4. Non-troupe pairs: seated bench pairs, city standing pairs, walking companions
  for(const pair of extraPairs){
   const a=pair.a,b=pair.b;
   if(a.away||b.away)continue;
   if(pair.walkMode){
    const d=hypot(a.pose[0]-b.pose[0],a.pose[1]-b.pose[1]);
    if(d>2.6)continue;
   }
   const vA=states.get(a),vB=states.get(b);
   // Never override an active host-customer interaction
   if(vA.source==='customer'||vB.source==='customer')continue;

   vA.engaged=true;vA.partner=b;vA.source=pair.kind;
   vB.engaged=true;vB.partner=a;vB.source=pair.kind;

   const ex=evaluateExchange(pair,t);
   if(ex.speaker===0){
    vA.mode=SPEAKING;vA.speaking=true;vA.intensity=ex.intensity;vA.phraseU=ex.phraseU;
    vB.mode=LISTENING;vB.listening=true;vB.nodding=ex.nodding;
   }else if(ex.speaker===1){
    vB.mode=SPEAKING;vB.speaking=true;vB.intensity=ex.intensity;vB.phraseU=ex.phraseU;
    vA.mode=LISTENING;vA.listening=true;vA.nodding=ex.nodding;
   }
  }
 }

 function of(ob){
  return states.get(ob)||fallback;
 }

 return {
  update,
  of,
  states,
  pairs:extraPairs,
  modes:{SILENT,SPEAKING,LISTENING,BOWING}
 };
}
