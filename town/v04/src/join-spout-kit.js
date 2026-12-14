// Metric geometry primitives for the coaching inn's copper standpipe, wrought
// iron mounting hardware, turned cast-brass nozzle, dark hollow bore and
// weathered limescale/verdigris patina. Every curved face carries authored
// smooth normals; sharp machined steps and forged wrench flats keep creases.
const {PI,sin,cos,hypot,abs,min,max}=Math;
export const tau=PI*2;

// Palette tuned to the coaching inn shelter and guildhall bronze/ironwork.
export const pat={
 // Aged patinated copper pipe (mode 13: verdigris metal)
 pipe:['verdigris','#366c61'],
 pipeDark:['verdigris','#28544c'],
 pipeWarm:['verdigris','#4a6959'],
 pipeBright:['verdigris','#4e897a'],
 // Galvanic & drip verdigris crust (mode 13)
 verdiCrust:['verdigris','#5c9a8a'],
 // Cast bronze & weathered brass (mode 8: bronze/brass metal)
 bronze:['brass','#8c633b'],
 bronzeDark:['brass','#5b4027'],
 bronzeLip:['brass','#4a3620'],
 copperWarm:['copper','#9c5d3a'],
 // Burnished & machined brass catchlights (mode 21: gold/brass metal)
 brass:['gold','#c69b4e'],
 brassBright:['gold','#d8b162'],
 brassAged:['gold','#a37e42'],
 // Forged wrought iron mounting hardware (mode 18: iron)
 iron:['iron','#3f4043'],
 ironDark:['iron','#2d2f32'],
 ironEdge:['iron','#525150'],
 // Matte calcified mineral limescale (mode 15: lime/plaster — matte mineral, no stoneBeds)
 scaleLight:['plaster','#c2bea8'],
 scaleMid:['plaster','#a4ab94'],
 scaleDamp:['plaster','#7a8571'],
 // Hollow bore interior (tagged as 'bore' -> remapped to mode 31 in fit() for zero specular wash)
 throatWet:['throat','#1b2321'],
 throatDeep:['throat','#0a0e0f'],
 throatCap:['throat','#080b0c']
};

let activeLedger=null;
export function ledger(list){activeLedger=list}
export function note(k,kind,value){
 if(!activeLedger)return;
 const a=k.mark();
 return ()=>activeLedger.push({a,b:k.mark(),kind,value});
}
export function markRange(k,kind,value,fn){
 const end=note(k,kind,value);
 fn();
 if(end)end();
}

export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>{const l=hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]};

// Emit a quad or tri with winding checked so geometric normal agrees with
// the average authored normal (guarantees front-facing CCW for both exterior
// surfaces and inward-facing hollow bores).
export function orientedFace(k,pts,mat,norms){
 if(!norms){k.face(pts,mat);return}
 const a=pts[0],b=pts[1],c=pts[2];
 const g=cross(sub(b,a),sub(c,a));
 const avg=[0,0,0];
 for(const n of norms){avg[0]+=n[0];avg[1]+=n[1];avg[2]+=n[2]}
 if(dot(g,avg)<0){
  k.face([...pts].reverse(),mat,[...norms].reverse());
 }else{
  k.face(pts,mat,norms);
 }
}

