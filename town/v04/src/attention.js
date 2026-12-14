// Where each resident is looking. Metres, seconds and radians; Z up and a
// person faces local -Y, so a positive yaw turns the head to their left.
//
// The CPU picks one thing to attend to (the person they are talking to, a
// passer-by who is coming closer, the goods under their hands, the street)
// and turns the head and neck part of the way there. The result is two
// floats in the PERSON instance (see attention-glsl.js), so the colour
// pass, every shadow pass and the mirror all read the same head.
//
// Nobody stares: a look at a person lasts 0.5 to 3.4 s and is followed by a
// look somewhere else. Nobody turns in unison: at most two people may be
// looking at the same passer-by or at the visitor, and turns towards the
// same person start at least 0.75 s apart (0.9 s for the visitor).
import {carriedTargets,loadSight} from './gaze-focus.js';
import {workbench} from './bench-work.js';
import {DataUtils} from '../../../work/node_modules/three/build/three.module.js';
import {neckRest,eyeRest,packTurn,packLid} from './attention-glsl.js';
import {hash,seedOf,lidPulse,blinkPeriod,blinkAt} from './attention-blink.js';
const {sin,cos,atan2,hypot,min,max,abs,floor,round,exp,PI}=Math,tau=2*PI;
const {fromHalfFloat}=DataUtils;
const clamp=(v,a,b)=>max(a,min(b,v));
const wrap=a=>a-tau*round(a/tau);
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

export const REST=0,AMBIENT=1,WORK=2,NEAR=3,PARTNER=4,GLANCE=5;
// Comfortable range of the neck. Past `far` the body would have to turn,
// which belongs to the walk and gesture code, so the target is dropped.
export const limit={yaw:.95,up:-.3,down:.563,tilt:.2,far:1.75,rate:3.4,surge:60};
// The eyes cover the rest. `steady` is the share of the clip's own head
// sway that is cancelled: all of it while the face is on a person (the
// clip's turn was aimed at nobody in particular), most of it otherwise.
const share={yaw:.9,pitch:.66,steady:.7};
const cell=8,reachOut=7.5;
//            rest ambient work near
const habits={
 wait:[.26,.50,.07,.17],
 sit:[.30,.48,.06,.16],
 sell:[.18,.32,.36,.14],
 work:[.14,.12,.64,.10],
 walk:[.58,.22,.07,.13]
};
// Seconds spent on one thing: rest, ambient, work. Without eyes that
// move on their own every change is a turn of the head, so these are
// longer than a real glance and most ambient looks are small.
const spans={
 wait:[[2.2,6],[2.4,6.5],[1.2,2.8]],
 sit:[[2.8,7.5],[2.8,8],[1.2,3]],
 sell:[[1.6,4.2],[2,5],[1.6,4]],
 work:[[1.2,3],[1.2,2.6],[2.6,6.5]],
 walk:[[2.6,7],[1,2.2],[.8,1.6]]
};
const spread={wait:.8,sit:.85,sell:.75,work:.5,walk:.5};
const notice={wait:.65,sit:.65,sell:.8,work:.3,walk:.45};
const quick=[4.2,4.8,5.6,7.5,7.5,9.5];

