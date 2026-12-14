// Smooth-normal shared-vertex indexed mesh emitters for aged heirloom
// cider-apple trees (Malus domestica).
// Uses existing craft-material.js kinds with continuous per-vertex RGB tones:
//   - 'orchardBark' (71): continuous-tone spiral-fluted smooth bark, roots, twigs & pedicels
//   - 'leaves' (32): waxy adaxial upper ovate leaf blades (葉表)
//   - 'petal'  (39): backlit sunlit outer leaves & pale silvery-sage undersides (葉裏)
//   - 'peel'   (37): smooth LOD-1 hanging fruit accents (LOD 2 uses pressTreeApple)
// Zero extra texture units, zero k.rng() calls, zero discrete quad color blocks.
import {CULTIVARS} from './press-fruit-forms.js';
import {pressTreeApple} from './press-fruit.js';
import {hash,add,sub,mul,dot,cross,vlen,unit,lerp3} from './press-orchard-skeleton.js';

const {PI,sin,cos,sqrt,hypot,min,max,abs,floor,round}=Math;
const TAU=2*PI;

// Clamp and pack float RGB (0..255) into a bucket's continuous per-vertex tone buffer.
const clamp01=v=>v<0?0:v>1?1:v;
const smoothstep=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const mixRGB=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const wrapAng=a=>{let d=(a+PI)%TAU;if(d<0)d+=TAU;return d-PI};

// Aged heirloom apple bark reference tones (sRGB 0..255), harmonized with groves deciduous bark.
const C_CREVICE=[82,71,61];    // smooth spiral bark fissure
const C_BARK_MID=[108,96,84];  // weathered silvery-brown apple bark
const C_BARK_RIDGE=[132,120,106]; // sun-warmed raised bark plate
const C_LICHEN=[104,112,86];   // subtle shaded olive-grey lichen/moss blush
const C_DAMP=[68,58,48];       // damp soil collar near root flare
const C_SCAR=[68,57,48];       // recessed healed pruning callus
const C_TWIG=[98,77,59];       // warm chestnut-brown young fruiting wood & shoots
const C_SPUR=[84,64,47];       // woody fruiting spur & pedicel

// Seasonal late-summer / early-autumn orchard foliage palette (sRGB 0..255),
// aligned with the warm sunlit olive-greens of neighbouring groves trees.
const L_SHADE_BASE=[48,74,31];
const L_SHADE_TIP=[66,95,41];
const L_MID_BASE=[66,95,39];
const L_MID_TIP=[94,124,49];
const L_SUN_BASE=[92,121,48];
const L_SUN_TIP=[132,156,64];
const L_AUTUMN_TIP=[148,142,60]; // sparse sunlit late-summer golden-olive tips
const L_UNDER_BASE=[108,128,82]; // pale silvery-sage backlit abaxial underside
const L_UNDER_TIP=[138,158,104];

// Unified per-kind indexed mesh bucket carrying continuous per-vertex RGB tones.
function createBuckets(){
 const map=new Map();
 function bucket(kind){
  let b=map.get(kind);
  if(!b){b={mat:[kind,'#ffffff'],pts:[],nrms:[],tones:[],tris:[]};map.set(kind,b)}
  return b;
 }
 function pushVert(b,p,n,rgb){
  const idx=b.pts.length;
  b.pts.push(p);
  b.nrms.push(n);
  b.tones.push(
   max(0,min(255,round(rgb[0]))),
   max(0,min(255,round(rgb[1]))),
   max(0,min(255,round(rgb[2])))
  );
  return idx;
 }
 // Add one triangle, enforcing CCW winding consistent with mean authored normal.
 function addTri(b,i0,i1,i2){
  const p0=b.pts[i0],p1=b.pts[i1],p2=b.pts[i2];
  const ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2];
  const vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(nx*nx+ny*ny+nz*nz<1e-18)return;
  const n0=b.nrms[i0],n1=b.nrms[i1],n2=b.nrms[i2];
  const mx=n0[0]+n1[0]+n2[0],my=n0[1]+n1[1]+n2[1],mz=n0[2]+n1[2]+n2[2];
  if(nx*mx+ny*my+nz*mz>=0){b.tris.push(i0,i1,i2)}
  else{b.tris.push(i0,i2,i1)}
 }
 function flush(k){
  for(const b of map.values()){
   if(!b.tris.length)continue;
   if(b.pts.length<65000){
    k.indexed(b.pts,b.mat,b.nrms,new Uint16Array(b.tris),new Uint8Array(b.tones));
   }else{
    const maxTris=54000;
    for(let off=0;off<b.tris.length;off+=maxTris){
     const end=min(b.tris.length,off+maxTris);
     const remap=new Map(),pts=[],nrms=[],tones=[],tris=[];
     for(let i=off;i<end;i++){
      const old=b.tris[i];
      let nw=remap.get(old);
      if(nw===undefined){
       nw=pts.length;remap.set(old,nw);
       pts.push(b.pts[old]);nrms.push(b.nrms[old]);
       tones.push(b.tones[old*3],b.tones[old*3+1],b.tones[old*3+2]);
      }
      tris.push(nw);
     }
     k.indexed(pts,b.mat,nrms,new Uint16Array(tris),new Uint8Array(tones));
    }
   }
  }
 }
 return {bucket,pushVert,addTri,flush};
}

