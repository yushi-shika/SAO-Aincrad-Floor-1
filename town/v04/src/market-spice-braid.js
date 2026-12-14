// Hand-crafted hanging garlic braids (manouille) and sun-dried red chili
// pepper ristras for the Three-Roads Market stalls (quarter-plains.js stall()).
//
// Shader-safe in YARD_FINISH (craft-material.js / building-surface.js):
//   - Garlic bulbs use matte 'crumb' (k=38) with smooth/creased 3D octahedral
//     normals & per-vertex heirloom parchment/mauve gradients (never 'linen'+3D
//     normals, which would become glossy glazed stoneware pot=true!).
//   - Dried red chili pods use 'peel' (k=37) with smooth 3D normals for genuine
//     waxy sun-dried skin specular & warm crimson rim glow.
//   - Stems, 3-strand plait & hemp twine use 'rope' (k=22) with 2D metric UVs.
//   - Chili calyx caps & dried bay/herb sprigs use 'leaves' (k=32).
//   - Zero kit.rng consumption (100% stateless deterministic hash).
import {
 TAU,sides,clamp,mix,smooth,hash,
 sub3,add3,scale3,cross3,unit3,
 rgb,mixRGB,scaleRGB,writeRGB,
 CORD_MAT,CORD_DARK,CORD_OAT,emitTwineTube
} from './market-spice-kit.js';

const {PI,sin,cos,abs,min,max,hypot,pow}=Math;

const GARLIC_PAL={
 skins:[rgb('#f2e9d6'),rgb('#eadcc3'),rgb('#e9dad0'),rgb('#f3ece0'),rgb('#e4d5cc')],
 blushes:[rgb('#d3bbc0'),rgb('#c7aeb7'),rgb('#d8c4ae'),rgb('#cbb4bc'),rgb('#d4bfb2')],
 creases:[rgb('#c2ad92'),rgb('#b49ca1'),rgb('#bda78e'),rgb('#b199a1'),rgb('#c4b19c')],
 stems:[['rope','#cbb894'],['rope','#bea67e'],['rope','#b09972'],['rope','#b6ac86']],
 rootPlate:[['wood','#7d5f41'],['cedar','#8c6948']],
 rootFiber:[['rope','#b7a07f'],['rope','#a38c6c']],
 huskLight:['linen','#e4d6bc'],
 huskMauve:['linen','#c5acb3']
};

const CHILI_PAL={
 bodies:[
  {hi:rgb('#b82418'),mid:rgb('#9a1b14'),lo:rgb('#68110e')},
  {hi:rgb('#c6301a'),mid:rgb('#a42016'),lo:rgb('#6e1410')},
  {hi:rgb('#a81c16'),mid:rgb('#841411'),lo:rgb('#560d0b')},
  {hi:rgb('#c43f1e'),mid:rgb('#a32a17'),lo:rgb('#6e1911')},
  {hi:rgb('#b02218'),mid:rgb('#8f1813'),lo:rgb('#5f100d')}
 ],
 calyx:[['leaves','#596835'],['leaves','#4c592c'],['leaves','#656936']],
 stem:['rope','#6f5f3b'],
 bayLeaf:[['leaves','#5c6e3b'],['leaves','#6b7846'],['leaves','#4d5c31']]
};

// Local right-handed orthonormal frame with eZ along axisDir.
function orthoFrame(axisDir){
 const eZ=unit3(axisDir);
 const ref=abs(eZ[2])<.92?[0,0,1]:[1,0,0];
 const eX=unit3(cross3(ref,eZ));
 const eY=cross3(eZ,eX);
 return [eX,eY,eZ];
}

// Tight helical hemp twine collar wrap around a vertical stem bundle.
function twineCollar(k,cx,cy,z0,turns,pitch,rLoop,rCord,mat,segs=8){
 const pts=[],total=Math.round(turns*segs);
 for(let i=0;i<=total;i++){
  const f=i/total,a=i*TAU/segs;
  pts.push([cx+rLoop*cos(a),cy+rLoop*sin(a),z0+f*turns*pitch]);
 }
 emitTwineTube(k,pts,rCord,mat,4,false);
}