// Revolve a profile [[t, r, mat?], ...] about (origin, axis) with basis (u, v).
// Set inward=true for a hollow bore so normals point towards the axis and
// winding faces the cavity. Optional wobble(angle, t) perturbs radius smoothly
// for organic mineral limescale deposits.
export function turn(k,origin,axis,u,v,path,n,opts={}){
 const {phase=0,inward=false,wobble=null}=opts;
 const count=path.length-1,segNorm=[];
 const sign=inward?-1:1;
 for(let i=1;i<=count;i++){
  const dt=path[i][0]-path[i-1][0],dr=path[i][1]-path[i-1][1],l=hypot(dt,dr)||1;
  // For outward surface progressing along +t: tangent=(dt, dr), outward normal=(-dr, dt) if dt>0.
  // We keep consistent sign along the profile so steps/undercuts stay properly oriented.
  segNorm[i]=[(-dr/l)*sign,(dt/l)*sign];
 }
 const blend=(a,b)=>{
  if(!a||!b||a[0]*b[0]+a[1]*b[1]<.64)return b||a;
  const l=hypot(a[0]+b[0],a[1]+b[1])||1;
  return [(a[0]+b[0])/l,(a[1]+b[1])/l];
 };
 const radAt=(r,t,a)=>r<=0?0:max(.0004,r+(wobble?wobble(a,t):0));
 const ring=(t,r,a)=>{
  const R=radAt(r,t,a),c=cos(a),s=sin(a);
  return [
   origin[0]+axis[0]*t+(u[0]*c+v[0]*s)*R,
   origin[1]+axis[1]*t+(u[1]*c+v[1]*s)*R,
   origin[2]+axis[2]*t+(u[2]*c+v[2]*s)*R
  ];
 };
 const lean=(m,a)=>{
  const c=cos(a),s=sin(a);
  return unit([
   axis[0]*m[0]+(u[0]*c+v[0]*s)*m[1],
   axis[1]*m[0]+(u[1]*c+v[1]*s)*m[1],
   axis[2]*m[0]+(u[2]*c+v[2]*s)*m[1]
  ]);
 };
 for(let i=1;i<=count;i++){
  const [t0,r0]=path[i-1],[t1,r1,mat]=path[i];
  if(!mat)continue;
  let lo=blend(segNorm[i-1],segNorm[i]),hi=blend(segNorm[i+1],segNorm[i]);
  if(r0<=0&&abs(lo[0])>.3)lo=[Math.sign(lo[0]),0];
  if(r1<=0&&abs(hi[0])>.3)hi=[Math.sign(hi[0]),0];
  for(let j=0;j<n;j++){
   const a=phase+tau*j/n,b=phase+tau*(j+1)/n,m=(a+b)/2;
   if(r0<=0){
    orientedFace(k,[ring(t0,0,m),ring(t1,r1,a),ring(t1,r1,b)],mat,[lean(lo,m),lean(hi,a),lean(hi,b)]);
   }else if(r1<=0){
    orientedFace(k,[ring(t0,r0,a),ring(t0,r0,b),ring(t1,0,m)],mat,[lean(lo,a),lean(lo,b),lean(hi,m)]);
   }else{
    orientedFace(k,[ring(t0,r0,a),ring(t0,r0,b),ring(t1,r1,b),ring(t1,r1,a)],mat,[lean(lo,a),lean(lo,b),lean(hi,b),lean(hi,a)]);
   }
  }
 }
}

// Sweep a smooth circular tube along a list of frames {p, t, u, v, r, mat}.
// Normals follow the swept surface smoothly across every ring and bend.
export function sweepTube(k,frames,sides,opts={}){
 const {capStart=false,capEnd=false,matStart=null,matEnd=null,phase=0}=opts;
 const ringPt=(f,a)=>{
  const c=cos(a),s=sin(a),r=f.r;
  return [
   f.p[0]+(f.u[0]*c+f.v[0]*s)*r,
   f.p[1]+(f.u[1]*c+f.v[1]*s)*r,
   f.p[2]+(f.u[2]*c+f.v[2]*s)*r
  ];
 };
 const ringN=(f,a)=>{
  const c=cos(a),s=sin(a);
  return unit([f.u[0]*c+f.v[0]*s,f.u[1]*c+f.v[1]*s,f.u[2]*c+f.v[2]*s]);
 };
 for(let i=1;i<frames.length;i++){
  const f0=frames[i-1],f1=frames[i],mat=f1.mat||f0.mat;
  for(let j=0;j<sides;j++){
   const a=phase+tau*j/sides,b=phase+tau*(j+1)/sides;
   orientedFace(k,[ringPt(f0,a),ringPt(f0,b),ringPt(f1,b),ringPt(f1,a)],mat,
    [ringN(f0,a),ringN(f0,b),ringN(f1,b),ringN(f1,a)]);
  }
 }
 if(capStart){
  const f=frames[0],n=mul(f.t,-1),m=matStart||f.mat;
  for(let j=0;j<sides;j++){
   const a=phase+tau*j/sides,b=phase+tau*(j+1)/sides;
   orientedFace(k,[f.p,ringPt(f,b),ringPt(f,a)],m,[n,n,n]);
  }
 }
 if(capEnd){
  const f=frames[frames.length-1],n=f.t,m=matEnd||f.mat;
  for(let j=0;j<sides;j++){
   const a=phase+tau*j/sides,b=phase+tau*(j+1)/sides;
   orientedFace(k,[f.p,ringPt(f,a),ringPt(f,b)],m,[n,n,n]);
  }
 }
}