// Parse '#rrggbb' to [r,g,b] floats.
function hexRGB(h){
 const v=parseInt(h.slice(1),16);
 return [(v>>16)&255,(v>>8)&255,v&255];
}

// Subsample a branch polyline at coarser LODs while keeping exact start & end points.
function subsampleBranch(br,stride){
 if(stride<=1||br.pts.length<=3)return br;
 const pts=[],rads=[];
 const last=br.pts.length-1;
 for(let i=0;i<last;i+=stride){pts.push(br.pts[i]);rads.push(br.rads[i])}
 pts.push(br.pts[last]);rads.push(br.rads[last]);
 return {...br,pts,rads};
}

// Continuous smooth bark vertex color along spiral grain (zero discrete quad steps).
function evalBarkColor(pos,nrm,tFrac,ang,fluteVal,scarDip,order,isRoot,seed){
 // Smooth helical bark-plate grain flowing gently along trunk & boughs (well below Nyquist)
 const grain=0.5+0.26*sin(ang*2+tFrac*5.2+seed*1.1)+0.16*cos(ang*3-tFrac*3.8+seed*2.3);
 const ridgeT=clamp01(0.5+0.34*fluteVal+0.18*(grain-0.5));
 let c=ridgeT<0.5
  ?mixRGB(C_CREVICE,C_BARK_MID,ridgeT*2)
  :mixRGB(C_BARK_MID,C_BARK_RIDGE,(ridgeT-0.5)*2);

 // Warm young-wood transition from aged trunk/scaffolds toward outer fruiting twigs
 if(order>=3){
  c=mixRGB(c,C_TWIG,0.72);
 }else if(order===2){
  c=mixRGB(c,C_TWIG,0.34+0.32*tFrac);
 }else if(order===1){
  c=mixRGB(c,C_TWIG,0.18*tFrac);
 }

 // Subtle continuous lichen/moss blush on shaded north/upper-saddle weathered bark
 if(order<=1&&!isRoot){
  const northFace=smoothstep(0.15,0.78,nrm[1]);
  const upperSaddle=order===1?smoothstep(0.35,0.85,nrm[2])*(1-smoothstep(0.45,0.85,tFrac)):0;
  const heightFade=order===0?(1-smoothstep(0.58,0.92,tFrac))*smoothstep(0.14,0.36,tFrac):1;
  const patch=0.5+0.5*sin(ang*2.0+tFrac*3.6+seed*.7)*cos(ang*2.0-tFrac*2.4+seed);
  const mossAmt=clamp01(max(northFace*heightFade*0.36,upperSaddle*0.32)*smoothstep(0.32,0.82,patch));
  c=mixRGB(c,C_LICHEN,mossAmt);
 }

 // Ground-contact dampness near soil line on trunk flare and buttress roots
 const dampH=isRoot?smoothstep(0.45,-0.02,pos[2]):smoothstep(0.52,0.02,pos[2]);
 if(dampH>0.001){
  c=mixRGB(c,C_DAMP,dampH*(isRoot?0.44:0.38));
 }

 // Flush healed pruning scar darkening at callus core
 if(scarDip>0.001){
  c=mixRGB(c,C_SCAR,min(0.42,scarDip*0.42));
 }

 // Gentle cylindrical ambient/sky shading baked softly into vertex tone
 const skyShade=0.86+0.14*clamp01(nrm[2]*0.5+0.5);
 const crotchAO=order===1?lerp(0.86,1.0,smoothstep(0.0,0.28,tFrac)):1.0;
 const gain=skyShade*crotchAO;
 return [c[0]*gain,c[1]*gain,c[2]*gain];
}

