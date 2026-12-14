// Loads of the two open wains from the sawyers' village: seasoned boards
// in stick, and a pyramid of round timber on two bunks.
import {sides,tau,hemp,twine,hide,iron,black,edge,brass,bark,pitch,curve,circle,strip,tube,sawn,crosscut,shaded,stud} from './wain-fittings.js';
import {baulk,log} from './wain-goods.js';
import {stowage} from './wain-stowage.js';
const {sin,cos,PI,hypot,min,max,abs,sqrt,floor}=Math;
export const jitter=i=>{const v=sin(i*12.9898+4.1)*43758.5453;return v-floor(v)-.5};

const deal=[['wood','#dbb47e'],['wood','#cfa26c'],['wood','#e3c08e'],['wood','#c69a66'],['wood','#d6aa72']];
const cut=['wood','#c59762'],heart=['wood','#b98654'],dust=['linen','#e2c692'];
const widths=[.28,.24,.3,.22,.26,.2,.3];
// Top of the last full course, used by the lashings and the outline.
export const stack={foot:1.097,course:.07,board:.042,courses:8,top:1.097+7*.07+.042,half:.922};

function boards(part){
 const {k,b}=part;
 const {foot,course,board,courses}=stack;
 if(b<0){
  // A solid block for the distance, then the bearers as the eye closes in.
  const inset=b===-1?.008:.03;
  if(b===-1||b===-3)k.box(0,-.07,foot+inset,2*stack.half-2*inset,3.6-2*inset,stack.top-foot-2*inset,deal[1]);
  if(b===-1)for(const y of [-1.3,0,1.3])k.box(0,y,1.03,1.88,.09,.066,heart);
  return;
 }
 if(b===0){
  for(const y of [-1.3,0,1.3])baulk(k,0,y,1.027,.09,1.9,.07,heart,PI/2,cut);
  for(let j=0;j<courses;j++){
   const z=foot+j*course;
   let x=-stack.half;
   for(let i=0;i<7;i++){
    const w=widths[(i+j*3)%7],id=j*7+i,rear=-1.86+.08*jitter(id),l=3.52+.22*(jitter(id+50)+.5);
    baulk(k,x+w/2,rear+l/2,z,w-.008,l,board,deal[(id*7+j)%5],.004*jitter(id+9),cut);
    x+=w;
   }
   if(j<courses-1)for(const [n,y] of [-1.3,0,1.3].entries()){
    baulk(k,.012*jitter(j*3+n),y+.03*jitter(j+n*11),z+board,.036,1.87+.05*jitter(j*5+n),course-board,heart,PI/2,cut);
   }
  }
  // The broken ninth course: what the buyer has already turned over.
  const z=stack.top;
  baulk(k,-.56,-.12,z,.27,3.5,board,deal[2],.012,cut);
  baulk(k,-.2,.05,z,.23,3.38,board,deal[0],-.02,cut);
  baulk(k,.42,-.3,z,.29,3.1,board,deal[4],.085,cut,.012);
  baulk(k,.3,.72,z+board,.21,1.42,board,deal[3],-.31,cut);
 }else if(b===1){
  // Waney edges left on the outside boards of some courses.
  for(let j=0;j<courses;j+=2)for(const side of sides){
   const z=foot+j*course,x=side*(stack.half-.004);
   for(let n=0;n<3;n++){
    const y=-1.3+n*1.06+.16*jitter(j+n);
    k.box(x,y,z+.004,.012,.7+.3*jitter(j*2+n),board-.008,bark);
   }
  }
  // Offcuts, a maul and the sawdust that travels with every load.
  const z=stack.top;
  baulk(k,.62,1.2,z,.2,.52,.06,deal[1],.5,cut);
  baulk(k,.05,-1.1,z+.042,.16,.44,.05,heart,-1.1,cut);
  k.rod([-.22,.92,z+.07],[-.62,1.34,z+.075],.021,['wood','#8a6240'],6);
  k.rod([-.69,1.26,z+.075],[-.55,1.42,z+.075],.062,['wood','#74502f'],8);
  k.ellipsoid(.55,-1.55,1.027,.26,.15,.035,dust,8,3);
  k.ellipsoid(-.3,1.5,z,.2,.12,.02,dust,7,3);
 }else if(b===2){
  // The yard's tally in chalk on the butt of every fourth board.
  for(let j=0;j<courses;j++){
   let x=-stack.half;
   for(let i=0;i<7;i++){
    const w=widths[(i+j*3)%7],id=j*7+i,rear=-1.86+.08*jitter(id),z=foot+j*course;
    if(id%4===1){
     const n=2+(id%3);
     for(let q=0;q<n;q++)k.face([[x+.05+q*.022,rear-.003,z+.008],[x+.057+q*.022,rear-.003,z+.008],[x+.063+q*.022,rear-.003,z+.034],[x+.056+q*.022,rear-.003,z+.034]],['linen','#f0e6cf']);
    }
    if(id%9===4)k.face([[x+w*.5-.016,rear-.003,z+.006],[x+w*.5+.016,rear-.003,z+.006],[x+w*.5+.016,rear-.003,z+.036],[x+w*.5-.016,rear-.003,z+.036]],['linen','#9c3b29']);
    x+=w;
   }
  }
  for(const a of sides)stud(k,.06*a,1.3,1.027+.076,1,edge,.01,0);
 }
}