// Hemp suspension loop wrapping cleanly around the stall's front walnut beam
// (beam spans y_local in [-0.0965, -0.0035], z_local in [-0.065, +0.033])
// and dropping plumb to the top twine collar at (0, hangY, topTieZ).
function emitBeamHitch(k,hangY,topTieZ,detail){
 const rCord=detail>1?.0042:.0055;
 const yB0=-.101,yB1=.001,zBot=-.069,zTop=.038;
 const hitchZ=-.095;
 const loopPts=[
  [0,hangY,topTieZ-.005],
  [-.004,hangY-.004,hitchZ],
  [-.004,yB1,zBot],
  [-.003,yB1,zTop],
  [0,(yB0+yB1)*.5,zTop+.003],
  [.003,yB0,zTop],
  [.003,yB0,zBot],
  [.004,yB1-.006,zBot-.003],
  [.004,hangY+.003,hitchZ],
  [0,hangY,topTieZ-.005]
 ];
 emitTwineTube(k,loopPts,rCord,CORD_MAT,detail>1?4:3,false);
 if(detail>1){
  // Small hitch binding just beneath the walnut beam cheek
  twineCollar(k,0,hangY-.003,hitchZ-.008,1.5,.006,.0082,.0028,CORD_DARK,6);
 }
}

// Delicate curved dried papery fiber wisp (2D metric linen UV -> matte paper!).
function fiberWisp(k,p0,p1,p2,w0,w1,mat){
 const t0=sub3(p1,p0);
 const side=unit3([-t0[1],t0[0],.08]);
 const s0=scale3(side,w0),s1=scale3(side,w1);
 const a0=sub3(p0,s0),b0=add3(p0,s0),a1=sub3(p1,s1),b1=add3(p1,s1);
 const uvQ=[[0,0],[w0*2,0],[w1*2,.02],[0,.02]];
 const uvT=[[0,.02],[w1*2,.02],[w1,.04]];
 k.face([b0,a0,a1,b1],mat,uvQ);
 k.face([b1,a1,p2],mat,uvT);
 k.face([a0,b0,b1,a1],mat,uvQ);
 k.face([a1,b1,p2],mat,uvT);
}

// Tapered 3-sided organic whisker (trimmed garlic rootlet).
function whisker(k,a,b,rBase,mat){
 const d=sub3(b,a),len=hypot(d[0],d[1],d[2]);
 if(len<1e-4)return;
 const t=scale3(d,1/len);
 const ref=abs(t[2])<.88?[0,0,1]:[1,0,0];
 const u=unit3(cross3(ref,t)),v=cross3(t,u);
 const lo=[];
 for(let j=0;j<3;j++){
  const ang=j*TAU/3,co=cos(ang),si=sin(ang);
  lo.push(add3(a,scale3([u[0]*co+v[0]*si,u[1]*co+v[1]*si,u[2]*co+v[2]*si],rBase)));
 }
 for(let j=0;j<3;j++)k.face([lo[j],lo[(j+1)%3],b],mat);
}