// Parallel-transport (Bishop frame) fluted bark loft with 100% shared vertices,
// surface-consistent smooth normals, and continuous spiral-grain vertex color.
function emitBarkLoft(B,br,sides,detail,overrideTone=null){
 const {
  pts,rads,twist=0,fluteAmp=0,fluteFreq=0,seed=0,
  order=0,isRoot=false,rootAzimuths=null,scars=null
 }=br;
 const n=pts.length;
 if(n<2)return;

 // Build twist-free Bishop frames along spine
 let T=unit(sub(pts[1],pts[0]),[0,0,1]);
 const ref=abs(T[2])<.9?[0,0,1]:[1,0,0];
 let U=unit(cross(ref,T),[1,0,0]);
 let V=cross(T,U);
 const frames=[];
 for(let i=0;i<n;i++){
  if(i>0){
   const nextT=i<n-1?unit(sub(pts[i+1],pts[i-1]),T):unit(sub(pts[i],pts[i-1]),T);
   const proj=dot(U,nextT);
   U=unit(sub(U,mul(nextT,proj)),U);
   V=cross(nextT,U);
   T=nextT;
  }
  frames.push({p:pts[i],T,U,V,r:rads[i]});
 }

 // Guarantee flute frequency stays safely below Nyquist (<= sides / 3)
 const useFlute=fluteAmp>0&&detail>=1&&sides>=6&&fluteFreq<=sides/2.6;
 const rings=[],radDirs=[],fluteVals=[],scarDips=[],angs=[];

 for(let i=0;i<n;i++){
  const f=frames[i],tFrac=i/(n-1);
  const spin=twist*tFrac+seed*.7;
  const ring=[],rdir=[],fval=[],sdip=[],angRow=[];
  const basalW=rootAzimuths?smoothstep(0.36,0.04,tFrac):0;

  for(let j=0;j<sides;j++){
   const ang=spin+TAU*j/sides;
   const ca=cos(ang),sa=sin(ang);
   const radDir=[f.U[0]*ca+f.V[0]*sa,f.U[1]*ca+f.V[1]*sa,f.U[2]*ca+f.V[2]*sa];
   let fScale=1,fCos=0,scarDip=0;

   if(useFlute){
    // Smooth helical bark fluting flowing continuously along trunk/bough grain
    const ph1=fluteFreq*(ang-twist*0.65*tFrac)+seed;
    const w=order===0&&!isRoot?(1-0.22*tFrac):0.85;
    fCos=cos(ph1);
    let h2=0;
    if(sides>=14){
     const ph2=(fluteFreq+2)*(ang-twist*0.4*tFrac)+seed*1.7;
     h2=0.22*sin(ph2);
    }
    fScale+=fluteAmp*w*(fCos+h2);
   }

   // Integrated basal root-lobe swells aligned with the 6 buttress roots
   if(basalW>0.001){
    const wAz=Math.atan2(radDir[1],radDir[0]);
    let lobe=0;
    for(let r=0;r<rootAzimuths.length;r++){
     const da=wrapAng(wAz-rootAzimuths[r]);
     lobe=max(lobe,Math.exp(-(da*da)/.20));
    }
    fScale+=0.15*basalW*lobe;
    fCos=max(fCos,0.65*basalW*lobe);
   }

   // Flush healed pruning callus swellings on aged trunk (LOD 2)
   if(scars&&detail===2){
    const wAz=Math.atan2(radDir[1],radDir[0]);
    for(let s=0;s<scars.length;s++){
     const sc=scars[s];
     const dt=(tFrac-sc.t)/sc.wT;
     const da=wrapAng(wAz-sc.ang)/sc.wA;
     const d2=dt*dt+da*da;
     if(d2<4.5){
      const ringSwell=Math.exp(-d2*1.1);
      const centerDip=Math.exp(-d2*3.8);
      fScale+=sc.amp*(ringSwell-0.55*centerDip);
      scarDip=max(scarDip,centerDip);
     }
    }
   }

   ring.push(add(f.p,mul(radDir,f.r*fScale)));
   rdir.push(radDir);
   fval.push(fCos);
   sdip.push(scarDip);
   angRow.push(ang);
  }
  rings.push(ring);
  radDirs.push(rdir);
  fluteVals.push(fval);
  scarDips.push(sdip);
  angs.push(angRow);
 }

 // Compute exact surface-consistent smooth vertex normals from ring tangents
 const nrings=[];
 for(let i=0;i<n;i++){
  const i0=max(0,i-1),i1=min(n-1,i+1);
  const nring=[];
  for(let j=0;j<sides;j++){
   const jm=(j-1+sides)%sides,jp=(j+1)%sides;
   const dAng=sub(rings[i][jp],rings[i][jm]);
   const dT=sub(rings[i1][j],rings[i0][j]);
   let nrm=cross(dAng,dT);
   if(dot(nrm,radDirs[i][j])<0)nrm=mul(nrm,-1);
   nring.push(unit(nrm,radDirs[i][j]));
  }
  nrings.push(nring);
 }

 // Emit into single shared-vertex 'orchardBark' bucket with continuous per-vertex RGB tones
 const b=B.bucket('orchardBark');
 const start=b.pts.length;
 for(let i=0;i<n;i++){
  const tFrac=i/(n-1);
  for(let j=0;j<sides;j++){
   const pos=rings[i][j],nrm=nrings[i][j];
   const rgb=overrideTone
    ?overrideTone(tFrac,nrm)
    :evalBarkColor(pos,nrm,tFrac,angs[i][j],fluteVals[i][j],scarDips[i][j],order,isRoot,seed);
   B.pushVert(b,pos,nrm,rgb);
  }
 }
 for(let i=0;i<n-1;i++){
  const row0=start+i*sides,row1=start+(i+1)*sides;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   B.addTri(b,row0+j,row0+l,row1+l);
   B.addTri(b,row0+j,row1+l,row1+j);
  }
 }

 // Smoothly closed tapered branch tip
 const tipR=rads[n-1];
 if(tipR>.002&&!isRoot){
  const last=frames[n-1];
  const tipPos=add(last.p,mul(last.T,tipR*1.12));
  const tipRGB=overrideTone
   ?overrideTone(1,last.T)
   :evalBarkColor(tipPos,last.T,1,seed,0,0,order,false,seed);
  const tipIdx=B.pushVert(b,tipPos,last.T,tipRGB);
  const lastRow=start+(n-1)*sides;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   B.addTri(b,lastRow+j,lastRow+l,tipIdx);
  }
 }
}

