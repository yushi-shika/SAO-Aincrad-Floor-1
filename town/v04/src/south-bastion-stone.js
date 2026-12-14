// Corbelled turret feet on the field side of the old town wall (R07).
//
// The watchtowers (R08) stand 5.7 m inside the wall line, so from the
// fields only their upper stage shows above the parapet. Each tower joint
// already has a limestone abutment from wallfoot-stone.js. This file carries
// that abutment upward: a pilaster, a stepped cul-de-lampe and a half-round
// fighting platform level with the wall walk.
//
// Nothing here changes the ground plan. The pilaster stays inside the plan
// of the abutment and the overhang starts 12.9 m above the grass. The
// stand-in foot is strictly inside the abutment, so it only shows where
// wallfoot.js has released its own masonry at long range.
//
// DOM-free. The offline checks in worldgen/south-bastion read this file.
import {schedule} from './wallfoot-stone.js';
const {PI,sin,cos,tan,hypot,min,max,floor}=Math;

// Joint frame, shared with the abutments: origin on the joint azimuth at
// 464/cos(half step) from the town centre, x along the wall, y outwards.
const step=PI/46,half=step/2;
export const centre=[0,-154],jointRadius=464/cos(half);
export const wall={
 face:4.362,          // plain ashlar at the ridge between two panels
 slope:tan(half),     // each panel recedes from the ridge by this much per metre
 top:24.715,          // walk level of the outer edge
 // Horizontal arrises of R07 on the field side. No new horizontal face
 // may be coplanar with one of them where the two solids overlap.
 beds:[-.221,2.072,2.774,3.206,18.166,19.08,19.799,20.11,22.201,23.073,23.118,23.295,23.198,24.715]
};
// Plan of the platform. The centre lies just outside the ridge. Two short
// straight returns run back into the wall on either side.
export const drum={yc:4.5,radius:4.6,back:3.95};
export const levels={spring:12.9,drum:19.4,string:19.75,cornice:22.17,ledge:23.32,floor:24.6,breast:25.7,merlon:26.55};
const tiers=6;

// The pilaster takes the grey-brown of the abutments. The corbel and drum
// are nearer the ochre ashlar of the curtain behind them.
const stone=['basalt','#93826f'],stoneB=['basalt','#8a7a68'],warm=['basalt','#ab9070'],warmB=['basalt','#9d8467'];
const pale=['limestone','#c6b39b'],white=['limestone','#dbcbb2'],lip=['limestone','#bfa98e'];
const foot=['basalt','#8e7e6b'],flag=['limestone','#b3a288'],slot=['slate','#251f1a'],lead=['slate','#5d5f5c'];
function value(n){
 const t=sin(n*73.249+.135)*3675.862;return t-floor(t);
}
// Dimensions of the two abutment patterns, copied from abutment() in
// wallfoot-stone.js. check.mjs casts rays against the real abutments and
// fails if these no longer contain the stand-in foot.
const pier=big=>({w:big?2.523:2.087,d:big?6.882:6.674});

export function plan(){
 const turrets=[],footings=[];
 for(const bay of schedule()){
  if(!bay.pier)continue;
  const yaw=bay.yaw+bay.pier.turn;
  const tower=bay.i%3===(bay.side>0?2:0);
  const row={id:(tower?'southBastion_':'southFooting_')+bay.id.slice(9),bay:bay.id,side:bay.side,i:bay.i,tower,
   x:centre[0]+jointRadius*sin(yaw),y:centre[1]+jointRadius*cos(yaw),yaw,bayYaw:bay.yaw,
   big:bay.pier.big,height:bay.pier.height,seed:bay.seed+29};
  (tower?turrets:footings).push(row);
 }
 return {turrets,footings};
}

