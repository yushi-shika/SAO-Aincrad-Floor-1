// Local east, north, and lift above the surveyed surface in metres. The slow
// arcs turn back into the open while the fast, low runs cross the path.
const {sin,cos,PI,hypot,floor,ceil,min,max,abs}=Math;
export const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
const flights=[
 [[-26,-2,1.1],[-7,1,1.24],[4,3,1.52],[18,-8,2.3],[31,-5,4.81],[33,8,6.38],[20,17,4.15],[3,12,2.58],[-14,19,3.9],[-35,14,5.2],[-39,2,2.7]],
 [[-19,2,1.3],[-7,-4,1.6],[6,-1,3.3],[25,13,6.1],[38,10,3.6],[38,-6,1.31],[18,-9,1.14],[6,-6,1.53],[-12,11,4.9],[-24,19,6.7],[-36,9,3.6],[-30,4,2.2]],
 [[-24,-6,1.5],[-7,3,2.4],[11,-1,1.1],[32,3,1.28],[47,17,3.8],[32,26,6.7],[16,14,4.5],[11,5,4.1],[-5,9,2.9],[-25,23,3.1],[-44,17,6.7],[-48,1,4.2],[-40,-14,2.35]],
 // At the mill the low path is east of the split rail. The high return
 // clears both sides of the oat enclosure and the scarecrow inside it.
 [[-21,-12,3.4],[-1,-14,2.88],[27,-13,1.45],[48,-6,2.1],[55,7,5],[39,16,6],[17,16,4.1],[1,29,2.75],[-23,21,2.62],[-35,-1,3.18]]
];
export function meadowPoints([x,y,deg,length,width,type]){
 const a=deg*PI/180,c=cos(a),s=sin(a);
 return flights[type].map(([u,v,l])=>[x+c*u*length-s*v*width,y+s*u*length+c*v*width,l]);
}
const c=Math.cos(Math.atan2(.645,.764)),s=Math.sin(Math.atan2(.645,.764));
export const dock=(u,v,h)=>[1025.945+c*u+s*v,1320.524-s*u+c*v,h];
export {blooms} from './wildflight-meadows.js';
export const shallows=[
 dock(-12.46,29.81,.38),[848,1609,-.25],[918.5,1942.5,1.69],
 [1345.25,2017,-1.44],[1582.5,1647,2.88],[1277.5,1333,-1.22]
];

// The nearest arc stays well outside the T of the jetty, even at the
// inside of the formation. Longer passages bank parallel to the banks.
export const lakeRuns=[
 [[-19,48,2.5],[6,45,1.02],[28,54,1.48],[46,74,3.62],[43,102,4.8],[9,125,5.75],[-27,100,3.05],[-66,125,3.56],[-93,102,6.1],[-89,63,3.39],[-53,48,2.17]].map(p=>dock(...p)),
 [[874,1536,1.7],[858,1575,1.08],[878,1607,2.6],[952,1587,1.23],[1010,1559,2.3],[993,1501,6.85],[943,1465,4.55],[906,1431,3.3],[866,1481,4.45]],
 [[1430,1520,2.18],[1516,1573,3.17],[1563,1618,1.21],[1524,1643,2.43],[1464,1622,5.76],[1413,1653,4.99],[1440,1713,3.32],[1537,1708,1.68],[1531,1763,5.37],[1439,1741,4.28],[1380,1662,3.51],[1381,1587,2.26]],
 [[930,1907,1.08],[1020,1937,2.44],[1122,1958,1.68],[1189,1995,3.18],[1261,2020,3.62],[1327,1997,6.85],[1352,1964,4.44],[1305,1964,2.36],[1239,1970,4.8],[1182,1925,6.58],[1066,1863,3.72],[982,1851,2.35],[905,1898,1.57]]
];
// A periodic cubic spline has continuous curvature at every knot, including
// the join. Equal arc-length sampling decouples airspeed from knot spacing.
function sample(points,u,out){
 const n=points.length,k=floor(u),t=u-k,q=1-t,i=((k%n)+n)%n;
 const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n],d=points[(i+2)%n];
 const p=q*q*q/6,r=t*t*t/6,v=(4-6*t*t+3*t*t*t)/6,w=1-p-r-v;
 for(let j=0;j<3;j++)out[j]=p*a[j]+v*b[j]+w*c[j]+r*d[j];
 return out;
}
export function lane(points,step){
 const rough=[],lengths=[];
 let distance=0;
 for(let i=0;i<=points.length*28;i++){
  const p=sample(points,i/28,[]),b=rough[i-1];
  if(i)distance+=hypot(p[0]-b[0],p[1]-b[1]);
  rough.push(p);lengths.push(distance);
 }
 const n=ceil(distance/step),nodes=[];
 for(let i=0,k=1;i<n;i++){
  const r=i*distance/n;
  while(lengths[k]<r)k++;
  nodes.push(sample(points,(k-1+(r-lengths[k-1])/(lengths[k]-lengths[k-1]))/28,[]));
 }
 return {distance,nodes,at:(d,p)=>sample(nodes,d*n/distance,p)};
}

