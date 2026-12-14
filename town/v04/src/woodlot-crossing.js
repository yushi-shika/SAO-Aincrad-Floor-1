// The path comes from the east and stops exactly at the crown of the ford.
// Its steps use the ground mesh. Split logs follow that mesh with 3 to 6 cm
// of relief. Only the old trunk, large cobbles and the rail catch a shoulder.
import {full,line,seed,pick,wood,cord,join,fan,mix,mark,gravel,rind,split,crease,hemp,madder,bronze,pale,twine} from './woodlot-grain.js';
import {conk,leaf} from './woodlot-buds.js';
const {sin,cos,sqrt,abs,min,PI}=Math;
const wet=['#585449','#57584d','#6d6352','#5c5d55','#726857','#50544f'];
const rock=[['plaster','#69726b'],['plaster','#7f8070'],['plaster','#887762'],['plaster','#807468']];
const worn=[['wood','#997652'],['wood','#ad855c'],['wood','#a2764c'],['wood','#8f6b4d']];
const sides=[-1,1];
function tread(k,index){
 const cx=(index-1.5)*.534,phase=index*7.61,lo=-2.35+.23*seed(index),hi=2.53-.31*seed(index+11);
 const density=[1,4,20][k.detail];
 const point=(t,s,h=0)=>{
  const x=cx+.26*s+.009*sin(4*t+phase);
  const y=lo+t*(hi-lo)+.021*s*cos(phase)+.033*sin(s*6+phase)*t**5;
  const crown=.022+.044*(1-s*s)+.006*sin(t*5+phase);
  return [x,y,k.g(x,y)+crown+h];
 };
 const cross=t=>{
  const arc=[point(t,-1),point(t,-.838),point(t,0),point(t,.838),point(t,1)];
  for(let j=1;j<6;j++)arc.push(point(t,cos(PI*j/6),-.274*sin(PI*j/6)));
  return arc;
 };
 const edge=i=>i===0||i===3?rind[1]:i<3?worn[index]:rind[0];
 let a=cross(0);
 fan(k,a,point(0,0,-.091),split);
 for(let j=1;j<=density;j++){
  const b=cross(j/density);
  join(k,a,b,edge);a=b;
 }
 fan(k,a,point(1,0,-.091),split);
 if(k.detail!==2)return;
 // Long hairline checks in the smooth traffic strips, adze facets towards
 // the bark. Trenails are flush so they cannot snag the crossing.
 for(let j=0;j<38;j++){
  const id=phase+5*j,side=seed(id)>.5?1:-1,u=.9*seed(id+1)*side,len=.026+.18*seed(id+2),t=seed(id+3)*(1-len);
  const surface=(v,s)=>point(v,s,.0022-.044*(abs(s)-s*s));
  const a=surface(t,u),b=surface(t+len,u+.026*sin(j));
  const c=surface(t+.4*len,u+.019+.028*seed(id+4));
  k.face([a,c,b],j%3?'#805337':'#d4ae73');
 }
 for(const t of [.063,.919]){
  const [x,y,z]=point(t,0);
  k.post(x,y,z-.035,.04,.047,crease,10);
  k.post(x,y,z+.005,.006,.033,worn[(index+1)%4],9);
 }
}
function bed(k){
 if(!k.detail)return;
 const high=k.detail===2;
 const centre=x=>.36*x+.204*sin(x*1.37)-.34*cos(x*.68);
 const width=x=>(1.13+.193*cos(x*1.17))*min(1,(9.6-abs(x))*.4);
 const at=(x,v,z=0)=>{
  const y=centre(x)+width(x)*v;return [x,y,k.g(x,y)+.013+z];
 };
 // The last rain has drained. A dark seam of silt meanders between pale
 // washed pebbles. No level water mesh is allowed to climb this incline.
 const count=high?79:25;
 let last;
 for(let i=0;i<=count;i++){
  const x=-9.35+18.7*i/count;
  const rib=[-1.07,-.74,-.43,.128,.54,.82,1.01].map((s,j)=>at(x,s+.093*cos(j*3+i*1.427),!j||j===6?-.036:j===3?-.004:0));
  if(i)for(let j=0;j<6;j++)k.face([last[j],last[j+1],rib[j+1],rib[j]],j===2||j===3?['plaster','#40473e']:['plaster',pick(wet,i+j*.18)]);
  last=rib;
 }
 if(high){
  for(let i=0;i<396;i++){
   const t=i*5.21,x=seed(t)*17.47-8.73;
   if(abs(x)<1.071)continue;
   const u=seed(t+1),v=(i%2?1:-1)*(.16+.99*sqrt(u)),r=.031+.11*seed(t+2);
   const y=centre(x)+v*width(x),z=k.g(x,y);
   const n=5+(i%3);
   const middle=line(n,(a,j)=>{
    const m=r*(.745+.298*seed(t+j));
    return [x+cos(a)*m,y+sin(a)*m*.673,z+.009+.023*seed(i+j)];
   });
   const top=[x+.127*r,y-.033*r,z+.035+.024*seed(i+9)];
   const inner=middle.map(a=>mix(a,top,.36));
   for(const p of inner)p[2]+=.009;
   const shade=pick(rock,i);
   join(k,middle,inner,shade);fan(k,inner,top,shade);
   join(k,middle,middle.map(([a,b])=>[a,b,z-.03]),shade);
  }
 }
 // Bigger stones are individually rooted and solid in every mesh.
}
const boulders=[
 [-6.08,-1.28,.55,.29],[-5.29,-1.36,.32,.23],[-4.42,-2.3,.32,.17],[-3.54,.256,.466,.28],[-3.422,-.224,.26,.145],
 [-3.859,-1.53,.263,.158],[2.62,.543,.31,.25],[3.59,2.24,.428,.31],[4.353,2.404,.314,.146],[5.14,1.234,.32,.21],[6.316,3.93,.475,.244]
];
function banks(k){
 for(const [i,[x,y,r,h]] of boulders.entries()){
  k.circle(x,y,.86*r);
  if(k.detail)gravel(k,x,y,r,h,rock[i%4],i+28);
  if(k.detail!==2)continue;
  for(let j=0;j<14;j++){
   const t=5.1*i+3.77*j,a=t*.34,u=x+(.11+r)*cos(a),v=y+(.11+r)*sin(a);
   const z=k.g(u,v),w=.009+.012*seed(t),h=.11+.26*seed(t+1);
   for(let m=0;m<5;m++){
    const a=t+m*2.4,bend=.09+.102*seed(a);
    const p=(s,d)=>[u+bend*s*s*cos(a)-d*w*sin(a),v+bend*s*s*sin(a)+d*w*cos(a),z-.014+h*(s*1.48-.58*s**3)];
    const shade=['leaves',pick(['#859446','#596e32','#506930','#687c38'],t+m)];
    k.face([p(0,-.3),p(0,.3),p(.5,.68),p(.5,-.68)],shade);
    k.face([p(.5,-.68),p(.5,.68),p(.78,.45),p(.78,-.45)],shade);
    k.face([p(.78,-.45),p(.78,.45),p(1,0)],shade);
   }
  }
 }
}
// The fork carries a replacement handrail. The old branch is sawn back
// rather than sticking out over the width of the bridge.
function rail(k){
 const d=k.detail,n=[5,8,16][d],x=-1.533;
 const height=y=>k.g(x,y)+1.015+.052*sin(1.46*y);
 k.block(x,.047,.336,5.165);
 const bottom=(y,r)=>[x+.036,y,k.g(x,y)+.13,r];
 wood(k,[bottom(-2.558,.177),bottom(-.73,.174),bottom(1.303,.154),bottom(2.617,.147)],n+1,12,{start:13,end:7,furrows:16});
 for(const [i,y] of [-2.04,.183,2.135].entries()){
  const z=height(y),dx=i===1?-.131:.073;
  k.circle(x,y,.161);
  k.circle(x+dx,y,.122);
  wood(k,[[x+dx,y+.051,k.g(x+dx,y+.051)-.175,.135],[x+.027,y,z-.396,.105],[x-.118,y,z+.147,.071]],n,i+12,{end:7,furrows:9});
  if(!d)continue;
  wood(k,[[x+.028,y,z-.416,.078],[x+.09,y,z-.145,.062],[x+.13,y,z+.083,.048]],n,i+4,{end:4,furrows:4});
  if(d===1)continue;
  // Three binding turns diagonally around the fork, then two frapping
  // turns over their waist. The short end dangles beside the repair.
  for(const sign of sides){
   const path=Array.from({length:49},(_,j)=>{
    const a=j*full/16,t=j/48;
    return [x+.193*sin(a),y+.11*cos(a)*sign+.071*(t-.5),z+.096*cos(a)+.004*sin(2*a)];
   });
   cord(k,path,.014,sign===1?hemp:twine,5);
  }
  for(const s of [-1,1]){
   const path=line(17,a=>[x+.101*cos(a),y+.141*s+.004*cos(a),z+.097*sin(a)]);
   cord(k,path,.0115,i===0?madder:hemp,5,true);
  }
  cord(k,[[x+.11,y-.09,z+.069],[x+.21,y-.07,z-.038],[x+.185,y-.095,z-.191],[x+.21,y-.167,z-.244]],.016,hemp,6);
 }
 const p=(y,r)=>[x,y,height(y),r];
 wood(k,[p(-2.51,.092),p(-2.04,.091),p(-.73,.08),p(.183,.077),p(1.09,.083),p(2.135,.071),p(2.58,.076)],n+2,26,
  {start:7,end:4,bark:[rind[1],split,worn[1],worn[2]],furrows:9});
 if(d===2){
  const f=k.frame(x,-2.039,height(-2.039));
  f.box(-.045,-.121,-.473,.237,.044,.242,split,-.09);
  mark(f,(u,v)=>[u-.045,-.147+.09*u,v-.349],.174,crease);
  f.rod([-.045,-.14,-.262],[-.045,-.159,-.262],.014,bronze,7);
 }
}
function snag(k){
 const d=k.detail,n=[6,9,20][d];
 const a=k.frame(2.529,.891,0,.31),p=(y,r)=>[.048*sin(y*1.42),y,a.g(0,y)+r*.73,r];
 a.block(0,-.095,.638,5.686);
 a.circle(.35,-.661,.242);
 wood(a,[p(-2.91,.287),p(-1.58,.332),p(.06,.307),p(1.446,.25),p(2.7,.215)],n,18,{start:22,end:9,furrows:27});
 if(!d)return;
 const z=a.g(0,-.661)+.272;
 wood(a,[[.03,-.66,z,.16],[.265,-.64,z+.302,.129],[.386,-.75,z+.678,.084],[.374,-.64,z+.974,.055]],n,19,{end:4,furrows:9});
 if(d===2){
  wood(a,[[.305,-.663,z+.475,.071],[.205,-.63,z+.647,.053],[.164,-.38,z+.74,.038]],9,34,{end:3});
  for(const [y,r] of [[-1.32,.217],[-1.06,.14],[-.86,.193],[.37,.148],[.55,.114]]){
   conk(a,-.206,y,a.g(0,y)+.355+.078*cos(16*y),1.414,r,y);
  }
  for(let j=0;j<19;j++){
   const t=j*2.32,u=seed(t)-.5,v=seed(t+2)-.5;
   const x=3.415+u,y=.576+v;
   leaf(k,[x,y,k.g(x,y)+.055],t,.136,.02,j,false);
  }
 }
}
export function bridge(k){
 bed(k);banks(k);
 for(let i=0;i<4;i++)tread(k,i);
 rail(k);snag(k);
}
