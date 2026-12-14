// Deterministic, pure-time speech & phrase timing synchronization API shared
// between facial expression control and the parent scene coordinator.
//
// Reads existing `roadlife-replies.js` troupe actor state (`ob.act`) and seated
// `talk`/`listen` pairs without modifying any existing clip or reply logic.
// Strictly gates `speaking` on a live present recipient (partner or customer).

import {hash} from './attention-blink.js';

const {sin,exp,floor,min,max,imul}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

// Small-gesture names that accompany spoken phrases when holding the floor.
const SPEAK_SMALL=new Set(['present','lean','flick','shrug']);
const WORK_SMALL=new Set(['sort','tidy']);

// `roadlife-replies.js` ranks (mirrored as constants for zero-coupling reads).
export const SPEECH_RANK=Object.freeze({IDLE:0,ANSWER:1,PHRASE:2,REPLY:3});

// Check whether a troupe actor currently has a live present partner or customer.
export function hasRecipient(X,t,out={}){
 out.partner=false;
 out.customer=false;
 out.partingCustomer=false;
 out.target=null;
 if(!X)return out;
 if(X.partner&&!X.partner.body?.away){
  out.partner=true;
  out.target=X.partner.body||X.partner;
 }
 if(X.meetings&&X.meetings.length){
  for(let i=0;i<X.meetings.length;i++){
   const E=X.meetings[i];
   if(E.g?.body?.away)continue;
   if(t>=E.start-0.15&&t<=E.end+0.15){
    out.customer=true;
    out.partingCustomer=true;
    out.target=E.g.body||E.g;
    break;
   }
   if(t>=E.start-0.25&&t<=E.end+1.0){
    out.partingCustomer=true;
    if(!out.target)out.target=E.g.body||E.g;
   }
  }
 }
 return out;
}

function pairSeed(a,b){
 const first=a<b?a:b,second=a<b?b:a;
 let h=2166136261;
 for(let i=0;i<first.length;i++)h=imul(h^first.charCodeAt(i),16777619);
 h=imul(h^38,16777619);
 for(let i=0;i<second.length;i++)h=imul(h^second.charCodeAt(i),16777619);
 return h>>>0;
}

// Deterministic non-overlapping turn schedule for seated `talk`/`listen` pairs
// (the 3 non-troupe city/market bench pairs). Guarantees 0% simultaneous speech,
// natural breathing silences (~22%), and 0% speech when partner is away.
export function seatedTurnAt(g,t,out={}){
 const role=g?.ob?.props?.role;
 if(role!=='talk'&&role!=='listen')return null;
 let partner=null;
 const list=g.partners;
 if(list){
  for(let i=0;i<list.length;i++){
   const o=list[i],r=o.ob?.props?.role;
   if(!o.ob?.away&&(r==='talk'||r==='listen')){partner=o;break}
  }
 }
 if(!partner){
  out.speaking=false;out.listening=false;out.quiet=true;out.partnerAway=true;
  out.t0=0;out.t1=0;out.ts=0;out.phraseU=0;out.partner=null;
  return out;
 }
 const a=g.ob.props.name||'',b=partner.ob.props.name||'';
 const first=a<b?a:b;
 const seed=pairSeed(a,b);
 const slotLen=7.5;
 const k=floor(t/slotLen);
 const u=(t-k*slotLen)/slotLen;
 const r=hash(seed,k*3+1);
 const isFirst=a===first;
 const firstIsTalk=(isFirst?role:partner.ob.props.role)==='talk';
 // ~52% primary talker, ~26% listener reply, ~22% quiet pause
 const pFirst=firstIsTalk?0.52:0.26;
 const holder=r<pFirst?0:r<0.78?1:2;
 // Individualize phrase start/end within slot so turns never feel metronomic
 const startU=0.09+0.06*hash(seed,k*3+2);
 const endU=0.76+0.10*hash(seed,k*3+3);
 const active=holder!==2&&u>=startU&&u<=endU;
 const myIdx=isFirst?0:1;
 const t0=(k+startU)*slotLen,t1=(k+endU)*slotLen;
 const ts=t0+(t1-t0)*(0.36+0.24*hash(seed,k*3+4));
 out.speaking=active&&holder===myIdx;
 out.listening=active&&holder!==myIdx;
 out.quiet=!active;
 out.partnerAway=false;
 out.t0=t0;out.t1=t1;out.ts=ts;
 out.phraseU=active?clamp((t-t0)/max(0.05,t1-t0),0,1):0;
 out.partner=partner;
 return out;
}

const _recip={partner:false,customer:false,partingCustomer:false,target:null};
const _seated={speaking:false,listening:false,quiet:true,partnerAway:false,t0:0,t1:0,ts:0,phraseU:0,partner:null};

