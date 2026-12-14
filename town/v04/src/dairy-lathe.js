// Smooth-normal lathe, swept strap, flush curved plaque, and watertight
// concave cheese-eye builders for the paddock dairy. Every helper writes
// authored normals (and optional per-vertex RGB tones) directly into craft.js
// indexed batches so alignJoinery preserves them untouched.
import {paint} from './craft.js';
import {chartNormal} from './craft-chart.js';
const {PI,sin,cos,hypot,sqrt,max,min,abs,atan2,round,floor}=Math;
const TAU=PI*2;

function unit3(x,y,z){
 const l=hypot(x,y,z)||1;
 return [x/l,y/l,z/l];
}

function clampByte(v){return max(0,min(255,round(v)))}

// Revolve a meridian profile [r, z, mat, crease?, shade?] with optional
// wobble(angle, z, rowIdx) and vertexShade(angle, z, rowIdx, rgb) -> [r,g,b].
// Emits smooth-normal indexed geometry with per-vertex tones when shading is used.
export function revolveLit(k,rows,n,phase=0,wobble=null,vertexShade=null){
 const m=rows.length;
 if(m<2)return;
 const segN=[];
 for(let i=0;i<m-1;i++){
  const dr=rows[i+1][0]-rows[i][0],dz=rows[i+1][1]-rows[i][1];
  const l=hypot(dr,dz)||1;
  segN.push([dz/l,-dr/l]);
 }
 const groups=[];
 for(let i=0;i<m-1;i++){
  const mat=rows[i+1][2]??rows[i][2];
  const key=Array.isArray(mat)?mat[0]+'|'+mat[1]:String(mat);
  let g=groups[groups.length-1];
  if(!g||g.key!==key){g={key,mat,segs:[]};groups.push(g);}
  g.segs.push(i);
 }
 const rowNormal=(i,side)=>{
  const crease=!!rows[i][3];
  const prev=i>0?segN[i-1]:null;
  const next=i<m-1?segN[i]:null;
  if(!prev)return next;
  if(!next)return prev;
  if(crease)return side<0?prev:next;
  const dot=prev[0]*next[0]+prev[1]*next[1];
  if(dot<.45)return side<0?prev:next;
  const nr=prev[0]+next[0],nz=prev[1]+next[1],l=hypot(nr,nz)||1;
  return [nr/l,nz/l];
 };
 const cs=[],sn=[],angs=[];
 for(let j=0;j<n;j++){
  const a=phase+TAU*j/n;
  angs.push(a);cs.push(cos(a));sn.push(sin(a));
 }
 const da=TAU/max(24,n*2);
 for(const g of groups){
  const base=paint(g.mat);
  const pts=[],nrms=[],tris=[],tones=vertexShade||rows.some(r=>r[4]!=null)?[]:null;
  const ringCache=new Map();
  const pushTone=(a,z0,rowIdx)=>{
   if(!tones)return;
   const rowMul=rows[rowIdx][4]??1;
   let r=base[0]*rowMul,gr=base[1]*rowMul,b=base[2]*rowMul;
   if(vertexShade){
    const c=vertexShade(a,z0,rowIdx,[r,gr,b]);
    r=c[0];gr=c[1];b=c[2];
   }
   tones.push(clampByte(r),clampByte(gr),clampByte(b));
  };
  const addRing=(rowIdx,side)=>{
   const tag=rowIdx*3+(side+1);
   if(ringCache.has(tag))return ringCache.get(tag);
   const [r0,z0]=rows[rowIdx];
   const [nr,nz]=rowNormal(rowIdx,side);
   const start=pts.length;
   if(r0<=1e-6){
    pts.push([0,0,z0]);
    nrms.push([0,0,nz>=0?1:-1]);
    pushTone(phase,z0,rowIdx);
    ringCache.set(tag,{start,pole:true});
    return {start,pole:true};
   }
   for(let j=0;j<n;j++){
    const a=angs[j],c=cs[j],s=sn[j];
    const w=wobble?wobble(a,z0,rowIdx):1;
    const rad=r0*w;
    pts.push([rad*c,rad*s,z0]);
    if(wobble){
     // Perturb tangential normal softly to reflect hand-beaten dents.
     const wp=wobble(a+da,z0,rowIdx),wm=wobble(a-da,z0,rowIdx);
     const dwdA=(wp-wm)/(2*da);
     const tx=-s,ty=c;
     const tilt=-dwdA/max(.1,w);
     nrms.push(unit3(nr*c+tilt*nr*tx,nr*s+tilt*nr*ty,nz));
    }else{
     nrms.push(unit3(nr*c,nr*s,nz));
    }
    pushTone(a,z0,rowIdx);
   }
   ringCache.set(tag,{start,pole:false});
   return {start,pole:false};
  };
  for(const s of g.segs){
   const a=addRing(s,1),b=addRing(s+1,-1);
   if(a.pole&&b.pole)continue;
   if(a.pole){
    for(let j=0;j<n;j++){
     const j1=(j+1)%n;
     tris.push(a.start,b.start+j1,b.start+j);
    }
   }else if(b.pole){
    for(let j=0;j<n;j++){
     const j1=(j+1)%n;
     tris.push(a.start+j,a.start+j1,b.start);
    }
   }else{
    for(let j=0;j<n;j++){
     const j1=(j+1)%n;
     const a0=a.start+j,a1=a.start+j1,b0=b.start+j,b1=b.start+j1;
     tris.push(a0,a1,b1,a0,b1,b0);
    }
   }
  }
  if(tris.length)k.indexed(pts,g.mat,nrms,tris,tones);
 }
}

