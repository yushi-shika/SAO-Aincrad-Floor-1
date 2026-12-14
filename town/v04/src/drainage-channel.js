// Shared hydraulics, monotonic grade solver, and dressed-stone primitives
// for roadside culverts and wall-foot drainage outlets.
// Coordinates are metres; gravity matches flow-courses.js (9.807 m/s^2).
const {PI,sin,cos,sqrt,hypot,min,max,abs,floor}=Math;
export const GRAVITY=9.807;

export function roll(j){
 const x=sin(183.241*j+1.319)*18453.43;
 return x-floor(x);
}

// Physical parabolic jet from a sloped stone lip into a catch pool.
// v0y > 0 is outward horizontal speed (m/s); v0z <= 0 is initial vertical
// velocity (m/s, negative = downward). Conserves volumetric flux via
// A(t)*|v(t)| = A0*|v0| while surface tension rounds an oval sheet.
export function solveJet({yLip,zLip,zPool,v0y=.78,v0z=-.14,rx0=.048,rz0=.014}){
 const fall=max(.04,zLip-zPool);
 const dt=(v0z+sqrt(v0z*v0z+2*GRAVITY*fall))/GRAVITY;
 const yImpact=yLip+v0y*dt;
 const v0=hypot(v0y,v0z);
 const vzEnd=v0z-GRAVITY*dt;
 const vImpact=hypot(v0y,vzEnd);
 const rEq0=sqrt(rx0*rz0);
 const rImpact=rEq0*sqrt(v0/max(.05,vImpact));
 function state(u){
  const t=u*dt;
  const y=yLip+v0y*t;
  const z=zLip+v0z*t-.5*GRAVITY*t*t;
  const vz=v0z-GRAVITY*t;
  const speed=hypot(v0y,vz);
  // Preserve cross-sectional area while relaxing aspect ratio from flat lip
  // sheet toward circular core as air shear and surface tension act.
  const areaScale=v0/max(.05,speed);
  const roundness=1-Math.exp(-3.4*u);
  const aspect0=rx0/max(.004,rz0);
  const aspect=aspect0+(1.12-aspect0)*roundness;
  const rEq=rEq0*sqrt(areaScale);
  const rx=rEq*sqrt(aspect),rz=rEq/sqrt(aspect);
  return {t,y,z,vy:v0y,vz,speed,rx,rz,rEq};
 }
 return {yLip,zLip,zPool,fall,dt,yImpact,v0y,v0z,v0,vImpact,rEq0,rImpact,state};
}

// Integrate hydraulic travel time along a converging chute bed from yBack
// to yLip so wave phase enters the lip at the exact speed v0y.
export function chuteClock(yBack,yLip,vBack,vLip,n=16){
 const times=[0],ys=[yBack];
 const dy=(yLip-yBack)/n;
 let tau=0;
 for(let i=1;i<=n;i++){
  const u0=(i-1)/n,u1=i/n;
  // Velocity increases smoothly as the cheeks narrow (power-law profile).
  const v0=vBack+(vLip-vBack)*u0*u0;
  const v1=vBack+(vLip-vBack)*u1*u1;
  tau+=2*dy/(v0+v1);
  times.push(tau);ys.push(yBack+i*dy);
 }
 return {
  tauLip:tau,
  at(u){
   const f=max(0,min(1,u))*n,i=min(n-1,floor(f)),t=f-i;
   return times[i]+(times[i+1]-times[i])*t;
  }
 };
}