// ============================================================================
// 1. SCULPTED MULTI-CLOVE CURED SOFTNECK GARLIC BULB ('crumb' k=38 matte!)
// ============================================================================
function emitGarlicBulb(k,basePos,axisDir,rx,rz,cloves,seed,idx,spineTarget){
 const [eX,eY,eZ]=orthoFrame(axisDir);
 const local=(u,v,w)=>[
  basePos[0]+eX[0]*u+eY[0]*v+eZ[0]*w,
  basePos[1]+eX[1]*u+eY[1]*v+eZ[1]*w,
  basePos[2]+eX[2]*u+eY[2]*v+eZ[2]*w
 ];
 const tone=Math.floor(hash(seed,idx,11)*GARLIC_PAL.skins.length);
 const skinC=GARLIC_PAL.skins[tone];
 const blushC=GARLIC_PAL.blushes[(tone+Math.floor(hash(seed,idx,13)*2))%GARLIC_PAL.blushes.length];
 const creaseC=GARLIC_PAL.creases[tone];
 const stemCol=rgb('#c7b28a');
 const stemMat=GARLIC_PAL.stems[(idx+seed)%GARLIC_PAL.stems.length];
 const rootMat=GARLIC_PAL.rootPlate[(idx+seed)%2];

 const phase=hash(seed,idx,17)*TAU;
 const ovalX=1+.048*(hash(seed,idx,19)-.5);
 const ovalY=1-.048*(hash(seed,idx,19)-.5);

 // Squat rounded garlic body tapering smoothly into conical neck throat.
 const prof=[
  [0.002,0.000,0.00],
  [0.150,0.790,0.68],
  [0.435,1.000,1.00],
  [0.755,0.720,0.78],
  [1.050,0.245,0.22]
 ];
 const N=cloves*3;
 const cloveScale=[];
 for(let c=0;c<cloves;c++)cloveScale.push(.93+.14*hash(seed,idx*13+c,23));

 function ringPoint(ri,j){
  const [zf,rf,amp]=prof[ri];
  if(ri===0)return local(0,0,zf*rz);
  const c=Math.floor(j/3),subIdx=j%3;
  const arc=TAU/cloves;
  const subFrac=subIdx===0?0:subIdx===1?.31:.69;
  const ang=phase+(c+subFrac)*arc;
  const lobe=subIdx===0?(1-.132*amp):(1+.060*amp)*cloveScale[c];
  const r=rx*rf*lobe;
  const zWobble=(subIdx===0?-.018:.009)*amp*rz;
  return local(r*ovalX*cos(ang),r*ovalY*sin(ang),zf*rz+zWobble);
 }

 // Shared indexed vertex grid for bulb body with smooth clove crowns & crisp valleys
 const pole=ringPoint(0,0);
 const poleN=scale3(eZ,-1);
 const rings=[null],norms=[null];
 for(let ri=1;ri<prof.length;ri++){
  const pts=[];
  for(let j=0;j<N;j++)pts.push(ringPoint(ri,j));
  rings.push(pts);
 }
 for(let ri=1;ri<prof.length;ri++){
  const nr=[];
  for(let j=0;j<N;j++){
   const pPrev=rings[ri][(j+N-1)%N],pNext=rings[ri][(j+1)%N];
   const tU=sub3(pNext,pPrev);
   const pLo=ri===1?pole:rings[ri-1][j];
   const pHi=ri===prof.length-1?rings[ri][j]:rings[ri+1][j];
   const tV=ri===prof.length-1?sub3(rings[ri][j],rings[ri-1][j]):sub3(pHi,pLo);
   nr.push(unit3(cross3(tU,tV)));
  }
  norms.push(nr);
 }

 const vPts=[pole],vNorms=[poleN];
 const vTones=new Uint8Array((1+(prof.length-1)*N)*3);
 writeRGB(vTones,0,scaleRGB(creaseC,.84));

 for(let ri=1;ri<prof.length;ri++){
  for(let j=0;j<N;j++){
   const c=Math.floor(j/3),subIdx=j%3;
   const vIdx=vPts.length;
   vPts.push(rings[ri][j]);
   vNorms.push(norms[ri][j]);
   let col=skinC;
   if(ri===4){
    col=mixRGB(blushC,stemCol,.55);
   }else if(ri===3){
    col=subIdx===0?creaseC:(c+idx)%2===0?blushC:mixRGB(skinC,stemCol,.35);
   }else if(subIdx===0){
    col=mixRGB(creaseC,blushC,.38);
   }else if(hash(seed,idx*23+c,ri*7+subIdx)<.34){
    col=mixRGB(skinC,blushC,.58);
   }
   const shade=subIdx===0?.86:ri===1?.92:1.02;
   writeRGB(vTones,vIdx,scaleRGB(col,shade));
  }
 }

 const tris=[];
 // Basal fan (ring 0 -> ring 1): outward normal points along -eZ
 for(let j=0;j<N;j++){
  const h=(j+1)%N;
  tris.push(0,1+h,1+j);
 }
 // Clove body bands (ring 1..4): outward CCW
 for(let ri=1;ri<prof.length-1;ri++){
  const r0=1+(ri-1)*N,r1=1+ri*N;
  for(let j=0;j<N;j++){
   const h=(j+1)%N;
   tris.push(r0+j,r0+h,r1+h, r0+j,r1+h,r1+j);
  }
 }
 // Matte 'crumb' (k=38) respects smooth octahedral normals without ceramic gloss!
 k.indexed(vPts,'crumb',vNorms,tris,vTones);

 // Curved tapered oat-straw neck stalk sweeping into the 3-strand plait
 const throat=local(0,0,prof[4][0]*rz);
 const midNeck=[
  throat[0]*.52+spineTarget[0]*.48+eZ[0]*.010,
  throat[1]*.52+spineTarget[1]*.48+eZ[1]*.010,
  throat[2]*.52+spineTarget[2]*.48+eZ[2]*.010
 ];
 emitTwineTube(k,[throat,midNeck,spineTarget],rx*.19,stemMat,4,false);

 // Earthy woody basal root plate seated cleanly on the bottom pole
 const rn=5,rOut=rx*.27,rTop=rx*.18,thick=.0036;
 const topR=[],botR=[],capC=local(0,0,-thick);
 for(let j=0;j<rn;j++){
  const a=phase+j*TAU/rn,co=cos(a),si=sin(a);
  topR.push(local(rOut*co,rOut*si,.0018));
  botR.push(local(rTop*co,rTop*si,-thick*.75));
 }
 for(let j=0;j<rn;j++){
  const h=(j+1)%rn;
  k.face([botR[j],botR[h],topR[h],topR[j]],rootMat);
  k.face([capC,botR[h],botR[j]],rootMat);
 }

 // Trimmed fibrous rootlet whiskers radiating from the basal plate
 for(let wf=0;wf<4;wf++){
  const a=phase+(wf+.3*hash(seed,idx,40+wf))*TAU/4;
  const splay=.18+.24*hash(seed,idx,50+wf);
  const len=.0075+.0048*hash(seed,idx,60+wf);
  const rStart=rx*(.11+.11*hash(seed,idx,70+wf));
  const p0=local(rStart*cos(a),rStart*sin(a),-.0024);
  const p1=local((rStart+len*splay)*cos(a),(rStart+len*splay)*sin(a),-.0024-len);
  whisker(k,p0,p1,.0014,GARLIC_PAL.rootFiber[(wf+idx)%2]);
 }
}

