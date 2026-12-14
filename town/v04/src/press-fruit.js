// Orchard apples and hollow-mouthed harvest baskets for the cider press yard
// (quarter-north.js). Uses craft.js indexed smooth patches with authored
// octahedral normals so craft-material.js 'peel' (37), 'crumb' (38), 'petal'
// (39) and 'packing' (40) render smooth blush, bloom rim, lenticels and weave
// across all three LODs with zero extra texture units and zero k.rng() calls.
import {
 CULTIVARS,MIXES,STALK_SPEC,EYE_RADIUS,LEAF_SPEC,mould,frame
} from './press-fruit-forms.js';
import {HEAPS} from './press-fruit-heaps.js';
const {sin,cos,PI,hypot,abs,max}=Math,tau=2*PI;

// Mesh fineness [around, bands] per visual tier:
//   0: mid-LOD crown apple (46-184m), 1: nestled inner apple,
//   2: mill/crate hero apple (1.91 mm chord), 3: stand hero apple (1.40 mm chord),
//   4: hanging canopy tree apple (3-5m overhead)
export const FINENESS=[[6,4],[8,6],[12,7],[14,8],[8,5]];

const SKIN_MATS=CULTIVARS.map(c=>({
 skin:['peel',c.skin],
 hollow:['crumb',c.hollow],
 calyx:['crumb',c.calyx],
 stalk:['crumb',c.stalk]
}));
const DRIED_EYE=['crumb','#3a2718'];
const LEAF_TOP=['petal','#567a2e'];
const LEAF_SHADE=['petal','#3d5b25'];

// Seasoned basketry palettes matching quarter-north.js wood/cedar/flax tones.
const BASKET_WALL=['cedar','#9b6b45'];
const BASKET_FLAX=['wood','#c4a87d'];
const BASKET_CEDAR=['cedar','#8d5f3c'];
const BASKET_RIB=['oak','#7a5134'];
const BASKET_RIM=['wood','#9d7149'];
const BASKET_RIM_TOP=['wood','#b4885a'];
const BASKET_RIM_IN=['oak','#7a5031'];
const BASKET_CAVITY=['walnut','#4a3120'];
const BASKET_BED=['packing','#7a5934'];

