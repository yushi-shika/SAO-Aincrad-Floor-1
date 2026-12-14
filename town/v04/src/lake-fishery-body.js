// Shared anatomical smooth-normal mesh builders for lake fish (fresh, smoked,
// counter-displayed, and hammered copper guild emblems).
// Pure geometry helpers: zero external texture units, zero k.rng() consumption.
const {sin,cos,PI,hypot,abs,max,min}=Math;
export const TAU=PI*2;

export function hash(a,b,c=0){
 let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const scl=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};

// Fusiform lake-fish longitudinal profile from caudal peduncle (-0.345) to snout (+0.456).
// Columns: [x, dorsalDepth, ventralDepth, halfWidth, spineZ].
// Proportions match lake trout / whitefish (~1:4.8 depth:length, ~0.55 width:depth).
export const FISH_STATIONS=[
 [-0.345,0.024,0.022,0.013, 0.000], // 0 caudal peduncle wrist (tie point)
 [-0.268,0.041,0.035,0.022, 0.003], // 1 caudal stock
 [-0.165,0.072,0.060,0.036, 0.008], // 2 adipose / anal flank
 [-0.042,0.097,0.082,0.049, 0.012], // 3 mid-rear dorsal crest
 [ 0.078,0.105,0.093,0.056, 0.011], // 4 fullest torso / belly arch
 [ 0.186,0.097,0.087,0.054, 0.009], // 5 shoulder behind operculum
 [ 0.268,0.081,0.073,0.047, 0.007], // 6 operculum crest
 [ 0.344,0.059,0.053,0.036, 0.004], // 7 cheek / eye
 [ 0.404,0.037,0.033,0.023, 0.002], // 8 upper snout / jaw slope
 [ 0.442,0.017,0.015,0.012, 0.000]  // 9 closed lip rim
];
export const FISH_NOSE_X=0.458;
export const FISH_TAIL_X=-0.354;

// Interpolate body section dimensions at arbitrary longitudinal x in [-0.345, 0.458].
export function sampleStation(x){
 const S=FISH_STATIONS;
 if(x<=S[0][0])return S[0];
 if(x>=FISH_NOSE_X)return [FISH_NOSE_X,0,0,0,0];
 for(let i=0;i<S.length-1;i++){
  if(x<=S[i+1][0]){
   const t=(x-S[i][0])/(S[i+1][0]-S[i][0]);
   return [
    x,
    S[i][1]+(S[i+1][1]-S[i][1])*t,
    S[i][2]+(S[i+1][2]-S[i][2])*t,
    S[i][3]+(S[i+1][3]-S[i][3])*t,
    S[i][4]+(S[i+1][4]-S[i][4])*t
   ];
  }
 }
 const last=S[S.length-1],t=(x-last[0])/(FISH_NOSE_X-last[0]);
 return [x,last[1]*(1-t),last[2]*(1-t),last[3]*(1-t),last[4]*(1-t)];
}

// Anatomical teardrop cross-section point in canonical fish coords (fx, fy, fz).
// phi = 0 is dorsal ridge (+fz), PI/2 is right flank (+fy), PI is ventral keel (-fz).
export function sectionPoint(st,phi,bendY=0,bendZ=0,girth=1){
 const [x,hD,hV,w,z0]=st;
 const c=cos(phi),s=sin(phi);
 // Teardrop fullness: plump upper-mid shoulder tapering gracefully to a leaner keel.
 const widthMod=1+0.15*c-0.06*cos(2*phi);
 const y=w*girth*s*widthMod+bendY;
 const z=z0+(c>=0?hD*c:hV*c)+bendZ;
 return [x,y,z];
}

