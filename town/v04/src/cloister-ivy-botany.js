// Botanical geometry primitives for aged cloister ivy (Hedera helix):
// gnarled smooth-normal woody stems, swollen nodes, clinging aerial rootlets,
// petioles with sculpted 3- and 5-lobed cupped blades (with localized backlit
// translucency), and smooth-normal fruiting berry umbels.
const {PI,sin,cos,sqrt,hypot,min,max,abs,floor}=Math;
const TAU=2*PI;

export function roll(n){
 const v=sin(127.319*n+3.713)*43758.5453;
 return v-floor(v);
}
export function pick(list,n){return list[floor(roll(n)*list.length)%list.length]}

// Vector helpers (all pure, allocation-light)
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>hypot(a[0],a[1],a[2]);
export function unit(a,fallback=[0,0,1]){
 const l=hypot(a[0],a[1],a[2]);
 return l>1e-7?[a[0]/l,a[1]/l,a[2]/l]:fallback;
}
export const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// Aged cloister ivy palette (sRGB hex; craft-material applies sRGB^2 + 3D patina)
export const BARK_OLD=[
 ['oak','#5b4e40'],
 ['walnut','#4b3f33'],
 ['wood','#665848'],
 ['oak','#51463a']
];
export const BARK_MID=[
 ['oak','#5d503a'],
 ['wood','#64583c'],
 ['walnut','#534836']
];
export const SHOOT_GREEN=[
 ['leaves','#4f6132'],
 ['leaves','#5d6e36']
];
export const ROOTLET_MAT=[
 ['rope','#6e5d47'],
 ['walnut','#4d3f31']
];
export const MOSS_MAT=[
 ['moss','#4b5a2a'],
 ['moss','#5d6b32'],
 ['moss','#425227']
];
// Mature leathery ivy blades: deep forest shadows to weathered olive-green,
// with rare aged russet-olive tint on oldest leaves.
export const LEAF_DARK=[
 ['leaves','#2d4429'],
 ['leaves','#354d2d'],
 ['leaves','#3d5630'],
 ['leaves','#455e33']
];
export const LEAF_MID=[
 ['leaves','#476132'],
 ['leaves','#526b35'],
 ['leaves','#5d7438'],
 ['leaves','#677c3b'],
 ['leaves','#695d34']
];
// Locally translucent tender/outer blades: craft-material k=39 ('petal')
// gives directional backlit solar transmission sat(-dot(n,sun))*0.59.
export const LEAF_GLOW=[
 ['petal','#6d8838'],
 ['petal','#7b963e'],
 ['petal','#89a246'],
 ['petal','#748e3b']
];
// Ripening & mature Hedera helix drupes (craft-material k=37 'peel' with
// smooth authored normals -> waxy specular + micro-fleck, zero crystal facets).
export const BERRY_RIPE=[
 ['peel','#39435d'],
 ['peel','#323a52'],
 ['peel','#48384e'],
 ['peel','#41475c'],
 ['peel','#533c46']
];
export const BERRY_TURN=[
 ['peel','#5f6439'],
 ['peel','#5a443b']
];
const CALYX=['walnut','#332820'];
const PEDICEL=['leaves','#526033'];
const PEDUNCLE=['oak','#584c37'];

// Parallel-transport (Bishop) smooth-normal lofted tube along a 3D spine.
// Produces round, organically twisted bark stems without pinch or flat facets.
export function woodyLoft(k,pts,rads,sides,matAt,seed=0,twist=0){
 const n=pts.length;
 if(n<2)return;
 let T=unit(sub(pts[1],pts[0]),[0,0,-1]);
 const ref=abs(T[2])<.9?[0,0,1]:[1,0,0];
 let U=unit(cross(ref,T),[1,0,0]);
 let V=cross(T,U);
 const rings=[],norms=[];
 for(let i=0;i<n;i++){
  if(i>0){
   const nextT=i<n-1?unit(sub(pts[i+1],pts[i-1]),T):unit(sub(pts[i],pts[i-1]),T);
   // Parallel transport U orthogonal to nextT
   const proj=dot(U,nextT);
   U=unit(sub(U,mul(nextT,proj)),U);
   V=cross(nextT,U);
   T=nextT;
  }
  const rBase=rads[i];
  const spin=twist*i+seed*.7;
  const ring=[],nring=[];
  for(let j=0;j<sides;j++){
   const ang=spin+TAU*j/sides;
   // Subtle organic bark fluting on older thick stems (r > 9 mm)
   const flute=rBase>.009?(1+.085*sin(ang*3+i*1.1+seed)):1;
   const r=rBase*flute;
   const ca=cos(ang),sa=sin(ang);
   const nx=U[0]*ca+V[0]*sa,ny=U[1]*ca+V[1]*sa,nz=U[2]*ca+V[2]*sa;
   ring.push([pts[i][0]+nx*r,pts[i][1]+ny*r,pts[i][2]+nz*r]);
   nring.push([nx,ny,nz]);
  }
  rings.push(ring);
  norms.push(nring);
 }
 for(let i=0;i<n-1;i++){
  const m=typeof matAt==='function'?matAt(i/(n-1),i):matAt;
  const r0=rings[i],r1=rings[i+1],n0=norms[i],n1=norms[i+1];
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   k.face([r0[j],r0[l],r1[l],r1[j]],m,[n0[j],n0[l],n1[l],n1[j]]);
  }
 }
 // Close tip cleanly if non-zero radius
 const tipR=rads[n-1];
 if(tipR>.0025){
  const last=pts[n-1],tip=add(last,mul(T,tipR*1.2));
  const rEnd=rings[n-1],nEnd=norms[n-1];
  const mEnd=typeof matAt==='function'?matAt(1,n-1):matAt;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   k.face([rEnd[j],rEnd[l],tip],mEnd,[nEnd[j],nEnd[l],T]);
  }
 }
}

