// Individual cured softneck garlic bulb with sculpted multi-clove lobes,
// authored smooth/creased normals, curved neck stalk, basal root plate,
// and close-range fibrous whiskers and papery tunic ribs.
const {sin,cos,PI,hypot,abs,max}=Math;
const tau=PI*2;

// Deterministic stateless hash in [0, 1). Avoids consuming kit.rng so
// neighbouring stall components stay bit-identical.
export function hash(a,b,c=0){
 let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};

// Heirloom cured garlic palette (matte papery linen, dried oat/straw stems,
// dusty rose-mauve anthocyanin blush, corky basal plates, trimmed rootlets).
export const palette={
 skins:[
  ['linen','#efe5d1'],
  ['linen','#e8d9be'],
  ['linen','#e7d7cc'],
  ['linen','#f1ead9'],
  ['linen','#e1d2c9']
 ],
 blushes:[
  ['linen','#d4bec0'],
  ['linen','#c8b0b7'],
  ['linen','#d8c4ae'],
  ['linen','#ccb6bb'],
  ['linen','#d5c0b2']
 ],
 creases:[
  ['linen','#c5b196'],
  ['linen','#b8a1a4'],
  ['linen','#c1ab92'],
  ['linen','#b49ea5'],
  ['linen','#c6b4a0']
 ],
 stems:[
  ['linen','#cbb894'],
  ['linen','#bea67e'],
  ['linen','#b09972'],
  ['linen','#b7ae88']
 ],
 rootPlate:[
  ['wood','#7d5f41'],
  ['cedar','#8c6948']
 ],
 rootFiber:[
  ['linen','#b7a07f'],
  ['linen','#a38c6c']
 ],
 huskLight:['linen','#e4d6bc'],
 huskMauve:['linen','#c3aab1']
};

// Local right-handed orthonormal frame with eZ along axisDir (basal -> neck).
function bulbFrame(axisDir){
 const eZ=unit(axisDir);
 const ref=abs(eZ[2])<.92?[0,0,1]:[1,0,0];
 const eX=unit(cross(ref,eZ));
 const eY=cross(eZ,eX);
 return [eX,eY,eZ];
}

// Smooth tapered tube connecting the bulb's conical neck throat into the braid.
function neckStalk(k,p0,p1,p2,r0,r1,r2,mat,n=5){
 const pts=[p0,p1,p2],rad=[r0,r1,r2];
 const rings=[],norms=[];
 let u=null;
 for(let i=0;i<3;i++){
  const prev=pts[max(0,i-1)],next=pts[i<2?i+1:2];
  const t=unit(sub(next,prev));
  if(!u)u=abs(t[2])<.88?[0,0,1]:[1,0,0];
  const v=unit(cross(t,u));u=cross(v,t);
  const ring=[],nr=[];
  for(let j=0;j<n;j++){
   const a=j*tau/n,co=cos(a),si=sin(a);
   const dir=[co*u[0]+si*v[0],co*u[1]+si*v[1],co*u[2]+si*v[2]];
   ring.push([pts[i][0]+dir[0]*rad[i],pts[i][1]+dir[1]*rad[i],pts[i][2]+dir[2]*rad[i]]);
   nr.push(dir);
  }
  rings.push(ring);norms.push(nr);
 }
 for(let i=0;i<2;i++){
  for(let j=0;j<n;j++){
   const h=(j+1)%n;
   const q=[rings[i][j],rings[i][h],rings[i+1][h],rings[i+1][j]];
   const qn=[norms[i][j],norms[i][h],norms[i+1][h],norms[i+1][j]];
   k.face(q,mat,qn);
  }
 }
}

// Tapered 3-sided organic filament (trimmed rootlet whisker).
function whisker(k,a,b,rBase,mat){
 const d=sub(b,a),len=hypot(d[0],d[1],d[2]);
 if(len<1e-4)return;
 const t=scale(d,1/len);
 const ref=abs(t[2])<.88?[0,0,1]:[1,0,0];
 const u=unit(cross(ref,t)),v=cross(t,u);
 const lo=[];
 for(let j=0;j<3;j++){
  const ang=j*tau/3,co=cos(ang),si=sin(ang);
  const off=[u[0]*co+v[0]*si,u[1]*co+v[1]*si,u[2]*co+v[2]*si];
  lo.push(add(a,scale(off,rBase)));
 }
 for(let j=0;j<3;j++)k.face([lo[j],lo[(j+1)%3],b],mat);
}