// Unified pure-time speech & social-phrase synchronization query.
// Accepts an `attention.js` record `g` (or `{ob, partners, kind, bench}`) and time `t`.
export function speechAt(g,t,out={}){
 out.speaking=false;
 out.listening=false;
 out.bowing=false;
 out.working=false;
 out.hefting=false;
 out.easing=false;
 out.phraseU=0;
 out.stroke=0;
 out.t0=0;
 out.t1=0;
 out.ts=0;
 out.recipient=null;
 out.source='none';

 const ob=g?.ob;
 if(!ob||ob.away)return out;

 const X=ob.act;
 const it=X?.item||null;
 // In the live cast, the host, their current guest and the companion
 // left waiting share a single decision about whose turn it is.
 const v=ob.voice;
 if(v){
  out.working=v.working;
  out.hefting=it?.E.name==='heft';
  out.easing=it?.E.kind==='ease';
  if(it){
   out.t0=it.t0??t;out.t1=it.t1??t;out.ts=it.ts??.5*(out.t0+out.t1);
   const u=(t-out.ts)/max(.18,.24*(out.t1-out.t0));
   out.stroke=exp(-u*u);
  }
  if(v.engaged&&v.partner&&!v.partner.away&&v.partner.voice?.partner===ob){
   out.recipient=v.partner;
   out.source=v.source;
   out.listening=v.listening;
   out.bowing=v.bowing;
   out.speaking=v.speaking;
   if(v.speaking){
    out.phraseU=v.phraseU;
    out.stroke=max(out.stroke,v.intensity*.6);
   }else if(v.nodding)out.stroke=max(.69,out.stroke);
  }
  return out;
 }
 if(it&&it.E){
  const recip=hasRecipient(X,t,_recip);
  const rank=it.rank??0;
  const kind=it.E.kind,name=it.E.name;
  const grace=Boolean(it.E.grace);
  const t0=it.t0??t,t1=it.t1??t,ts=it.ts??0.5*(t0+t1);
  const span=max(0.05,t1-t0);
  const u=clamp((t-t0)/span,0,1);
  const dts=(t-ts)/max(0.18,0.24*span);
  const stroke=exp(-dts*dts);

  if(rank>=SPEECH_RANK.PHRASE){
   const liveCust=grace?recip.partingCustomer:recip.customer;
   const liveAny=recip.partner||liveCust;
   if(liveAny){
    out.t0=t0;out.t1=t1;out.ts=ts;out.phraseU=u;out.stroke=stroke;
    out.recipient=recip.target;
    out.source=rank===SPEECH_RANK.REPLY?'reply':'phrase';
    if(grace){
     out.bowing=true;
     out.listening=true;
    }else if(kind==='talk'||(kind==='small'&&SPEAK_SMALL.has(name))||(!X.free&&kind==='head'&&rank===SPEECH_RANK.PHRASE)){
     // Includes carriers with both hands full (`!X.free`) who hold the floor via head/shoulder phrases.
     out.speaking=true;
    }else if(kind==='head'){
     out.listening=true;
    }
   }
  }else if(rank===SPEECH_RANK.ANSWER){
   const liveCust=grace?recip.partingCustomer:recip.customer;
   if(recip.partner||liveCust){
    out.t0=t0;out.t1=t1;out.ts=ts;out.phraseU=u;out.stroke=stroke;
    out.recipient=recip.target;
    out.source='answer';
    out.listening=true;
    out.bowing=grace;
   }
  }else{
   out.t0=t0;out.t1=t1;out.ts=ts;out.phraseU=u;out.stroke=stroke;
   out.source='idle';
   if(kind==='work'||(kind==='small'&&WORK_SMALL.has(name)))out.working=true;
   else if(name==='heft')out.hefting=true;
   else if(kind==='ease')out.easing=true;
  }
 }else{
  const turn=seatedTurnAt(g,t,_seated);
  if(turn){
   out.speaking=turn.speaking;
   out.listening=turn.listening;
   out.t0=turn.t0;out.t1=turn.t1;out.ts=turn.ts;
   out.phraseU=turn.phraseU;
   if(turn.speaking||turn.listening){
    const span=max(0.05,turn.t1-turn.t0);
    const dts=(t-turn.ts)/max(0.35,0.22*span);
    out.stroke=exp(-dts*dts);
    out.recipient=turn.partner?.ob||null;
    out.source='seated';
   }
  }
 }

 // Bench workers actively executing a work pass on the pose palette.
 if(!out.working&&g.bench&&X?.events){
  const row=ob.pose[11];
  for(let i=0;i<X.events.length;i++){
   const e=X.events[i];
   if(e.kind==='work'&&row>=e.base+e.a&&row<=e.base+e.b){out.working=true;break}
  }
 }
 return out;
}

// Restrained, lifelike syllabic mouth opening in [0, 0.76] (never gaping wide).
// Includes phrase boundary fade-in/out and brief bilabial closures between words.
export function speechMouth(t,speech,seed=0,f1=1,f2=2.2){
 if(!speech||!speech.speaking)return 0;
 const u=speech.phraseU;
 const env=smooth(u/0.12)*smooth((1-u)/0.18);
 if(env<=0.001)return 0;
 const pA=6.2831853*hash(seed,91);
 const pB=6.2831853*hash(seed,92);
 const pC=6.2831853*hash(seed,93);
 // Syllable rate ~3.2..4.4 Hz, modulated by word-group breath ~1.1..1.6 Hz.
 const w1=20.1+5.2*clamp(f1-0.7,0,1);
 const w2=7.2+2.6*clamp(f2-1.9,0,1);
 const syll=0.5+0.5*sin(t*w1+pA+0.45*sin(t*3.7+pC));
 // Word-group breath dips cleanly to 0 for brief bilabial / clause pauses.
 const breath=smooth((0.5+0.5*sin(t*w2+pB)-0.16)/0.52);
 const accent=0.82+0.26*(speech.stroke||0);
 // Shape syllable with gentle power so lips close crisply between syllables
 // and peak conservatively (~0.55..0.76, max lower-lip drop <= 1.6..1.9mm).
 const open=Math.pow(syll,1.35)*breath*accent*env;
 return clamp(0.74*open,0,0.76);
}