// Crossed-strip micro-stalk for thin petioles and berry pedicels (< 3 mm):
// visible from 360° with half the triangles of a closed prism.
export function microStalk(k,a,b,r0,r1,mat){
 const d=sub(b,a),l=len(d);
 if(l<1e-4)return;
 const T=mul(d,1/l);
 const ref=abs(T[2])<.9?[0,0,1]:[1,0,0];
 const U=unit(cross(ref,T),[1,0,0]),V=cross(T,U);
 const u0=mul(U,r0),u1=mul(U,r1),v0=mul(V,r0),v1=mul(V,r1);
 k.face([sub(a,u0),add(a,u0),add(b,u1),sub(b,u1)],mat);
 k.face([sub(a,v0),add(a,v0),add(b,v1),sub(b,v1)],mat);
}

// Fibrous aerial rootlets (気根) clutching the stone/timber from an aged stem.
export function rootletTuft(k,stemPt,surfPt,tangent,seed){
 const toSurf=sub(surfPt,stemPt),dist=len(toSurf);
 if(dist<.002||dist>.085)return;
 const dir=mul(toSurf,1/dist);
 const side=unit(cross(tangent,dir),[1,0,0]);
 const count=2+floor(roll(seed+4.3)*3); // 2..4 filaments
 for(let i=0;i<count;i++){
  const s=seed+i*11.7;
  const along=(i/(max(1,count-1))-.5)*.032+(roll(s)-.5)*.012;
  const splay=(roll(s+2.1)-.5)*.024;
  const a=add(stemPt,mul(tangent,along*.55));
  // Embed 4 mm past surface so rootlets visibly grip into mortar joints
  const b=add(add(surfPt,mul(dir,.004)),add(mul(tangent,along),mul(side,splay)));
  const w=.0022+.0012*roll(s+5.9);
  const wv=mul(side,w);
  const m=pick(ROOTLET_MAT,s+9.1);
  k.face([sub(a,wv),add(a,wv),add(b,mul(wv,.55)),sub(b,mul(wv,.55))],m);
 }
}

// Small velvety moss cushion nestled in ancient vine/stone crevices.
export function mossTuft(k,center,outDir,radius,seed){
 const n=unit(outDir,[0,-1,0]);
 const ref=abs(n[2])<.9?[0,0,1]:[1,0,0];
 const u=unit(cross(ref,n),[1,0,0]),v=cross(n,u);
 const puffs=k.detail===2?3:1;
 for(let i=0;i<puffs;i++){
  const s=seed+i*17.3;
  const ox=(roll(s)-.5)*radius*1.1,oy=(roll(s+1)-.5)*radius*.8;
  const r=radius*(.55+.45*roll(s+2))*(i===0?1:.72);
  const c=add(center,add(mul(u,ox),mul(v,oy)));
  const h=r*(.35+.2*roll(s+3));
  const m=pick(MOSS_MAT,s+5);
  const sides=k.detail===2?6:4;
  const apex=add(c,mul(n,h));
  const ring=[];
  for(let j=0;j<sides;j++){
   const a=TAU*j/sides+roll(s+j)*.35;
   const rad=r*(.75+.35*roll(s+j+7));
   ring.push(add(c,add(mul(u,rad*cos(a)),mul(v,rad*sin(a)))));
  }
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   k.face([ring[j],ring[l],apex],m);
  }
 }
}