// Compute outward surface point on the flank (side = +1 right, -1 left) at (x, zFrac in [-1,1])
// plus approximate unit outward normal in canonical space.
export function flankSurface(x,zFrac,side,bend,girth=1,outOffset=0){
 const st=sampleStation(x);
 const c=max(-0.96,min(0.96,zFrac));
 const phi=side>0?Math.acos(c):TAU-Math.acos(c);
 const [by,bz]=bend(x);
 const p0=sectionPoint(st,phi,by,bz,girth);
 // Finite difference tangent along x and phi for true outward normal.
 const dx=0.012,dphi=0.08;
 const xA=max(FISH_STATIONS[0][0],x-dx),xB=min(FISH_NOSE_X-0.002,x+dx);
 const [byA,bzA]=bend(xA),[byB,bzB]=bend(xB);
 const pA=sectionPoint(sampleStation(xA),phi,byA,bzA,girth);
 const pB=sectionPoint(sampleStation(xB),phi,byB,bzB,girth);
 const pP=sectionPoint(st,phi-dphi,by,bz,girth);
 const pN=sectionPoint(st,phi+dphi,by,bz,girth);
 // Cross product of (+x tangent) x (+phi tangent): check sign at phi=PI/2 (pN goes -z, pB goes +x -> (+x)x(-z)=+y = outward!).
 const n=unit(cross(sub(pB,pA),sub(pN,pP)));
 return {
  pos:[p0[0]+n[0]*outOffset,p0[1]+n[1]*outOffset,p0[2]+n[2]*outOffset],
  normal:n
 };
}

// Transform canonical normal through a map function via central finite differences,
// guaranteeing exact normals even under resting-flank flattening or S-bending.
function mapNormal(map,p,n){
 const eps=1e-4;
 const o=map(p[0],p[1],p[2]);
 const ux=sub(map(p[0]+eps,p[1],p[2]),o);
 const uy=sub(map(p[0],p[1]+eps,p[2]),o);
 const uz=sub(map(p[0],p[1],p[2]+eps),o);
 // Cofactor matrix (inverse-transpose) of Jacobian [ux, uy, uz] applied to n.
 const cx=cross(uy,uz),cy=cross(uz,ux),cz=cross(ux,uy);
 return unit([
  cx[0]*n[0]+cy[0]*n[1]+cz[0]*n[2],
  cx[1]*n[0]+cy[1]*n[1]+cz[1]*n[2],
  cx[2]*n[0]+cy[2]*n[1]+cz[2]*n[2]
 ]);
}

// Emit a face with guaranteed outward CCW winding matching the average authored normal.
export function emitFace(k,pts,mat,norms){
 if(pts.length<3)return;
 const fn=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));
 const fl=hypot(fn[0],fn[1],fn[2]);
 if(fl<1e-11)return;
 if(norms){
  let ax=0,ay=0,az=0;
  for(const n of norms){ax+=n[0];ay+=n[1];az+=n[2]}
  if(fn[0]*ax+fn[1]*ay+fn[2]*az<0){
   k.face([...pts].reverse(),mat,[...norms].reverse());
   return;
  }
 }
 k.face(pts,mat,norms);
}

// Build a watertight, smooth-normal lofted fish torso with natural countershading bands.
// colors: {dorsal, upper, mid, lower, belly, collar?}
export function loftFishBody(k,map,colors,opts={}){
 const n=opts.radial||12;
 const stations=opts.stations||FISH_STATIONS;
 const bend=opts.bend||(()=>[0,0]);
 const girth=opts.girth||1;
 const collarIdx=opts.collarIdx??-1;
 const rings=[],worldRings=[];

 for(let i=0;i<stations.length;i++){
  const st=stations[i];
  const [by,bz]=bend(st[0]);
  const rC=[],rW=[];
  for(let j=0;j<n;j++){
   const phi=j*TAU/n;
   const cp=sectionPoint(st,phi,by,bz,girth);
   rC.push(cp);
   rW.push(map(cp[0],cp[1],cp[2]));
  }
  rings.push(rC);
  worldRings.push(rW);
 }

 const [byT,bzT]=bend(FISH_TAIL_X);
 const tailTip=map(FISH_TAIL_X,byT,bzT);
 const [byN,bzN]=bend(FISH_NOSE_X);
 const noseTip=map(FISH_NOSE_X,byN,bzN);

 // Compute true vertex normals in world/frame space by averaging adjacent ring tangents.
 const norms=[];
 for(let i=0;i<worldRings.length;i++){
  const row=[];
  for(let j=0;j<n;j++){
   const pPrev=worldRings[i][(j+n-1)%n],pNext=worldRings[i][(j+1)%n];
   const tPhi=sub(pNext,pPrev);
   const pA=i===0?tailTip:worldRings[i-1][j];
   const pB=i===worldRings.length-1?noseTip:worldRings[i+1][j];
   const tX=sub(pB,pA);
   // At right flank (phi=PI/2): tX goes nose, tPhi goes dorsal->ventral (-z), so tX x tPhi points outward (+y).
   row.push(unit(cross(tX,tPhi)));
  }
  norms.push(row);
 }

 // Tail peduncle cap (tucked inside tail fin root, keeps mesh watertight).
 const tailN=unit(sub(tailTip,map(stations[0][0],byT,bzT)));
 {
  const pts=[tailTip],ns=[tailN];
  for(let j=0;j<=n;j++){
   const jj=j%n;
   pts.push(worldRings[0][jj]);
   ns.push(unit(add(scl(norms[0][jj],0.55),scl(tailN,0.45))));
  }
  emitFace(k,pts,colors.upper,ns);
 }

 // Main body strips with smooth dorsal-to-belly countershading.
 for(let i=0;i<worldRings.length-1;i++){
  for(let j=0;j<n;j++){
   const h=(j+1)%n;
   const midPhi=(j+0.5)*TAU/n;
   const c=cos(midPhi);
   let mat;
   if(i===collarIdx&&colors.collar)mat=colors.collar;
   else if(c>0.62)mat=colors.dorsal;
   else if(c>0.22)mat=colors.upper;
   else if(c>-0.25)mat=colors.mid;
   else if(c>-0.68)mat=colors.lower;
   else mat=colors.belly;
   emitFace(
    k,
    [worldRings[i][j],worldRings[i+1][j],worldRings[i+1][h],worldRings[i][h]],
    mat,
    [norms[i][j],norms[i+1][j],norms[i+1][h],norms[i][h]]
   );
  }
 }

 // Snout tip smooth-normal fan.
 const last=worldRings.length-1;
 const noseN=unit(sub(noseTip,map(stations[last][0],byN,bzN)));
 {
  const pts=[noseTip],ns=[noseN];
  for(let j=n;j>=0;j--){
   const jj=j%n;
   pts.push(worldRings[last][jj]);
   ns.push(unit(add(scl(norms[last][jj],0.68),scl(noseN,0.32))));
  }
  emitFace(k,pts,colors.upper,ns);
 }
}