// Solid curved metal plaque seated INTO a cylindrical vessel wall (back embeds
// below wall radius by embed > 0 so no gap or floating edge is ever visible).
// Angle theta=0 faces -Y (customer side) via [r*sin(theta), -r*cos(theta), z].
export function curvedPlaque(k,{
 rWall,zMid,halfW,halfH,thick=.0021,embed=.0009,bevel=.0022,
 theta0=0,nu=10,nv=4,oval=false,wobble=null,mat='brass',rimMat=null
}){
 const evalR=(th,z)=>{
  // Match vessel revolve convention: revolve uses [r*cos(a), r*sin(a), z],
  // while plaque uses [r*sin(th), -r*cos(th), z] => a = th - PI/2.
  const a=th-PI/2;
  return rWall*(wobble?wobble(a,z,-1):1);
 };
 const pt=(th,z,dr)=>{
  const r=evalR(th,z)+dr;
  return [r*sin(th),-r*cos(th),z];
 };
 const nrm=(th,dt,dz)=>unit3(sin(th)+dt*cos(th),-cos(th)+dt*sin(th),dz);
 function strike(pts,nrms,tris){
  // Flatten around the true centreline. The metal can be dented without
  // causing the die to slide or the design to break at curved seams.
  const uv=pts.map(([x,y,z])=>[(oval?3.5:0)+rWall*(atan2(x,-y)-theta0)/halfH,(z-zMid)/halfH]);
  k.indexed(pts,['makerMark',Array.isArray(mat)?mat[1]:'#b28b4e'],chartNormal(k,nrms,uv),tris);
 }
 if(oval){
  // Smooth oval/lozenge maker plate with closed beveled wall seated into vessel.
  const seg=max(12,nu*2);
  const pts=[],nrms=[],tris=[];
  // Centre vertex
  pts.push(pt(theta0,zMid,thick));
  nrms.push(nrm(theta0,0,0));
  const rings=[
   [0.38,thick,0.02],
   [0.78,thick,0.06],
   [0.94,thick*.72,0.45],
   [1.00,-embed,0.88]
  ];
  for(const [sc,dr,tilt] of rings){
   for(let j=0;j<seg;j++){
    const a=TAU*j/seg,ca=cos(a),sa=sin(a);
    const th=theta0+(halfW*sc*ca)/rWall;
    const z=zMid+halfH*sc*sa;
    pts.push(pt(th,z,dr));
    nrms.push(nrm(th,tilt*ca,tilt*sa));
   }
  }
  for(let j=0;j<seg;j++){
   const j1=(j+1)%seg;
   tris.push(0,1+j,1+j1);
  }
  for(let r=0;r<rings.length-1;r++){
   const o0=1+r*seg,o1=1+(r+1)*seg;
   for(let j=0;j<seg;j++){
    const j1=(j+1)%seg;
    tris.push(o0+j,o1+j,o1+j1,o0+j,o1+j1,o0+j1);
   }
  }
  strike(pts,nrms,tris);
  return;
 }
 // Rectangular curved plate with chamfered perimeter skirt embedded into wall.
 const pts=[],nrms=[],tris=[];
 const us=[],zs=[];
 const innerW=max(halfW*.4,halfW-bevel),innerH=max(halfH*.4,halfH-bevel);
 for(let i=0;i<=nu;i++){
  const t=i/nu*2-1;
  us.push(t*innerW);
 }
 for(let j=0;j<=nv;j++){
  const t=j/nv*2-1;
  zs.push(zMid+t*innerH);
 }
 const cols=nu+1;
 // Front face grid
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const th=theta0+us[i]/rWall;
  pts.push(pt(th,zs[j],thick));
  nrms.push(nrm(th,0,0));
  if(i&&j){
   const c=pts.length-1;
   tris.push(c-cols-1,c-cols,c,c-cols-1,c,c-1);
  }
 }
 strike(pts,nrms,tris);
 // Closed beveled side skirt seated cleanly to -embed inside vessel wall.
 const rimPts=[],rimNrms=[],rimTris=[];
 const perim=[];
 for(let i=0;i<=nu;i++)perim.push([us[i],zMid-innerH,us[i]*(halfW/innerW),zMid-halfH,0,-1]);
 for(let j=1;j<=nv;j++)perim.push([innerW,zs[j],halfW,zMid+(zs[j]-zMid)*(halfH/innerH),1,0]);
 for(let i=nu-1;i>=0;i--)perim.push([us[i],zMid+innerH,us[i]*(halfW/innerW),zMid+halfH,0,1]);
 for(let j=nv-1;j>=0;j--)perim.push([-innerW,zs[j],-halfW,zMid+(zs[j]-zMid)*(halfH/innerH),-1,0]);
 for(let i=0;i<perim.length;i++){
  const [iu,iz,ou,oz,du,dz]=perim[i];
  const thI=theta0+iu/rWall,thO=theta0+ou/rWall;
  rimPts.push(pt(thI,iz,thick));
  rimNrms.push(nrm(thI,.45*du,.45*dz));
  rimPts.push(pt(thO,oz,-embed));
  rimNrms.push(nrm(thO,.88*du,.88*dz));
 }
 const P=perim.length;
 for(let i=0;i<P-1;i++){
  const a=2*i,b=2*(i+1);
  rimTris.push(a,a+1,b+1,a,b+1,b);
 }
 k.indexed(rimPts,rimMat||mat,rimNrms,rimTris);
}

