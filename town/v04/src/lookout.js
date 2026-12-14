import {wallTop,bounds} from './rampart.js';

// W02 is repeated at 31.536 m, while its twelve merlons are 2.636 m
// apart. The interval at the joint is shorter. Keep both pitches instead
// of approximating the line with a single evenly spaced array.
const {sin,cos,PI,ceil,abs}=Math,tau=2*PI;
const west=bounds.x0-.63,east=bounds.x1+.63;
const street=-164.53,sea=-172.415,returnEnd=-172.11;
const x0=(west+east)/2,y0=(bounds.y0+bounds.y1)/2;
const teeth=[];
for(let bay=-4;bay<=-3;bay++)for(let j=0;j<12;j++){
 const x=bay*31.536+(j-5.5)*2.636;
 if(x>west&&x<east+.17)teeth.push(x);
}
const cut=['limestone','#baa693'],pale=['marble','#dcc9ab'],plinth=['basalt','#837268'];
const dark=['iron','#343934'],iron=['verdigris','#244d48'],edge=['verdigris','#38766a'];
const antique=['cast','#876539'],gold=['gilt','#dcae61'],bronze=['brass','#b3874b'];
const ink=['slate','#28383c'],ruby=['jewel','#b54b34'],seaGlass=['jewel','#296c74'];
const p=(r,a,z)=>[r*sin(a),r*cos(a),z];
// A thin annular inlay. Shared boundaries avoid coplanar discs fighting
// one another at grazing angles from the top of the raised lookout.
function ring(k,ri,ro,z0,z1,mat,n=24,phase=0){
 for(let j=0;j<n;j++){
  const a=phase+tau*j/n,b=a+tau/n;
  k.face([p(ri,a,z0),p(ri,b,z0),p(ro,b,z1),p(ro,a,z1)],mat);
 }
}
function cardinal(k,r,h){
 // Lettering is oriented for someone looking out from the promenade.
 // The red blade points back towards the north of the world map.
 const N=[[-4,-5],[-4,5],[4,-5],[4,5]],E=[[4,5],[-4,5],[-4,-5],[4,-5]];
 const S=[[4,3],[2,5],[-2,5],[-4,3],[-4,1],[-2,0],[2,0],[4,-1],[4,-3],[2,-5],[-2,-5],[-4,-3]];
 const W=[[-5,5],[-3,-5],[0,2],[3,-5],[5,5]];
 for(const [i,path] of [N,E,S,W].entries()){
  const [x,y]=p(.742*r,i*PI/2,0);
  const vertex=([u,v])=>[x-u*r*.012,y-v*r*.012,h+.005];
  if(i===1)k.beam(vertex([-4,0]),vertex([3,0]),r*.017,.0022,gold);
  for(let j=1;j<path.length;j++)k.beam(vertex(path[j-1]),vertex(path[j]),r*.017,.0022,gold);
 }
}
function stars(k,r,h){
 // Crescent made from two intersecting circles, with the cusp in the
 // same metal as the hour scale. The west and east stones form a pair.
 const R=.492,V=.447,d=.21;
 const u=(R*R-V*V+d*d)/(2*d);
 const a=Math.acos(u/R),b=Math.acos((u-d)/V);
 function node(i,out){
  const t=out?a:b,q=t+(tau-2*t)*i/32;
  return [r*((out?R:V)*cos(q)+(out?-.019:d-.019)),r*(out?R:V)*sin(q),h+(out?.005:.01)];
 }
 for(let i=0;i<32;i++){
  const lo=node(i,true),hi=node(i,false),l=node(i+1,true),v=node(i+1,false);
  k.face([lo,l,v,hi],i<19?gold:bronze);
 }
 for(const [x,y,f] of [[.241,.052,.155],[.353,-.213,.068],[.142,.25,.056]]){
  const star=(i,z)=>[r*(x+sin(i*PI/4)*f*(i%2?.204:1)),r*(y+cos(i*PI/4)*f*(i%2?.204:1)),h+z];
  for(let i=0;i<8;i++)k.face([[r*x,r*y,h+.012],star(i,.006),star(i+1,.006)],i%2?bronze:gold);
 }
}
function sun(k,r,h){
 const at=(a,f,z)=>p(r*f,a,h+z);
 for(let i=0;i<16;i++){
  const a=i*PI/8,tip=at(a,i%2?.409:.576,.006),root=at(a,.219,.018);
  k.face([root,at(a-.135,.282,.006),tip],gold);
  k.face([root,tip,at(a+.135,.282,.006)],bronze);
 }
 k.post(0,0,h+.004,.014,r*.241,gold,28,r*.194);
 k.post(0,0,h+.018,.007,r*.184,bronze,24,r*.111);
}
function compass(k,r,z,kind='rose'){
 const high=k.detail>1,n=high?48:12;
 k.post(0,0,z,.012,r,antique,n,r*.96);
 if(!high)return;
 const h=z+.012;
 k.post(0,0,h,.002,.954*r,ink,n);
 ring(k,r*.842,r*.904,h+.005,h+.009,gold,n);
 ring(k,r*.904,r*.964,h+.009,h+.002,bronze,n);
 ring(k,r*.618,r*.641,h+.004,h+.005,bronze,n);
 for(let i=0;i<48;i++){
  if(i%12===0)continue;
  const a=i*PI/24,w=i%6?.014:.032;
  const r0=r*(i%6?.742:.667),r1=.816*r;
  k.face([p(r0,a+w,h+.004),p(r1,a+w,h+.004),p(r1,a-w,h+.004),p(r0,a-w,h+.004)],i%6?bronze:gold);
 }
 cardinal(k,r,h);
 if(kind==='moon')return stars(k,r,h);
 if(kind==='sun')return sun(k,r,h);
 for(let i=0;i<8;i++){
  const a=i*PI/4,L=i%2?.467:.606;
  const tip=p(L*r,a,h+.007),q=p(.105*r,a,h+.014);
  const a0=p(.219*r,a-.371,h+.006),a1=p(.219*r,a+.371,h+.006);
  k.face([q,tip,a0],i===0?ruby:gold);
  k.face([q,a1,tip],i===0?ruby:i%2?antique:bronze);
 }
 k.post(0,0,h+.006,.007,r*.117,gold,16);
 k.post(0,0,h+.013,.005,r*.069,seaGlass,12,r*.026);
}
// Bronze sleeves fitted over each length of the handrail.
function grip(k,L,h){
 if(!k.detail){k.box(0,0,h-.073,L,.081,.073,bronze);return}
 k.box(0,0,h-.081,L,.061,.05,iron);
 k.rod([-L/2,0,h-.035],[L/2,0,h-.035],.036,bronze,k.detail===2?10:6);
 if(k.detail<2)return;
 for(const s of [-1,1]){
  const x=s*(L/2-.082);
  k.rod([x-.046,0,h-.035],[x+.046,0,h-.035],.042,antique,10);
  k.rod([x-s*.055,0,h-.035],[x-s*.033,0,h-.035],.045,gold,10);
 }
 k.box(0,0,h-.006,L,.028,.007,gold);
}
function sill(k,L,base,width=.33,front=false){
 const h=base+.204;
 k.box(0,0,-.027,L,width-.038,h+.027,k.detail?cut:plinth);
 if(!k.detail)return;
 k.box(0,0,-.015,L,width+.014,.066,plinth);
 k.box(0,0,h-.066,L,width-.011,.027,plinth);
 k.box(0,0,h-.042,L,width,.056,pale);
 if(k.detail===2){
  k.box(0,0,h+.014,L,width-.025,.026,cut);
  k.box(0,0,h+.04,L,.141,.011,antique);
  if(!front)for(const s of [-1,1]){
   const x=s*L*.246;
   k.box(x,0,h+.039,.009,width-.022,.002,plinth);
  }
 }
}
// Rolled strips standing at right angles to the face of the railing.
function scroll(k,x,y,z,s,w,h){
 const knots=[[.03,.05],[.22,.17],[.57,.24],[.84,.41],[.94,.58],[.94,.76],[.83,.9],[.68,.951],[.53,.92],[.437,.82],[.44,.707],[.53,.644],[.62,.66],[.651,.742]];
 const path=[];
 for(let i=0;i<knots.length;i++){
  const curr=knots[i],a=knots[i-1],b=knots[i+1];
  for(const q of [a,b])path.push(q?[.75*curr[0]+.25*q[0],.75*curr[1]+.25*q[1]]:curr);
 }
 let previous;
 for(let i=0;i<path.length;i++){
  const [a,b]=path[i],r=.0095*(1-.29*i/path.length);
  const v=path[Math.min(i+1,path.length-1)],u=path[Math.max(0,i-1)];
  const dx=s*(v[0]-u[0])*w,dz=(v[1]-u[1])*h;
  const inv=r/Math.hypot(dx,dz);
  const q=(t,f)=>[x+a*w*s+t*dz*inv,y+f*.012,z+b*h-t*dx*inv];
  const section=[q(-1,-1),q(1,-1),q(1,1),q(-1,1)];
  if(previous)for(let j=0;j<4;j++)k.face([previous[j],previous[(j+1)%4],section[(j+1)%4],section[j]],j===1?edge:iron);
  previous=section;
 }
 k.face(previous,bronze);
}
function rosette(k,x,y,z,r,side){
 const q=(a,l,d)=>[x+sin(a)*l,y+side*d,z+cos(a)*l];
 k.rod([x,y,z],[x,y+side*.018,z],r,antique,12,r*.908);
 k.rod([x,y+side*.018,z],[x,y+side*.023,z],r*.807,iron,12);
 if(k.detail<2)return;
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  const tip=q(a,(i%2?.506:.795)*r,.024),mid=[x,y+side*.041,z];
  k.face([mid,q(a-.372,r*.24,.025),tip],gold);
  k.face([mid,tip,q(a+.372,r*.24,.025)],bronze);
 }
 k.rod([x,y+side*.035,z],[x,y+side*.048,z],r*.145,seaGlass,8,r*.106);
}
function panel(k,L,base,side,seal=false,front=false,diamond=false){
 const h=base+1.068,low=base+.29,high=h-.104;
 sill(k,L,base,front?.367:.338,front);
 grip(k,L,h);
 const count=2*ceil(L/.30),step=L/count;
 k.box(0,0,low-.024,L,.045,.044,iron);
 if(!k.detail)return;
 k.box(0,0,high-.022,L,.038,.028,edge);
 for(let i=1;i<count;i++){
  const x=-L*.5+step*i;
  const major=i===count/2||i%4===0;
  k.box(x,0,low-.016,major?.036:.021,major?.033:.022,high-low+.045,major?iron:edge);
  if(k.detail>1&&major){
   k.box(x,0,high-.061,.049,.048,.037,bronze);
   k.box(x,0,low+.012,.052,.043,.047,antique);
   k.box(x,0,low-.041,.036,.038,.039,iron);
   k.box(x,0,low-.061,.056,.057,.024,bronze);
  }
 }
 if(k.detail!==2)return;
 const cy=low+.269;
 k.box(0,-side*.018,low+.266,L,.018,.017,iron);
 if(diamond){
  const x=Math.min(.422,L*.38),y=side*.022;
  for(const s of [-1,1]){
   const tip=[s*x,y,cy];
   k.beam(tip,[0,y,high-.024],.021,.019,iron);
   k.beam(tip,[0,y,low+.024],.021,.019,iron);
   k.box(s*x,y,cy-.023,.034,.031,.046,bronze);
  }
 }else if(front||seal){
  for(const s of [-1,1]){
   scroll(k,0,side*.022,cy,s,Math.min(.497,L*.44),high-cy);
   scroll(k,0,side*.021,cy,s,Math.min(.309,L*.34),low-cy);
  }
 }
 const r=seal?.124:front?.079:.068;
 rosette(k,0,side*.03,cy,r,side);
 if(seal)for(const s of [-1,1]){
  const x=s*L*.34;
  k.beam([x-.061,side*.014,cy],[x,side*.014,cy+.123],.015,.013,bronze);
  k.beam([x,side*.014,cy+.123],[x+.061,side*.014,cy],.015,.013,bronze);
  k.beam([x-.061,side*.014,cy],[x,side*.014,cy-.123],.015,.013,bronze);
  k.beam([x,side*.014,cy-.123],[x+.061,side*.014,cy],.015,.013,bronze);
 }
}
function pier(k,major,side){
 const w=major?.234:.128;
 k.box(0,0,-.027,major?.37:.245,major?.37:.245,.338,cut);
 k.box(0,0,.286,w,w,.781,major?pale:iron);
 if(!k.detail)return;
 k.box(0,0,.261,w+.089,w+.089,.068,pale);
 k.box(0,0,.318,w+.033,w+.033,.052,antique);
 k.box(0,0,.966,w+.045,w+.045,.048,bronze);
 k.box(0,0,1.01,w+.075,w+.075,.08,iron);
 k.post(0,0,1.085,.074,w*.711,bronze,8,w*.342);
 if(k.detail<2)return;
 k.box(0,0,.356,w+.012,w+.012,.022,gold);
 k.box(0,0,1.079,w+.092,w+.092,.028,gold);
 k.post(0,0,1.158,.029,w*.345,antique,8);
 if(!major){
  k.post(0,0,1.181,.054,.044,bronze,8,.012);
  return;
 }
 k.box(0,0,.018,.399,.399,.071,plinth);
 k.box(0,side*.118,.444,.137,.012,.427,iron);
 k.box(0,side*.128,.473,.106,.012,.366,edge);
 rosette(k,0,side*.138,.657,.098,side);
 k.post(0,0,1.18,.038,.08,iron,12,.054);
 k.ellipsoid(0,0,1.263,.067,.067,.083,bronze,10,6);
 k.post(0,0,1.308,.056,.055,gold,8,.012);
}
// A closed two-leaf service gate explains the end of the public walk.
// The maintenance walk beyond is original W02 paving, never extended.
function gate(k,width,side){
 for(const sign of [-1,1]){
  k.box(.05*sign,0,.246,.082,.082,.789,iron);
  if(k.detail<2)continue;
  k.box(.05*sign,0,.283,.09,.09,.043,bronze);
  k.box(.05*sign,0,.941,.09,.09,.052,bronze);
  const end=sign*(width-.118);
  for(const z of [.409,.881]){
   k.post(end,side*.046,z-.086,.163,.04,iron,10);
   k.post(end,side*.046,z-.021,.042,.045,gold,10);
   k.box(end-sign*.162,side*.043,z-.027,.339,.028,.054,antique);
   const u=end-sign*.334;
   k.face([[u,side*.058,z-.027],[u,side*.058,z+.027],[u-sign*.076,side*.058,z]],bronze);
   for(const x of [.083,.196,.308])k.rod([end-sign*x,side*.057,z],[end-sign*x,side*.066,z],.012,gold,6,.007);
  }
  k.box(sign*.127,side*.05,.711,.047,.044,.097,bronze);
 }
 if(k.detail<2)return;
 k.rod([-.19,side*.079,.755],[.19,side*.079,.755],.019,antique,10);
 k.box(0,side*.056,.604,.122,.032,.149,iron);
 k.rod([0,side*.074,.645],[0,side*.098,.645],.057,bronze,10,.049);
 k.rod([0,side*.097,.659],[0,side*.101,.659],.013,dark,10);
 k.box(0,side*.10,.621,.012,.003,.035,dark);
}
function run(k,L,n,side,ends){
 for(let j=0;j<n;j++){
  const centre=(j+.5)*L/n;
  panel(k.frame(centre,0),L/n+.01,0,side,ends&&j%3===1);
 }
 for(let j=0;j<=n;j++){
  if(!ends&&(j===0||j===n))continue;
  const q=k.frame(j*L/n,0);
  if(!ends&&j*2===n)gate(q,L/n,side);
  else pier(q,j%4===0||j===n,side);
 }
}
function build(k){
 // Tie the two short returns to solid merlons. The original promenade
 // bounds are inside all four faces. No geometry is added to the walk.
 run(k.frame(west,street),east-west,20,-1,true);
 for(const [x,sign] of [[west,-1],[east,1]]){
  run(k.frame(x,returnEnd,0,-PI/2),street-returnEnd,4,sign,false);
 }
 for(let i=1;i<teeth.length;i++){
  const a=teeth[i-1],b=teeth[i],x=(a+b)/2;
  const stage=abs(x+107.788),centre=stage<.001,step=stage<3.37;
  const height=centre?.53:step?.482:0;
  const q=k.frame(x,sea);
  const L=b-a-1.378;
  panel(q,L,height,1,centre,true,!step&&i%4!==0);
  if(step){
   // W03's staggered treads stop short of the W02 merlons. Tie the
   // threshold stones to each riser under the gaps in the old crest.
   const dx=x+107.788;
   for(const [lo,hi,t] of [[-3.36,-2.8,1],[-2.8,-2.24,2],[-2.24,2.24,3],[2.24,2.8,2],[2.8,3.36,1]]){
    const l=Math.max(-L/2,lo-dx),r=Math.min(L/2,hi-dx);
    if(r-l>.001)q.box((l+r)*.5,.245,-.024,r-l,.251,t*.53/3+.016,cut);
   }
  }
  if(k.detail===2){
   for(const side of [-1,1]){
    const u=side*((b-a)*.5-.759);
    q.box(u,0,height+.222,.084,.131,.833,iron);
    q.box(u,0,height+.242,.126,.181,.103,bronze);
    q.box(u,0,height+.947,.135,.143,.069,antique);
   }
  }
  if(centre&&k.detail){
   q.post(0,0,height+.975,.079,.129,iron,32,.166);
   q.post(0,0,height+1.046,.036,.164,antique,40,.157);
   compass(q,.157,height+1.082);
  }
 }
 if(k.detail===2){
  for(const x of teeth)if(abs(x+107.788)<2){
   const marker=k.frame(x,-172.89,1.706);
   compass(marker,.31,0,x< -107.788?'moon':'sun');
  }
 }
}
export function makeLookout(world){
 const offset=wallTop-world.height(x0,y0);
 return {id:'southRail',name:'南城壁の欄干',x:x0,y:y0,yaw:0,radius:25,
  build(k){build(k.frame(-x0,-y0,offset))}
 };
}