// Compute smooth seasonal leaf base & tip RGB tones based on sunlight exposure & variation.
function leafColors(exposure,seed){
 const h0=hash(seed,7),h1=hash(seed,9);
 const sunT=clamp01((exposure-0.25)/0.65+(h0-0.5)*0.24);
 let base,tip;
 if(sunT<0.5){
  base=mixRGB(L_SHADE_BASE,L_MID_BASE,sunT*2);
  tip=mixRGB(L_SHADE_TIP,L_MID_TIP,sunT*2);
 }else{
  base=mixRGB(L_MID_BASE,L_SUN_BASE,(sunT-0.5)*2);
  tip=mixRGB(L_MID_TIP,L_SUN_TIP,(sunT-0.5)*2);
 }
 // Subtle early-autumn golden-olive blush on ~14% of outermost sun-exposed leaves
 if(exposure>0.68&&h1>0.82){
  tip=mixRGB(tip,L_AUTUMN_TIP,(h1-0.82)/0.18*0.75);
 }
 // Gentle per-leaf brightness drift (+-8%)
 const drift=0.92+0.16*hash(seed,11);
 const kind=exposure>0.62&&h0>0.44?'petal':'leaves';
 return {
  kind,
  base:[base[0]*drift,base[1]*drift,base[2]*drift],
  mid:[lerp(base[0],tip[0],0.52)*drift,lerp(base[1],tip[1],0.52)*drift,lerp(base[2],tip[2],0.52)*drift],
  tip:[tip[0]*drift,tip[1]*drift,tip[2]*drift]
 };
}