export function attention(people,motions,options={}){
 const range=options.range??64,fade=options.fade??12;
 const bones=motions?.bones||{},neckBone=bones.neck_01??14,headBone=bones.head??11;
 let source=null,width=0,height=0,rows=new Map(),means=new Map();
 const identity=new Float32Array(24);
 identity[0]=identity[5]=identity[10]=identity[12]=identity[17]=identity[22]=1;
 // neck_01 and head of one keyframe, as two row-major 3x4 matrices.
 function keyframe(i){
  const image=motions?.people?.image,data=image?.data;
  if(!data)return identity;
  if(data!==source){source=data;width=image.width*4;height=image.height;rows=new Map();means=new Map()}
  i=clamp(i,0,height-1);
  let m=rows.get(i);
  if(!m){
   m=new Float32Array(24);
   const n=i*width+neckBone*12,h=i*width+headBone*12;
   for(let k=0;k<12;k++){m[k]=fromHalfFloat(data[n+k]);m[12+k]=fromHalfFloat(data[h+k])}
   rows.set(i,m);
  }
  return m;
 }
 const sight={az:0,el:0};
 // The animated face: its bearing in the frame of the neck, and how far
 // it looks down in the frame of the body.
 function facing(m,out){
  const x=-m[13],y=-m[17],z=-m[21];
  const nx=m[0]*x+m[4]*y+m[8]*z,ny=m[1]*x+m[5]*y+m[9]*z;
  out.az=atan2(nx,-ny);out.el=atan2(-z,hypot(x,y));
  return out;
 }
 // A nod is part of the clip and must survive, whether the neck or the
 // skull carries it. Only the clip's average pitch is treated as posture.
 function posture(clip){
  const key=clip[0]*8192+clip[1];
  let v=means.get(key);
  if(v===undefined){
   v=0;
   for(let i=0;i<=clip[1];i++)v+=facing(keyframe(clip[0]+i),sight).el;
   v/=clip[1]+1;means.set(key,v);
  }
  return v;
 }

 const cargo=carriedTargets(options.carried);
 const byName=new Map(),records=[],walkers=[],fixed=new Map(),moving=new Map(),used=[];
 const gridKey=(x,y)=>(floor(x/cell)+4096)*8192+floor(y/cell)+4096;
 function record(ob,index){
  const q=ob.props,role=q.role,walker=role==='walk'||Boolean(q.roadlife);
  const seated=role==='sit'||role==='talk'||role==='listen'||role==='read';
  const type=walker?'walk':role==='counter'?(q.gesture==='work'?'work':'sell'):seated?'sit':'wait';
  const seed=seedOf(q.name||'resident '+index),pelvis=ob.rig?.pelvis??.535;
  const clips=[ob.motion,ob.arrival,ob.carry,...Object.values(ob.rig?.motions||{})].filter(Boolean);
  const g={ob,index,seed,type,walker,seated,pelvis,bench:workbench(q.name),gown:ob.rig?.gown?1:0,
   speaker:role==='talk'||q.gesture==='chat',listener:role==='listen'||q.gesture==='nod',
   cargo:cargo.get(ob)||null,carrier:Boolean(q.load||ob.trug),clips,neck:neckRest(pelvis),eye:eyeRest(pelvis),
   period:blinkPeriod(seed,(role==='talk'||q.gesture==='chat'||q.gesture==='nod'?.78:q.gesture==='work'?1.45:1)),
   m:new Float32Array(24),stamp:-1,x:ob.pose[0],y:ob.pose[1],th:0,ex:0,ey:0,ez:0,faz:0,fel:0,
   vx:0,vy:0,px:0,py:0,pth:0,spin:0,
   partners:[],host:null,guests:[],mate:null,customer:null,dwell:0,
   kind:REST,ref:null,since:0,until:0,omega:4.5,az:0,el:0,wx:0,wy:0,wz:0,lean:0,fresh:false,n:0,
   pend:null,pendAt:0,pendHold:0,quiet:0,scanAt:0,doneRef:null,doneWin:0,lastPartner:null,
   lookers:0,onset:-99,gap:0,
   yaw:0,pitch:0,tilt:0,dyaw:0,dpitch:0,dtilt:0,ty:0,tp:0,tr:0,shiftAt:-9,lid:0,
   live:false,weight:0,
   p1:tau*hash(seed,31),p2:tau*hash(seed,32),p3:tau*hash(seed,33),f1:.7+.6*hash(seed,34),f2:1.9+hash(seed,35)};
  return g;
 }
 for(let i=0;i<people.length;i++){
  const g=record(people[i],i);
  records.push(g);byName.set(g.ob.props.name,g);
  if(g.walker)walkers.push(g);
  else{
   const k=gridKey(g.x,g.y);
   if(!fixed.has(k))fixed.set(k,[]);
   fixed.get(k).push(g);
  }
 }
 // A customer on an errand and the merchant they stop at.
 for(const g of records){
  const q=g.ob.props;
  if(!q.roadlife||!q.stop?.host)continue;
  const host=byName.get('Road / '+q.district+' / '+q.stop.host);
  if(host){g.host=host;host.guests.push(g)}
 }
 // People who were placed facing one another are in conversation.
 const heading=g=>2*atan2(g.ob.pose[6],g.ob.pose[7]);
 for(const a of records){
  if(a.walker)continue;
  for(const b of records){
   if(b.walker||b.index<=a.index)continue;
   const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);
   const both=a.seated&&b.seated;
   if(d<.3||d>(both?1.7:2.6))continue;
   const open=both?1.75:1.4;
   if(abs(wrap(atan2(dx,-dy)-heading(a)))>open||abs(wrap(atan2(-dx,dy)-heading(b)))>open)continue;
   const talking=a.speaker||a.listener||b.speaker||b.listener;
   const trade=(a.type==='sell'||a.type==='work')!==(b.type==='sell'||b.type==='work');
   if(!(talking||trade||d<1.9))continue;
   a.partners.push(b);b.partners.push(a);
  }
 }
 const guest={seed:0x51ed270b,visitor:true,walker:true,x:0,y:0,ez:0,vx:0,vy:0,lookers:0,onset:-99,served:null};

 function locate(g){
  if(g.stamp===tick)return;
  g.stamp=tick;
  const a=g.ob.pose,th=2*atan2(a[6],a[7]),row=a[11],i=floor(row),w=row-i;
  const m0=keyframe(i),m=g.m;
  if(w>0){
   const m1=keyframe(i+1);
   for(let k=0;k<24;k++)m[k]=m0[k]+(m1[k]-m0[k])*w;
  }else m.set(m0);
  const [u,v,z]=g.eye;
  const lx=m[12]*u+m[13]*v+m[14]*z+m[15],ly=m[16]*u+m[17]*v+m[18]*z+m[19],lz=m[20]*u+m[21]*v+m[22]*z+m[23];
  const c=cos(th),s=sin(th);
  g.x=a[0];g.y=a[1];g.th=th;
  g.ex=a[0]+a[8]*(c*lx-s*ly);g.ey=a[1]+a[9]*(s*lx+c*ly);g.ez=a[2]+a[10]*lz;
  facing(m,sight);g.faz=sight.az;
  let rest=sight.el;
  for(const clip of g.clips)if(row>=clip[0]&&row<=clip[0]+clip[1]){rest=posture(clip);break}
  g.fel=rest;
  if(g.cargo)loadSight(g);
 }
 // Head angles that put the face on a direction given in the body frame.
 function aimLocal(g,lx,ly,lz,gy,gp,steady=share.steady){
  const m=g.m;
  const nx=m[0]*lx+m[4]*ly+m[8]*lz,ny=m[1]*lx+m[5]*ly+m[9]*lz;
  const az=atan2(nx,-ny);
  if(abs(az)>limit.far)return false;
  g.ty=clamp(gy*az-steady*g.faz,-limit.yaw,limit.yaw);
  g.tp=clamp(gp*atan2(-lz,hypot(lx,ly))-g.fel,limit.up,limit.down);
  return true;
 }
 function aim(g,dx,dy,dz){
  const c=cos(g.th),s=sin(g.th);
  return aimLocal(g,c*dx+s*dy,-s*dx+c*dy,dz,share.yaw,share.pitch,1);
 }
 function bearing(g,o){return wrap(atan2(o.x-g.x,g.y-o.y)-g.th)}

 function each(x,y,r,table,visit){
  const i0=floor((x-r)/cell),i1=floor((x+r)/cell),j0=floor((y-r)/cell),j1=floor((y+r)/cell);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
   const list=table.get((i+4096)*8192+j+4096);
   if(list)for(const o of list)if(!o.ob?.away)visit(o);
  }
 }
 function release(g){
  if(g.ref&&g.kind>=NEAR&&g.ref.lookers>0)g.ref.lookers--;
  if(g.ref===guest&&guest.served===g)guest.served=null;
  g.ref=null;
 }
 function begin(g,t,kind,ref,seconds,elapsed=0){
  release(g);
  const n=g.n;
  g.kind=kind;g.ref=ref;g.since=t-elapsed;g.until=t-elapsed+seconds;
  g.omega=quick[kind]*(.85+.35*hash(g.seed,n*7+6));
  g.lean=(hash(g.seed,n*7+5)-.5)*(kind>=NEAR?.14:.05);
  g.fresh=true;
  if(ref&&kind>=NEAR){ref.lookers++;if(!elapsed)ref.onset=max(ref.onset,t)}
 }
 // From just before the body has turned to the counter until just
 // before it turns away again. Nobody cranes back over a shoulder.
 const visiting=g=>g.ob.stopBeat>.1&&g.ob.stopBeat<.78;
 function companion(g,pick){
  if(g.host&&!g.host.ob.away&&visiting(g))return g.host;
  let best=null,most=.05;
  for(const c of g.guests){
   if(c.ob.away)continue;
   const u=c.ob.stopBeat;
   if(!(u>0&&u<1))continue;
   const w=min((u-.076)/.25,(1-u)/.26);
   if(w>most){most=w;best=c}
  }
  if(best)return best;
  // The visiting player is a gaze target with no actor or timetable.
  if(g.customer)return g.customer;
  if(g.partners.length){
   let k=floor(pick*g.partners.length)%g.partners.length;
   if(g.partners.length>1&&g.partners[k]===g.lastPartner)k=(k+1)%g.partners.length;
   for(let i=0;i<g.partners.length;++i){
    const v=g.partners[(k+i)%g.partners.length];if(!v.ob.away)return v;
   }
  }
  return g.mate?.ob?.away?null:g.mate;
 }
 const between=(range,u)=>range[0]+(range[1]-range[0])*u;
 let found=null,foundScore=0,count=0;
 const nearby=[];
 // Next thing to look at. `elapsed` > 0 starts part of the way through,
 // so that a cut lands on a settled scene instead of a fresh start.
 function choose(g,t,settled=false){
  const n=++g.n,seed=g.seed;
  const r=hash(seed,n*7+1),r2=hash(seed,n*7+2),r3=hash(seed,n*7+3),r4=hash(seed,n*7+4);
  const wasPerson=g.kind>=NEAR,type=g.type;
  const elapsed=settled?r4:0;
  let partner=companion(g,r2);
  // Out of the neck's reach, or already being served by someone else.
  if(partner&&(partner===g||abs(bearing(g,partner))>=limit.far||partner.visitor&&partner.served!==null&&partner.served!==g))partner=null;
  if(partner){
   const served=g.host===partner||g.guests.includes(partner);
   const likely=g.walker&&!served?.32:served?.84:g.listener?.84:g.speaker?.64:.74;
   // Wait a moment if another head has only just turned to them.
   if(!wasPerson&&r<likely&&(settled||t>=partner.onset+.75)){
    const seconds=g.walker&&!served?between([.8,1.7],r3):g.speaker&&!g.listener?between([1,2.2],r3):g.listener?between([1.8,3.4],r3):between([1.3,2.8],r3);
    begin(g,t,PARTNER,partner,seconds,elapsed*seconds);
    g.lastPartner=partner;
    if(partner.visitor)partner.served=g;
    return;
   }
   // Looking away during a conversation: a small shift to one side
   // and a little down, where real eyes would do most of the work.
   const seconds=g.speaker?between([.8,2.1],r3):between([.6,1.5],r3);
   if(r2<.22){begin(g,t,REST,null,seconds,elapsed*seconds);return}
   // Only someone with goods in hand drops the head all the way to them.
   if(r2<.44&&(type==='sell'||type==='work'||g.carrier)&&work(g,r4)){begin(g,t,WORK,null,seconds,elapsed*seconds);return}
   begin(g,t,AMBIENT,null,seconds,elapsed*seconds);
   g.az=clamp(bearing(g,partner)+(r4<.5?-1:1)*(.14+.2*r),-1.1,1.1);g.el=r2<.44?.12+.14*r3:.03+.14*r3;
   return;
  }
  const habit=g.ob.stopBeat>0&&g.ob.stopBeat<1&&!g.host?[.5,.1,.25,.15]:habits[type];
  let u=r*(wasPerson?1-habit[3]:1),kind=REST;
  if(u<habit[0])kind=REST;
  else if(u<habit[0]+habit[1])kind=AMBIENT;
  else if(u<habit[0]+habit[1]+habit[2])kind=WORK;
  else kind=NEAR;
  if(kind===NEAR){
   // Someone standing or passing within reach, preferring a customer
   // who has just stopped beside this person.
   nearby.length=0;
   const consider=o=>{
    if(o===g||o===partner||o.lookers>=2||!settled&&t<o.onset+.75)return;
    const d=hypot(o.x-g.x,o.y-g.y);
    if(d<.9||d>reachOut||abs(bearing(g,o))>1.15)return;
    nearby.push(o);o.gap=o.ob.stopBeat>0&&o.ob.stopBeat<1&&d<3.6?d-6:d;
   };
   each(g.x,g.y,reachOut,fixed,consider);each(g.x,g.y,reachOut,moving,o=>{if(!o.visitor)consider(o)});
   if(nearby.length){
    nearby.sort((a,b)=>a.gap-b.gap);
    const other=nearby[nearby[0].gap<0&&r2<.6?0:floor(r2*min(4,nearby.length))];
    const seconds=between(g.walker?[.6,1.3]:[.8,1.9],r3);
    begin(g,t,NEAR,other,seconds,elapsed*seconds);
    return;
   }
   kind=AMBIENT;
  }
  if(kind===WORK&&!work(g,r4))kind=REST;
  const seconds=between(spans[type][kind],r3);
  begin(g,t,kind,null,seconds,elapsed*seconds);
  if(kind===AMBIENT){
   const a=2*r2-1;
   g.az=spread[type]*a*Math.sqrt(abs(a));g.el=-.07+.2*r4;
  }
 }
 // The thing under a person's hands, in metres from their feet.
 function work(g,u){
  const h=g.ob.pose[10];
  if(g.bench){const [x,y,z]=g.bench.look;g.wx=x*.01;g.wy=-y*.01;g.wz=z*.01}
  else if(g.type==='sell'||g.type==='work'){g.wx=(u-.5)*.5;g.wy=-.5;g.wz=.6*h}
  else if(g.cargo)loadSight(g);
  else if(g.carrier){g.wx=0;g.wy=-.28;g.wz=.62*h}
  else if(g.seated){
   // The low glance goes to the lane beyond the boots. The former
   // lap target was behind the knees, nearly straight under the chin.
   g.wx=(u-.5)*.44;g.wy=-1.05-.42*u;g.wz=0;
  }
  else{g.wx=(u-.5)*.9;g.wy=-3.2;g.wz=0}
  return true;
 }
 // Has someone started to come this way? Decide once per person and
 // per ten seconds, then let at most two heads follow them.
 function scan(g,t,settled){
  g.scanAt=t+.18+.1*hash(g.seed,g.n+floor(t*5));
  const type=g.type,vendor=type==='sell'||type==='work';
  if(!g.walker){
   // A visitor who stops at a counter, or right in front of someone.
   const d=guest.live?hypot(guest.x-g.x,guest.y-g.y):Infinity;
   const slow=guest.vx*guest.vx+guest.vy*guest.vy<.25;
   if(d<(vendor?2.8:2)&&slow&&abs(bearing(g,guest))<(vendor?.9:1.1))g.dwell=settled?2:g.dwell+.25;
   else g.dwell=0;
   g.customer=vendor&&g.dwell>.8?guest:null;
  }
  if(g.kind===GLANCE||g.pend||t<g.quiet)return;
  const win=floor((t+10*hash(g.seed,41))/10);
  const likely=notice[type]*(g.partners.length||g.customer||g.mate?.5:1);
  found=null;foundScore=Infinity;
  const consider=o=>{
   if(o===g||o===g.ref||o.lookers>=2||t<o.onset+(o.visitor?.9:.75))return;
   if(g.doneRef===o&&g.doneWin===win)return;
   const rx=o.x-g.x,ry=o.y-g.y,d=hypot(rx,ry);
   if(d<.95||d>(o.visitor?6:7)||abs(wrap(atan2(rx,-ry)-g.th))>1.15)return;
   const vx=o.vx-g.vx,vy=o.vy-g.vy,v2=vx*vx+vy*vy,toward=-(rx*vx+ry*vy);
   let score;
   if(o.visitor&&g.dwell>1.2&&!g.customer)score=d*.2;
   else{
    if(toward<.3*d||v2<.01)return;
    const eta=toward/v2;
    if(eta>5||hypot(rx+vx*eta,ry+vy*eta)>2.8)return;
    score=eta+d*.2;
   }
   if(hash(g.seed^o.seed,win)>(o.visitor&&g.dwell>1.2?.8:likely))return;
   if(score<foundScore){found=o;foundScore=score}
  };
  each(g.x,g.y,7,moving,consider);
  if(g.walker)each(g.x,g.y,5.5,fixed,consider);
  const o=found;
  if(!o)return;
  const n=g.n,hold=.7+1.2*hash(g.seed,n*7+8+win);
  g.doneRef=o;g.doneWin=win;
  if(settled){
   // On a cut the look is already under way.
   if(hash(g.seed,n+win)<.5)begin(g,t,GLANCE,o,hold,hold*.4);
   return;
  }
  g.pend=o;g.pendHold=g.walker?.5+.7*hash(g.seed,n*7+8+win):hold;
  g.pendAt=max(t+.15+.7*hash(g.seed,n*7+9+win),o.onset+(o.visitor?.9:.75)+.5*hash(g.seed,n*7+10));
  o.onset=g.pendAt;o.lookers++;
 }
 function target(g){
  switch(g.kind){
   case REST:g.ty=g.walker?clamp(.4*g.spin,-.4,.4):0;g.tp=0;return true;
   case AMBIENT:{
    const a=g.az+(g.walker?clamp(.4*g.spin,-.4,.4):0),c=cos(g.el);
    return aimLocal(g,sin(a)*c,-cos(a)*c,-sin(g.el),1,1);
   }
   case WORK:{
    const k=g.ob.pose[8],h=g.ob.pose[10],m=g.m,[u,v,z]=g.eye;
    const lx=m[12]*u+m[13]*v+m[14]*z+m[15],ly=m[16]*u+m[17]*v+m[18]*z+m[19],lz=m[20]*u+m[21]*v+m[22]*z+m[23];
    return aimLocal(g,g.wx-k*lx,g.wy-k*ly,g.wz-h*lz,.9,.75);
   }
  }
  const o=g.ref;
  if(!o||o.ob?.away)return false;
  if(g.kind===PARTNER&&g.host===o&&!visiting(g))return false;
  let x=o.x,y=o.y,z=o.ez;
  if(!o.visitor){locate(o);x=o.ex;y=o.ey;z=o.ez}
  const dx=x-g.ex,dy=y-g.ey;
  // Too close to keep looking at a stranger's face.
  if(g.kind!==PARTNER&&dx*dx+dy*dy<.64)return false;
  return aim(g,dx,dy,z-g.ez);
 }
 // Critically damped, so a turn eases out without a bounce. The start
 // is held to what a neck can do: 60 rad/s2 and 3.4 rad/s (195 deg/s).
 function spring(x,v,goal,w,dt,out){
  const k=exp(-w*dt),d=x-goal,b=v+w*d,wish=(v-b*w*dt)*k,push=limit.surge*dt;
  const next=clamp(v+clamp(wish-v,-push,push),-limit.rate,limit.rate);
  out.x=x+.5*(v+next)*dt;out.v=next;
 }
 const sprung={x:0,v:0};
 function step(g,t,dt,settled){
  locate(g);
  if(settled||!g.live){
   release(g);
   if(g.pend){if(g.pend.lookers>0)g.pend.lookers--;g.pend=null}
   g.kind=REST;g.quiet=0;g.dwell=0;g.customer=null;g.shiftAt=-9;g.doneRef=g.lastPartner=null;
   g.n=floor(t*.41+97*hash(g.seed,5));
   scan(g,t,true);
   if(g.kind!==GLANCE)choose(g,t,true);
  }else{
   if(t>=g.scanAt)scan(g,t,false);
   if(g.pend&&t>=g.pendAt){
    const o=g.pend;g.pend=null;
    if(o.lookers>0)o.lookers--;
    if(abs(bearing(g,o))<1.15)begin(g,t,GLANCE,o,g.pendHold);
   }
   if(t>=g.until){
    if(g.kind===GLANCE)g.quiet=t+1.5+2.5*hash(g.seed,g.n*7+11);
    choose(g,t);
   }
  }
  if(!target(g)){
   if(g.kind===GLANCE)g.quiet=t+1.5+2.5*hash(g.seed,g.n*7+11);
   choose(g,t,settled||!g.live);
   if(!target(g)){g.kind=REST;release(g);g.ty=g.tp=0}
  }
  // Ease an occupied worker's gaze back to the material as the hand
  // comes down. The usual guest and street targets resume on the lift.
  if(g.bench&&g.ob.act){
   const row=g.ob.pose[11],e=g.ob.act.events.find(p=>p.kind==='work'&&row>=p.base+p.a&&row<=p.base+p.b);
   if(e){
    const mix=smooth(min(row-e.base-e.a,e.base+e.b-row)/1.15);
    const [x,y,z]=g.bench.look,az=g.ty,el=g.tp;
    const dx=g.ex-g.x,dy=g.ey-g.y,c=cos(g.th),s=sin(g.th);
    if(aimLocal(g,x*.01-dx*c-dy*s,-y*.01+dx*s-dy*c,z*.01+g.ob.pose[2]-g.ez,.82,.73)){
     g.ty=az+mix*(g.ty-az);g.tp=el+mix*(g.tp-el);
    }
   }
  }
  const lively=.022*(sin(t*g.f1+g.p1)*.6+sin(t*g.f2+g.p2)*.4);
  const ty=clamp(g.ty+lively,-limit.yaw,limit.yaw);
  const tp=clamp(g.tp+.012*sin(t*g.f1*.83+g.p3),limit.up,limit.down);
  const tr=clamp(-.09*g.ty+g.lean+.012*sin(t*g.f2*.61+g.p1),-limit.tilt,limit.tilt);
  if(g.fresh){
   // People tend to blink as a large turn of the head begins.
   g.fresh=false;
   // Not when the lids have only just opened, or are about to close.
   if(!settled&&g.live&&abs(ty-g.yaw)+abs(tp-g.pitch)>.45&&hash(g.seed,g.n*7+12)<.5&&
      blinkAt(g.seed,t-.35,g.period)+blinkAt(g.seed,t+.3,g.period)+blinkAt(g.seed,t+.75,g.period)<.02)g.shiftAt=t;
  }
  if(settled||!g.live||dt<=0){
   g.yaw=ty;g.pitch=tp;g.tilt=tr;g.dyaw=g.dpitch=g.dtilt=0;
  }else{
   spring(g.yaw,g.dyaw,ty,g.omega,dt,sprung);g.yaw=sprung.x;g.dyaw=sprung.v;
   spring(g.pitch,g.dpitch,tp,g.omega*.9,dt,sprung);g.pitch=sprung.x;g.dpitch=sprung.v;
   spring(g.tilt,g.dtilt,tr,g.omega*.7,dt,sprung);g.tilt=sprung.x;g.dtilt=sprung.v;
  }
  g.live=true;
  // The upper lid follows the eye down towards the hands.
  g.lid=max(blinkAt(g.seed,t,g.period),lidPulse(t-g.shiftAt),.2*smooth((g.pitch-.12)/.3));
 }
 function idle(g){
  if(!g.live)return;
  release(g);
  if(g.pend){if(g.pend.lookers>0)g.pend.lookers--;g.pend=null}
  g.live=false;g.kind=REST;g.yaw=g.pitch=g.tilt=g.dyaw=g.dpitch=g.dtilt=0;g.weight=0;
 }

 let tick=0,now=NaN,seen=false,gx=0,gy=0;
 function update(t,visitor=null,attendanceChanged=false){
  if(visitor?.fly)visitor=null;
  const dt=t-now;
  const present=Boolean(visitor&&Number.isFinite(visitor.x+visitor.y));
  if(!attendanceChanged&&t===now&&present===seen&&(!present||visitor.x===gx&&visitor.y===gy)){write();return}
  const cut=!(dt>0&&dt<=1.2)||present!==seen||present&&hypot(visitor.x-gx,visitor.y-gy)>max(3.2,18*dt+.4);
  tick++;now=t;seen=present;
  guest.live=present;
  if(present){
   if(cut)guest.vx=guest.vy=0;
   else{
    const mix=1-exp(-dt*12);
    guest.vx+=((visitor.x-gx)/dt-guest.vx)*mix;guest.vy+=((visitor.y-gy)/dt-guest.vy)*mix;
   }
   guest.x=gx=visitor.x;guest.y=gy=visitor.y;
   guest.ez=Number.isFinite(visitor.eye)?visitor.eye:NaN;
  }
  if(cut){
   // Forget every look before anyone picks a new one.
   guest.lookers=0;guest.onset=-99;guest.served=null;
   for(const g of records){g.lookers=0;g.onset=-99;g.ref=g.pend=null;g.kind=REST}
  }
  for(const k of used)moving.get(k).length=0;
  used.length=0;
  for(const g of walkers){
   const a=g.ob.pose,th=2*atan2(a[6],a[7]);
   if(cut){
    const q=g.ob.props,pace=g.ob.stopBeat>0&&g.ob.stopBeat<1?0:q.roadlife?1.05:abs(q.pace)||1;
    g.vx=sin(th)*pace;g.vy=-cos(th)*pace;g.spin=0;
   }else{
    const mix=1-exp(-dt*9);
    g.vx+=((a[0]-g.px)/dt-g.vx)*mix;g.vy+=((a[1]-g.py)/dt-g.vy)*mix;
    g.spin+=(wrap(th-g.pth)/dt-g.spin)*(1-exp(-dt*4));
   }
   g.px=g.x=a[0];g.py=g.y=a[1];g.pth=g.th=th;
   if(g.ob.away)continue;
   const k=gridKey(a[0],a[1]);
   let list=moving.get(k);
   if(!list)moving.set(k,list=[]);
   if(!list.length)used.push(k);
   list.push(g);
  }
  if(present){
   const k=gridKey(guest.x,guest.y);
   let list=moving.get(k);
   if(!list)moving.set(k,list=[]);
   if(!list.length)used.push(k);
   list.push(guest);
  }
  // Two people who walk side by side are together.
  if(cut||floor(t*2)!==floor((t-dt)*2))for(const g of walkers){
   g.mate=null;
   let nearest=1.9;
   each(g.x,g.y,1.9,moving,o=>{
    if(o===g||o.visitor)return;
    const d=hypot(o.x-g.x,o.y-g.y);
    if(d<nearest&&hypot(o.vx-g.vx,o.vy-g.vy)<.35&&hypot(g.vx,g.vy)>.3&&abs(abs(bearing(g,o))-PI/2)<.75){nearest=d;g.mate=o}
   });
  }
  count=0;
  for(const g of records){
   if(g.ob.away){idle(g);continue}
   let weight=1;
   if(present){
    const a=g.ob.pose,d=hypot(a[0]-gx,a[1]-gy);
    weight=1-smooth((d-range+fade)/fade);
   }
   if(weight<=0){idle(g);continue}
   g.weight=weight;count++;
   if(present&&!Number.isFinite(guest.ez))guest.ez=g.ob.pose[2]+1.62;
   step(g,t,cut?0:dt,cut);
  }
  write();
 }
 // person() rewrites the lid and gown every tick; put the head back last.
 function write(){
  for(const g of records){
   if(!g.live)continue;
   const a=g.ob.pose,w=g.weight;
   a[16]=packLid(g.lid,g.tilt*w);
   a[18]=packTurn(g.gown,g.yaw*w,g.pitch*w);
  }
 }
 return {update,records,guest,get active(){return count}};
}