// One horizontal section: a half ellipse and its two returns.
function ring(z,rx,ry,n,back=drum.back){
 const p=[[-rx,back,z]];
 for(let j=0;j<=n;j++){
  const a=PI*(1-j/n);
  p.push([rx*cos(a),drum.yc+ry*sin(a),z]);
 }
 p.push([rx,back,z]);return p;
}
function skin(k,a,b,m,first=0,last=a.length-1){
 for(let j=first;j<last;j++)k.face([a[j],a[j+1],b[j+1],b[j]],typeof m==='function'?m(j):m);
}
// A course with four upright faces and a top, from the wall to depth d.
function prism(k,z0,z1,h0,d0,h1,d1,m,top=true){
 const a=[[-h0,drum.back,z0],[-h0,d0,z0],[h0,d0,z0],[h0,drum.back,z0]];
 const b=[[-h1,drum.back,z1],[-h1,d1,z1],[h1,d1,z1],[h1,drum.back,z1]];
 skin(k,a,b,m);
 if(top)k.face([b[0],b[1],b[2],b[3]],m);
}

// The lower stage. Each section is 6 to 10 cm inside the abutment that
// wallfoot.js draws within 176 m (129 m on a handset).
export function footing(k,spec){
 const {w,d}=pier(spec.big),h=spec.height;
 const g=min(k.g(0,6.9),k.g(-1.3,6.9),k.g(1.3,6.9),k.g(0,4.4))-.32;
 prism(k,g,2.72,w*.5-.09,d-.1,w*.5-.09,d-.1,foot,false);
 prism(k,2.72,3.26,(w-.283)*.5-.06,6.135,(w-.283)*.5-.06,6.135,lip,false);
 prism(k,3.26,h-.6,(w-.287)*.5-.06,6.124,(w-.568)*.5-.06,5.461,foot,false);
 // Weathered cap: the rubble bed, then the slope that dies into the wall.
 prism(k,h-.6,h-.38,(w-.452)*.5-.06,5.552,(w-.452)*.5-.06,5.552,foot,false);
 prism(k,h-.38,h+.06,(w-.312)*.5-.07,5.626,(w-.828)*.5-.07,4.312,lip,true);
}

function profile(spec){
 // Radii of the cul-de-lampe at the bed of each tier.
 const {w}=pier(spec.big),hs=(w-.6)*.5,rows=[];
 for(let i=0;i<=tiers;i++){
  const t=(i/tiers)**1.15,z=levels.spring+(levels.drum-levels.spring)*i/tiers;
  rows.push([z,hs+.1+(drum.radius-hs-.1)*t,.9+(drum.radius-.9)*t]);
 }
 return {hs,rows};
}

