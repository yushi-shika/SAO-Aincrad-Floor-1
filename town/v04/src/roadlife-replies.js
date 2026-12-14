// Who gestures, and when. Seconds and metres; a person faces `turn`, the
// bearing atan2(dx,-dy) used by the merchants' turn towards a customer.
//
// Nobody talks to the air. A hand is only raised in conversation by someone
// who has a partner standing face to face, or a customer who has stopped
// for them. Within a conversation one person holds the floor for a few
// phrases, the other answers each phrase after its stroke, and there are
// windows in which nobody says anything. Sellers tidy and offer, workers
// work in bursts with rests between.
//
// Everything is a function of the time and of the errands' timetable. A
// phrase is either played from its first key to its last or not started,
// so no pose is ever cut short, and sampling a time twice gives one answer.
const {floor,abs,min,max,hypot,atan2,sin,cos,imul}=Math;
const wrap=a=>atan2(sin(a),cos(a));
export function seedOf(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=imul(h^text.charCodeAt(i),16777619);
 return h>>>0;
}
export function chance(seed,a,b=0){
 let h=imul(seed^imul(a|0,0x9E3779B1),0x85EBCA6B)^imul(b|0,0xC2B2AE35);
 h^=h>>>15;h=imul(h,0x2C1B3C6D);h^=h>>>12;h=imul(h,0x297A2D39);h^=h>>>15;
 return (h>>>0)/4294967296;
}
// Seconds before an arrival from which the host starts nothing new, and
// after the customer has left. The reach of the timetable search below.
const before=.8,after=.6,ahead=2.6,behind=5.2,spacing=1.3;
const REPLY=3,PHRASE=2,ANSWER=1,IDLE=0;
// People placed face to face are in conversation: [{a,b,company}], each
// person in one pair at most. Reads name, site, x, y, turn, kind, declared
// and beat. roadlife-gestures.js asks this before it builds any loop, to
// spend no rows on answers for someone who has nobody to answer.
const facing=(a,b)=>abs(wrap(atan2(b.x-a.x,a.y-b.y)-a.turn));
export function company(actors){
 const options=[],taken=new Set(),out=[];
 for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
  const a=actors[i],b=actors[j];
  if(a.site!==b.site||a.kind==='work'||b.kind==='work')continue;
  const d=hypot(a.x-b.x,a.y-b.y);
  if(d<.3||d>2.6||facing(a,b)>1.4||facing(b,a)>1.4)continue;
  const talking=a.declared==='chat'||a.declared==='nod'||b.declared==='chat'||b.declared==='nod';
  const trade=(a.kind==='sell')!==(b.kind==='sell');
  if(!(talking||trade||d<1.9))continue;
  const company=a.beat===b.beat&&(a.declared==='chat'&&b.declared==='nod'||a.declared==='nod'&&b.declared==='chat');
  options.push({a,b,d,company,score:(company?0:10)+d+.5*(facing(a,b)+facing(b,a))});
 }
 options.sort((p,q)=>p.score-q.score||(p.a.name<q.a.name?-1:1));
 for(const o of options){
  if(taken.has(o.a)||taken.has(o.b))continue;
  taken.add(o.a).add(o.b);out.push(o);
 }
 return out;
}