// ============================================================================
// 2. HANGING SOFTNECK GARLIC BRAID (9 bulbs + 3-strand plait + beam hitch)
// ============================================================================
function emitGarlicBraid(a,seed,detail){
 const hangY=.022;
 const topTieZ=-.185; // z_stall = 2.399 (cleanly at lower valance lip)
 const baseZ=-.695;   // z_stall = 1.889 (full cascade visible below valance!)
 const crownTopZ=topTieZ+.054;

 emitBeamHitch(a,hangY,topTieZ,detail);

 const spine=t=>{
  const sz=mix(baseZ,topTieZ,t);
  const sx=.0055*sin(t*PI+seed*1.7)+.0028*sin(t*TAU+seed*2.3);
  const sy=hangY+.0040*cos(t*PI+seed*1.9);
  return [sx,sy,sz];
 };

 if(detail===1){
  // Ultra-light LOD1 silhouette (~48 tris)
  const corePts=[spine(0),spine(.35),spine(.7),spine(1)];
  emitTwineTube(a,corePts,.011,CORD_OAT,4,false);
  for(let i=0;i<5;i++){
   const t=.08+i*.18,sp=spine(t),ang=-PI*.5+(i%2?-.65:.65);
   a.ellipsoid(sp[0]+.026*cos(ang),sp[1]+.026*sin(ang),sp[2],.030,.028,.038,['crumb','#e9ddc6'],5,3);
  }
  return;
 }

 // Central braided core + true 3-strand figure-8 oat-straw plait
 const corePts=[];
 for(let s=0;s<=6;s++)corePts.push(spine(s/6));
 emitTwineTube(a,corePts,.0105,GARLIC_PAL.stems[seed%4],5,false);

 for(let s=0;s<3;s++){
  const pts=[],phOff=s*TAU/3+seed*.85;
  for(let j=0;j<=10;j++){
   const t=j/10,sp=spine(.04+t*.96);
   const swell=.70+.36*sin(t*PI),cinch=t>.88?1-(t-.88)/.12*.42:1;
   const ph=t*4.6*TAU+phOff;
   pts.push([sp[0]+.014*swell*cinch*sin(ph),sp[1]+.0075*swell*cinch*sin(2*ph),sp[2]]);
  }
  emitTwineTube(a,pts,.0050,GARLIC_PAL.stems[(s+seed)%4],3,false);
 }

 // Trimmed splayed dry-stem crown above top twine collar
 const topP=spine(1);
 for(let s=0;s<4;s++){
  const ang=s*TAU/4+seed*.65;
  const lean=.012+.008*hash(seed,s,29);
  const h=crownTopZ-topTieZ-.008*hash(seed,s,31);
  a.rod([topP[0]+.005*cos(ang),topP[1]+.005*sin(ang),topTieZ+.004],
        [topP[0]+lean*cos(ang),topP[1]+lean*sin(ang),topTieZ+h],.0038,GARLIC_PAL.stems[(s+seed)%4],3,.0022);
 }

 // Hemp twine collar lashing, base tie, knot & loose draped cord tails
 twineCollar(a,topP[0],topP[1],topTieZ-.012,2.5,.0075,.0152,.0034,CORD_DARK,7);
 const lowSp=spine(.085);
 twineCollar(a,lowSp[0],lowSp[1],lowSp[2]-.006,1.5,.0065,.0145,.0028,CORD_MAT,6);
 const knot=[topP[0]+.003,topP[1]-.0165,topTieZ-.002];
 a.ellipsoid(knot[0],knot[1],knot[2],.0055,.0050,.0062,CORD_DARK,4,3);
 for(const side of sides){
  const len=side<0?.056:.074,spread=side*(.012+.006*hash(seed,side+2,37));
  emitTwineTube(a,[
   knot,
   [knot[0]+spread*.45,knot[1]-.006,knot[2]-len*.32],
   [knot[0]+spread*.88,knot[1]-.008,knot[2]-len*.68],
   [knot[0]+spread,knot[1]-.005,knot[2]-len]
  ],.0022,side<0?CORD_DARK:CORD_MAT,3,false);
 }

 // Curling papery leaf-sheath fiber wisps
 for(let w=0;w<5;w++){
  const t=w<2?.98:.24+w*.16;
  const sp=spine(t);
  const ang=-PI*.5+(w%2===0?-1:1)*(.46+.36*hash(seed,w,43));
  const rOff=w<2?.013:.016;
  const p0=[sp[0]+rOff*cos(ang),sp[1]+rOff*sin(ang),sp[2]+(w<2?.018:0)];
  const p1=[p0[0]+.014*cos(ang),p0[1]+.014*sin(ang),p0[2]-.012];
  const p2=[p1[0]+.007*cos(ang),p1[1]+.007*sin(ang),p1[2]-.019];
  fiberWisp(a,p0,p1,p2,.0028,.0016,w%2?GARLIC_PAL.huskLight:GARLIC_PAL.huskMauve);
 }

 // 9 compact sculpted multi-clove heirloom garlic bulbs (bottom trio + 6 climbing pairs)
 const count=9,hand=seed%2===0?1:-1;
 for(let i=0;i<count;i++){
  let t,ang,radOff,rx,rz,tilt;
  if(i===0){
   t=.025;ang=-PI*.5+.20*(hash(seed,i,5)-.5);radOff=.018;
   rx=.0330+.0018*hash(seed,i,7);rz=rx*(1.44+.07*hash(seed,i,9));
   tilt=.32+.05*hash(seed,i,11);
  }else if(i<3){
   const side=(i===1?-1:1)*hand;
   t=(i===1?.14:.20)+.012*(hash(seed,i,5)-.5);
   ang=(side<0?-PI*.82:-PI*.18)+.16*(hash(seed,i,13)-.5);
   radOff=.0345;rx=.0315+.0018*hash(seed,i,7);rz=rx*(1.44+.07*hash(seed,i,9));
   tilt=.44+.06*hash(seed,i,11);
  }else{
   const climb=(i-3)/(count-3);
   t=.30+climb*.56+.012*(hash(seed,i,5)-.5);
   const side=(i%2===1?-1:1)*hand;
   const rearBias=(i===4||i===6||i===8)?(side<0?-.28:.28):0;
   ang=(side<0?(-PI*.82-rearBias):(-PI*.18+rearBias))+.18*(hash(seed,i,13)-.5);
   radOff=.0335-.0055*climb;
   rx=(.0308-.0038*climb)+.0014*(hash(seed,i,7)-.5);
   rz=rx*(1.43+.08*hash(seed,i,9));
   tilt=.42+.08*sin(climb*PI)+.04*(hash(seed,i,11)-.5);
  }
  const sp=spine(t),outX=cos(ang),outY=sin(ang);
  const cx=sp[0]+outX*radOff,cy=sp[1]+outY*radOff,cz=sp[2];
  const axisDir=unit3([-outX*sin(tilt),-outY*sin(tilt),cos(tilt)]);
  const basePos=[cx-axisDir[0]*rz*.44,cy-axisDir[1]*rz*.44,cz-axisDir[2]*rz*.44];
  const spNeck=spine(min(.985,t+.155));
  emitGarlicBulb(a,basePos,axisDir,rx,rz,i<3?6:5,seed*31+7,i,spNeck);
 }
}