// lod 0 is the long-range outline, 1 adds the tiers, bands and merlons,
// 2 the close work. All three share the same beds and radii.
export function turret(k,spec,lod){
 const {hs,rows}=profile(spec),n=lod?17:8,R=drum.radius,L=levels,h=spec.height;
 footing(k,spec);
 // Pilaster. Its foot is buried in the weathered cap of the abutment.
 const band=9.9+.6*value(spec.seed);
 if(lod){
  prism(k,h-.62,band,hs,5.3,hs,5.3,stone,false);
  prism(k,band,band+.3,hs+.05,5.36,hs+.05,5.36,pale,false);
  prism(k,band+.3,band+.42,hs+.05,5.36,hs,5.3,lip,false);
  prism(k,band+.42,L.spring-.42,hs,5.3,hs,5.3,stoneB,false);
  prism(k,L.spring-.42,L.spring-.3,hs,5.3,hs+.09,5.39,lip,false);
  prism(k,L.spring-.3,L.spring,hs+.09,5.39,hs+.09,5.39,pale,true);
 }else prism(k,h-.62,L.spring,hs,5.3,hs,5.3,stone,true);
 // Cul-de-lampe. At range the tiers become three plain frusta through the
 // same beds, within 0.2 m of the stepped outline.
 if(lod){
  let lower=ring(rows[0][0],rows[0][1],rows[0][2],n);
  for(let i=0;i<tiers;i++){
   const [z,rx,ry]=rows[i],[z1,rx1,ry1]=rows[i+1];
   const fascia=ring(z+.36,rx,ry,n),upper=ring(z1,rx1,ry1,n);
   skin(k,lower,fascia,i%2?pale:white);
   skin(k,fascia,upper,i%2?warmB:warm);
   lower=upper;
  }
 }else for(let i=0;i<tiers;i+=2){
  const [z,rx,ry]=rows[i],[z1,rx1,ry1]=rows[i+2];
  skin(k,ring(z,rx,ry,n),ring(z1,rx1,ry1,n),i===2?warmB:warm);
 }
 // Drum, string course and a two-part cornice that carries the bands of
 // the curtain around the projection.
 const at=(z,r)=>ring(z,r,r,n);
 skin(k,at(L.drum,R),at(L.drum,R+.14),pale);
 skin(k,at(L.drum,R+.14),at(L.string-.06,R+.14),pale);
 skin(k,at(L.string-.06,R+.14),at(L.string,R),lip);
 skin(k,at(L.string,R),at(L.cornice-.25,R),warm);
 skin(k,at(L.cornice-.25,R),at(L.cornice,R+.3),lip);
 skin(k,at(L.cornice,R+.3),at(23.095,R+.3),white);
 skin(k,at(23.095,R+.3),at(23.095,R+.45),pale);
 skin(k,at(23.095,R+.45),at(L.ledge,R+.45),white);
 skin(k,at(L.ledge,R+.45),at(L.ledge,R+.1),pale);
 // Parapet and platform. The floor is a step below the wall walk.
 const out=R+.1,inn=R-.32;
 k.face(at(L.floor,inn),flag);
 if(!lod){
  const top=L.breast+.5;
  skin(k,at(L.ledge,out),at(top,out),warm);
  skin(k,at(top,out),at(top,inn),pale);
  skin(k,at(top,inn),at(L.floor,inn),warmB);
  return;
 }
 const o0=at(L.breast,out),i0=at(L.breast,inn),o1=at(L.merlon,out),i1=at(L.merlon,inn);
 skin(k,at(L.ledge,out),o0,warm);
 skin(k,i0,at(L.floor,inn),warmB);
 // Nine merlons on the seventeen faces, so that both ends and the centre
 // are solid. Faces 0 and n+1 are the returns above the wall walk.
 const cap=lod>1;
 const c0=cap&&at(L.merlon,out+.05),c1=cap&&at(L.merlon+.08,out+.05),c2=cap&&at(L.merlon+.08,inn);
 for(let j=0;j<n+2;j++){
  const solid=j===0||j===n+1||(j-1)%2===0;
  if(!solid){k.face([o0[j],o0[j+1],i0[j+1],i0[j]],pale);continue}
  k.face([o0[j],o0[j+1],o1[j+1],o1[j]],warm);
  k.face([i0[j],i0[j+1],i1[j+1],i1[j]],warmB);
  // Cheeks towards the neighbouring embrasures and the wall walk.
  if(j===0||(j>1&&j<n+1))k.face([o0[j],i0[j],i1[j],o1[j]],lip);
  if(j===n+1||(j>0&&j<n))k.face([o0[j+1],i0[j+1],i1[j+1],o1[j+1]],lip);
  if(!cap){k.face([o1[j],o1[j+1],i1[j+1],i1[j]],pale);continue}
  // A thin coping, proud of the merlon on the weather side only.
  k.face([o1[j],o1[j+1],c0[j+1],c0[j]],lip);
  k.face([c0[j],c0[j+1],c1[j+1],c1[j]],white);
  k.face([c1[j],c1[j+1],c2[j+1],c2[j]],white);
  if(j===0||(j>1&&j<n+1))k.face([c0[j],c1[j],c2[j],i1[j]],white);
  if(j===n+1||(j>0&&j<n))k.face([c0[j+1],c1[j+1],c2[j+1],i1[j+1]],white);
 }
 if(lod<2)return;
 // Close work: modillions under the string and the cornice, three loops
 // below the merlons, two stone spouts and quoins on the pilaster.
 function block(a,r,z,depth,foot,height,width,mat){
  const u=[-sin(a),cos(a)],p=(t,s,dz)=>[(r+t)*cos(a)+u[0]*s,drum.yc+(r+t)*sin(a)+u[1]*s,z+dz];
  const w=width*.5;
  const lo=[p(-.05,-w,0),p(foot,-w,0),p(foot,w,0),p(-.05,w,0)];
  const hi=[p(-.05,-w,height),p(depth,-w,height),p(depth,w,height),p(-.05,w,height)];
  for(let j=0;j<4;j++){const i=(j+1)%4;k.face([lo[j],lo[i],hi[i],hi[j]],mat)}
  k.face(lo,mat);k.face(hi,mat);
 }
 for(let j=0;j<24;j++){
  const a=PI*(j+.5)/24;
  block(a,R,L.cornice-.62,.27,.12,.4,.2,j%2?pale:white);
  if(j%2===0)block(a,R,L.drum-.37,.13,.05,.37,.17,lip);
 }
 const apothem=R*cos(PI/(2*n));
 for(const face of [4,8,12]){
  const a=PI*(1-(face+.5)/n),u=[-sin(a),cos(a)],z=L.string+.42;
  const p=(t,s,dz)=>[(apothem+t)*cos(a)+u[0]*s,drum.yc+(apothem+t)*sin(a)+u[1]*s,z+dz];
  // Dressed jambs, 9 cm proud. The opening is a real 6 cm step back from
  // their face, never a decal on the drum.
  for(const s of [-1,1]){
   const a0=.085*s,a1=.26*s;
   k.face([p(.09,a0,0),p(.09,a1,0),p(.09,a1,1.62),p(.09,a0,1.62)],white);
   k.face([p(.09,a1,0),p(-.05,a1,0),p(-.05,a1,1.62),p(.09,a1,1.62)],lip);
   k.face([p(.09,a0,0),p(.03,a0,0),p(.03,a0,1.62),p(.09,a0,1.62)],lead);
  }
  k.face([p(.03,-.085,0),p(.03,.085,0),p(.03,.085,1.62),p(.03,-.085,1.62)],slot);
  for(const [dz,hgt] of [[-.16,.16],[1.62,.2]]){
   const lo=[p(-.05,-.31,dz),p(.11,-.31,dz),p(.11,.31,dz),p(-.05,.31,dz)];
   const hi=lo.map(q=>[q[0],q[1],q[2]+hgt]);
   for(let j=0;j<4;j++){const i=(j+1)%4;k.face([lo[j],lo[i],hi[i],hi[j]],pale)}
   k.face(hi,pale);k.face(lo,lip);
  }
 }
 for(const face of [6,10]){
  const a=PI*(1-(face+.5)/n),u=[-sin(a),cos(a)];
  const p=(t,s,z)=>[(R+t)*cos(a)+u[0]*s,drum.yc+(R+t)*sin(a)+u[1]*s,z];
  const lo=[p(.02,-.11,L.floor-.2),p(.72,-.07,L.floor-.31),p(.72,.07,L.floor-.31),p(.02,.11,L.floor-.2)];
  const hi=[p(.02,-.11,L.floor+.02),p(.72,-.07,L.floor-.15),p(.72,.07,L.floor-.15),p(.02,.11,L.floor+.02)];
  for(let j=0;j<4;j++){const i=(j+1)%4;k.face([lo[j],lo[i],hi[i],hi[j]],lip)}
  k.face(lo,lip);k.face(hi,lip);
  k.face([p(.725,-.04,L.floor-.27),p(.725,.04,L.floor-.27),p(.725,.04,L.floor-.17),p(.725,-.04,L.floor-.17)],slot);
 }
 // Quoins: alternate long and short stones, 2.5 cm proud of both faces.
 for(let z=h+.35,j=0;z<L.spring-1;z+=.88,j++){
  if(z+.44>band-.05&&z<band+.5)continue;
  for(const s of [-1,1]){
   const long=(j+(s>0?1:0))%2?.36:.22;
   k.box(s*(hs+.025-(long+.025)*.5),5.175,z,long+.025,.3,.44,pale);
  }
 }
}

// Plan of the overhang, for flight clearance and the offline checks.
// Returns the height of the stone at a point in world coordinates.
export function overhang(rows){
 const reach=drum.radius+.5;
 return (x,y)=>{
  for(const r of rows){
   const dx=x-r.x,dy=y-r.y;
   if(dx*dx+dy*dy>121)continue;
   const c=cos(r.yaw),s=sin(r.yaw),u=dx*c-dy*s,v=dx*s+dy*c;
   if(v<drum.back||Math.abs(u)>reach)continue;
   if(v>drum.yc&&hypot(u,v-drum.yc)>reach)continue;
   return r;
  }
  return null;
 };
}