// Deterministic hash in [0, 1) without touching k.rng().
function hash(a,b=0){
 let h=Math.imul(Math.round(a*1000)|0,374761393)^Math.imul(Math.round(b*1000)|0,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

// Midrib and raised margins of a curved orchard leaf blade.
function bladePoints(base,bearing,length,width){
 const c=cos(bearing),s=sin(bearing),rib=[],left=[],right=[];
 for(const [t,w] of [[0,0],[.34,.5],[.70,.4],[1,0]]){
  const h=length*(.64*t-.78*t*t);
  const x=base[0]+c*length*t,y=base[1]+s*length*t,z=base[2]+h,e=w*width,lift=.28*e;
  rib.push([x,y,z]);
  left.push([x-s*e,y+c*e,z+lift]);
  right.push([x+s*e,y-c*e,z+lift]);
 }
 return {rib,left,right};
}

// Emit a closed triangle fan around p[0] with authored normals.
function emitFan(k,pts,nrms,mat,flip=false){
 const n=pts.length-1;
 const tris=new Uint16Array(n*3);
 for(let j=0;j<n;j++){
  const a=1+j,b=1+((j+1)%n);
  if(flip){tris[j*3]=0;tris[j*3+1]=b;tris[j*3+2]=a}
  else{tris[j*3]=0;tris[j*3+1]=a;tris[j*3+2]=b}
 }
 k.indexed(pts,mat,nrms,tris);
}

// Emit one sculpted apple at (x,y,z) with radius R, rotation M, cultivar index,
// fineness tier, anatomical flags (2=stem, 4=leaf, 8=calyx) and leaf bearing.
function emitApple(k,x,y,z,R,M,cultIdx,tier,flags,leafBearing){
 const [around,bands]=FINENESS[tier];
 const form=mould(around,bands);
 const {point,normal,inner,low,high,basinR,basinZ}=form;
 const mat=SKIN_MATS[cultIdx%SKIN_MATS.length];
 const at=(a,b,c)=>[
  x+R*(a*M[0]+b*M[3]+c*M[6]),
  y+R*(a*M[1]+b*M[4]+c*M[7]),
  z+R*(a*M[2]+b*M[5]+c*M[8])
 ];
 const to=(a,b,c)=>[
  a*M[0]+b*M[3]+c*M[6],
  a*M[1]+b*M[4]+c*M[7],
  a*M[2]+b*M[5]+c*M[8]
 ];

 const P=[],N=[];
 for(let o=0;o<point.length;o+=3){
  P.push(at(point[o],point[o+1],point[o+2]));
  N.push(to(normal[o],normal[o+1],normal[o+2]));
 }
 const axis=[M[6],M[7],M[8]],down=[-M[6],-M[7],-M[8]];
 const showCalyx=Boolean(flags&8)&&tier>=1;

 if(showCalyx){
  // Open body shell so the recessed calyx basin receives its own shaded tone.
  k.indexed(P,mat.skin,N,form.openFaces);
  const bp=[at(0,0,low)],bn=[down];
  for(let j=0;j<around;j++){bp.push(P[j]);bn.push(N[j])}
  emitFan(k,bp,bn,mat.calyx,true);
  // 5-pointed dried brown calyx star nestled inside the blossom depression.
  const er=EYE_RADIUS,fall=(basinZ-low)/max1(basinR);
  const ep=[at(0,0,low-.014)],en=[down];
  for(let j=0;j<10;j++){
   const t=tau*j/10,d=j%2?.44*er:er;
   ep.push(at(d*cos(t),d*sin(t),low+fall*d-.012));
   en.push(down);
  }
  emitFan(k,ep,en,DRIED_EYE,true);
 }else{
  // Closed body shell including the bottom pole.
  P.push(at(0,0,low));N.push(down);
  k.indexed(P,mat.skin,N,form.closedFaces);
 }

 // Recessed russet stem cavity (top funnel from shoulder rim down to stem pit).
 const last=(inner-1)*around;
 const hp=[at(0,0,high)],hn=[axis];
 for(let j=0;j<around;j++){hp.push(P[last+j]);hn.push(N[last+j])}
 emitFan(k,hp,hn,tier===0?mat.skin:mat.hollow,false);

 // Curved 3-sided tapered woody stem rising out of the stem cavity.
 if(!(flags&2)||tier===0)return;
 const {length,lean,thin,thick}=STALK_SPEC;
 const line=[[0,0,high-.045],[lean*.36,0,high+length*.54],[lean,0,high+length]];
 const rings=[],sides=3;
 for(let q=0;q<3;q++){
  const sr=q===2?thick:q?thin*.82:thin,ring=[];
  for(let j=0;j<sides;j++){
   const t=tau*j/sides+.35,flare=q===2?.894:1;
   ring.push([
    at(line[q][0]+sr*cos(t),line[q][1]+sr*sin(t),line[q][2]),
    to(flare*cos(t),flare*sin(t),q===2?.447:0)
   ]);
  }
  rings.push(ring);
 }
 for(let q=0;q<2;q++)for(let j=0;j<sides;j++){
  const h=(j+1)%sides,a=rings[q],b=rings[q+1];
  k.face([a[j][0],a[h][0],b[h][0],b[j][0]],mat.stalk,[a[j][1],a[h][1],b[h][1],b[j][1]]);
 }
 k.face(rings[2].map(v=>v[0]),mat.stalk,rings[2].map(()=>axis));

 // Optional folded orchard leaf (sparingly placed to avoid clutter and clipping).
 if(!(flags&4))return;
 const tip=at(line[2][0],line[2][1],line[2][2]);
 const {rib,left,right}=bladePoints(tip,leafBearing,LEAF_SPEC.length*R,LEAF_SPEC.width*R);
 const c=cos(leafBearing),s=sin(leafBearing);
 const up=[0,0,1],ln=[.454*s,-.454*c,.891],rn=[-.454*s,.454*c,.891];
 k.face([rib[0],rib[1],left[1]],LEAF_TOP,[up,up,ln]);
 k.face([rib[1],rib[2],left[2],left[1]],LEAF_TOP,[up,up,ln,ln]);
 k.face([rib[2],rib[3],left[2]],LEAF_TOP,[up,up,ln]);
 k.face([rib[0],right[1],rib[1]],LEAF_SHADE,[up,rn,up]);
 k.face([rib[1],right[1],right[2],rib[2]],LEAF_SHADE,[up,rn,rn,up]);
 k.face([rib[2],right[2],rib[3]],LEAF_SHADE,[up,rn,up]);
}
function max1(v){return v>1e-5?v:1e-5}

// Emit a smooth contoured round apple mound for LOD 0 and LOD 1.
function emitRoundMound(k,x,y,zBed,profile,scale,around,turn,tone){
 const P=[],N=[],rings=profile.length-1;
 for(let q=0;q<rings;q++){
  const [h,r]=profile[q];
  const prev=profile[q>0?q-1:0],next=profile[q+1];
  const dz=(next[0]-prev[0])*scale,dr=(next[1]-prev[1])*scale;
  const f=1/(hypot(dz,dr)||1),nr=dz*f,nz=-dr*f;
  for(let j=0;j<around;j++){
   const t=turn+tau*j/around,c=cos(t),s=sin(t);
   P.push([x+r*1e-4*scale*c,y+r*1e-4*scale*s,zBed+h*1e-4*scale]);
   N.push([nr*c,nr*s,nz]);
  }
 }
 const topIdx=P.length;
 P.push([x,y,zBed+profile[rings][0]*1e-4*scale]);
 N.push([0,0,1]);
 const tris=[];
 for(let q=0;q<rings-1;q++){
  const r0=q*around,r1=(q+1)*around;
  for(let j=0;j<around;j++){
   const h=(j+1)%around;
   tris.push(r0+j,r0+h,r1+h,r0+j,r1+h,r1+j);
  }
 }
 const last=(rings-1)*around;
 for(let j=0;j<around;j++){
  const h=(j+1)%around;
  tris.push(topIdx,last+j,last+h);
 }
 k.indexed(P,tone,N,new Uint16Array(tris));
}

// Emit a smooth contoured rectangular apple mound for crate LOD 0 and LOD 1.
function emitCrateMound(k,zBed,profile,hx,hy,around,tone){
 const P=[],N=[],rings=profile.length-1;
 for(let q=0;q<rings;q++){
  const [h,frac]=profile[q];
  const prev=profile[q>0?q-1:0],next=profile[q+1];
  const dz=(next[0]-prev[0])*1e-4,df=(next[1]-prev[1])*1e-4;
  for(let j=0;j<around;j++){
   const t=tau*(j+.5)/around,c=cos(t),s=sin(t);
   // Squircle cross-section hugs the rectangular crate walls without poking through.
   const sq=1/Math.pow(Math.pow(abs(c),2.6)+Math.pow(abs(s),2.6),1/2.6);
   const rx=hx*frac*1e-4*sq,ry=hy*frac*1e-4*sq;
   const x=rx*c,y=ry*s,z=zBed+h*1e-4;
   const nx=c/hx,ny=s/hy,nz=-df/(dz||1e-4)*hypot(nx,ny)*.4;
   const inv=1/(hypot(nx,ny,nz)||1);
   P.push([x,y,z]);
   N.push([nx*inv,ny*inv,max(.05,nz*inv)]);
  }
 }
 const topIdx=P.length;
 P.push([0,0,zBed+profile[rings][0]*1e-4]);
 N.push([0,0,1]);
 const tris=[];
 for(let q=0;q<rings-1;q++){
  const r0=q*around,r1=(q+1)*around;
  for(let j=0;j<around;j++){
   const h=(j+1)%around;
   tris.push(r0+j,r0+h,r1+h,r0+j,r1+h,r1+j);
  }
 }
 const last=(rings-1)*around;
 for(let j=0;j<around;j++){
  const h=(j+1)%around;
  tris.push(topIdx,last+j,last+h);
 }
 k.indexed(P,tone,N,new Uint16Array(tris));
}

// Emit an open-topped tapered ring/annulus strip between two radii/heights.
function ringStrip(k,x,y,r0,z0,r1,z1,n,mat,phase=0){
 for(let j=0;j<n;j++){
  const a=phase+tau*j/n,b=phase+tau*(j+1)/n;
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  k.face([
   [x+r0*ca,y+r0*sa,z0],[x+r0*cb,y+r0*sb,z0],
   [x+r1*cb,y+r1*sb,z1],[x+r1*ca,y+r1*sa,z1]
  ],mat);
 }
}

// Emit the hollow-mouthed wooden orchard basket preserving exact outer dimensions
// (bottom 0.777*r, top body r, rim collar outer 1.063*r from z+h-0.064 to z+h+0.011).
function emitHollowBasket(k,x,y,z,r,h,bedZ,d){
 const n=d===2?12:d===1?8:6;
 // Closed bottom cap (downward facing)
 const botPts=[];
 for(let j=n-1;j>=0;j--){const a=tau*j/n;botPts.push([x+r*.777*cos(a),y+r*.777*sin(a),z])}
 k.face(botPts,BASKET_CAVITY);

 // Tapered outer wall (stops cleanly under the upper rim collar)
 ringStrip(k,x,y,r*.777,z,r,z+h-.056,n,BASKET_WALL);

 // Outer rim hoop bottom underside + outer vertical rim cheek (exact 1.063*r envelope)
 const rimBot=z+h-.064,rimTop=z+h+.011,rimOut=r*1.063,rimMid=r*.965,rimIn=r*.875;
 ringStrip(k,x,y,r*.985,rimBot,rimOut,rimBot,n,BASKET_RIB);
 ringStrip(k,x,y,rimOut,rimBot,rimOut,rimTop-.003,n,BASKET_RIM);

 if(d===0){
  // Far LOD: simple rim top bevel
  ringStrip(k,x,y,rimOut,rimTop-.003,rimIn,rimTop,n,BASKET_RIM_TOP);
  return;
 }

 // Top rounded/bevelled bentwood lip wrapping cleanly over the mouth into the dark hollow
 ringStrip(k,x,y,rimOut,rimTop-.003,rimMid,rimTop+.002,n,BASKET_RIM_TOP);
 ringStrip(k,x,y,rimMid,rimTop+.002,rimIn,z+h+.004,n,BASKET_RIM_IN);
 // Recessed dark inner wall descending to the straw/packing bed below the apples
 ringStrip(k,x,y,rimIn,z+h+.004,r*.822,bedZ-.004,n,BASKET_CAVITY);

 // Recessed woven packing bed with 2D chart UVs (craft-material kind 40 'packing')
 const bedPts=[],bedUV=[];
 for(let j=0;j<n;j++){
  const a=tau*j/n,u=r*.826*cos(a),v=r*.826*sin(a);
  bedPts.push([x+u,y+v,bedZ]);
  bedUV.push([u/.11,v/.11]);
 }
 k.face(bedPts,BASKET_BED,bedUV);

 if(d===2){
  // Six alternating horizontal woven splint bands strictly within the original outer taper
  for(let i=0;i<6;i++){
   const bz=z+.019+i*h*.142;
   const br0=r*(.812+i*.032),br1=r*(.819+i*.032);
   ringStrip(k,x,y,br0,bz,br1,bz+.026,n,i%2?BASKET_CEDAR:BASKET_FLAX);
  }
  // Twelve vertical tapered wooden stave ribs tucked under the rim collar
  for(let j=0;j<n;j++){
   const a=tau*(j+.5)/n,ca=cos(a),sa=sin(a);
   k.rod(
    [x+r*.755*ca,y+r*.755*sa,z+.012],
    [x+r*.988*ca,y+r*.988*sa,rimBot+.004],
    .012,BASKET_RIB,4
   );
  }
 }
}

// Public API 1: Complete apple basket (all LODs 0/1/2) for quarter-north.js basket(..., 'apples').
export function pressBasket(k,x,y,z,r,seed=0){
 const d=k.detail,h=r*1.22;
 const isStand=r<=.405;
 const heap=isStand?HEAPS.standBasket:HEAPS.millBasket;
 const refR=isStand?.386:.436;
 const scale=r/refR;
 const bedZ=z+h+heap.bedOffset*1e-4*scale;

 emitHollowBasket(k,x,y,z,r,h,bedZ,d);

 // Choose curated harvest cultivar blend per basket
 const mixId=isStand?(x<-.5?0:x>.5?2:1):3;
 const mix=MIXES[mixId];
 const turn=hash(seed,r)*tau;
 const ct=cos(turn),st=sin(turn);
 const domTone=SKIN_MATS[mix[0]].skin;

 if(d===0){
  emitRoundMound(k,x,y,bedZ,heap.mound,scale,6,turn,domTone);
  return;
 }
 if(d===1){
  // Mid LOD: matching inner mound + 8-9 smooth key crown apples for seamless 46-72m cross-fade
  emitRoundMound(k,x,y,bedZ,heap.mound,scale,8,turn,domTone);
  heap.fruit.forEach(([u,v,hz,ar,b,l,rl,flags,lb],q)=>{
   if(!(flags&16))return;
   const px=(ct*u-st*v)*1e-4*scale,py=(st*u+ct*v)*1e-4*scale;
   const M=frame(b*.001+turn,l*.001,rl*.001);
   emitApple(k,x+px,y+py,bedZ+hz*1e-4*scale,ar*1e-4*scale,M,mix[(q*5+mixId*3)%mix.length],0,0,lb*.001+turn);
  });
  return;
 }

 // Close LOD (detail === 2): full physically settled apples with stems, cavities, calyxes & sparse leaves
 const heroTier=isStand?3:2;
 heap.fruit.forEach(([u,v,hz,ar,b,l,rl,flags,lb],q)=>{
  const px=(ct*u-st*v)*1e-4*scale,py=(st*u+ct*v)*1e-4*scale;
  const M=frame(b*.001+turn,l*.001,rl*.001);
  const tier=(flags&1)?heroTier:1;
  const cult=mix[(q*5+Math.floor(abs(seed)*3)+mixId*3)%mix.length];
  emitApple(k,x+px,y+py,bedZ+hz*1e-4*scale,ar*1e-4*scale,M,cult,tier,flags,lb*.001+turn);
 });
}

// Public API 2: Heaped apples inside crate() (all LODs 0/1/2) for quarter-north.js.
export function pressCrateApples(f,w=.88,seed=0){
 const d=f.detail,heap=HEAPS.crateHeap,scale=w/.88;
 const bedZ=heap.bedOffset*1e-4;
 const mix=MIXES[3];
 // Flip 180 deg on half the crates so neighbouring crates don't look cloned.
 const flip=hash(seed,w)>.5?-1:1;
 const turn=flip<0?PI:0;
 const domTone=SKIN_MATS[mix[0]].skin;

 if(d===0){
  emitCrateMound(f,.445,heap.mound,.345*scale,.272,6,domTone);
  return;
 }
 if(d===1){
  emitCrateMound(f,bedZ,heap.mound,.345*scale,.272,8,domTone);
  heap.fruit.forEach(([u,v,hz,ar,b,l,rl,flags,lb],q)=>{
   if(!(flags&16))return;
   const M=frame(b*.001+turn,l*.001,rl*.001);
   emitApple(f,u*1e-4*scale*flip,v*1e-4*flip,bedZ+hz*1e-4,ar*1e-4*scale,M,mix[(q*5+2)%mix.length],0,0,lb*.001+turn);
  });
  return;
 }

 heap.fruit.forEach(([u,v,hz,ar,b,l,rl,flags,lb],q)=>{
  const M=frame(b*.001+turn,l*.001,rl*.001);
  const tier=(flags&1)?2:1;
  const cult=mix[(q*5+Math.floor(abs(seed)*7))%mix.length];
  emitApple(f,u*1e-4*scale*flip,v*1e-4*flip,bedZ+hz*1e-4,ar*1e-4*scale,M,cult,tier,flags,lb*.001+turn);
 });
}

// Public API 3: Smooth hanging orchard apple for orchard() trees in quarter-north.js.
export function pressTreeApple(k,x,y,z,r,seed=0){
 if(k.detail!==2)return;
 // Convert oversized legacy radius (.093/.084) to natural hanging orchard apple scale (~55-61 mm).
 const R=r*.66;
 const h0=hash(seed,x*13+y*7),h1=hash(seed+17,z*11);
 const bearing=h0*tau,lean=.10+.18*h1,roll=hash(seed+31,x-y)*tau;
 const M=frame(bearing,lean,roll);
 // Hanging orchard apples favour red, bloom-rose and sun-blushed tones.
 const treeMix=[0,1,2,4,5,6,7,9];
 const cult=treeMix[Math.floor(h0*treeMix.length)%treeMix.length];
 const flags=2|(h1>.42?4:0);
 emitApple(k,x,y,z,R,M,cult,4,flags,bearing+1.1);
}