// [x, y, compass rotation, long axis, cross axis, stroke, starting phase, count]
export const fields=[
 [39,1483,0,1,1,3,.047,2], [23,1151,125,.79,1.04,0,.01,1],
 [4,1338,106,1.02,1.32,0,.95,2], [52,1707,55,.96,1.18,0,.66,2],
 [-189,855,331,.85,-1.25,1,.79,2], [202,865,82,.75,-1.02,2,.7,1],
 [-492,929,266,.74,-.83,0,.18,1], [508,912,31,.69,.87,1,.44,1],
 [-689,614,0,.78,-.88,2,.15,2], [902,1133,359,.92,-1.17,0,.22,1],
 [-687,2358,150,.97,-1.23,0,.76,2], [-312,1150,311,1.18,-1.1,2,.67,2],
 [-244,1499,248,1.02,1.45,0,.22,1], [-423,1724,70,1.18,1.42,0,.11,1],
 [326,1069,277,1.13,1.4,2,.18,2], [313,1452,232,1.04,-1.43,0,.8,2],
 [478,1735,341,.86,1.09,1,.6,2], [1040,902,61,.74,-1.23,1,.36,1],
 [1311,1075,190,1.06,1.12,2,.26,2], [940,647,322,.79,1.45,1,.16,1],
 [-1003,659,336,.68,-1.33,0,.89,2], [-102,1680,305,1.14,-1.31,0,.57,1],
 [590,1144,283,.91,1.33,0,.32,2], [-138,1158,30,.79,1.41,1,.8,1],
 [279,2569,315,.82,1.19,1,.1,2], [-302,2676,69,.78,.9,0,.35,2]
];

// Walker collision uses the bole. At flight height keep clear of the entire
// crown, including the mill run where a low fence can be overflown.
function canopy(woods,x,y,width){
 if(!woods)return false;
 const {cell,key,squares,roots}=woods,r=width+12;
 for(let i=floor((x-r)/cell);i<=floor((x+r)/cell);i++){
  for(let j=floor((y-r)/cell);j<=floor((y+r)/cell);j++){
   const box=squares.get(key(i,j));
   if(!box)continue;
   for(let k=box.a;k<box.b;k+=8){
    if((x-roots[k])**2+(y-roots[k+1])**2<(width+roots[k+5])**2)return true;
   }
  }
 }
 return false;
}

// Build each flight only when approached. Over water we check the formation
// width as well as the centreline. If a new island occupies a pass, keep
// the group off that stretch until a clear circuit can be surveyed.
export function survey(ctx,points,lake,fence=false){
 const {world,villages,forest,craft,boundary,signs}=ctx;
 const path=lane(points,lake?2.65:1.46),{nodes}=path;
 const n=nodes.length;
 for(let j=0;j<n;j++){
  const p=nodes[j],x=p[0],y=p[1],r=lake?2:1.8;
  if(ctx.karst?.blocked(x,y,r)||villages.blocked(x,y,r)||craft.blocked(x,y,r)||signs.blocked(x,y,r)||boundary.blocked(x,y,r))return null;
  if(canopy(forest.woods,x,y,lake?4.43:1.83))return null;
  if(lake){
   const L=world.level(x,y);
   for(let a=0;a<8;a++){
    const u=x+cos(a*PI/4)*4.7,v=y+sin(a*PI/4)*4.7;
    if(!world.water(u,v)||abs(L-world.level(u,v))>.02||villages.deck(u,v))return null;
   }
   if(!world.water(x,y)||villages.deck(x,y)||forest.blocked(x,y,5.8))return null;
   p[2]+=L;
  }else{
   if(world.water(x,y))return null;
   if(forest.blocked(x,y,5.2)){
    if(!fence)return null;
    p[2]=max(3.15,p[2]);
   }
   const track=world.road(x,y),z=world.height(x,y);
   // The wind can move the bird over a metre sideways on a steep meadow.
   // Follow the high edge of the corridor where it cuts across a slope.
   const edge=max(z,world.height(x-1.45,y),world.height(x+1.45,y),
     world.height(x,y-1.45),world.height(x,y+1.45));
   p[2]=max(edge+1.58,z+p[2],z+1.23+1.33*smooth((8.-track)/5.));
  }
 }
 if(!lake){
  // The actor follows the envelope over the next few metres. A height query
  // at every frame would show the creases between the ground triangles.
  const z=nodes.map(p=>p[2]);
  for(let i=0;i<n;i++){
   let sum=0;
   for(let k=-4;k<=4;k++)sum+=(5-abs(k))*z[(n+i+k)%n];
   nodes[i][2]=max(z[i]-.12,sum/25);
  }
 }
 return path;
}

