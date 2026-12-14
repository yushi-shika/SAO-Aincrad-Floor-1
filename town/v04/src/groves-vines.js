// The two grape stems and the ends of the espalier share these points.
// Geometry is in a vine's local coordinates, before rotation and scaling.
const {sin,cos,PI}=Math;
export function spur(V,side){
 return V(.427*side,.174*side,side>0?.868:.786);
}
export function cane({V,template}){
 const g=template(),wood=-4;
 const root=V(-.036,-.053,-.592),heel=V(.074,.038,-.063);
 const joint=V(-.055,.024,.304),fork=V(.052,-.031,.548);
 // The heel starts below the soil on each individual slope. The grain
 // is interrupted at an old lateral and the split into the two cordons.
 g.poly(root,heel,.097,.076,5,.51,1.37,wood);
 g.poly(heel,joint,.081,.059,4,.19,1.32,wood);
 g.poly(joint,fork,.069,.049,4,.73,1.22,wood);
 g.poly(joint,V(-.143,-.083,.419),.044,.023,3,.24,.916,wood);
 for(const sign of [-1,1]){
  const neck=V(.237*sign,.167*sign,.616+.084*sign);
  g.poly(fork,neck,.047,.029,3,.11,1.029,wood);
  g.poly(neck,spur(V,sign),.033,.018,3,.397,1.193,wood);
 }
 return g.finish();
}

// Broad, naturally cupped five-lobed vine leaves arranged in overlapping
// canopy tiers along both cordons so sunlit outer foliage shelters shaded
// interior leaves and the hanging grape clusters underneath.
export function leaves({V,template,random,radial}){
 const g=template(),rnd=random(3567431);
 const contour=[
  [0,-.06],[-.28,-.22],[-.68,-.10],[-.56,.09],
  [-.92,.28],[-.84,.56],[-.46,.50],[-.30,.82],
  [0,1.02],[.30,.82],[.46,.50],[.84,.56],
  [.92,.28],[.56,.09],[.68,-.10],[.28,-.22]
 ];
 let start=0;
 function placeLeaf(anchor,a,scale,pitch,roll,slot,shadeBase){
  const origin=anchor.clone().add(radial(a,.014,.009));
  const cPitch=cos(pitch),sPitch=sin(pitch);
  // Compensate for ~1.53x vine Z-stretch so tilted blades stay broad & natural.
  const axis=radial(a,scale*cPitch,scale*sPitch*.68);
  const side=radial(a+PI*.5,scale*.98,scale*roll*.68);
  const vein=origin.clone().addScaledVector(axis,.24);
  const n=side.clone().cross(axis).negate().normalize();
  const shade=shadeBase*(.84+.28*rnd());
  g.vertex(vein,n,0,.24,slot,shade*1.04);
  for(let k=0;k<contour.length;k++){
   const [u,v]=contour[k];
   const p=origin.clone().addScaledVector(side,u).addScaledVector(axis,v);
   // Gentle natural blade cup and slight outward arch rather than narrow tubes.
   p.z-=(.013*u*u+.019*v*v)*(scale/.17);
   const s=n.clone().addScaledVector(side,u*.78).addScaledVector(axis,-v*.28).normalize();
   g.vertex(p,s,u,v,slot,shade*(.82+.20*rnd()+.14*v));
   g.tris.push(start,start+k+1,start+(k+1)%contour.length+1);
  }
  start+=contour.length+1;
 }
 for(const sign of [-1,1]){
  const base=spur(V,sign);
  const neck=V(.237*sign,.167*sign,.616+.084*sign);
  const mid=neck.clone().lerp(base,.54);
  const face=sign===1?0:PI;
  // Inner shaded mid-cordon leaf
  placeLeaf(mid.clone().add(V(0,0,.018)),face+sign*1.28+.32*(rnd()-.5),.155+.025*rnd(),-.18+.16*rnd(),.18*(rnd()-.5),-5.36,.84);
  // Opposite-side shaded canopy leaf for lushness from both sides of the row
  placeLeaf(base.clone().add(V(-sign*.03,-sign*.045,.006)),face-sign*1.45+.34*(rnd()-.5),.172+.03*rnd(),-.24+.16*rnd(),.22*(rnd()-.5),-5.22,.90);
  // Broad mid-canopy sheltering leaf arching gently above the grape shoulder
  placeLeaf(base.clone().add(V(sign*.024,sign*.022,.024)),face+sign*.22+.30*(rnd()-.5),.188+.032*rnd(),-.34+.14*rnd(),.20*(rnd()-.5),-5.04,.98);
  // Overlapping outer-side leaf at a distinct tilt to catch grazing sun
  placeLeaf(base.clone().add(V(sign*.055,-sign*.018,.034)),face-sign*.68+.30*(rnd()-.5),.168+.028*rnd(),-.14+.18*rnd(),-.24+.14*rnd(),-4.92,1.02);
  // Smaller young sunlit shoot leaf near the upper wire
  placeLeaf(base.clone().add(V(sign*.01,sign*.014,.064)),face+sign*.78+.36*(rnd()-.5),.138+.024*rnd(),.22+.18*rnd(),.18*(rnd()-.5),-4.68,1.08);
  if(sign===1){
   // Asymmetric upper-inner crown leaf bridging the trellis canopy
   placeLeaf(mid.clone().add(V(-.02,.01,.068)),face-1.08+.30*(rnd()-.5),.148+.024*rnd(),.16+.16*rnd(),.16*(rnd()-.5),-4.76,1.05);
  }
 }
 for(const sign of [-1,1]){
  const p=spur(V,sign);
  g.poly(p,p.clone().add(V(0,0,.062)),.011,.014,3,0,1.22,-6);
 }
 return g.finish();
}