// Butt and top radius, the two ends along the wain, and the bark.
const spruce=['wood','#6e4c37'],spruce2=['wood','#5a3f30'],oakBark=['wood','#50402f'],oakBark2=['wood','#443629'];
const birch=['linen','#d9d2bd'],birch2=['linen','#8d8473'];
const pale=['wood','#d8ad73'],ruddy=['wood','#c99561'];
export const bunk=1.127;
const sticks=[
 {x:-.63,r:[.3,.265],y:[-1.87,1.78],skin:[spruce,spruce2],wood:pale,sweep:.012},
 {x:.0,r:[.26,.292],y:[-1.95,1.86],skin:[oakBark,oakBark2],wood:ruddy,sweep:0},
 {x:.63,r:[.305,.27],y:[-1.85,1.7],skin:[spruce,spruce2],wood:pale,sweep:-.01},
 {x:-.315,r:[.255,.235],y:[-1.88,1.9],skin:[spruce2,spruce],wood:pale,sweep:.008,on:[0,1]},
 {x:.318,r:[.235,.262],y:[-1.97,1.62],skin:[oakBark,oakBark2],wood:ruddy,sweep:0,on:[1,2]},
 {x:.01,r:[.205,.18],y:[-1.74,1.5],skin:[birch,birch2],wood:['wood','#e3c595'],sweep:.006,on:[3,4]}
];
// Rest every stick on the two below it. Solve the height at both bunks.
function seat(){
 return sticks.map((s,i)=>{
  if(s.z)return s;
  const at=t=>s.r[0]+(s.r[1]-s.r[0])*t;
  if(!s.on)s.z=[bunk+at(.24)-.004,bunk+at(.79)-.004];
  else s.z=[.24,.79].map((t,e)=>{
   let h=0;
   for(const j of s.on){
    const q=sticks[j],rq=q.r[0]+(q.r[1]-q.r[0])*t,d=s.x-q.x,reach=at(t)+rq-.006;
    h=max(h,q.z[e]+sqrt(max(0,reach*reach-d*d)));
   }
   return h;
  });
  return s;
 });
}
export function pile(){return seat()}