export function runs(){
 const groups=[];
 function add(points,lake,j,phase,count,fence){
  const x=points.reduce((a,p)=>a+p[0],0)/points.length,y=points.reduce((a,p)=>a+p[1],0)/points.length;
  const extent=max(...points.map(([u,v])=>hypot(u-x,v-y)))+8;
  const speed=lake?8.85+.62*sin(j*2.71):7.49+.79*cos(1.9*j);
  const members=[];
  for(let k=0;k<count;k++){
   const seed=1.74+j*8.278+k*4.432;
   const delay=lake?[0,8.4,19.6][k]:k*(8.2+2.5*sin(seed));
   const span=lake?.874-.039*k+.03*sin(seed):.244+.013*sin(seed);
   members.push({seed,delay,span,k});
  }
  groups.push({x,y,extent,speed,lake,points,phase,fence,members});
 }
 fields.forEach((row,j)=>add(meadowPoints(row),false,j,row[6],row[7],row[5]===3));
 lakeRuns.forEach((pts,j)=>add(pts,true,j,[.025,.143,.59,.77][j],j===0||j===2?3:2,false));
 return groups;
}
const a=[0,0,0],b=[0,0,0],c0=[0,0,0];
function travel(run,bird,time,out,eye){
 const {path,speed,lake,phase}=run,{k,seed,delay}=bird;
 // The pairs share a journey, not a metronome. A follower cuts the bend
 // a little earlier or later as the breeze eases along the stems.
 const w=time*.43+phase*11;
 const s=time*speed+phase*path.distance-delay+1.76*sin(w)+.86*sin(time*.81+seed);
 path.at(s,out);
 if(lake){
  out[0]+=(k===1?-2.34:k===2?1.68:0)+.67*sin(.393*time+seed);
  out[1]+=k*.7+.51*cos(.437*time+seed);
  out[2]+=.176*sin(time*.783+seed)+k*.345+.23*cos(.43*time-seed);
 }else{
  out[0]+=.61*sin(.947*time+seed)+.41*cos(.539*time);
  out[1]+=.68*cos(.84*time-seed);
  out[2]+=.24*cos(1.63*time+seed)+.119*sin(.83*time)+k*.635;
  const near=smooth(1.-hypot(out[0]-eye.x,out[1]-eye.y)/6.8);
  out[2]+=near*max(0.,min(3.22,eye.z+1.98-out[2]));
 }
}
export function flight(run,bird,t,eye,p){
 const {lake}=run,{seed,span}=bird;
 const dt=lake?.235:.137;
 travel(run,bird,t-dt,a,eye);travel(run,bird,t,b,eye);travel(run,bird,t+dt,c0,eye);
 const dx=c0[0]-a[0],dy=c0[1]-a[1],dz=c0[2]-a[2],l=max(.01,hypot(dx,dy));
 const right=((a[0]+c0[0]-2*b[0])*dy-(a[1]+c0[1]-2*b[1])*dx)/(dt*dt*l);
 const bank=Math.atan2(right,9.81),rise=dz/l;
 const air=sin(t*1.87+b[0]*.567+b[1]*.37);
 const rhythm=lake?.5+.34*sin(t*1.182+seed)+.16*sin(.555*t-seed):
  .5+.369*sin(2.23*t+seed)+.191*cos(4.35*t-.47*seed);
 const active=smooth((rhythm+.79*rise-(lake?.204:.195))*(lake?3.29:4.27));
 const cycle=t*(lake?11.498+.621*cos(seed):35.015+1.95*sin(seed))+.37*sin(2.41*t-seed)+seed;
 const sweep=sin(cycle+.17*cos(cycle)),recovery=.5+.5*cos(cycle);
 const turn=min(1,abs(bank)*1.16);
 p.x=b[0];p.y=b[1];p.z=b[2]-span*active*sweep*(lake?.045:.071);
 p.dx=dx/l;p.dy=dy/l;p.pitch=.046+Math.atan(rise)*.82+.018*active*cos(cycle);
 p.bank=bank*(lake?.83:.9)+.038*sin(1.49*t+seed)+.011*air;
 p.scale=span;
 // On the return the elbow leads, the wrist folds back, and the primary
 // tips hang for a fraction of the stroke. Each accelerates into extension.
 p.arm=.182+active*((lake?.771:.936)*sweep+.046);
 p.hand=.049+active*((lake?.942:1.01)*sin(cycle-.47)-.076);
 p.tip=-.083+active*((lake?1.09:1.2)*sin(cycle-.95)-.095);
 p.fold=active*(lake?.33:.48)*recovery*recovery;
 p.fan=lake?.92+.24*turn:.78+.52*turn+.2*active+.082*cos(.67*t+seed);
 p.trim=-.105-.22*rise-.16*turn+.039*sin(2.71*t+seed);
 p.tilt=.051*sin(.83*t+seed);
 return p;
}