// Emit one 6-vertex, 4-triangle rounded-ovate cupped apple leaf (ZERO sharp diamond
// silhouette!), physically anchored at `node` (0.0 mm gap to twig!), with continuous
// base-to-tip vertex color and optional pale silvery-sage backlit abaxial underside.
function emitOvateLeaf(B,node,fwd,up0,len,wid,exposure,seed,withUnder=true){
 const f=unit(fwd,[1,0,0]);
 let right=unit(cross(f,up0),[0,1,0]);
 let up=unit(cross(right,f),[0,0,1]);
 if(up[2]<0&&up0[2]>0){up=mul(up,-1);right=mul(right,-1)}

 const asymL=0.92+0.16*hash(seed,1);
 const asymR=0.92+0.16*hash(seed,2);
 const cup=len*(0.068+0.032*hash(seed,3));
 const droop=len*(0.14+0.11*hash(seed,4));

 const pt=(u,v,w)=>[
  node[0]+f[0]*u*len+right[0]*v*wid+up[0]*w,
  node[1]+f[1]*u*len+right[1]*v*wid+up[1]*w,
  node[2]+f[2]*u*len+right[2]*v*wid+up[2]*w
 ];

 const col=leafColors(exposure,seed);
 const nBase=unit(add(up,mul(f,-0.10)),up);
 const nLeft=unit(add(up,mul(right,0.28)),up);
 const nRight=unit(add(up,mul(right,-0.28)),up);
 const nTip=unit(add(up,mul(f,0.28)),up);

 // ---- 1. ADAXIAL UPPER LAMINA (葉表): 6-vertex rounded-ovate blade (4 tris) ----
 const bt=B.bucket(col.kind);
 const p0=pt(0.00,0.00,0.00);
 const pL1=pt(0.30,-0.46*asymL,cup*0.82-droop*0.08);
 const pR1=pt(0.30, 0.46*asymR,cup*0.82-droop*0.08);
 const pL2=pt(0.68,-0.41*asymL,cup*0.66-droop*0.44);
 const pR2=pt(0.68, 0.41*asymR,cup*0.66-droop*0.44);
 const pT=pt(1.00,0.00,-droop);

 const i0=B.pushVert(bt,p0,nBase,col.base);
 const i1=B.pushVert(bt,pL1,nLeft,col.mid);
 const i2=B.pushVert(bt,pR1,nRight,col.mid);
 const i3=B.pushVert(bt,pL2,nLeft,col.tip);
 const i4=B.pushVert(bt,pR2,nRight,col.tip);
 const i5=B.pushVert(bt,pT,nTip,col.tip);
 B.addTri(bt,i0,i1,i2);
 B.addTri(bt,i1,i3,i2);
 B.addTri(bt,i2,i3,i4);
 B.addTri(bt,i3,i5,i4);

 // ---- 2. ABAXIAL LOWER LAMINA (葉裏): pale velvety silvery-sage backlit underside ----
 // Separated -5.8 mm along -up and inset to 84% span so it never pokes past upper margin.
 if(!withUnder)return;
 const drift=0.92+0.16*hash(seed,13);
 const uColB=[L_UNDER_BASE[0]*drift,L_UNDER_BASE[1]*drift,L_UNDER_BASE[2]*drift];
 const uColT=[L_UNDER_TIP[0]*drift,L_UNDER_TIP[1]*drift,L_UNDER_TIP[2]*drift];
 const off=-.0058;
 const down=mul(up,-1);
 const uBase=pt(0.10,0.00,off);
 const uLeft=pt(0.46,-0.39*asymL,off+cup*0.62-droop*0.18);
 const uRight=pt(0.46, 0.39*asymR,off+cup*0.62-droop*0.18);
 const uTip=pt(0.88,0.00,off-droop*0.80);

 const ndLeft=unit(add(down,mul(right,-0.22)),down);
 const ndRight=unit(add(down,mul(right,0.22)),down);

 const bu=B.bucket('petal');
 const u0=B.pushVert(bu,uBase,down,uColB);
 const u1=B.pushVert(bu,uLeft,ndLeft,uColT);
 const u2=B.pushVert(bu,uRight,ndRight,uColT);
 const u3=B.pushVert(bu,uTip,down,uColT);
 B.addTri(bu,u0,u1,u3);
 B.addTri(bu,u0,u3,u2);
}

// Emit compact cupped ovate spray card (2 tris, single sheet) for LOD 1 & LOD 0 so
// mid/far crown silhouette matches LOD 2 with zero blobs and minimal triangle budget.
function emitLiteOvate(B,node,fwd,up0,len,wid,exposure,seed,isUnder=false){
 const f=unit(fwd,[1,0,0]);
 let right=unit(cross(f,up0),[0,1,0]);
 let up=unit(cross(right,f),[0,0,1]);
 const cup=len*0.09,droop=len*0.10;
 const pt=(u,v,w)=>[
  node[0]+f[0]*u*len+right[0]*v*wid+up[0]*w,
  node[1]+f[1]*u*len+right[1]*v*wid+up[1]*w,
  node[2]+f[2]*u*len+right[2]*v*wid+up[2]*w
 ];
 const col=leafColors(exposure,seed);
 const kind=isUnder?'petal':col.kind;
 const cBase=isUnder?L_UNDER_BASE:col.base;
 const cMid=isUnder?L_UNDER_TIP:col.mid;
 const cTip=isUnder?L_UNDER_TIP:col.tip;
 const nL=unit(add(up,mul(right,0.24)),up);
 const nR=unit(add(up,mul(right,-0.24)),up);
 const b=B.bucket(kind);
 const i0=B.pushVert(b,pt(0.00,0.00,0.00),up,cBase);
 const i1=B.pushVert(b,pt(0.46,-0.54,cup),nL,cMid);
 const i2=B.pushVert(b,pt(0.46, 0.54,cup),nR,cMid);
 const i3=B.pushVert(b,pt(1.00,0.00,-droop),up,cTip);
 B.addTri(b,i0,i3,i1);
 B.addTri(b,i0,i2,i3);
}