// Sculpted 3D ivy leaf attached by a real arched petiole to its parent node.
// Supports 3 botanical archetypes ('five', 'three', 'ovate') and 3 translucency
// modes: 0 = dense leathery mature, 1 = locally translucent outer lobes/tips,
// 2 = tender translucent young shoot leaf.
export function ivyLeaf(k,node,outDir,droopDir,size,seed,opts={}){
 const lod=k.detail;
 const type=opts.type??'five';
 const trans=opts.translucent??0;
 const out=unit(outDir,[0,-1,0]);
 const ref=abs(out[2])<.92?[0,0,1]:[1,0,0];
 const horiz=unit(cross(ref,out),[1,0,0]);
 const upWall=cross(out,horiz);

 // Organic angular jitter so no two neighbouring leaves share an orientation
 const yawJitter=(roll(seed+1.3)-.5)*1.25;
 const pitchDown=.42+roll(seed+2.7)*.58; // natural phototropic tilt
 const rollJitter=(roll(seed+3.9)-.5)*.62;

 // Petiole curves out from the stem node, lifting slightly then nodding to base
 const petLen=size*(.34+.26*roll(seed+5.1))*(opts.petScale??1);
 const latDir=unit(add(mul(out,cos(yawJitter)),mul(horiz,sin(yawJitter))),out);
 const petDir=unit(add(add(mul(latDir,.82),mul(droopDir,.34)),mul(upWall,.18*(roll(seed+6.2)-.35))),latDir);
 const base=lod===2?add(node,mul(petDir,petLen)):add(node,mul(petDir,petLen*.55));

 if(lod===2){
  const midPet=add(lerp3(node,base,.52),mul(upWall,petLen*.16));
  const petMat=trans===2?SHOOT_GREEN[1]:pick(SHOOT_GREEN,seed+7.4);
  const pr=max(.0018,size*.034);
  if(petLen>.028){
   microStalk(k,node,midPet,pr*1.25,pr*.95,petMat);
   microStalk(k,midPet,base,pr*.95,pr*.8,petMat);
  }else{
   microStalk(k,node,base,pr*1.15,pr*.85,petMat);
  }
 }

 // Blade coordinate system:
 // fwd: from petiole sinus toward leaf apex (points outward & downward)
 // right: across leaf width (tilted by rollJitter)
 // up: adaxial leaf normal facing sky & sun
 const fwd0=unit(add(mul(latDir,1-pitchDown*.48),mul(droopDir,pitchDown*.88)),droopDir);
 let right0=unit(cross(fwd0,out),horiz);
 let up0=unit(cross(right0,fwd0),out);
 if(dot(up0,out)<0){up0=mul(up0,-1);right0=mul(right0,-1)}
 const cr=cos(rollJitter),sr=sin(rollJitter);
 const right=add(mul(right0,cr),mul(up0,sr));
 const up=sub(mul(up0,cr),mul(right0,sr));
 const fwd=fwd0;

 // Local blade helper: (u along midrib, v across width, w normal cup/fold)
 const pt=(u,v,w)=>[
  base[0]+size*(fwd[0]*u+right[0]*v+up[0]*w),
  base[1]+size*(fwd[1]*u+right[1]*v+up[1]*w),
  base[2]+size*(fwd[2]*u+right[2]*v+up[2]*w)
 ];

 // Color & localized translucency selection
 const shadeIdx=floor(roll(seed+11.2)*LEAF_DARK.length);
 const midIdx=floor(roll(seed+13.8)*LEAF_MID.length);
 const glowIdx=floor(roll(seed+17.4)*LEAF_GLOW.length);
 const darkMat=LEAF_DARK[shadeIdx];
 const litMat=LEAF_MID[midIdx];
 const glowMat=LEAF_GLOW[glowIdx];
 const glowAlt=LEAF_GLOW[(glowIdx+1)%LEAF_GLOW.length];

 // Left/right subtle botanical asymmetry and curl
 const asymL=.88+.24*roll(seed+19.1);
 const asymR=.88+.24*roll(seed+23.7);
 const fold=.065+.045*roll(seed+29.3);
 const curl=.11+.09*roll(seed+31.7);

 if(lod===0){
  // Coarse 2-triangle folded frond matching the exact blade footprint
  const T=pt(1.02,0,-curl);
  const mA=trans===2?glowMat:litMat;
  const mB=trans===2?glowAlt:darkMat;
  k.face([base,pt(.38,-.48*asymL,fold),T],mA);
  k.face([base,T,pt(.38,.48*asymR,fold)],mB);
  return base;
 }

 if(lod===1){
  // Mid-LOD: 4-triangle folded 3-lobed silhouette
  const M=pt(.44,0,-fold*.85);
  const T=pt(1.0,0,-curl);
  for(const s of [-1,1]){
   const a=s<0?asymL:asymR;
   const L=pt(.34,.52*s*a,fold*.9);
   const mCore=trans===2?glowMat:(s>0?litMat:darkMat);
   const mTip=trans>=1?(s>0?glowMat:glowAlt):(s>0?litMat:darkMat);
   k.face(s<0?[base,L,M]:[base,M,L],mCore);
   k.face(s<0?[M,L,T]:[M,T,L],mTip);
  }
  return base;
 }

 // LOD2: Full sculpted multi-lobed 3D ivy leaf
 const M=pt(.43,0,-fold);
 const T=pt(1.0,0,-curl);

 if(type==='five'){
  // Classic 5-lobed palmate Hedera helix blade with cordate basal sinus (10 tris)
  for(const s of [-1,1]){
   const a=s<0?asymL:asymR;
   const B=pt(-.13,.23*s*a,fold*.45);     // basal auricle ear
   const N1=pt(.09,.27*s*a,fold*.32);     // lower sinus
   const L=pt(.41,.56*s*a,fold*1.15);     // prominent lateral lobe
   const N2=pt(.57,.21*s*a,fold*.22);     // upper deep ivy notch
   const mBase=trans===2?glowMat:(s>0?litMat:darkMat);
   const mOuter=trans===2?(s>0?glowMat:glowAlt):trans===1?(s>0?glowMat:litMat):(s>0?litMat:darkMat);
   const mApex=trans>=1?glowMat:(s>0?litMat:darkMat);
   if(s<0){
    k.face([base,B,N1,M],mBase);
    k.face([M,N1,L,N2],mOuter);
    k.face([M,N2,T],mApex);
   }else{
    k.face([base,M,N1,B],mBase);
    k.face([M,N2,L,N1],mOuter);
    k.face([M,T,N2],mApex);
   }
  }
 }else if(type==='three'){
  // Sleek 3-lobed trailing blade (6 tris)
  for(const s of [-1,1]){
   const a=s<0?asymL:asymR;
   const L=pt(.33,.49*s*a,fold*1.05);
   const N2=pt(.56,.19*s*a,fold*.25);
   const mBase=trans===2?glowMat:(s>0?litMat:darkMat);
   const mTip=trans>=1?(s>0?glowMat:glowAlt):(s>0?litMat:darkMat);
   if(s<0){
    k.face([base,L,N2,M],mBase);
    k.face([M,N2,T],mTip);
   }else{
    k.face([base,M,N2,L],mBase);
    k.face([M,T,N2],mTip);
   }
  }
 }else{
  // Unlobed ovate-rhomboid fertile/arborescent ivy blade near berry umbels (6 tris)
  for(const s of [-1,1]){
   const a=s<0?asymL:asymR;
   const B=pt(.10,.26*s*a,fold*.5);
   const S=pt(.48,.39*s*a,fold*.9);
   const mBase=trans===2?glowMat:(s>0?litMat:darkMat);
   const mTip=trans>=1?glowAlt:(s>0?litMat:darkMat);
   if(s<0){
    k.face([base,B,S,M],mBase);
    k.face([M,S,T],mTip);
   }else{
    k.face([base,M,S,B],mBase);
    k.face([M,T,S],mTip);
   }
  }
 }
 return base;
}