// Forged hexagonal brass union/gland nut with crisp flat wrench faces and
// chamfered top/bottom lands.
export function hexNut(k,origin,axis,u,v,rFlat,h,bevel,mat,bevelMat=mat,phase=PI/6){
 const rCorner=rFlat/cos(PI/6),rCham=rCorner-bevel*.95;
 const z0=-h/2,z1=z0+bevel,z2=h/2-bevel,z3=h/2;
 const pt=(z,r,a)=>{
  const c=cos(a),s=sin(a);
  return [
   origin[0]+axis[0]*z+(u[0]*c+v[0]*s)*r,
   origin[1]+axis[1]*z+(u[1]*c+v[1]*s)*r,
   origin[2]+axis[2]*z+(u[2]*c+v[2]*s)*r
  ];
 };
 const flatN=a=>{const c=cos(a),s=sin(a);return unit([u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s])};
 const topN=axis,botN=mul(axis,-1);
 for(let j=0;j<6;j++){
  const a=phase+tau*j/6,b=phase+tau*(j+1)/6,mid=(a+b)/2;
  const nf=flatN(mid);
  // Crisp flat wrench face
  orientedFace(k,[pt(z1,rCorner,a),pt(z1,rCorner,b),pt(z2,rCorner,b),pt(z2,rCorner,a)],mat,[nf,nf,nf,nf]);
  // Lower and upper chamfers
  const nLo=unit(add(nf,botN)),nHi=unit(add(nf,topN));
  orientedFace(k,[pt(z0,rCham,a),pt(z0,rCham,b),pt(z1,rCorner,b),pt(z1,rCorner,a)],bevelMat,[nLo,nLo,nLo,nLo]);
  orientedFace(k,[pt(z2,rCorner,a),pt(z2,rCorner,b),pt(z3,rCham,b),pt(z3,rCham,a)],bevelMat,[nHi,nHi,nHi,nHi]);
  // Top and bottom annular lands (closed to inner seat, well outside bore)
  const rIn=rFlat*.78;
  orientedFace(k,[pt(z0,rIn,a),pt(z0,rIn,b),pt(z0,rCham,b),pt(z0,rCham,a)],bevelMat,[botN,botN,botN,botN]);
  orientedFace(k,[pt(z3,rCham,a),pt(z3,rCham,b),pt(z3,rIn,b),pt(z3,rIn,a)],bevelMat,[topN,topN,topN,topN]);
 }
}

// Chamfered wrought-iron rectangular wall backplate seated on the post's east
// face (x = xSeat, extending toward +X by thickness th).
export function wallPlate(k,xSeat,th,cy,cz,wY,hZ,bevel,mat,edgeMat=mat){
 const y0=cy-wY/2,y1=cy+wY/2,z0=cz-hZ/2,z1=cz+hZ/2;
 const xF=xSeat+th,b=bevel;
 // Front face (east-facing +X)
 const fPts=[[xF,y0+b,z0+b],[xF,y1-b,z0+b],[xF,y1-b,z1-b],[xF,y0+b,z1-b]];
 const bPts=[[xSeat,y0,z0],[xSeat,y1,z0],[xSeat,y1,z1],[xSeat,y0,z1]];
 const nx=[1,0,0];
 orientedFace(k,fPts,mat,[nx,nx,nx,nx]);
 // Four beveled sides
 const sideNormals=[[0,0,-1],[0,1,0],[0,0,1],[0,-1,0]];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  const n=unit(add(sideNormals[i],mul(nx,.55)));
  orientedFace(k,[bPts[i],bPts[j],fPts[j],fPts[i]],edgeMat,[n,n,n,n]);
 }
}

// Forged wrought-iron C-strap encircling a vertical pipe centered at (cx, cy, z).
// Wraps from the west saddle block around the east side with beveled edges.
export function pipeStrap(k,cx,cy,z,rIn,rOut,h,mat,sides=20){
 const z0=z-h/2,z1=z+h/2,b=min(.0016,h*.14);
 const path=[
  [z0,rIn],
  [z0,rOut-b,mat],[z0+b,rOut,mat],[z1-b,rOut,mat],[z1,rOut-b,mat],[z1,rIn,mat]
 ];
 turn(k,[cx,cy,0],[0,0,1],[1,0,0],[0,1,0],path,sides);
}

// Forged wrought-iron square/domed coach bolt with round washer on a face
// pointing along +X (for timber standpost wall plates).
export function coachBolt(k,xSeat,y,z,rWasher,rHead,hHead,mat,headMat=mat){
 // Round forged washer
 turn(k,[xSeat,y,z],[1,0,0],[0,1,0],[0,0,1],[
  [0,rWasher],[.0022,rWasher,mat],[.0030,rWasher-.0012,mat],[.0030,rHead*.7,mat]
 ],12);
 // Four-sided forged square/pyramidal bolt head
 const x0=xSeat+.0026,x1=x0+hHead*.62,x2=x0+hHead;
 const s1=rHead,s2=rHead*.52;
 const sq=(x,s)=>[[x,y-s,z-s],[x,y+s,z-s],[x,y+s,z+s],[x,y-s,z+s]];
 const p0=sq(x0,s1),p1=sq(x1,s1*.92),p2=sq(x2,s2);
 const sn=[[0,0,-1],[0,1,0],[0,0,1],[0,-1,0]],nx=[1,0,0];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  orientedFace(k,[p0[i],p0[j],p1[j],p1[i]],headMat,[sn[i],sn[i],sn[i],sn[i]]);
  const nc=unit(add(sn[i],nx));
  orientedFace(k,[p1[i],p1[j],p2[j],p2[i]],headMat,[nc,nc,nc,nc]);
 }
 orientedFace(k,p2,headMat,[nx,nx,nx,nx]);
}

