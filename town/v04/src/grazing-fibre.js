// Willow trugs, washing tubs, hanks and the line where wool is dried.
// Loose fibre, cloth and the rigid rail are all modelled in the round.
import {sides,tau,seat,cord,random,join,ring,lash,tuft,
        willow,cut,bark,cloth,woad,madder,hemp,smith} from './grazing-work.js';
import {shawl} from './grazing-fold.js';
import {bathSurface} from './dye-bath.js';
const {PI,sin,cos,abs,round}=Math;
const milk=['linen','#eee2c3'],flaxen=['linen','#c9b391'],marl=['linen','#aa7853'];
const wickers=[willow,['wood','#b38854'],['wood','#9f7546'],cut,['wood','#8f623e']];
// Greasy scouring liquor under its lather, the clearer rinse beside it,
// and staves darkened where the wash has stood against them.
const scour=['vat','#847f6d'],rinse=['vat','#4d6861'],soaked=['wood','#4b3b2d'];
export function basket(k,x,y,z,r,h,ratio=.76,handle=true){
 const d=k.detail,f=k.frame(x,y,z??k.g(x,y));
 f.block(0,0,2*r,r*ratio*2);
 const base=(u,v)=>z==null?f.g(u,v)-.019:0;
 const n=d===2?28:d===1?12:6;
 const layer=(t,w)=>ring(n,(a,i)=>{
  const u=cos(a)*r*w,v=sin(a)*r*w*ratio;
  return [u,v,h*t+(1-t)*base(u,v)];
 });
 const lo=layer(0,.683),hi=layer(1,1);
 if(d<2){
  join(f,lo,hi,willow);
  f.face(hi,bark);
  if(d===1){
   cord(f,hi,.022,cut,4,true);
   if(handle)cord(f,Array.from({length:9},(_,i)=>[0,r*ratio*cos(PI*i/8),h+r*.864*sin(PI*i/8)]),.018,willow,4);
  }
  return;
 }
 f.face(lo,bark);join(f,lo,hi,bark);
 const level=round(8+h*9),reach=t=>.701+.314*t+.046*sin(t*PI);
 for(let i=0;i<level;i++){
  const t=(i+.5)/level,w=reach(t);
  const p=layer(t,w);
  for(let j=0;j<n;j++){
   const a=tau*j/n,v=(i+j)%2?.013:-.006;
   p[j][0]+=v*cos(a);
   p[j][1]+=v*sin(a);
   p[j][2]+=.004*sin(3.1*a+1.32*i);
  }
  const u=p.map(([x,y,z])=>[x,y,z-h*.42/level]);
  const v=p.map(([x,y,z])=>[x,y,z+h*.42/level]);
  join(f,u,v,j=>wickers[(i*3+Math.floor(j/6))%5]);
 }
 for(let j=0;j<n;j+=2){
  const posts=[.016,.294,.527,.78,.93].map(t=>layer(t,reach(t))[j]);
  cord(f,[...posts,hi[j]],.011,willow,4);
 }
 for(const t of [.948,1])cord(f,layer(t,1.007),.015,t===1?cut:willow,6,true);
 if(handle){
  for(const u of sides)cord(f,Array.from({length:19},(_,i)=>{
   const a=i*PI/18;
   return [.009*u+.018*sin(a*2),r*ratio*cos(a),h-.029+r*.97*sin(a)];
  }),.013,willow,6);
  f.rod([0,-.128,h-.039+r*.967],[0,.128,h-.039+r*.967],.03,bark,7);
 }
}
export function wool(k,x,y,z,w,d,h,seed=91,colour=milk){
 if(k.detail<2){k.ellipsoid(x,y,z,w,d,h,colour,k.detail===1?8:5,k.detail===1?4:3);return}
 const rand=random(seed);
 const n=19,steps=10;
 let last;
 for(let i=0;i<=steps;i++){
  const v=(i/steps-.5)*PI*.96;
  const row=ring(n,(t,j)=>{
   const a=t+.091*sin(i*3+j),r=(1+.083*sin(5.6*t+i*.34)+.16*(rand()-.5))*cos(v);
   return [x+w*r*cos(a),y+d*r*sin(a),z+h*(sin(v)+.115*(rand()-.5))];
  });
  if(last)join(k,last,row,j=>j%5===0&&i<6?cloth:colour);
  if(i===0||i===steps)k.face(row,colour);
  last=row;
 }
 // Curls with a hidden root and a frayed tip, washed in irregular batches.
 for(let j=0;j<61;j++){
  const t=tau*rand(),v=rand()*1.54-.19;
  const P=(dt,dv,q)=>[x+q*w*cos(t+dt)*cos(v+dv),y+q*d*sin(t+dt)*cos(v+dv),z+q*h*sin(v+dv)];
  const rim=[P(-.176,-.147,.923),P(.057,-.211,.99),P(.171,-.117,1.021),P(.19,.073,.985),P(-.055,.162,.916),P(-.17,.07,.989)];
  const peak=P(.012,-.032,1.05+rand()*.166);
  for(let i=0;i<rim.length;i++)k.face([rim[i],rim[(i+1)%rim.length],peak],i<2?cloth:colour);
 }
}
function tub(k,x,y,a,r=.676,h=.687,contents=true){
 const f=seat(k,x,y,a),d=f.detail,n=d===2?26:d===1?12:7;
 const base=(u,v)=>f.g(u,v)-.031;
 f.circle(0,0,r*1.014);
 const R=(t,b=1)=>ring(n,(a,j)=>{
  const u=r*(.824+.176*t)*b*cos(a),v=r*(.824+.176*t)*b*sin(a);
  return [u,v,base(u,v)*(1-t)+h*t+(d===2&&t===1?.006*cos(71*j):0)];
 });
 const lo=R(0),hi=R(1);
 join(f,lo,hi,j=>wickers[j%4]);
 // The wash meets the inner face of every stave at one level, at any
 // distance. A far tub keeps its open mouth instead of a lid.
 const level=h*.731,inner=R(1,.926),deep=R(.35,.927);
 const onStave=z=>inner.map((p,j)=>{
  const q=deep[j],s=(z-q[2])/(p[2]-q[2]);
  return [q[0]+s*(p[0]-q[0]),q[1]+s*(p[1]-q[1]),z];
 });
 const wash=onStave(level);
 bathSurface(f,[0,0,level],wash,contents?scour:rinse,{board:h-level,agit:contents?1:0,froth:contents?3:0});
 join(f,hi,inner,d?cut:bark);
 if(!d){join(f,inner,wash,bark);return f}
 const mark=onStave(level+.047);
 join(f,inner,mark,bark);join(f,mark,wash,soaked);
 for(const z of [.188,.811]){
  const l=R(z-.045,1.018),u=R(z+.045,1.018);
  join(f,l,u,smith);join(f,u,R(z+.045,.983),smith);
  if(d===2)for(let j=0;j<n;j+=4){
   const [px,py,pz]=R(z,1.018)[j];
   f.ellipsoid(px,py,pz,.014,.014,.013,['iron','#827969'],6,3);
  }
 }
 if(d===2){
  for(let j=0;j<n;j++)f.beam(lo[j],hi[j],.009,.009,bark);
  for(const s of sides){
   f.box(s*(r-.031),0,h-.153,.065,.169,.291,'wood');
   cord(f,ring(15,t=>[s*(r+.003),.092*cos(t),h-.012+.121*sin(t)]),.014,smith,5,true);
  }
 }
 if(contents){
  for(const [x,y,size] of [[-.31,-.26,.42],[.25,.27,.52],[-.384,.276,.35]])wool(f,x*r,y*r,level+.023,size*r,.83*size*r,.36*size*r,round(117*x),cloth);
  // The paddle stands on the floor of the tub and leans on the rim, its
  // blade half in the wash. The tip stays within the tub's own footprint.
  const py=-.444*r,edge=Math.sqrt((.926*r)**2-py*py)-.001,foot=[.414*r,py,.03];
  let slant=1.2;
  for(let i=0;i<5;i++)slant=Math.atan2(h-.03+.0215*cos(slant),edge-.0215*sin(slant)-foot[0]);
  const ox=edge-.0215*sin(slant),oz=h+.0215*cos(slant);
  const on=t=>[ox+t*cos(slant),py,oz+t*sin(slant)];
  f.rod(foot,on((Math.sqrt((1.035*r)**2-py*py)-ox)/cos(slant)),.027,willow,d===2?9:5,.019);
  f.beam(foot,on((level+.1-oz)/sin(slant)),.1,.033,bark);
 }
 return f;
}