// Smooth-normal oblate waxy berry (uses craft.js octahedral authored normals
// + craft-material k=37 'peel' for smooth luster, zero polygon faceting).
function smoothBerry(k,center,axis,r,oblate,mat,nSides,nRings){
 const ax=unit(axis,[0,0,-1]);
 const ref=abs(ax[2])<.9?[0,0,1]:[1,0,0];
 const u=unit(cross(ref,ax),[1,0,0]),v=cross(ax,u);
 const rz=r*oblate;
 let prev=null,prevN=null;
 for(let i=0;i<=nRings;i++){
  const phi=(i/nRings-.5)*PI;
  const cp=cos(phi),sp=sin(phi);
  const ring=[],nring=[];
  for(let j=0;j<nSides;j++){
   const th=TAU*j/nSides,ct=cos(th),st=sin(th);
   // Position on oblate spheroid along (u, v, ax)
   const px=center[0]+r*cp*(u[0]*ct+v[0]*st)+rz*sp*ax[0];
   const py=center[1]+r*cp*(u[1]*ct+v[1]*st)+rz*sp*ax[1];
   const pz=center[2]+r*cp*(u[2]*ct+v[2]*st)+rz*sp*ax[2];
   // Analytic outward normal of oblate spheroid
   const nx=cp*(u[0]*ct+v[0]*st)+(sp/oblate)*ax[0];
   const ny=cp*(u[1]*ct+v[1]*st)+(sp/oblate)*ax[1];
   const nz=cp*(u[2]*ct+v[2]*st)+(sp/oblate)*ax[2];
   ring.push([px,py,pz]);
   nring.push(unit([nx,ny,nz],ax));
  }
  if(prev){
   for(let j=0;j<nSides;j++){
    const l=(j+1)%nSides;
    if(i===1){
     k.face([prev[j],ring[l],ring[j]],mat,[prevN[j],nring[l],nring[j]]);
    }else if(i===nRings){
     k.face([prev[j],prev[l],ring[l]],mat,[prevN[j],prevN[l],nring[l]]);
    }else{
     k.face([prev[j],prev[l],ring[l],ring[j]],mat,[prevN[j],prevN[l],nring[l],nring[j]]);
    }
   }
  }
  prev=ring;prevN=nring;
 }
 // Tiny 5-point calyx remnant disc on the outer pole (LOD2 micro-detail)
 if(nSides>=6){
  const pole=add(center,mul(ax,rz*1.015));
  const cr=r*.28;
  const pts=[];
  for(let j=0;j<5;j++){
   const a=TAU*j/5;
   pts.push(add(pole,add(mul(u,cr*cos(a)),mul(v,cr*sin(a)))));
  }
  k.face(pts,CALYX);
 }
}