// Emit lightweight smooth-normal hanging apple accent at LOD 1 (46-184 m) matching
// LOD 2 pressTreeApple positions & cultivar hues.
function emitLod1Apple(B,center,R,cultIdx){
 const c=CULTIVARS[cultIdx%CULTIVARS.length];
 const skinRGB=hexRGB(c.skin);
 const shadeRGB=[skinRGB[0]*0.78,skinRGB[1]*0.78,skinRGB[2]*0.78];
 const b=B.bucket('peel');
 const sides=6,rings=3;
 const topIdx=B.pushVert(b,[center[0],center[1],center[2]+R*.78],[0,0,1],skinRGB);
 const botIdx=B.pushVert(b,[center[0],center[1],center[2]-R*.82],[0,0,-1],shadeRGB);
 const ringStart=[];
 for(let r=1;r<rings;r++){
  const phi=(.5-r/rings)*PI;
  const cp=cos(phi),sp=sin(phi);
  const rgb=mixRGB(shadeRGB,skinRGB,0.5+0.5*sp);
  ringStart.push(b.pts.length);
  for(let j=0;j<sides;j++){
   const a=TAU*j/sides,ca=cos(a),sa=sin(a);
   B.pushVert(b,
    [center[0]+R*cp*ca,center[1]+R*cp*sa,center[2]+R*.88*sp],
    unit([cp*ca,cp*sa,sp/.88],[0,0,1]),
    rgb
   );
  }
 }
 for(let j=0;j<sides;j++){
  const l=(j+1)%sides;
  B.addTri(b,topIdx,ringStart[0]+j,ringStart[0]+l);
 }
 for(let j=0;j<sides;j++){
  const l=(j+1)%sides;
  const a0=ringStart[0]+j,a1=ringStart[0]+l,b0=ringStart[1]+j,b1=ringStart[1]+l;
  B.addTri(b,a0,b0,b1);
  B.addTri(b,a0,b1,a1);
 }
 for(let j=0;j<sides;j++){
  const l=(j+1)%sides;
  B.addTri(b,botIdx,ringStart[1]+l,ringStart[1]+j);
 }
}

// Phototropic upward normal biased toward outer crown dome so leafy sprays read
// with cohesive volumetric shading and show 葉裏 cleanly when viewed from below.
function leafUpDir(pos,crotchZ,crownMaxR,crownMaxZ,seed){
 const ox=pos[0]/max(.5,crownMaxR),oy=pos[1]/max(.5,crownMaxR);
 const oz=max(-.20,(pos[2]-crotchZ-.3)/max(1,crownMaxZ-crotchZ));
 const jx=(hash(seed,31)-.5)*.30,jy=(hash(seed,32)-.5)*.30,jz=.20*hash(seed,33);
 return unit([ox*.46+jx,oy*.46+jy,.82+oz*.32+jz],[0,0,1]);
}