// ============================================================================
// 3. SCULPTED SUN-DRIED RED CHILI POD ('peel' k=37 waxy skin + olive calyx!)
// ============================================================================
function emitChiliPod(k,stemAttach,outDir,len,rMax,curveAmt,seed,idx){
 // Build a curved gravity-drooping chili pod descending from shoulder to hooked tip.
 const oXY=unit3([outDir[0],outDir[1],0]);
 const lat=[-oXY[1],oXY[0],0];
 const twist=(hash(seed,idx,7)-.5)*.45;
 const bendLat=(hash(seed,idx,9)-.5)*.024;
 const pal=CHILI_PAL.bodies[Math.floor(hash(seed,idx,11)*CHILI_PAL.bodies.length)];
 const ph1=hash(seed,idx,13)*TAU,ph2=hash(seed,idx,17)*TAU;

 // Curved woody pedicel stem from central twine spine to chili calyx shoulder
 const shOffset=.016+.008*hash(seed,idx,19);
 const shoulder=[
  stemAttach[0]+oXY[0]*shOffset,
  stemAttach[1]+oXY[1]*shOffset,
  stemAttach[2]-.018-.006*hash(seed,idx,21)
 ];
 const midStem=[
  mix(stemAttach[0],shoulder[0],.5)+oXY[0]*.004,
  mix(stemAttach[1],shoulder[1],.5)+oXY[1]*.004,
  mix(stemAttach[2],shoulder[2],.35)+.004
 ];
 emitTwineTube(k,[stemAttach,midStem,shoulder],.0024,CHILI_PAL.stem,3,false);

 // Centerline of the curved dried chili pod (s = 0 shoulder -> s = 1 pointed tip)
 const podAxis=s=>{
  // Starts angling outward ~32°, curves smoothly downward under gravity, curls inward slightly at tip
  const outReach=len*(.30*s-.18*s*s+curveAmt*sin(PI*s)*.18);
  const drop=len*(.92*s+.08*s*s);
  const sideSway=bendLat*sin(PI*s)+twist*.014*s*s;
  return [
   shoulder[0]+oXY[0]*outReach+lat[0]*sideSway,
   shoulder[1]+oXY[1]*outReach+lat[1]*sideSway,
   shoulder[2]-drop
  ];
 };

 // Radius profile [s, rFrac]: rounded shoulder -> plump upper body -> graceful tapered tip
 const prof=[
  [.00,.24],[.06,.78],[.16,1.00],[.32,.92],
  [.50,.74],[.68,.51],[.84,.27],[.95,.10]
 ];
 const nR=prof.length,cols=8;
 const rings=[],centers=[],radDirs=[];

 for(let ri=0;ri<nR;ri++){
  const [s,rf]=prof[ri];
  const p=podAxis(s);
  const pPrev=podAxis(max(0,s-.04)),pNext=podAxis(min(1,s+.04));
  const tang=unit3(sub3(pNext,pPrev)); // points shoulder -> tip (mostly -Z)
  const [u,v]=orthoFrame(tang);
  const ring=[],rDir=[];
  const wrinkleEnv=smooth(.06,.24,s)*smooth(.96,.72,s);
  for(let ci=0;ci<cols;ci++){
   const ang=TAU*ci/cols,co=cos(ang),si=sin(ang);
   // Subtle longitudinal sun-dried chili flutes/creases (destroys geometric cone look!)
   const flute=1+wrinkleEnv*(.095*sin(3*ang+ph1)+.048*cos(5*ang-ph2));
   const r=rMax*rf*flute;
   const dir=[u[0]*co+v[0]*si,u[1]*co+v[1]*si,u[2]*co+v[2]*si];
   ring.push([p[0]+dir[0]*r,p[1]+dir[1]*r,p[2]+dir[2]*r]);
   rDir.push(dir);
  }
  rings.push(ring);centers.push(p);radDirs.push(rDir);
 }

 const tipPt=podAxis(1.0);
 const tipTang=unit3(sub3(tipPt,podAxis(.92)));
 const shCenter=podAxis(-.012);
 const shNorm=scale3(unit3(sub3(podAxis(.06),shoulder)),-1);

 // Compute smooth outward normals on the curved pod surface
 const vPts=[shCenter],vNorms=[shNorm];
 const vTones=new Uint8Array((nR*cols+2)*3);
 writeRGB(vTones,0,scaleRGB(pal.lo,.80));

 for(let ri=0;ri<nR;ri++){
  const [s]=prof[ri];
  for(let ci=0;ci<cols;ci++){
   const pPrev=rings[ri][(ci+cols-1)%cols],pNext=rings[ri][(ci+1)%cols];
   const tU=sub3(pNext,pPrev);
   const pLo=ri===0?shCenter:rings[ri-1][ci];
   const pHi=ri===nR-1?tipPt:rings[ri+1][ci];
   const tV=sub3(pHi,pLo);
   // Since tang goes shoulder->tip (downward) and (u,v,tang) is right-handed,
   // cross(tV, tU) points OUTWARD from the chili skin!
   let nrm=unit3(cross3(tV,tU));
   // Sanity align with radial direction
   if(nrm[0]*radDirs[ri][ci][0]+nrm[1]*radDirs[ri][ci][1]+nrm[2]*radDirs[ri][ci][2]<0)nrm=scale3(nrm,-1);
   const vIdx=vPts.length;
   vPts.push(rings[ri][ci]);
   vNorms.push(nrm);

   // Rich dried-chili color gradient: darker maroon in drying valleys & tip, brighter crimson on sun cheeks
   const ang=TAU*ci/cols;
   const crest=.5+.5*sin(3*ang+ph1);
   let col=mixRGB(pal.lo,pal.mid,.35+.65*crest);
   col=mixRGB(col,pal.hi,smooth(.08,.35,s)*smooth(.88,.40,s)*(.42+.58*crest));
   if(s>.75)col=mixRGB(col,pal.lo,smooth(.75,1.0,s)*.65);
   if(s<.10)col=mixRGB(col,pal.lo,.45);
   writeRGB(vTones,vIdx,col);
  }
 }
 const tipIdx=vPts.length;
 vPts.push(tipPt);vNorms.push(tipTang);
 writeRGB(vTones,tipIdx,scaleRGB(pal.lo,.86));

 // Triangulation: check winding so every triangle faces strictly outward!
 const tris=[];
 const pushTri=(ia,ib,ic)=>{
  const pa=vPts[ia],pb=vPts[ib],pc=vPts[ic];
  const fn=cross3(sub3(pb,pa),sub3(pc,pa));
  const na=vNorms[ia],nb=vNorms[ib],nc=vNorms[ic];
  const avg=[na[0]+nb[0]+nc[0],na[1]+nb[1]+nc[1],na[2]+nb[2]+nc[2]];
  if(fn[0]*avg[0]+fn[1]*avg[1]+fn[2]*avg[2]>=0)tris.push(ia,ib,ic);
  else tris.push(ia,ic,ib);
 };
 for(let ci=0;ci<cols;ci++){
  const hci=(ci+1)%cols;
  pushTri(0,1+ci,1+hci);
 }
 for(let ri=0;ri<nR-1;ri++){
  const r0=1+ri*cols,r1=1+(ri+1)*cols;
  for(let ci=0;ci<cols;ci++){
   const hci=(ci+1)%cols;
   pushTri(r0+ci,r1+ci,r1+hci);
   pushTri(r0+ci,r1+hci,r0+hci);
  }
 }
 const lastR=1+(nR-1)*cols;
 for(let ci=0;ci<cols;ci++){
  const hci=(ci+1)%cols;
  pushTri(lastR+ci,tipIdx,lastR+hci);
 }
 k.indexed(vPts,'peel',vNorms,tris,vTones);

 // 5-lobed olive-sage dried calyx cap hugging the chili shoulder
 const calMat=CHILI_PAL.calyx[(idx+seed)%CHILI_PAL.calyx.length];
 const [cu,cv,cz]=orthoFrame(unit3(sub3(podAxis(.14),shoulder)));
 const calTop=add3(shoulder,scale3(cz,-.004));
 const rCap=rMax*.72;
 for(let s=0;s<5;s++){
  const a0=ph1+s*TAU/5,aMid=a0+TAU/10,a1=a0+TAU/5;
  const pt=(a,r,w)=>[
   shoulder[0]+(cu[0]*cos(a)+cv[0]*sin(a))*r+cz[0]*w,
   shoulder[1]+(cu[1]*cos(a)+cv[1]*sin(a))*r+cz[1]*w,
   shoulder[2]+(cu[2]*cos(a)+cv[2]*sin(a))*r+cz[2]*w
  ];
  const pL=pt(a0,rCap*.65,.006),pR=pt(a1,rCap*.65,.006),pTip=pt(aMid,rCap*1.12,.018);
  k.face([calTop,pR,pL],calMat);
  k.face([pL,pR,pTip],calMat);
  k.face([pR,pL,pTip],calMat);
 }
}