// Watertight cut cheese face with true inward-recessed concave eyes (never
// protruding stickers, never empty hollow openings).
// Evaluates points in cut-plane coordinates (u, z, out) where:
//   at(u, z, out) maps out > 0 outward from the cheese, out < 0 inward into the curd.
//   dir = +1 when U x Z points outward, dir = -1 when -(U x Z) points outward.
export function concaveCheeseFace(k,{
 u0,u1,z0,z1,dir,q,at,eyes,pasteMat,
 fine=true,seed=0
}){
 const cutN=[dir*sin(q),-dir*cos(q),0];
 const U=[cos(q),sin(q),0];
 const Z=[0,0,1];
 const base=paint(pasteMat);
 const pts=[],nrms=[],tris=[],tones=[];
 // Subtle organic hand-wire cut undulation across the flat paste face
 // (vanishes cleanly at the four outer borders so it meets rind edges seamlessly).
 const wave=(u,z)=>{
  const eu=min(1,min((u-u0)/.014,(u1-u)/.014));
  const ez=min(1,min((z-z0)/.014,(z1-z)/.014));
  const env=max(0,eu)*max(0,ez);
  return env*(.00055*sin(46*u+3.1*seed+18*z)+.00032*cos(83*z-22*u+seed));
 };
 // Subtle warm gradient: slightly drier deeper golden curd near outer/top rind,
 // pale creamy butter curd at the heart.
 const curdColor=(u,z,depthFrac)=>{
  const nearRind=max(0,min(1,(u-u0)/max(1e-4,u1-u0)));
  const nearTopBot=1-min(1,min(z-z0,z1-z)/.018);
  const dry=nearRind*nearRind*.09+nearTopBot*.07;
  // Warm golden-amber AO inside recessed concave eyes (realistic internal bounce).
  const ao=1-depthFrac*.34;
  const r=base[0]*(1-dry*.04)*ao;
  const g=base[1]*(1-dry*.11)*(1-depthFrac*.43);
  const b=base[2]*(1-dry*.24)*(1-depthFrac*.58);
  return [clampByte(r),clampByte(g),clampByte(b)];
 };
 const pushV=(u,z,out,n,depthFrac=0)=>{
  const id=pts.length;
  pts.push(at(u,z,out));
  nrms.push(n);
  tones.push(...curdColor(u,z,depthFrac));
  return id;
 };
 const emitTri=(a,b,c)=>{
  if(dir>0)tris.push(a,b,c);
  else tris.push(a,c,b);
 };
 const emitQuad=(a,b,c,d)=>{emitTri(a,b,c);emitTri(a,c,d)};

 if(!fine||!eyes.length){
  const a=pushV(u0,z0,0,cutN,0),b=pushV(u1,z0,0,cutN,0);
  const c=pushV(u1,z1,0,cutN,0),d=pushV(u0,z1,0,cutN,0);
  emitQuad(a,b,c,d);
  k.indexed(pts,pasteMat,nrms,tris,tones);
  return;
 }

 // Partition the cut rectangle into vertical columns (uSplits) and per-column
 // horizontal rows so each cell owns at most one eye. Collect all neighbor z
 // splits on shared vertical boundaries so adjacent columns share exact vertices
 // with zero T-junctions.
 const cols=eyes; // array of {uA, uB, cells: [{zA, zB, eye?: {u,z,ru,rz,dep,rot}}]}
 const colZSet=Array.from({length:cols.length+1},()=>new Set([z0,z1]));
 for(let ci=0;ci<cols.length;ci++){
  for(const cell of cols[ci].cells){
   colZSet[ci].add(cell.zA);colZSet[ci].add(cell.zB);
   colZSet[ci+1].add(cell.zA);colZSet[ci+1].add(cell.zB);
  }
 }
 const seamZs=colZSet.map(s=>[...s].sort((a,b)=>a-b));

 for(let ci=0;ci<cols.length;ci++){
  const {uA,uB,cells}=cols[ci];
  const leftSeam=seamZs[ci],rightSeam=seamZs[ci+1];
  for(const cell of cells){
   const {zA,zB,eye}=cell;
   // Build CCW outer boundary of this rectangular cell, including any neighbor
   // split vertices on its left/right vertical edges so the mesh is watertight.
   const poly=[];
   const addEdge=(ua,za,ub,zb)=>{
    const len=hypot(ub-ua,zb-za);
    const steps=max(1,Math.ceil(len/.024));
    for(let s=0;s<steps;s++){
     const t=s/steps;
     poly.push([ua+(ub-ua)*t,za+(zb-za)*t]);
    }
   };
   // Bottom edge (left -> right): subdivision depends ONLY on (uA, uB) so
   // vertical neighbors always share exact matching vertices.
   addEdge(uA,zA,uB,zA);
   // Right edge (bottom -> top) respecting all shared rightSeam splits.
   const rSplits=rightSeam.filter(z=>z>zA+1e-6&&z<zB-1e-6);
   let curZ=zA;
   for(const zs of [...rSplits,zB]){
    addEdge(uB,curZ,uB,zs);
    curZ=zs;
   }
   // Top edge (right -> left)
   addEdge(uB,zB,uA,zB);
   // Left edge (top -> bottom) respecting all shared leftSeam splits.
   const lSplits=leftSeam.filter(z=>z>zA+1e-6&&z<zB-1e-6).reverse();
   curZ=zB;
   for(const zs of [...lSplits,zA]){
    addEdge(uA,curZ,uA,zs);
    curZ=zs;
   }

   if(!eye){
    // Solid curd cell: fan from cell centre (guaranteed convex).
    const cu=(uA+uB)*.5,cz=(zA+zB)*.5;
    const cId=pushV(cu,cz,wave(cu,cz),cutN,0);
    const bIds=poly.map(([u,z])=>pushV(u,z,wave(u,z),cutN,0));
    for(let i=0;i<bIds.length;i++){
     emitTri(cId,bIds[i],bIds[(i+1)%bIds.length]);
    }
    continue;
   }

   // Cell with one true recessed concave eye. Boundary `poly` already has
   // >=12 matched perimeter vertices shared identically with all neighbours.
   const {u:eu,z:ez,ru,rz,dep,rot=0}=eye;
   const cr=cos(rot),sr=sin(rot);
   const dense=poly;
   const M=dense.length;
   const bIds=[],rOuterIds=[],rLipIds=[],rMidIds=[];
   const wBase=wave(eu,ez);
   for(let i=0;i<M;i++){
    const [bu,bz]=dense[i];
    bIds.push(pushV(bu,bz,wave(bu,bz),cutN,0));
    // Ray direction from eye centre toward perimeter vertex (bu, bz).
    const du=bu-eu,dz=bz-ez;
    // Transform into rotated ellipse frame to find exact intersection on rim.
    const lu=du*cr+dz*sr,lz=-du*sr+dz*cr;
    const ang=atan2(lz/rz,lu/ru);
    const ca=cos(ang),sa=sin(ang);
    // Point on ellipse rim in (u,z) coordinates.
    const ex=ru*ca,ey=rz*sa;
    const offU=ex*cr-ey*sr,offZ=ex*sr+ey*cr;
    const ruP=eu+offU,rzP=ez+offZ;
    // Outward radial unit vector in 3D cut plane.
    const rl=hypot(offU,offZ)||1;
    const r3x=(offU/rl)*U[0]+(offZ/rl)*Z[0];
    const r3y=(offU/rl)*U[1]+(offZ/rl)*Z[1];
    const r3z=(offU/rl)*U[2]+(offZ/rl)*Z[2];
    const wRim=wave(ruP,rzP);
    // 1) Sharp-soft outer lip on the cut plane (normal slightly tilted inward).
    rOuterIds.push(pushV(ruP,rzP,wRim,unit3(cutN[0]*.96-r3x*.28,cutN[1]*.96-r3y*.28,cutN[2]*.96-r3z*.28),.08));
    // 2) Rounded bevel ring just inside the pocket (catches warm rim light).
    const lipU=eu+offU*.82,lipZ=ez+offZ*.82;
    rLipIds.push(pushV(lipU,lipZ,wBase-dep*.34,unit3(cutN[0]*.62-r3x*.78,cutN[1]*.62-r3y*.78,cutN[2]*.62-r3z*.78),.45));
    // 3) Deep concave bowl ring.
    const midU=eu+offU*.44,midZ=ez+offZ*.44;
    rMidIds.push(pushV(midU,midZ,wBase-dep*.82,unit3(cutN[0]*.84-r3x*.54,cutN[1]*.84-r3y*.54,cutN[2]*.84-r3z*.54),.84));
   }
   // 4) Deep bowl apex (completely closes the recessed cavity — zero hollow!).
   const apexId=pushV(eu,ez,wBase-dep,cutN,1.0);
   for(let i=0;i<M;i++){
    const j=(i+1)%M;
    // Outer curd surround: perimeter -> eye rim
    emitQuad(bIds[i],bIds[j],rOuterIds[j],rOuterIds[i]);
    // Recessed concave lip -> deep bowl -> closed apex
    emitQuad(rOuterIds[i],rOuterIds[j],rLipIds[j],rLipIds[i]);
    emitQuad(rLipIds[i],rLipIds[j],rMidIds[j],rMidIds[i]);
    emitTri(rMidIds[i],rMidIds[j],apexId);
   }
  }
 }
 k.indexed(pts,pasteMat,nrms,tris,tones);
}