export function garlicBulb(k,l,basePos,axisDir,rx,rz,cloves,seed,idx,spineTarget){
 const [eX,eY,eZ]=bulbFrame(axisDir);
 const local=(u,v,w)=>[
  basePos[0]+eX[0]*u+eY[0]*v+eZ[0]*w,
  basePos[1]+eX[1]*u+eY[1]*v+eZ[1]*w,
  basePos[2]+eX[2]*u+eY[2]*v+eZ[2]*w
 ];
 const tone=Math.floor(hash(seed,idx,11)*palette.skins.length);
 const skinMat=palette.skins[tone];
 const blushMat=palette.blushes[(tone+Math.floor(hash(seed,idx,13)*2))%palette.blushes.length];
 const creaseMat=palette.creases[tone];
 const stemMat=palette.stems[(idx+seed)%palette.stems.length];
 const rootMat=palette.rootPlate[(idx+seed)%2];

 // Slight natural oval eccentricity and angular phase per bulb.
 const phase=hash(seed,idx,17)*tau;
 const ovalX=1+.045*(hash(seed,idx,19)-.5);
 const ovalY=1-.045*(hash(seed,idx,19)-.5);

 // Vertical profile: [heightFrac, radiusFrac, cloveLobeDepth].
 // Squat rounded garlic body tapering smoothly into a conical neck throat.
 const profile=[
  [0.002,0.000,0.00],
  [0.145,0.785,0.68],
  [0.430,1.000,1.00],
  [0.755,0.715,0.78],
  [1.045,0.245,0.22]
 ];
 const N=cloves*3;
 const cloveScale=[];
 for(let c=0;c<cloves;c++)cloveScale.push(.94+.12*hash(seed,idx*13+c,23));

 function ringPoint(ri,j){
  const [zf,rf,amp]=profile[ri];
  if(ri===0)return local(0,0,zf*rz);
  const c=Math.floor(j/3),subIdx=j%3;
  const arc=tau/cloves;
  const subFrac=subIdx===0?0:subIdx===1?.31:.69;
  const ang=phase+(c+subFrac)*arc;
  // Valley (subIdx===0) dips cleanly inward; cheeks swell smoothly outward.
  const lobe=subIdx===0?(1-.128*amp):(1+.058*amp)*cloveScale[c];
  const r=rx*rf*lobe;
  const zWobble=(subIdx===0?-.018:.009)*amp*rz;
  return local(r*ovalX*cos(ang),r*ovalY*sin(ang),zf*rz+zWobble);
 }

 if(l===0){
  // Precompute ring vertices and smooth outward surface normals.
  const pole=ringPoint(0,0);
  const poleN=scale(eZ,-1);
  const rings=[null],norms=[null];
  for(let ri=1;ri<profile.length;ri++){
   const pts=[];
   for(let j=0;j<N;j++)pts.push(ringPoint(ri,j));
   rings.push(pts);
  }
  for(let ri=1;ri<profile.length;ri++){
   const nr=[];
   for(let j=0;j<N;j++){
    const pPrev=rings[ri][(j+N-1)%N],pNext=rings[ri][(j+1)%N];
    const tU=sub(pNext,pPrev);
    const pLo=ri===1?pole:rings[ri-1][j];
    const pHi=ri===profile.length-1?rings[ri][j]:rings[ri+1][j];
    const tV=ri===profile.length-1?sub(rings[ri][j],rings[ri-1][j]):sub(pHi,pLo);
    nr.push(unit(cross(tU,tV)));
   }
   norms.push(nr);
  }

  // Bottom basal fan (ring 0 -> ring 1).
  for(let j=0;j<N;j++){
   const h=(j+1)%N,isCrease=j%3===0||h%3===0;
   const m=isCrease?creaseMat:skinMat;
   k.face([pole,rings[1][h],rings[1][j]],m,[poleN,norms[1][h],norms[1][j]]);
  }

  // Main multi-clove body bands (rings 1..4) with subtle crease sharpening.
  for(let ri=1;ri<profile.length-1;ri++){
   for(let j=0;j<N;j++){
    const h=(j+1)%N,c=Math.floor(j/3),subIdx=j%3;
    const p0=rings[ri][j],p1=rings[ri][h],p2=rings[ri+1][h],p3=rings[ri+1][j];
    const fn=unit(cross(sub(p1,p0),sub(p3,p0)));
    // Keep clove crowns silky smooth; crisp the valley seam slightly while
    // maintaining high dot(fn, n) > 0.85 for full smooth-normal blending.
    const blend=(vn,atValley)=>atValley?unit(add(scale(vn,.68),scale(fn,.32))):vn;
    const n0=blend(norms[ri][j],subIdx===0);
    const n1=blend(norms[ri][h],h%3===0);
    const n2=blend(norms[ri+1][h],h%3===0);
    const n3=blend(norms[ri+1][j],subIdx===0);
    let m=skinMat;
    if(ri===3){
     // Neck shoulder transitions into dry blush/straw papery tunic.
     m=subIdx===0?creaseMat:(c+idx)%2===0?blushMat:stemMat;
    }else if(subIdx===0||subIdx===2){
     // Clove valley flanks pick up deeper parchment/mauve shadow streaks.
     const pick=hash(seed,idx*19+c,ri*7+subIdx);
     m=pick<.52?creaseMat:pick<.84?blushMat:skinMat;
    }else if(hash(seed,idx*23+c,31)<.32){
     m=blushMat;
    }
    k.face([p0,p1,p2,p3],m,[n0,n1,n2,n3]);
   }
  }

  // Curved tapered neck stalk sweeping organically from neck throat into the plait.
  const throat=local(0,0,profile[4][0]*rz);
  const midNeck=[
   throat[0]*.52+spineTarget[0]*.48+eZ[0]*.009,
   throat[1]*.52+spineTarget[1]*.48+eZ[1]*.009,
   throat[2]*.52+spineTarget[2]*.48+eZ[2]*.009
  ];
  neckStalk(k,throat,midNeck,spineTarget,rx*.24,rx*.19,rx*.16,stemMat,5);
 }else if(l===1){
  // Compact earthy woody basal root plate seated cleanly on the bottom pole.
  const n=5,rOuter=rx*.27,rTop=rx*.18,thick=.0034;
  const topRing=[],botRing=[],capCenter=local(0,0,-thick);
  for(let j=0;j<n;j++){
   const a=phase+j*tau/n,co=cos(a),si=sin(a);
   topRing.push(local(rOuter*co,rOuter*si,.0016));
   botRing.push(local(rTop*co,rTop*si,-thick*.75));
  }
  for(let j=0;j<n;j++){
   const h=(j+1)%n;
   k.face([botRing[j],botRing[h],topRing[h],topRing[j]],rootMat);
   k.face([capCenter,botRing[h],botRing[j]],rootMat);
  }
 }else{
  // Close-range botanical craft: trimmed rootlet whiskers and papery valley ribs.
  const rFibCount=4;
  for(let f=0;f<rFibCount;f++){
   const a=phase+(f+.3*hash(seed,idx,40+f))*tau/rFibCount;
   const splay=.18+.22*hash(seed,idx,50+f);
   const len=.0065+.0042*hash(seed,idx,60+f);
   const rStart=rx*(.11+.11*hash(seed,idx,70+f));
   const p0=local(rStart*cos(a),rStart*sin(a),-.0022);
   const p1=local((rStart+len*splay)*cos(a),(rStart+len*splay)*sin(a),-.0022-len);
   whisker(k,p0,p1,.00135,palette.rootFiber[(f+idx)%2]);
  }

  // Translucent papery husk ribs hugging outward clove creases (zero z-fight).
  for(let c=0;c<cloves;c++){
   if((c+idx)%2!==0)continue;
   const j=c*3;
   const p1=ringPoint(1,j),p2=ringPoint(2,j),p3=ringPoint(3,j),p4=ringPoint(4,j);
   // Offset strictly outward by 1.3 mm along the local radial direction.
   const arc=tau/cloves,ang=phase+c*arc;
   const radDir=add(scale(eX,cos(ang)),scale(eY,sin(ang)));
   const tanDir=add(scale(eX,-sin(ang)),scale(eY,cos(ang)));
   const stripPts=[p1,p2,p3,p4].map((pt,qi)=>{
    const off=.0013+(qi===1?.0004:0);
    return add(pt,scale(radDir,off));
   });
   const hw=[.0014,.0019,.0016,.0011];
   const hMat=(c+seed)%3===0?palette.huskMauve:palette.huskLight;
   for(let qi=0;qi<3;qi++){
    const aL=add(stripPts[qi],scale(tanDir,-hw[qi]));
    const aR=add(stripPts[qi],scale(tanDir,hw[qi]));
    const bR=add(stripPts[qi+1],scale(tanDir,hw[qi+1]));
    const bL=add(stripPts[qi+1],scale(tanDir,-hw[qi+1]));
    k.face([aL,aR,bR,bL],hMat,[radDir,radDir,radDir,radDir]);
   }
  }
 }
}