// Enforce a strictly non-increasing downstream water profile zWater[i]
// over a sampled polyline where ground[i] is the max terrain elevation
// across the water width at station i. Drops are optional weir steps
// [{s, drop, span}] where the elevation steps cleanly down.
export function solveGrade(stations,minClear=.016,minSlope=.0012){
 const n=stations.length;
 const z=new Float64Array(n);
 for(let i=0;i<n;i++)z[i]=stations[i].gMax+stations[i].clear;
 // Backward pass: enforce downstream monotonicity while respecting step drops.
 for(let i=n-2;i>=0;i--){
  const ds=max(.01,stations[i+1].s-stations[i].s);
  const need=z[i+1]+minSlope*ds+(stations[i].stepDrop||0);
  if(z[i]<need)z[i]=need;
 }
 // Forward smooth clamp so no station ever rises above its upstream neighbour
 // nor falls below local ground clearance.
 for(let i=1;i<n;i++){
  const ds=max(.01,stations[i].s-stations[i-1].s);
  const floorZ=stations[i].gMax+minClear;
  const ceilZ=z[i-1]-minSlope*ds;
  if(z[i]>ceilZ&&ceilZ>=floorZ)z[i]=ceilZ;
  if(z[i]<floorZ)z[i]=floorZ;
 }
 return z;
}

// Dressed stone block with chamfered top arrises (beveled coping/cap).
// Keeps every face strictly rectangular so alignJoinery applies Guildhall
// stone-edge bevels and per-block variation automatically.
export function copedBlock(k,x,y,z,w,d,h,mat,chamfer=.018,turn=0,capMat=mat){
 const ch=min(chamfer,w*.28,d*.28,h*.42);
 const bodyH=h-ch;
 if(bodyH>.002)k.box(x,y,z,w,d,bodyH,mat,turn);
 const c=cos(turn),s=sin(turn);
 const pt=(lx,ly,lz)=>[x+c*lx+s*ly,y-s*lx+c*ly,lz];
 const z0=z+bodyH,z1=z+h;
 const hw=w*.5,hd=d*.5,iw=hw-ch,id=hd-ch;
 const lo=[pt(-hw,-hd,z0),pt(hw,-hd,z0),pt(hw,hd,z0),pt(-hw,hd,z0)];
 const hi=[pt(-iw,-id,z1),pt(iw,-id,z1),pt(iw,id,z1),pt(-iw,id,z1)];
 k.face(hi,capMat);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  k.face([lo[i],lo[j],hi[j],hi[i]],capMat);
 }
}

// Stepped masonry corbel bracket supporting a projecting chute or lip.
// Projects from yBack out to yFront, stepping up from zBot to zTop.
export function corbelBracket(k,x,yBack,yFront,zBot,zTop,w,mat,accentMat=mat,steps=3){
 const dy=yFront-yBack,dz=zTop-zBot;
 for(let i=0;i<steps;i++){
  const u0=i/steps,u1=(i+1)/steps;
  const reach=dy*(.36+.64*(u1*u1*.35+u1*.65));
  const zb=zBot+dz*u0,h=dz*(u1-u0)+.004;
  k.box(x,yBack+reach*.5,zb,w-.006*(steps-1-i),reach,h,i===steps-1?accentMat:mat);
 }
}

// Flush rebated iron catch grate sitting strictly at or below topZ.
// Bars span along local X (width w) arrayed along local Y (y0..y1).
export function flushCatchGrate(k,x,y0,y1,topZ,w,barCount,ironMat,pinMat,detail=2){
 const span=y1-y0,yc=(y0+y1)*.5;
 const barH=.026,barD=.024,railW=.034;
 const zBase=topZ-barH;
 // Recessed iron side rails sitting in stone rebate ledges.
 for(const s of [-1,1])k.box(x+s*(w*.5-railW*.5),yc,zBase-.004,railW,span,barH+.004,ironMat);
 // End cross-straps flush with frame.
 for(const ye of [y0+.014,y1-.014])k.box(x,ye,zBase,w-railW*1.6,.024,barH,ironMat);
 const n=detail>=2?barCount:max(3,Math.ceil(barCount*.6));
 const innerSpan=span-.068;
 for(let j=0;j<n;j++){
  const y=y0+.034+(n>1?j/(n-1)*innerSpan:innerSpan*.5);
  k.box(x,y,zBase,w-railW*1.2,barD,barH,ironMat);
  if(detail>=2){
   for(const s of [-1,1]){
    k.post(x+s*(w*.5-railW*.5),y,topZ,.006,.009,j%2?pinMat:ironMat,6,.007);
   }
  }
 }
}