function timber(part){
 const {k,b}=part,all=seat();
 const ends=s=>{
  // The centre line through both bunks, carried out to the two cuts.
  const [y0,y1]=s.y,slope=(s.z[1]-s.z[0])/(.55*(y1-y0)),ym=y0+.24*(y1-y0);
  return [[s.x,y0,s.z[0]+slope*(y0-ym)],[s.x,y1,s.z[0]+slope*(y1-ym)]];
 };
 if(b<0){
  const n=b===-1?6:4;
  if(b>=-3)for(const s of all){
   const [p,q]=ends(s),inset=b===-1?.01:.035;
   if(b===-3&&s.on||b===-2&&!s.on)continue;
   k.rod([p[0],p[1]+inset,p[2]],[q[0],q[1]-inset,q[2]],s.r[0]-inset,s.skin[0],n,s.r[1]-inset);
  }
  if(b===-1)for(const y of [-1.1,1.1])k.box(0,y,1.03,1.94,.14,.095,heart);
  return;
 }
 if(b===0){
  for(const y of [-1.1,1.1])baulk(k,0,y,1.027,.14,1.96,.1,['wood','#7a5535'],PI/2,cut);
  for(const s of all){
   const [p,q]=ends(s);
   log(k,p,q,s.r[0],s.r[1],(i)=>i%3===1?s.skin[1]:s.skin[0],s.wood,11,s.sweep);
  }
 }else if(b===1){
  for(const [n,s] of all.entries()){
   const [p,q]=ends(s),axis=[0,1,(q[2]-p[2])/(q[1]-p[1])];
   // Darker heart, off the pith, in the same plane as the cut.
   for(const [o,d,r] of [[p,-1,s.r[0]],[q,1,s.r[1]]]){
    crosscut(k,[o[0]+.02*jitter(n),o[1]+d*.004,o[2]+.016*jitter(n+3)],axis,r*(.36+.1*jitter(n+5)),heart,9,.9);
   }
   // Lopped branches: a ring of callus, then the pale stub.
   for(let j=0;j<4;j++){
    const t=.14+.2*j+.07*jitter(n*7+j),a=1.2+2.3*jitter(n*3+j)+(s.on?0:.5),r=s.r[0]+(s.r[1]-s.r[0])*t;
    const c=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t],u=[sin(a),0,cos(a)];
    if(u[2]<.12&&!s.on)continue;
    const base=c.map((v,m)=>v+u[m]*(r-.012)),tip=c.map((v,m)=>v+u[m]*(r+.045)+(m===1?.02:0));
    k.rod(base,tip,.05,s.skin[1],6,.034);
    crosscut(k,tip.map((v,m)=>v+u[m]*.001),u,.03,s.wood,6);
   }
  }
  // Chocks nailed to the bunks hold the outer sticks off the stakes.
  for(const y of [-1.1,1.1])for(const side of sides){
   k.face([[side*.985,y-.06,bunk],[side*.87,y-.06,bunk],[side*.985,y-.06,bunk+.13]],heart);
   k.face([[side*.985,y+.06,bunk],[side*.87,y+.06,bunk],[side*.985,y+.06,bunk+.13]],heart);
   k.face([[side*.87,y-.06,bunk],[side*.87,y+.06,bunk],[side*.985,y+.06,bunk+.13],[side*.985,y-.06,bunk+.13]],['wood','#8d6441']);
  }
  // The feller's axe, left standing in the birch.
  const top=all[5],[p,q]=ends(top),h=p[2]+top.r[0]*.86;
  k.rod([.06,-1.08,h+.03],[.31,-.74,h+.62],.017,['wood','#a47849'],6,.02);
  k.face([[.03,-1.13,h-.03],[.075,-1.06,h-.02],[.1,-1.02,h+.1],[.02,-1.14,h+.1]],iron);
  k.face([[.02,-1.14,h+.1],[.1,-1.02,h+.1],[.085,-1.05,h+.13],[.04,-1.11,h+.13]],black);
 }else if(b===2){
  for(const [n,s] of all.entries()){
   const [p,q]=ends(s);
   // Drying checks open from the pith. The merchant's daub is on the butt.
   for(const [o,d,r] of [[p,-1,s.r[0]],[q,1,s.r[1]]]){
    for(let j=0;j<3;j++){
     const a=2.1*j+1.7*jitter(n*5+j+(d>0?9:0)),l=r*(.5+.3*jitter(n+j)),w=.012;
     k.face([[o[0]+.02*cos(a),o[1]+d*.006,o[2]+.02*sin(a)],[o[0]+l*cos(a+w*3),o[1]+d*.006,o[2]+l*sin(a+w*3)],[o[0]+l*cos(a-w*3),o[1]+d*.006,o[2]+l*sin(a-w*3)]],['wood','#4d3524']);
    }
   }
   const m=[p[0]+s.r[0]*.45,p[1]-.007,p[2]+s.r[0]*.3],dab=[];
   for(let j=0;j<7;j++)dab.push([m[0]+.045*cos(tau*j/7),m[1],m[2]+.04*sin(tau*j/7)]);
   k.face(dab,n%2?['linen','#9c3b29']:['linen','#2f5f7a']);
  }
  for(const y of [-1.1,1.1])for(const side of sides)stud(k,side*.93,y-.064,bunk+.05,-1,black,.011,0);
 }
}

export function cargo(part){
 const {job}=part;
 if(job==='boards')boards(part);
 else if(job==='timber')timber(part);
 else stowage(part);
}