// A hank consists of two fallen legs curving around the pole and returning
// at the bottom. The cross-section compresses beneath each skein tie.
function hank(k,x,y,z,drop,w,m,seed=0){
 const d=k.detail,n=d===2?18:d?6:3,rad=.094;
 const line=[],detail=d===2?8:d===1?4:1;
 const fall=(v,h,ny,nz,r)=>{
  // A slight lateral drift belongs to the entire hank, including its ties.
  const t=-h/drop;
  const dx=.032*sin(2.4*t+seed)*t+.113*t*t;
  line.push([x+dx,y+v+.048*t*t,z+h,ny,nz,r]);
 };
 for(let j=0;j<=detail;j++){
  const t=PI*j/detail;fall(-cos(t)*rad,sin(t)*rad,-cos(t),sin(t),1.16);
 }
 const intervals=d===2?[.11,.26,.42,.52,.57,.596,.634,.824]:d?[.26,.57,.79]:[];
 for(const t of intervals)fall(rad*.93*(1-.66*sin(PI*t)),-drop*t,1,0,abs(t-.58)<.034?.578:.857);
 for(let j=0;j<=detail;j++){
  const t=PI*j/detail;fall(cos(t)*rad*.79,-drop-.113*sin(t),cos(t),-sin(t),1.042);
 }
 for(const t of intervals.reverse())fall(-rad*.93*(1-.66*sin(PI*t)),-drop*t,-1,0,abs(t-.58)<.034?.578:.857);
 const P=([a,b,h,ny,nz,r],t,j=0)=>{
  const dx=(w*r+j)*cos(t),s=(.047*r+j)*sin(t);
  return [a+dx,b+s*ny,h+s*nz];
 };
 const sections=line.map((v,i)=>ring(n,(t,j)=>P(v,t+.101*sin(v[2]*6+seed),d===2&&j%2?.008:-.004)));
 for(let i=0;i<line.length;i++)join(k,sections[i],sections[(i+1)%line.length],m);
 if(d<2)return;
 const t=.582,z1=z-drop*t;
 const cx=x+.032*sin(2.4*t+seed)*t+.113*t*t;
 for(const h of [-.009,.01])cord(k,ring(11,a=>[cx+w*.62*cos(a),y+.048*t*t+.065*sin(a),z1+h+.007*cos(a)]),.009,hemp,4,true);
 // A few separate strands emerged from the bundle in washing.
 for(let j=0;j<7;j++){
  const pts=line.map((v,i)=>P(v,.254+.419*j+.195*sin(v[2]*7+seed)+.12*cos(i*.71+j*4),.006+.003*sin(i*1.793+j)));
  cord(k,pts,.0057,m,3,true);
 }
}
function line(k,x,y,angle){
 const f=seat(k,x,y,angle,5.136,1.419),z=2.286;
 const d=f.detail;
 f.block(0,0,4.242,.395);
 for(const s of sides){
  const a=s*2.341;
  f.block(a,0,.363,1.637);
  for(const side of sides){
   const u=a+.064*side,base=f.g(u,side*.747)-.089;
   f.rod([u,side*.747,base],[u,-side*.156,z+.413],.077,bark,d===2?9:4,.054);
  }
  if(d){
   f.beam([a,-.52,.926],[a,.52,.926],.116,.089,'wood');
   // The brace is let into the sloping leg, even on uneven ground.
   const u=a+.064,base=f.g(u,.747)-.089;
   const joint=.747-.903*(1.349-base)/(z+.413-base);
   f.beam([u,joint,1.349],[a-s*.707,.022,z],.078,.073,'wood');
   lash(f,a,0,z-.102,.138,4,.4*s);
   for(const v of sides)tuft(f,a+.132*s,v*.679,.331,372*s+v*8,true);
  }
 }
 f.rod([-2.786,0,z],[2.782,0,z],.063,'wood',d===2?11:5,.053);
 const lengths=[1.116,1.549,1.401,1.079,1.321,1.383,1.511,1.411,.974];
 const colours=[milk,cloth,flaxen,woad,woad,cloth,madder,marl,milk];
 for(let j=0;j<lengths.length;j++)hank(f,-1.747+.436*j+.071*cos(j*1.263),0,z,lengths[j],.123+.033*cos(j*3.62),colours[j],j*4);
}
function screen(k,x,y,a){
 const f=seat(k,x,y,a,2.5,1.45),w=1.193,d=.633,h=.812;
 f.block(0,0,2.637,1.459);
 for(const i of sides){
  for(const j of sides){
   const u=i*w,v=j*d,z=f.g(u,v)-.079;
   f.beam([u,v,z],[u,v*.894,h+.189*j+.061],.128,.102,bark);
  }
  f.box(0,d*.894*i,h+i*.189-.044,2.66,.122,.097,'wood');
  f.beam([w*i,-d,h-.186],[w*i,d,h+.186],.122,.102,willow);
 }
 if(!f.detail){
  f.face([[-w,-d,h-.121],[w,-d,h-.121],[w,d,h+.223],[-w,d,h+.223]],cloth);
  return;
 }
 for(let i=-11;i<=11;i++)f.rod([.095*i,-d,h-.131],[.095*i,d,h+.255],.03,willow,f.detail===2?6:4);
 for(let i=-4;i<=4;i++)f.rod([-.983,.125*i,h+.101+i*.038],[1.198,.125*i,h+.101+i*.038],.019,bark,4);
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  wool(f,-.733+.672*i+.091*j,-.197+.398*j,h+.106+.118*j,.42,.352,.167,387*i-j,j===1?cloth:milk);
 }
}
export function woolRun(k){
 line(k,-.546,1.768,.087);
 screen(k,3.43,.261,1.106);
 tub(k,-2.246,-.646,-.284);
 tub(k,-3.246,.369,.041,.487,.56,false);
 basket(k,1.71,-1.118,null,.433,.427,.831,false);
 const b=seat(k,1.71,-1.118);
 if(!b.detail)b.ellipsoid(0,0,.409,.381,.293,.189,milk,6,3);
 else{
  b.ellipsoid(0,0,.172,.394,.326,.191,cloth,11,5);
  for(let j=0;j<3;j++)wool(b,.153*cos(tau*j/3),.112*sin(tau*j/3),.397+.043*j,.223,.19,.168,135+j);
 }
 const f=seat(k,-4.347,2.317,-.51);
 for(const s of sides){
  const x=.718*s,g=f.g(x,0)-.069;
  f.post(x,0,g,1.276-g,.069,bark,6);
 }
 f.block(0,0,1.602,.248);
 f.beam([-.78,0,1.139],[.78,0,1.139],.127,.116,'wood');
 shawl(f,-.067,0,1.138,.943,.746,cloth,woad);
 tuft(f,.62,-.158,.226,6282,true);
}