// Volumetric 3D fin blade: a double-sided cambered wedge built from root->mid->tip
// spine points, thick enough at the root to embed solidly inside the torso and
// tapering to a crisp feathered trailing edge (never a paper-thin single polygon).
export function finBlade(k,map,roots,tips,halfThickRoot,halfThickTip,camber,matOuter,matInner=matOuter){
 const m=roots.length;
 if(m<2)return;
 // Build a 3-row loft per side (root, mid-camber, tip) with true outward normals.
 const rowsR=[],rowsL=[];
 for(let i=0;i<m;i++){
  const r=roots[i],t=tips[i];
  const mid=[
   r[0]*0.46+t[0]*0.54,
   r[1]*0.46+t[1]*0.54+camber[i],
   r[2]*0.46+t[2]*0.54
  ];
  const htM=halfThickRoot*0.58+halfThickTip*0.42;
  rowsR.push([
   map(r[0],r[1]+halfThickRoot,r[2]),
   map(mid[0],mid[1]+htM,mid[2]),
   map(t[0],t[1]+halfThickTip,t[2])
  ]);
  rowsL.push([
   map(r[0],r[1]-halfThickRoot,r[2]),
   map(mid[0],mid[1]-htM,mid[2]),
   map(t[0],t[1]-halfThickTip,t[2])
  ]);
 }

 function emitSide(rows,sign,mat){
  for(let i=0;i<m-1;i++){
   for(let q=0;q<2;q++){
    const p0=rows[i][q],p1=rows[i+1][q],p2=rows[i+1][q+1],p3=rows[i][q+1];
    const fn=unit(cross(sub(p1,p0),sub(p3,p0)));
    // Slight feather tilt at the margin so light wraps cleanly over the fin blade.
    const nOut=sign>0?fn:scl(fn,-1);
    emitFace(k,[p0,p1,p2,p3],mat,[nOut,nOut,nOut,nOut]);
   }
  }
 }
 emitSide(rowsR,1,matOuter);
 emitSide(rowsL,-1,matInner);

 // Thin beveled trailing edge closing the two sides so edge-on views stay solid.
 for(let i=0;i<m-1;i++){
  const a=rowsR[i][2],b=rowsR[i+1][2],c=rowsL[i+1][2],d=rowsL[i][2];
  const fn=unit(cross(sub(b,a),sub(d,a)));
  emitFace(k,[a,b,c,d],matOuter,[fn,fn,fn,fn]);
 }
}