// actors: {name,site,x,y,turn,beat,phase,keys,plain,kind,declared,free,events}
//   kind 'talk' | 'hold' | 'sell' | 'work'; events {base,a,b,stroke,kind,name}
// guests: {name,host,seconds,stroke,beat(t) share of the stop reached at
//          time t by the timetable, or 0}
export function troupe(actors,guests=[]){
 const byName=new Map(actors.map(X=>[X.name,X]));
 for(const X of actors){
  X.seed=seedOf(X.name);X.partner=null;X.pair=null;X.guests=[];X.meetings=[];X.version=0;
  X.planned=null;X.cycle=NaN;X.stamp=-1;X.item=null;X.partnerAway=false;
  const of=k=>X.events.filter(e=>e.kind===k);
  X.voc={talk:of('talk'),small:of('small'),head:of('head'),work:of('work'),ease:of('ease')};
  // Separate social replies/remarks from solo-safe idle/chore moves so nobody
  // nods, bows or talks to empty air while preserving handwork and load care.
  X.idle=X.voc.head.filter(e=>!e.to&&!e.grace);
  X.replyHeads=X.voc.head.filter(e=>e.to);
  if(!X.replyHeads.length)X.replyHeads=X.voc.head;
  X.nods=X.replyHeads.filter(e=>!e.grace);
  if(!X.nods.length)X.nods=X.voc.head.filter(e=>!e.grace);
  X.socialSmall=X.voc.small.filter(e=>e.to);
  X.chores=X.voc.small.filter(e=>!e.to);
  // With both hands on a load there is no hand to talk with. What is
  // said is said with the load itself or with social head moves (not heft).
  const loadSay=X.socialSmall.concat(X.nods.filter(e=>e.to));
  X.say=X.voc.talk.length?X.voc.talk:X.free?(X.socialSmall.length?X.socialSmall:X.replyHeads):(loadSay.length?loadSay:X.replyHeads);
 }
 for(const g of guests){
  g.to=byName.get(g.host);
  if(g.to)g.to.guests.push(g);
  g.meeting=null;g.checked=NaN;g.seed=seedOf(g.name);
 }
 const hosts=actors.filter(X=>X.guests.length);

 // --- Timing of one phrase in one of a person's loops.
 const cycle=(X,t)=>floor(t/X.beat+X.phase);
 function instance(X,m,E,rank){
  const s=(m-X.phase)*X.beat,k=X.beat/X.keys;
  return {X,m,E,rank,t0:s+E.a*k,t1:s+E.b*k,ts:s+E.stroke*k,dep:null};
 }
 function instances(X,list,from,to,rank){
  const out=[];
  if(!list.length||!(to>=from))return out;
  for(let m=cycle(X,from)-1,last=cycle(X,to);m<=last;m++)for(const E of list){
   const it=instance(X,m,E,rank);
   if(it.t0>=from&&it.t0<=to)out.push(it);
  }
  return out.sort((p,q)=>p.t0-q.t0);
 }
 const overlap=(p,q,gap=.1)=>p.t0<q.t1+gap&&q.t0<p.t1+gap;

 // --- People placed face to face are in conversation.
 const pairs=[];
 {
  for(const {a,b,company:placed} of company(actors)){
   // The declared speaker leads, else the seller, else a fixed choice.
   const weight=X=>(X.declared==='chat'?2:0)+(X.kind==='sell'?1:0);
   const first=weight(a)!==weight(b)?weight(a)>weight(b):a.seed<b.seed;
   const A=first?a:b,B=first?b:a;
   const hands=X=>X.voc.talk.length>0;
   // The one with free hands does most of the telling.
   const share=hands(A)===hands(B)?(B.declared?.62:.7):hands(A)?.8:.22;
   const trade=A.kind==='sell'||B.kind==='sell';
   const pair={A,B,company:placed,seed:seedOf(A.name+'&'+B.name),share,turns:new Map(),
    talk:placed?.7:trade?.42:.52,light:placed?.15:.2};
   pair.skew=floor(3*chance(pair.seed,7));
   a.partner=b;b.partner=a;a.pair=b.pair=pair;pairs.push(pair);
  }
 }

 // --- One window of a conversation: the lead's loop number k.
 function choose(pair,k,X,list,salt){
  if(!list.length)return null;
  const at=q=>floor(chance(pair.seed,q,salt)*list.length)%list.length;
  let i=at(k);
  // Do not say the same thing twice running.
  if(list.length>1&&i===at(k-1))i=(i+1)%list.length;
  return list[i];
 }
 function turn(pair,k){
  let w=pair.turns.get(k);
  if(w)return w;
  const {A,B,seed}=pair,W=A.beat,T=(k-A.phase)*W;
  const X=chance(seed,floor((k+pair.skew)/3),1)<pair.share?A:B,Y=X===A?B:A;
  const r=chance(seed,k,2);
  w={k,phrases:[],minor:[]};
  if(r<pair.talk+pair.light){
   const loud=r<pair.talk;
   const list=loud&&X.voc.talk.length?X.voc.talk:X.free?(X.socialSmall.length?X.socialSmall:X.voc.talk.length?X.voc.talk:X.replyHeads):(loud&&X.socialSmall.length?X.socialSmall:X.say);
   const E=choose(pair,k,X,list,X===A?3:4);
   const it=E&&instances(X,[E],T,T+W-.001,PHRASE)[0];
   if(it){
    w.phrases.push(it);
    // Now and then the point is pressed with a second, smaller phrase.
    let last=it;
    if(loud&&chance(seed,k,11)<.48){
     const more=instances(X,X.socialSmall.concat(X.voc.talk,X.voc.ease),it.t1+.2,T+W-.001,PHRASE).filter(o=>o.E!==E)[0];
     if(more){w.phrases.push(more);last=more}
    }
    if(chance(seed,k,5)<.86){
     // Not always the first chance to nod, and not after the same wait.
     // A bow is not for every sentence: half the windows do without.
     const lag=.12+.8*chance(seed,k,6)**2;
     const ansPool=chance(seed,k,13)<.5&&Y.nods.length?Y.nods:Y.replyHeads;
     const chances=instances(Y,ansPool,it.ts+lag,it.ts+2.5,ANSWER);
     const answer=chances[min(chances.length-1,floor(1.8*chance(seed,k,12)))];
     if(answer){answer.dep=it;w.minor.push(answer)}
     // A long telling gets a second nod at its end.
     const end=last!==it&&instances(Y,Y.replyHeads,max(last.ts+.15,answer?answer.t1+.5:0),last.ts+2.2,ANSWER)[0];
     if(end){end.dep=last;w.minor.push(end)}
    }
   }
  }else if(chance(seed,k,8)<.34){
   const Z=chance(seed,k,9)<.5?A:B,list=instances(Z,Z.idle.concat(Z.voc.ease),T+.08*W,T+.72*W,IDLE);
   if(list.length)w.minor.push(list[floor(chance(seed,k,10)*list.length)%list.length]);
  }
  if(pair.turns.size>48)pair.turns.clear();
  pair.turns.set(k,w);
  return w;
 }
 // What is left of a window once neither talks over the other and
 // nobody nods while they are making a point themselves.
 function settled(pair,k,out){
  const cur=turn(pair,k),prev=turn(pair,k-1),next=turn(pair,k+1);
  const heard=cur.phrases.filter(it=>!prev.phrases.some(o=>o.t1>it.t0-.15));
  out.push(...heard);
  for(const it of cur.minor){
   if(it.dep&&!heard.includes(it.dep))continue;
   let clear=true;
   for(const w of [prev,cur,next])for(const o of [...w.phrases,...w.minor]){
    if(o===it||o.X!==it.X)continue;
    if((o.rank>it.rank||o.rank===it.rank&&(w.k<k||w===cur&&o.t0<it.t0))&&overlap(it,o))clear=false;
   }
   if(clear)out.push(it);
  }
 }
 function conversation(X,m,out){
  const pair=X.pair,A=pair.A,s=(m-X.phase)*X.beat,list=[];
  for(let k=cycle(A,s)-2,last=cycle(A,s+X.beat)+1;k<=last;k++)settled(pair,k,list);
  for(const it of list)if(it.X===X&&it.m===m)out.push(it);
 }
 // Someone on their own: mostly still. A seller arranges the goods, a
 // worker works in busy and slack spells.
 function alone(X,m,out){
  const r=chance(X.seed,m,11),pick=(list,salt)=>list[floor(chance(X.seed,m,salt)*list.length)%list.length];
  if(X.kind==='work'){
   // Spells of three loops: hard at it, or easing off. One loop in
   // seven is a rest whatever the spell, to straighten up and look.
   const busy=chance(X.seed,floor((m+X.seed%3)/3),12)<.58,p=busy?.84:.3;
   const rest=chance(X.seed,m,14)<.14;
   let any=false;
   if(!rest)for(let i=0;i<X.voc.work.length;i++)if(chance(X.seed,m,20+i)<p){out.push(instance(X,m,X.voc.work[i],IDLE));any=true}
   if(!any&&X.idle.length&&r<.6)out.push(instance(X,m,pick(X.idle,13),IDLE));
   // Two phrases of one loop never overlap, but two loops' might.
   for(let i=out.length-1;i>0;i--)for(let j=0;j<i;j++)if(overlap(out[i],out[j],0)){out.splice(i,1);break}
  }else if(X.kind==='sell'){
   if(r<.36&&X.chores.length)out.push(instance(X,m,pick(X.chores,13),IDLE));
   else if(r<.5&&X.idle.length)out.push(instance(X,m,pick(X.idle,13),IDLE));
  // A weight is taken up afresh now and then, company or not.
  }else if(r<(X.free?.17:.24)&&X.idle.length)out.push(instance(X,m,pick(X.idle,13),IDLE));
  else if(r<.32&&X.voc.ease.length)out.push(instance(X,m,pick(X.voc.ease,13),IDLE));
 }
 const pairedLive=X=>Boolean(X.pair&&!X.body?.away&&!X.partner?.body?.away);
 function usual(X,m,out){
  if(pairedLive(X))conversation(X,m,out);else alone(X,m,out);
  return out;
 }
 const held=(X,it)=>{
  const list=pairedLive(X)?[X,X.partner]:[X];
  for(const Z of list)for(const E of Z.meetings)
   if(it.t0>=E.t0-before&&it.t0<=E.end+after)return true;
  return false;
 };
 const allowed=(X,it)=>!held(X,it)&&!(it.dep&&held(it.dep.X,it.dep));

 // --- Customers. The timetable says when each one stands at the shop.
 function meetingOf(g,t){
  if(g.body?.away){g.meeting=null;g.checked=NaN;return null}
  let E=g.meeting;
  if(E&&t>=E.t0-ahead&&t<=E.end+behind)return E;
  if(t>=g.checked&&t<g.checked+spacing-.1&&!E)return null;
  E=null;
  for(let j=-5;j<=4&&!E;j++){
   const at=t+j*spacing,u=g.beat(at);
   if(u>0&&u<1){
    const t0=at-u*g.seconds;
    if(t>=t0-ahead&&t<=t0+g.seconds+behind)E={g,t0,start:t0,end:t0+g.seconds,late:false,replies:null,key:g.name+'@'+Math.round(t0*8)};
   }
  }
  g.checked=t;g.meeting=E;
  return E;
 }
 function attend(X,t){
  if(X.body?.away){
   if(X.attending||X.meetings.length){
    X.attending='';X.meetings=[];X.version++;
    if(X.partner)X.partner.version++;
   }
   return;
  }
  let key='';
  const list=[];
  for(const g of X.guests){
   const E=meetingOf(g,t);
   if(!E)continue;
   list.push(E);key+=E.key+' ';
  }
  if(key===X.attending)return;
  list.sort((p,q)=>p.start-q.start);
  X.attending=key;X.meetings=list;X.version++;
  for(const E of list)E.replies=null;
  if(X.partner)X.partner.version++;
 }
 // Kept back on the way in: answer when they do arrive. `u` is the share
 // of the stop the customer has really reached at time t, read straight
 // after their own step of this frame.
 function arrive(g,t,u){
  const E=g.meeting;
  if(!E||E.late||!(u>0&&u<1))return;
  const start=t-u*g.seconds;
  if(start-E.t0<=.6||start-E.t0>8)return;
  E.late=true;E.start=start;E.end=start+g.seconds;E.key+='+'+Math.round(start*8);
  E.replies=null;
  if(g.to){g.to.version++;if(g.to.partner)g.to.partner.version++}
 }
 // An acknowledgement after the customer's own greeting and a few words.
 // Someone with free hands answers with a hand; with a load in both, the
 // load is held out or a bow is made instead. Where no words fit after
 // the nod they are begun on the greeting itself and the nod follows.
 // Failing words, a parting nod. All of it within the visit; only a
 // parting bow (`grace`) may finish slightly after the customer turns away.
 function reply(X,E,busy){
  const g=E.g,t0=E.start,ts=t0+g.stroke*g.seconds,out=[];
  // The same customer is not answered the same way at every call.
  const visit=g.seed+Math.round(E.t0*8);
  const free=it=>!busy.some(o=>overlap(it,o));
  const headLimit=(it,slack)=>it.E.grace?E.end+.75:E.end+slack;
  const pickHeads=(pool,from,to,slack)=>instances(X,pool,from,to,REPLY).filter(it=>free(it)&&it.t1<=headLimit(it,slack));
  const heads=(from,to,slack=.4)=>pickHeads(X.replyHeads,from,to,slack);
  // Best just after the greeting, else with it, else late but in time.
  // A greeting is met with a bow where one comes in time for it.
  // Never start any reply after the customer has already departed.
  let first=heads(ts-.45,min(ts+1.5,E.end-.05)).filter(it=>it.E.grace&&it.ts>=ts+.1)[0]||
   heads(ts+.05,min(ts+1.5,E.end-.1))[0]||heads(t0+.25,ts+.05).at(-1)||heads(ts+1.5,E.end-.1)[0]||
   heads(E.end-.75,E.end-.05,.75).filter(it=>it.E.grace)[0]||heads(ts+.05,E.end-.05,.75)[0]||
   pickHeads(X.voc.head,ts-.2,E.end-.1,.5)[0]||null;
  const lists=X.kind==='sell'?[X.voc.talk]:[X.voc.talk,X.socialSmall];
  let said=null;
  // No customer is left without any answer for want of a nod in time.
  if(!first||chance(visit,X.seed,21)<(X.free?.84:.7)){
   // Two phrases of a loop meet at a key where both are at rest, so the
   // words may follow the nod without a pause. Prefer phrases finishing
   // before departure; widen slightly only when the visit has no nod yet.
   const maxEnd=first?E.end+.45:E.end+.7;
   for(const words of lists){
    if(!words.length)continue;
    const all=instances(X,words,first?first.t1-.05:ts,E.end-.25,REPLY).filter(it=>free(it)&&!(first&&overlap(it,first,0)));
    const tight=all.filter(it=>it.t1<=E.end+.2);
    const fit=tight.length?tight:all.filter(it=>it.t1<=maxEnd);
    said=fit[floor(chance(visit,X.seed,23)*min(2,fit.length))]||null;
    if(said)break;
   }
   if(!said)for(const words of lists){
    if(!words.length)continue;
    said=instances(X,words,max(t0+.3,ts-.35),min(ts+1.4,E.end-.25),REPLY).filter(it=>free(it)&&it.ts>=ts+.1&&it.t1<=maxEnd)[0];
    if(!said)continue;
    if(first&&overlap(first,said,0))first=heads(said.t1-.05,E.end-.05,.7).filter(it=>!overlap(it,said,0))[0]||null;
    break;
   }
  }
  if(first)out.push(first);
  if(said)out.push(said);
  // Whoever can bow and has not yet, bows before the customer is gone.
  const done=out.reduce((t,it)=>max(t,it.t1),0);
  const owed=!out.some(it=>it.E.grace)&&heads(max(done-.05,ts-.45),E.end-.05,.75).filter(it=>it.E.grace&&it.ts>=ts+.1&&!out.some(o=>overlap(it,o,0)))[0];
  if(owed)out.push(owed);
  else if(!said&&chance(visit,X.seed,22)<.62){
   const byes=heads(max(first?first.t1+.4:0,t0+.66*g.seconds),E.end-.1,.55).filter(it=>!(first&&overlap(it,first)));
   // Not the same twice.
   const bye=byes.find(it=>it.E!==first?.E)||byes[0];
   if(bye)out.push(bye);
  }
  for(const it of out)it.meeting=E;
  return out.sort((p,q)=>p.t0-q.t0);
 }
 function replies(X){
  const taken=[];
  for(const E of X.meetings){
   if(E.g.body?.away)continue;
   if(!E.replies){
    // Whatever was begun before the customer came is finished first.
    const from=E.t0-before-4,to=E.end+3,busy=[];
    for(let m=cycle(X,from),last=cycle(X,to);m<=last;m++)for(const it of usual(X,m,[]))if(allowed(X,it))busy.push(it);
    E.replies=reply(X,E,busy.concat(taken));
   }
   taken.push(...E.replies);
  }
  return taken;
 }
 function plan(X,m){
  if(X.body?.away)return [];
  const out=usual(X,m,[]).filter(it=>allowed(X,it));
  if(X.meetings.length)for(const it of replies(X))if(it.m===m)out.push(it);
  return out;
 }
 function active(X,t){
  if(X.body?.away)return null;
  const pAway=Boolean(X.partner?.body?.away);
  if(X.partnerAway!==pAway){
   X.partnerAway=pAway;X.version++;
   for(const E of X.meetings)E.replies=null;
  }
  const m=cycle(X,t);
  if(X.cycle!==m||X.stamp!==X.version){X.planned=plan(X,m);X.cycle=m;X.stamp=X.version}
  for(const it of X.planned)if(t>=it.t0&&t<it.t1){
   if(it.rank===REPLY&&it.meeting?.g?.body?.away)return null;
   return it;
  }
  return null;
 }
 // Row of the pose palette each person's loop is read from at time t.
 function step(t,apply){
  for(const X of hosts)attend(X,t);
  for(const X of actors){
   X.item=active(X,t);
   if(apply)apply(X,X.item?X.item.E.base:X.plain);
  }
 }
 return {actors,pairs,hosts,step,arrive,active,plan,cycle,ranks:{REPLY,PHRASE,ANSWER,IDLE}};
}