// ============================================================================
// 4. HANGING SUN-DRIED RED CHILI PEPPER RISTRA (17 pods + herbs + beam hitch)
// ============================================================================
function emitChiliRistra(a,seed,detail){
 const hangY=.022;
 const topTieZ=-.182;
 const baseZ=-.635; // bottom chilies droop ~11 cm lower -> z_local ~ -0.74 (z_stall ~ 1.84)

 emitBeamHitch(a,hangY,topTieZ,detail);

 const spine=t=>{
  const sz=mix(baseZ,topTieZ,t);
  const sx=.0048*sin(t*PI+seed*2.1)+.0022*cos(t*TAU+seed*1.4);
  const sy=hangY+.0038*sin(t*PI+seed*1.3);
  return [sx,sy,sz];
 };

 if(detail===1){
  // Lightweight LOD1 chili ristra silhouette (~44 tris)
  emitTwineTube(a,[spine(0),spine(.5),spine(1)],.009,CORD_DARK,4,false);
  for(let i=0;i<6;i++){
   const t=.08+i*.16,sp=spine(t),ang=i*2.2+seed;
   const col=i%2?['peel','#b22218']:['peel','#961b14'];
   a.rod([sp[0]+.018*cos(ang),sp[1]+.018*sin(ang),sp[2]],
         [sp[0]+.046*cos(ang),sp[1]+.046*sin(ang),sp[2]-.115],.019,col,5,.004);
  }
  return;
 }

 // Central braided hemp twine core spine
 const corePts=[];
 for(let s=0;s<=6;s++)corePts.push(spine(s/6));
 emitTwineTube(a,corePts,.0082,CORD_DARK,4,false);

 // Top hemp twine binding, reef knot & loose hanging tails
 const topP=spine(1);
 twineCollar(a,topP[0],topP[1],topTieZ-.014,2.5,.0075,.0135,.0034,CORD_MAT,7);
 const knot=[topP[0]+.002,topP[1]-.015,topTieZ-.002];
 a.ellipsoid(knot[0],knot[1],knot[2],.0052,.0048,.0058,CORD_DARK,4,3);
 for(const side of sides){
  const len=side<0?.054:.072,spread=side*(.012+.006*hash(seed,side+5,31));
  emitTwineTube(a,[
   knot,
   [knot[0]+spread*.5,knot[1]-.006,knot[2]-len*.38],
   [knot[0]+spread,knot[1]-.004,knot[2]-len]
  ],.0022,side<0?CORD_DARK:CORD_MAT,3,false);
 }

 // Small dried bay / herb leaf garnish tuft tucked into the top collar (5 graceful curved leaves)
 for(let lf=0;lf<5;lf++){
  const ang=lf*TAU/5+seed*.9+.35;
  const lMat=CHILI_PAL.bayLeaf[(lf+seed)%CHILI_PAL.bayLeaf.length];
  const len=.058+.024*hash(seed,lf,41),w=.014+.004*hash(seed,lf,43);
  const dx=cos(ang),dy=sin(ang),sx=-dy,sy=dx;
  const p0=[topP[0]+dx*.008,topP[1]+dy*.008,topTieZ-.004];
  const p1=[p0[0]+dx*len*.55,p0[1]+dy*len*.55,p0[2]+.026-.012*(lf%2)];
  const p2=[p0[0]+dx*len,p0[1]+dy*len,p0[2]+.012-.024*(lf%2)];
  const l1=[p1[0]-sx*w,p1[1]-sy*w,p1[2]],r1=[p1[0]+sx*w,p1[1]+sy*w,p1[2]];
  a.face([p0,r1,p2,l1],lMat);
  a.face([p0,l1,p2,r1],lMat);
 }

 // 17 sculpted sun-dried chili pods arranged in an organic golden-angle spiral cascade
 const count=17,golden=2.3999632;
 for(let i=0;i<count;i++){
  const frac=i/(count-1);
  const t=.04+frac*.90+.014*(hash(seed,i,3)-.5);
  const sp=spine(clamp(t,0,.97));
  const ang=seed*1.7+i*golden+.18*(hash(seed,i,5)-.5);
  const podLen=(.110+.026*hash(seed,i,23))*(1-.10*frac);
  const rMax=(.0172+.0032*hash(seed,i,27))*(1-.08*frac);
  const curve=.55+.45*hash(seed,i,29);
  emitChiliPod(a,sp,[cos(ang),sin(ang),0],podLen,rMax,curve,seed*37+11,i);
 }
}

// ============================================================================
// PUBLIC ENTRY: replaces quarter-plains.js braid(f, x, y, z, garlic)
// ============================================================================
export function marketBraid(k,x,y,z,garlic,slot=0,idx=0){
 if(!k.detail)return;
 const a=k.frame(x,y,z);
 const seed=slot*17+idx*7+(garlic?101:211);
 if(garlic)emitGarlicBraid(a,seed,k.detail);
 else emitChiliRistra(a,seed,k.detail);
}