// Paired lateral fin (pectoral or pelvic) emerging smoothly from the lower shoulder/belly.
// Built as a closed 3D cambered shell (upper face + lower face) anchored inside the body.
export function lateralFin(k,map,side,rootA,rootB,midA,midB,tipA,tipB,thick,mat){
 const off=side*thick;
 const rA0=map(rootA[0],rootA[1]+off,rootA[2]),rA1=map(rootA[0],rootA[1]-off*0.4,rootA[2]);
 const rB0=map(rootB[0],rootB[1]+off,rootB[2]),rB1=map(rootB[0],rootB[1]-off*0.4,rootB[2]);
 const mA0=map(midA[0],midA[1]+off*0.6,midA[2]),mA1=map(midA[0],midA[1]-off*0.3,midA[2]);
 const mB0=map(midB[0],midB[1]+off*0.6,midB[2]),mB1=map(midB[0],midB[1]-off*0.3,midB[2]);
 const tA=map(tipA[0],tipA[1],tipA[2]),tB=map(tipB[0],tipB[1],tipB[2]);

 const quad=(a,b,c,d)=>{
  const fn=unit(cross(sub(b,a),sub(d,a)));
  emitFace(k,[a,b,c,d],mat,[fn,fn,fn,fn]);
 };
 quad(rA0,rB0,mB0,mA0);
 quad(mA0,mB0,tB,tA);
 quad(rB1,rA1,mA1,mB1);
 quad(mB1,mA1,tA,tB);
}

// Curved 3D operculum (gill cover) hugging the cheek contour with a recessed dark gill cleft.
export function operculum(k,map,side,bend,girth,matPlate,matCleft){
 // 4 curved arcs from upper shoulder down to throat.
 const zs=[0.52,0.16,-0.24,-0.62];
 const front=[],rear=[],cleft=[];
 const frontN=[],rearN=[],cleftN=[];
 for(let i=0;i<zs.length;i++){
  const zf=zs[i];
  // Operculum trailing margin curves forward at top and throat, bulging back mid-cheek.
  const arc=1-zf*zf;
  const xBack=0.198+0.022*(1-arc);
  const xFront=xBack+0.055+0.012*arc;
  const xSlit=xBack-0.011;
  const sF=flankSurface(xFront,zf,side,bend,girth,0.0008);
  const sR=flankSurface(xBack,zf,side,bend,girth,0.0044);
  const sC=flankSurface(xSlit,zf,side,bend,girth,0.0005);
  front.push(map(...sF.pos));frontN.push(mapNormal(map,sF.pos,sF.normal));
  rear.push(map(...sR.pos));rearN.push(mapNormal(map,sR.pos,sR.normal));
  cleft.push(map(...sC.pos));cleftN.push(mapNormal(map,sC.pos,sC.normal));
 }
 for(let i=0;i<zs.length-1;i++){
  emitFace(k,[front[i],front[i+1],rear[i+1],rear[i]],matPlate,[frontN[i],frontN[i+1],rearN[i+1],rearN[i]]);
  // Recessed bevel edge into the gill slit with true outward bevel normal.
  const fnRaw=unit(cross(sub(rear[i+1],rear[i]),sub(cleft[i],rear[i])));
  const nSlit=dot(fnRaw,rearN[i])>=0?fnRaw:scl(fnRaw,-1);
  emitFace(k,[rear[i],rear[i+1],cleft[i+1],cleft[i]],matCleft,[nSlit,nSlit,nSlit,nSlit]);
 }
}

// Subtle oblique mouth/jaw cleft running cleanly back from the snout apex.
export function jawCleft(k,map,side,bend,girth,mat){
 const a=flankSurface(0.438,-0.02,side,bend,girth,0.0012);
 const b=flankSurface(0.382,-0.32,side,bend,girth,0.0014);
 const c=flankSurface(0.376,-0.44,side,bend,girth,0.0009);
 const d=flankSurface(0.434,-0.14,side,bend,girth,0.0009);
 const na=mapNormal(map,a.pos,a.normal),nb=mapNormal(map,b.pos,b.normal);
 const nc=mapNormal(map,c.pos,c.normal),nd=mapNormal(map,d.pos,d.normal);
 emitFace(k,[map(...a.pos),map(...b.pos),map(...c.pos),map(...d.pos)],mat,[na,nb,nc,nd]);
}