// Emit cohesive flowing rounded-ovate foliage sprays along every shoot & fruiting spur.
function emitFoliage(B,skel,detail){
 const {shoots,fruitClusters,size,metrics}=skel;
 const {crotchZ,crownMaxR,crownMaxZ}=metrics;
 const sizeScale=min(1.08,max(.88,size*.84));

 if(detail===2){
  // ---- LOD 2: ~3,100 rounded-ovate apple leaves flowing along arching sprays ----
  for(let i=0;i<shoots.length;i++){
   const sh=shoots[i];
   const [p0,pMid,pTip]=sh.pts;
   const shootDir=sh.dir;
   const tipDir=sh.tipDir||shootDir;
   const ref=abs(shootDir[2])<.9?[0,0,1]:[1,0,0];
   const sU=unit(cross(ref,shootDir),[1,0,0]);
   const sV=cross(shootDir,sU);
   const hFrac=max(0,min(1,(pTip[2]-crotchZ)/max(1,crownMaxZ-crotchZ)));
   // Natural botanical orchard-apple scale (15.0..19.2 cm rounded-ovate blades, ~35% smaller than old 28.5 cm diamonds)
   const baseLen=(.152+.040*hash(sh.seed,1)+.022*hFrac)*sizeScale;
   const baseWid=baseLen*(.70+.08*hash(sh.seed,2));

   // 5 flowing alternate lateral leaves sweeping forward-and-outward along the shoot spine
   for(let j=0;j<5;j++){
    const s=sh.seed+j*19.3;
    const t=.14+.18*j;
    const node=t<.5?lerp3(p0,pMid,t*2):lerp3(pMid,pTip,(t-.5)*2);
    // Alternate left/right phyllotaxis flowing along shoot rather than chaotic radial spikes
    const sideSign=(j&1)?1:-1;
    const rollAng=(hash(s,3)-.5)*.65;
    const lat=unit(add(mul(sU,sideSign*cos(rollAng)),mul(sV,sin(rollAng))),sU);
    // Cohesive forward sweep (0.64 along shootDir + 0.72 lateral + gentle arch)
    const lowFloor=node[2]<crotchZ+.85?.08:-.06*t;
    const pitch=(hash(s,5)-.46)*.28+lowFloor;
    const fwd=unit(add(add(mul(shootDir,.64),mul(lat,.72)),[0,0,pitch]),shootDir);
    const up=leafUpDir(node,crotchZ,crownMaxR,crownMaxZ,s);
    const lScale=.86+.24*hash(s,6);
    const needUnder=node[2]<crotchZ+2.25&&(j%2===0);
    emitOvateLeaf(B,node,fwd,up,baseLen*lScale,baseWid*lScale,sh.exposure,s,needUnder);
   }

   // 5 cohesive terminal rosette leaves fanning gracefully from the arching shoot tip
   const rosCount=5;
   const tipAz=Math.atan2(tipDir[1],tipDir[0]);
   for(let j=0;j<rosCount;j++){
    const s=sh.seed+100+j*23.7;
    const node=j===0?pTip:lerp3(pMid,pTip,.76+.06*j);
    // Fan predominantly forward along shoot flow (+-125 deg fan) instead of poking backward
    const spread=(j/(rosCount-1)-.5)*3.4+(hash(s,1)-.5)*.34;
    const az=tipAz+spread;
    const lowLift=node[2]<crotchZ+.85?.12:0;
    const elev=tipDir[2]*.55-.10+lowLift+.42*hash(s,2);
    const fwd=unit([cos(az),sin(az),elev],[cos(az),sin(az),0]);
    const up=leafUpDir(node,crotchZ,crownMaxR,crownMaxZ,s);
    const lScale=.88+.26*hash(s,3);
    const needUnder=node[2]<crotchZ+2.45&&(j<2);
    emitOvateLeaf(B,node,fwd,up,baseLen*lScale,baseWid*lScale,min(1,sh.exposure+.10),s,needUnder);
   }
  }

  // Spur rosette collar: 4 crisp rounded-ovate apple leaves framing each woody fruiting spur
  for(let i=0;i<fruitClusters.length;i++){
   const fc=fruitClusters[i];
   const spurTip=fc.spurPts[1];
   for(let j=0;j<4;j++){
    const s=fc.seed*11+j*29.3+500;
    const az=fc.spurAz+j*(TAU/4)+(hash(s,1)-.5)*.40;
    const fwd=unit([cos(az),sin(az),-.06+.34*hash(s,2)],[cos(az),sin(az),0]);
    const up=leafUpDir(spurTip,crotchZ,crownMaxR,crownMaxZ,s);
    const len=.112+.026*hash(s,3);
    emitOvateLeaf(B,spurTip,fwd,up,len,len*.66,.55,s,true);
   }
  }
  return;
 }

 if(detail===1){
  // ---- LOD 1 (46-184 m): airy 3-blade flowing ovate sprigs on all shoots ----
  for(let i=0;i<shoots.length;i++){
   const sh=shoots[i];
   const pTip=sh.pts[2];
   const tipDir=sh.tipDir||sh.dir;
   const tipAz=Math.atan2(tipDir[1],tipDir[0]);
   const len=(.34+.09*hash(sh.seed,1))*sizeScale;
   const wid=len*.72;
   for(let j=0;j<3;j++){
    const s=sh.seed+j*31.1;
    const node=j===0?sh.pts[1]:pTip;
    const az=tipAz+(j-1)*1.45+(hash(s,2)-.5)*.45;
    const elev=tipDir[2]*.45-.14+.46*hash(s,3);
    const fwd=unit([cos(az),sin(az),elev],[cos(az),sin(az),0]);
    const up=leafUpDir(node,crotchZ,crownMaxR,crownMaxZ,s);
    const isUnder=j===2&&node[2]<crotchZ+1.6&&hash(s,7)>.52;
    emitLiteOvate(B,node,fwd,up,len,wid,sh.exposure,s,isUnder);
   }
  }
  return;
 }

 // ---- LOD 0 (184 m+): airy 2-blade flowing ovate crown fans on key outer shoots ----
 for(let i=0;i<shoots.length;i++){
  const sh=shoots[i];
  if(!sh.isMidKey)continue;
  const node=sh.pts[2];
  const tipDir=sh.tipDir||sh.dir;
  const tipAz=Math.atan2(tipDir[1],tipDir[0]);
  const len=(.45+.11*hash(sh.seed,1))*sizeScale;
  const wid=len*.74;
  for(let j=0;j<2;j++){
   const s=sh.seed+j*43.7;
   const az=tipAz+(j===0?-.85:.85)+(hash(s,2)-.5)*.55;
   const elev=-.08+.44*hash(s,3);
   const fwd=unit([cos(az),sin(az),elev],[cos(az),sin(az),0]);
   const up=leafUpDir(node,crotchZ,crownMaxR,crownMaxZ,s);
   emitLiteOvate(B,node,fwd,up,len,wid,sh.exposure,s,false);
  }
 }
}