// One split stake above the left side of the entrance at the upper vineyard.
// Lengths are metres. The access side faces the centre lane. The broken
// fibre, stave, twine and woody spur occupy the same crossing of the wires.
export function repair({V,beam,put,indices,points,injury,c,s,neck}){
 const {start,a,z,shoulder}=injury;
 const face=V(c,s,0),row=V(-s,c,0);
 const dark=[.089,.043,.019],aged=[.144,.071,.027],bark=[.24,.106,.042];
 const pale=[.728,.503,.279],fresh=[.881,.729,.486],sap=[.488,.271,.113];
 const rope=[.267,.156,.067,1],strand=[.473,.323,.127,1];
 function at(h,x=0,y=0){
  return start.clone().lerp(a,(h+.106)/(z+.106)).addScaledVector(face,x).addScaledVector(row,y);
 }
 function line(path,radii,colour,sides=5){
  for(let j=1;j<path.length;j++)beam(path[j-1],path[j],radii[j-1],radii[j],colour,sides);
 }
 function quad(p,q,r,t,colour,f=1){
  const i=points.length/3;
  const n=q.clone().sub(p).cross(t.clone().sub(p)).normalize();
  put(p,n,colour,f*.86);put(q,n,colour,f*.977);
  put(r,n,colour,f*1.123);put(t,n,colour,f);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 // An old pole cracked obliquely just below the upper strand.
 const top=at(z+.067,.078,.024),knee=at(1.146,.02,.005);
 beam(shoulder,knee,.049,.047,dark,6,.01);
 beam(knee,top,.049,.046,aged,5,.036);
 const splitTop=top.clone().add(V(.021,-.017,.038));
 beam(top,splitTop,.037,.034,sap,5,.007);
 for(let j=-1;j<=1;j++){
  const p=at(1.017+.016*j,.032*j,-.026);
  const q=at(1.148-.023*j,.058*j,-.063);
  const t=at(1.188+.017*j,.076*j,-.062);
  line([p,q,t],[.015,.008,.001],j===-1?fresh:sap,4);
 }
 // A fresh, split-wood splint, cut on a bevel, curves along the broken
 // timber. Give the eye a light edge on the road side and cut end grain.
 const rows=[];
 for(const [h,u,v,w] of [[.919,.059,-.051,.037],[1.026,.056,-.055,.053],
     [1.139,.071,-.049,.049],[1.267,.105,-.04,.053],[1.356,.12,-.034,.042]]){
  const p=at(h,u,v);
  const across=face.clone().multiplyScalar(.723).addScaledVector(row,.691);
  const depth=face.clone().multiplyScalar(.691).addScaledVector(row,-.723);
  function corner(x,y,dz){
   return p.clone().addScaledVector(across,w*x).addScaledVector(depth,y*.024).add(V(0,0,dz));
  }
  const ring=[corner(-1,-1,0),corner(-.91,.83,.004),corner(-.539,1.09,.007),
    corner(.60,1.,.016),corner(.97,.56,.02),corner(1,-1,.013)];
  if(rows.length){
   const prev=rows[rows.length-1];
   for(let j=0;j<6;j++){
    const i=(j+1)%6;
    quad(prev[j],prev[i],ring[i],ring[j],[sap,pale,fresh,pale,bark,sap][j],.92);
   }
  }
  rows.push(ring);
 }
 for(const ring of [rows[0],rows[rows.length-1]]){
  quad(ring[0],ring[1],ring[4],ring[5],pale);
  quad(ring[1],ring[2],ring[3],ring[4],fresh);
 }
 for(let j=1;j<rows.length;j++)for(const t of [.16,.73]){
  const knot=i=>rows[i][2].clone().lerp(rows[i][3],t+(i%2)*.077);
  beam(knot(j-1),knot(j),.00157,.00104,sap,3);
 }
 // Two close turns at either end run behind the pole. The knot and
 // uneven tails sit on the open, south-facing side, away from the lane.
 // Share the facets of neighbouring turns. A slight twisted ridge, the
 // yielding curve of a loose end and a few escaping fibres read close up.
 const up=V(0,0,1);
 function cord(at,axis,n,r,dye){
  const base=points.length/3;
  const end=at(1);
  for(let j=0;j<=n;j++){
   const t=j/n,centre=at(t);
   const tangent=at(t+.001).sub(at(t-.001)).normalize();
   const i=axis.clone().cross(tangent).normalize(),k=tangent.clone().cross(i);
   for(let u=0;u<5;u++){
    const a=2*PI*u/5,side=i.clone().multiplyScalar(cos(a)).addScaledVector(k,sin(a));
    const twist=sin(a*2.+j*1.735);
    put(centre.clone().addScaledVector(side,r(t)*(1.+.056*twist)),side,dye,.983+.183*twist);
    if(j===0)continue;
    const lo=base+5*(j-1),l=lo+u,h=lo+(u+1)%5;
    indices.push(l,h,h+5,l,h+5,l+5);
   }
  }
  return end;
 }
 function loop(h,lift,shade){
  cord(f=>{
   const t=f*PI*2;
   const z0=h+.006*sin(t+.413)+.0027*cos(3*t);
   const x=.035+lift+.108*.701*cos(t)+.064*.714*sin(t);
   const y=-.022+lift*.357-.108*.714*cos(t)+.064*.701*sin(t);
   return at(z0,x,y);
  },up,24,()=>.0106,shade);
 }
 for(const [h,d] of [[.992,-.003],[1.273,.047]]){
  loop(h,d,rope);loop(h+.022,d,strand);
  const mid=at(h+.014,.12+d,-.073+d*.357);
  const knot=at(h+.013,.138+d,-.088+d*.357);
  beam(mid,knot,.021,.023,rope,7,.008);
  const a=mid.clone().addScaledVector(row,.016).add(V(0,0,-.023));
  const b=mid.clone().addScaledVector(row,-.017).add(V(0,0,.024));
  beam(a,b,.011,.012,strand,5);
  for(const sign of [-1,1]){
   const shade=sign===1?rope:strand;
   const end=cord(t=>knot.clone()
    .addScaledVector(face,.047*sin(PI*.781*t))
    .addScaledVector(row,sign*(.043*sin(PI*.648*t)+.017*t)+.08*(h-1.11)*t*t)
    .add(V(0,0,(-.122+.026*sign)*t*t+.034*cos(6*h)*sin(PI*t))),
    row,10,t=>.0091-.0036*t,shade);
   for(let j=-1;j<=1;j++){
    const p=end.clone().addScaledVector(row,.0068*j).addScaledVector(face,-.005+.003*j*j);
    p.z-=.009+.006*(1.+j);
    beam(end,p,.00241,.0006,j===1?strand:shade,3);
   }
  }
 }
 // The surviving cordon rests against the lashed wood. Its end matches
 // the upper endpoint of the first cluster, including the plant's yaw.
 const atPost=at(1.15,.064,.063);
 const crook=at(1.227,.185,.096);
 const fork=neck.clone().lerp(crook,.553).add(V(0,0,.065));
 line([at(1.091,.012,.136),atPost,crook,fork,neck],[.026,.032,.027,.019,.014],aged,6);
 const thorn=fork.clone().addScaledVector(row,.067).add(V(0,0,.071));
 beam(fork,thorn,.012,.006,bark,4,.008);
 // A partly dried tendril curls back towards the eye of the knot.
 const startTip=thorn.clone().addScaledVector(face,.014).addScaledVector(row,.031);
 startTip.z+=.038;
 beam(thorn,startTip,.0046,.00371,[.289,.227,.047],4);
 cord(t=>{
  const a=2*PI*t*1.52,r=.038*(1.-.788*t);
  const p=startTip.clone().addScaledVector(row,sin(a)*r).addScaledVector(face,.036*t);
  p.z+=r*cos(a)-.038;
  return p;
 },face,23,t=>.00373-.0022*t,[.264,.243,.058]);
 // Carry the upper wire around the splintered joint.
 beam(at(1.128,.023,.12),at(1.135,.096,.014),.011,.012,rope,5);
}