// Natural proportional recessed fish eye (NO giant white googly cartoon eyeballs!).
// 3 subtle flush/domed layers: dark orbital rim, muted narrow metallic iris, wet dark domed cornea.
export function fishEye(k,map,side,bend,girth,opts){
 const x=opts.x??0.342,zf=opts.zf??0.22,r=opts.r??0.0135,segs=opts.segs??8;
 const surf=flankSurface(x,zf,side,bend,girth,0.0009);
 const cPos=surf.pos,nC=surf.normal;
 // Build tangent basis aligned with cheek surface (t1 along length, t2 dorsal).
 const ref=[1,0,0];
 const t2=unit(cross(nC,ref));
 const t1=cross(t2,nC);

 function disk(rad,liftCenter,liftRim,domeTilt,mat){
  const center=[cPos[0]+nC[0]*liftCenter,cPos[1]+nC[1]*liftCenter,cPos[2]+nC[2]*liftCenter];
  const pts=[map(...center)],ns=[mapNormal(map,center,nC)];
  for(let i=0;i<=segs;i++){
   const a=i*TAU/segs,ca=cos(a),sa=sin(a);
   const dir=[t1[0]*ca+t2[0]*sa,t1[1]*ca+t2[1]*sa,t1[2]*ca+t2[2]*sa];
   const p=[
    cPos[0]+dir[0]*rad+nC[0]*liftRim,
    cPos[1]+dir[1]*rad+nC[1]*liftRim,
    cPos[2]+dir[2]*rad+nC[2]*liftRim
   ];
   const nl=unit([nC[0]*(1-domeTilt)+dir[0]*domeTilt,nC[1]*(1-domeTilt)+dir[1]*domeTilt,nC[2]*(1-domeTilt)+dir[2]*domeTilt]);
   pts.push(map(...p));
   ns.push(mapNormal(map,p,nl));
  }
  emitFace(k,pts,mat,ns);
 }
 // 1. Subtle recessed orbital socket rim blending smoothly into cheek (dark olive/slate).
 disk(r*1.22,0.0010,0.0004,0.18,opts.socketMat);
 // 2. Narrow muted iris ring (silvery-olive or smoked-bronze, NOT bright white).
 disk(r*0.98,0.0024,0.0014,0.28,opts.irisMat);
 // 3. Glossy dark domed cornea/pupil catching a single natural wet specular glint.
 disk(r*0.64,0.0044,0.0022,0.42,opts.pupilMat);
}

// Raised delicate fin rays at close range (detail===2 / l===2).
export function finRays(k,map,roots,tips,halfThick,mat){
 for(let i=0;i<roots.length;i++){
  const a=roots[i],b=tips[i];
  const d=sub(b,a);
  const len=hypot(d[0],d[1],d[2]);
  if(len<1e-4)continue;
  // Build thin paired rib along both sides of the fin blade.
  const perp=unit([-d[2],0,d[0]]);
  const w=halfThick*0.85;
  for(const s of [-1,1]){
   const p0=map(a[0]+perp[0]*w,a[1]+s*halfThick,a[2]+perp[2]*w);
   const p1=map(a[0]-perp[0]*w,a[1]+s*halfThick,a[2]-perp[2]*w);
   const p2=map(b[0]-perp[0]*w*0.5,b[1]+s*halfThick*0.55,b[2]-perp[2]*w*0.5);
   const p3=map(b[0]+perp[0]*w*0.5,b[1]+s*halfThick*0.55,b[2]+perp[2]*w*0.5);
   const fn=unit(cross(sub(p1,p0),sub(p3,p0)));
   emitFace(k,[p0,p1,p2,p3],mat,[fn,fn,fn,fn]);
  }
 }
}

// Tight helical hemp cord lashing around a vertical axis (supports elliptical cross-section
// rotated by yaw so tail-peduncle lashings hug both flanks and dorsal/ventral edges snugly).
export function twineWrap(k,lineFn,cx,cy,z0,turns,pitch,rMajor,rCord,mat,segs=5,rMinor=rMajor,yaw=0){
 const pts=[],c=cos(yaw),s=sin(yaw);
 const total=Math.round(turns*segs);
 for(let i=0;i<=total;i++){
  const f=i/total,a=i*TAU/segs;
  const u=rMajor*cos(a),v=rMinor*sin(a);
  pts.push([cx+u*c-v*s,cy+u*s+v*c,z0+f*turns*pitch]);
 }
 lineFn(k,pts,rCord,mat,3);
}