// Emit full tree mesh into craft kit `k` for the active detail level (0, 1, 2).
export function emitOrchardMesh(k,skel){
 const d=k.detail;
 const B=createBuckets();

 // 1. Trunk (Order 0): 16-sided smooth fluted loft (well below Nyquist, integrated root lobes & scars)
 emitBarkLoft(B,d===0?subsampleBranch(skel.trunk,2):skel.trunk,d===2?16:d===1?10:6,d);

 // 2. Buttress roots (10-sided smooth organic collar flares gripping terrain slope)
 for(let i=0;i<skel.roots.length;i++){
  if(d===0&&(i&1))continue;
  emitBarkLoft(B,d===0?subsampleBranch(skel.roots[i],2):skel.roots[i],d===2?10:d===1?6:4,d);
 }

 // 3. Primary scaffold boughs (Order 1: 12-sided smooth continuous-tone loft)
 for(const br of skel.primaries){
  emitBarkLoft(B,d<2?subsampleBranch(br,2):br,d===2?12:d===1?7:5,d);
 }

 // 4. Secondary limbs (Order 2: 8-sided smooth loft)
 for(const br of skel.secondaries){
  emitBarkLoft(B,d===0?subsampleBranch(br,3):d===1?subsampleBranch(br,2):br,d===2?8:d===1?5:4,d);
 }

 // 5. Tertiary lateral branches (Order 3: LOD 2 & LOD 1)
 if(d>=1){
  const tSides=d===2?5:4;
  for(const br of skel.tertiaries){
   const useBr=d===2?br:subsampleBranch(br,2);
   emitBarkLoft(B,useBr,tSides,d);
  }
 }

 // 6. Fine leaf-bearing terminal shoots (Order 4: LOD 2 only, compact single-span taper)
 if(d===2){
  for(const sh of skel.shoots){
   emitBarkLoft(B,{
    order:3,pts:[sh.pts[0],sh.pts[2]],rads:[sh.rads[0],sh.rads[2]],
    twist:0,fluteAmp:0,fluteFreq:0,seed:sh.seed
   },3,d);
  }
 }

 // 7. Woody fruiting spurs & tangent-continuous 5-point Hermite hanging pedicels (果柄)
 if(d===2){
  const pedTone=(tFrac,nrm)=>{
   const c=mixRGB(C_SPUR,[72,54,38],tFrac);
   const g=0.86+0.14*clamp01(nrm[2]*0.5+0.5);
   return [c[0]*g,c[1]*g,c[2]*g];
  };
  for(const fc of skel.fruitClusters){
   emitBarkLoft(B,{
    order:3,pts:fc.spurPts,rads:fc.spurRads,
    twist:0,fluteAmp:0,fluteFreq:0,seed:fc.seed
   },5,d,pedTone);
   for(const a of fc.apples){
    emitBarkLoft(B,{
     order:3,pts:a.pedPts,rads:a.pedRads,
     twist:0,fluteAmp:0,fluteFreq:0,seed:a.aSeed
    },5,d,pedTone);
   }
  }
 }

 // 8. Foliage (LOD 2: rounded-ovate flowing sprays; LOD 1/0: matching ovate sprigs/fans)
 emitFoliage(B,skel,d);

 // 9. LOD 1 subtle hanging red/gold apple accents matching LOD 2 hero positions
 if(d===1){
  for(let i=0;i<skel.apples.length;i++){
   if(i%3===2)continue;
   const a=skel.apples[i];
   emitLod1Apple(B,a.center,a.R*1.06,a.cult);
  }
 }

 // Flush all continuous-tone smooth-normal indexed buckets
 B.flush(k);

 // 10. LOD 2 hanging orchard apples via existing pressTreeApple() (tangent-matched to pedicels)
 if(d===2){
  for(const a of skel.apples){
   pressTreeApple(k,a.center[0],a.center[1],a.center[2],a.rLegacy,a.aSeed);
  }
 }
}