// Natural fruiting umbel (散形果房): woody peduncle -> umbel hub -> radiating
// pedicels -> cluster of 5..8 smooth waxy berries, never detached or crystalline.
export function berryUmbel(k,node,outDir,seed){
 const lod=k.detail;
 if(lod===0)return;
 const out=unit(outDir,[0,-1,0]);
 const ref=abs(out[2])<.9?[0,0,1]:[1,0,0];
 const u=unit(cross(ref,out),[1,0,0]);
 const v=cross(out,u);

 // Curved woody peduncle (果柄) springing from the stem node
 const pedLen=.038+.02*roll(seed+1.7);
 const yaw=(roll(seed+2.9)-.5)*.7;
 const aim=unit(add(add(mul(out,cos(yaw)),mul(u,sin(yaw))),[0,0,-.34-.22*roll(seed+3.3)]),out);
 const hub=add(node,mul(aim,pedLen));
 const mid=add(lerp3(node,hub,.5),[0,0,.011]);

 if(lod===2){
  microStalk(k,node,mid,.0034,.0028,PEDUNCLE);
  microStalk(k,mid,hub,.0028,.0036,PEDUNCLE);
  // Subtle swollen umbel receptacle at hub
  smoothBerry(k,hub,aim,.0042,.82,PEDUNCLE,5,2);
 }else{
  microStalk(k,node,hub,.0032,.003,PEDUNCLE);
 }

 const count=lod===2?(5+floor(roll(seed+6.4)*3)):3; // 5..7 at LOD2, 3 at LOD1
 const golden=2.3999632;
 // Frame centered around umbel outward aim
 const u2=unit(cross(abs(aim[2])<.9?[0,0,1]:[1,0,0],aim),u);
 const v2=cross(aim,u2);

 for(let i=0;i<count;i++){
  const s=seed+31.7*i;
  const f=(i+.5)/count;
  // Hemispherical umbel spread biased outward away from stone
  const polar=.28+.88*sqrt(f);
  const az=i*golden+roll(s+1.1)*.55;
  const sp=sin(polar),cp=cos(polar);
  const dir=unit(add(mul(aim,cp),add(mul(u2,sp*cos(az)),mul(v2,sp*sin(az)))),aim);
  const stemL=.016+.01*roll(s+2.3);
  const bBase=add(hub,mul(dir,stemL));
  const r=lod===2?(.0072+.0022*roll(s+3.7)):(.0095+.002*roll(s+3.7));
  const oblate=.85+.1*roll(s+4.9);
  if(lod===2)microStalk(k,hub,bBase,.0018,.0014,PEDICEL);
  const bCenter=add(bBase,mul(dir,r*oblate*.82));
  const mat=roll(s+7.1)>.82?pick(BERRY_TURN,s+9.3):pick(BERRY_RIPE,s+5.5);
  smoothBerry(k,bCenter,dir,r,oblate,mat,lod===2?6:5,lod===2?3:2);
 }
}