// Extruded forged wrought-iron flat bar along a 2D curve in the X-Z plane at
// y = cy, with width wY (along Y) and thickness th (in-plane normal).
export function ironBarXZ(k,pts,cy,wY,th,mat){
 const hw=wY/2,ht=th/2;
 const n=pts.length;
 const normals=[];
 for(let i=0;i<n;i++){
  const prev=pts[max(0,i-1)],next=pts[min(n-1,i+1)];
  const dx=next[0]-prev[0],dz=next[1]-prev[1],l=hypot(dx,dz)||1;
  normals.push([-dz/l,dx/l]);
 }
 const sec=i=>{
  const [x,z]=pts[i],[nx,nz]=normals[i];
  return [
   [x-nx*ht,cy-hw,z-nz*ht],
   [x+nx*ht,cy-hw,z+nz*ht],
   [x+nx*ht,cy+hw,z+nz*ht],
   [x-nx*ht,cy+hw,z-nz*ht]
  ];
 };
 for(let i=1;i<n;i++){
  const a=sec(i-1),b=sec(i);
  const [nx0,nz0]=normals[i-1],[nx1,nz1]=normals[i];
  // Four sides: -Y, +N (top/inner), +Y, -N (bottom/outer)
  const ny0=[0,-1,0],ny1=[0,1,0];
  orientedFace(k,[a[0],a[1],b[1],b[0]],mat,[ny0,ny0,ny0,ny0]);
  orientedFace(k,[a[1],a[2],b[2],b[1]],mat,[[nx0,0,nz0],[nx0,0,nz0],[nx1,0,nz1],[nx1,0,nz1]]);
  orientedFace(k,[a[2],a[3],b[3],b[2]],mat,[ny1,ny1,ny1,ny1]);
  orientedFace(k,[a[3],a[0],b[0],b[3]],mat,[[-nx0,0,-nz0],[-nx0,0,-nz0],[-nx1,0,-nz1],[-nx1,0,-nz1]]);
 }
 // End caps
 const s0=sec(0),s1=sec(n-1);
 const t0=unit([pts[0][0]-pts[1][0],0,pts[0][1]-pts[1][1]]);
 const t1=unit([pts[n-1][0]-pts[n-2][0],0,pts[n-1][1]-pts[n-2][1]]);
 orientedFace(k,s0,mat,[t0,t0,t0,t0]);
 orientedFace(k,s1,mat,[t1,t1,t1,t1]);
}

// Smooth organic blob/bead/rivet ellipsoid with authored smooth normals.
export function bead(k,center,rx,ry,rz,mat,nu=10,nv=6){
 const [cx,cy,cz]=center;
 const pt=(u,v)=>{
  const cp=cos(v),sp=sin(v),ca=cos(u),sa=sin(u);
  return [cx+rx*cp*ca,cy+ry*cp*sa,cz+rz*sp];
 };
 const nm=(u,v)=>{
  const cp=cos(v),sp=sin(v),ca=cos(u),sa=sin(u);
  return unit([cp*ca/rx,cp*sa/ry,sp/rz]);
 };
 for(let j=0;j<nv;j++){
  const v0=(j/nv-.5)*PI,v1=((j+1)/nv-.5)*PI;
  for(let i=0;i<nu;i++){
   const u0=tau*i/nu,u1=tau*(i+1)/nu,um=(u0+u1)/2;
   if(j===0){
    orientedFace(k,[pt(um,v0),pt(u1,v1),pt(u0,v1)],mat,[nm(um,v0),nm(u1,v1),nm(u0,v1)]);
   }else if(j===nv-1){
    orientedFace(k,[pt(u0,v0),pt(u1,v0),pt(um,v1)],mat,[nm(u0,v0),nm(u1,v0),nm(um,v1)]);
   }else{
    orientedFace(k,[pt(u0,v0),pt(u1,v0),pt(u1,v1),pt(u0,v1)],mat,[nm(u0,v0),nm(u1,v0),nm(u1,v1),nm(u0,v1)]);
   }
  }
 }
}
