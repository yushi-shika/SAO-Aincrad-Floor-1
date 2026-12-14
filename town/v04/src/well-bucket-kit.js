// Procedural 3D coopered well bucket, forged iron hardware, and 3-strand laid
// hemp rope built directly into an indexed triangle buffer.
// Local coordinates: origin at bucket axis on the water-slab datum (w.z),
// +X along the beam/pulley plane, +Z upward.
//
// Additive 3-tier LOD:
//   band 0 (0..292 m): 16 thick bevelled oak staves with sawn end-grain rim &
//          inner wall, lower & upper forged iron hoops, forged bail ear straps
//          with pierced eye holes, hand-forged iron bail arch with central
//          saddle, forged suspension ring, rope eye-loop, seized throat core,
//          and 3-strand helical laid hemp rope up into the pulley.
//   band 1 (0..42 m): recessed 4-plank coopered bottom + dark interior residual
//          water meniscus, bail end scroll-curls passing out of the pierced
//          ears, forged keeper collars flanking the central saddle, tucked
//          rope splice tail and collar cheeks.
//   band 2 (0..14 m): overlapped hoop scarf lap-joints, dome-head iron rivets
//          on both hoops and bail ears, peened inner iron washers, and seven
//          individual marline whipping turns around the seized rope throat.
import {dimensions as D} from './well-bucket-survey.js';

const {PI,sin,cos,sqrt,hypot,abs,min,max,round}=Math;
const TAU=2*PI;

// Material codes read by well-bucket-material.js:
//   1  = coopered oak staves (long grain)
//   29 = sawn oak end-grain (木口 on rim top & chine foot)
//   18 = hand-forged wrought iron (hoops, ears, bail, ring, rivets)
//   62 = 3-strand laid hemp rope & tarred marline seizing
//   45 = dark residual well water inside the bucket bottom
export const MAT_OAK=1,MAT_ENDGRAIN=29,MAT_IRON=18,MAT_ROPE=62,MAT_WATER=45;

const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const clamp=(x,a,b)=>min(b,max(a,x));
const hash=n=>{const s=sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

// Encode an authored unit normal in building-surface's octahedral chart (uv.y near 1536).
function octUV(n){
 const u=n[0],v=n[1],w=n[2],h=1/max(1e-9,abs(u)+abs(v)+abs(w));
 return [
  w<0?(1-abs(v)*h)*(u<0?-1:1):u*h,
  1536+(w<0?(1-abs(u)*h)*(v<0?-1:1):v*h)
 ];
}

// Outer radius of the tapered coopered bucket at local height z.
export function outerRadius(z){
 const t=clamp((z-D.foot)/(D.lip-D.foot),0,1);
 return D.rFoot+(D.rLip-D.rFoot)*t;
}
export function innerRadius(z){return outerRadius(z)-D.staveThickness}

function makeBuilder(site){
 const pos=[],rgba=[],uv=[],vis=[],tier=[],idx=[];
 let currentBand=0;
 const cosT=cos(site.turn),sinT=sin(site.turn);
 const [ox,oy]=site.at,oz=site.z;

 // Transform bucket-local (x, y, z) to world space.
 function toWorld(p){
  return [
   ox+cosT*p[0]-sinT*p[1],
   oy+sinT*p[0]+cosT*p[1],
   oz+p[2]
  ];
 }
 function dirWorld(n){
  return [cosT*n[0]-sinT*n[1],sinT*n[0]+cosT*n[1],n[2]];
 }

 // Baked sky access and shelter sun share, calibrated to the surveyed well
 // brightness under the canopy roof (horunka & medai in villages.bin).
 function shadeAt(p,n,inside=false){
  const z=p[2];
  let ao,sh;
  if(z>.85){
   // Rope rising toward the dark canopy ceiling & pulley.
   const u=clamp((z-.85)/(site.pulleyEntryZ-.85),0,1);
   ao=.54-.17*u;
   sh=.26-.13*u;
  }else if(z>.37){
   // Bail arch, ears, suspension ring and eye-splice above the rim.
   ao=.62-.05*clamp((z-.62)/.25,0,1);
   sh=.40-.12*clamp((z-.60)/.25,0,1);
  }else if(inside){
   // Deep hollow inside the bucket staves: darker down toward the floor.
   const u=clamp((z-D.innerFloor)/(D.lip-D.innerFloor),0,1);
   ao=.16+.34*u*u;
   sh=.04+.26*u*u;
  }else{
   // Outer staves & hoops: slightly shadowed right above the waterline.
   const u=clamp((z-D.foot)/(D.lip-D.foot),0,1);
   ao=.39+.23*u;
   sh=.18+.30*u;
   if(n&&n[2]<-.4)ao*=.78;
  }
  return [clamp(ao,.1,1),clamp(sh,0,1)];
 }

 function pushVertex(p,color,mat,uvPair,ao,sh){
  const w=toWorld(p);
  pos.push(w[0],w[1],w[2]);
  rgba.push(
   clamp(round(color[0]*255),0,255),
   clamp(round(color[1]*255),0,255),
   clamp(round(color[2]*255),0,255),
   mat
  );
  uv.push(uvPair[0],uvPair[1]);
  vis.push(clamp(round(ao*255),0,255),clamp(round(sh*255),0,255));
  tier.push(2-currentBand);
  return (pos.length/3)-1;
 }

 // Flat-faceted quad (keeps crisp coopered stave & bevel edges, no normal bleed).
 function quad(p0,p1,p2,p3,color,mat,uvs=null,opts={}){
  const e1=sub(p1,p0),e2=sub(p3,p0),n=unit(cross(e1,e2));
  const inside=!!opts.inside;
  const aoMul=opts.aoMul??1,shMul=opts.shMul??1;
  const pts=[p0,p1,p2,p3];
  const ids=[];
  for(let i=0;i<4;i++){
   const [ao,sh]=shadeAt(pts[i],n,inside);
   let pair;
   if(uvs)pair=uvs[i];
   else if(opts.smoothN)pair=octUV(dirWorld(opts.smoothN[i]));
   else{
    const wp=toWorld(pts[i]);
    pair=[wp[0]*.7+wp[1]*.7,pts[i][2]];
   }
   ids.push(pushVertex(pts[i],color,mat,pair,ao*aoMul,sh*shMul));
  }
  idx.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
 }

 function tri(p0,p1,p2,color,mat,uvs=null,opts={}){
  const n=unit(cross(sub(p1,p0),sub(p2,p0)));
  const inside=!!opts.inside,aoMul=opts.aoMul??1,shMul=opts.shMul??1;
  const pts=[p0,p1,p2],ids=[];
  for(let i=0;i<3;i++){
   const [ao,sh]=shadeAt(pts[i],n,inside);
   const pair=uvs?uvs[i]:opts.smoothN?octUV(dirWorld(opts.smoothN[i])):[pts[i][0],pts[i][1]];
   ids.push(pushVertex(pts[i],color,mat,pair,ao*aoMul,sh*shMul));
  }
  idx.push(ids[0],ids[1],ids[2]);
 }

 // Smooth swept tube along a 3D polyline, with optional variable radius,
 // elliptical flatten, smooth normals or rope-lay UVs.
 function sweep(path,radiusFn,sides,colorFn,mat,opts={}){
  const closed=!!opts.closed,cap=opts.cap!==false&&!closed;
  const uvMode=opts.uvMode||'normal'; // 'normal' | 'rope'
  const m=path.length;
  let uAxis=opts.upHint||null;
  const rings=[],norms=[],arcLens=[0];
  for(let j=1;j<m;j++)arcLens.push(arcLens[j-1]+hypot(...sub(path[j],path[j-1])));

  for(let j=0;j<m;j++){
   const p=path[j];
   const prev=j>0?path[j-1]:closed?path[m-1]:p;
   const next=j<m-1?path[j+1]:closed?path[0]:p;
   const tan=unit(sub(next,prev));
   if(!uAxis){
    const ref=abs(tan[2])>.9?[1,0,0]:[0,0,1];
    uAxis=unit(cross(ref,tan));
   }else{
    // Parallel transport to avoid twist jumps
    const d=uAxis[0]*tan[0]+uAxis[1]*tan[1]+uAxis[2]*tan[2];
    uAxis=unit([uAxis[0]-tan[0]*d,uAxis[1]-tan[1]*d,uAxis[2]-tan[2]*d]);
   }
   const vAxis=cross(tan,uAxis);
   const tParam=m>1?j/(closed?m:m-1):0;
   const rad=typeof radiusFn==='function'?radiusFn(tParam,j,p):radiusFn;
   const rx=Array.isArray(rad)?rad[0]:rad;
   const ry=Array.isArray(rad)?rad[1]:rad;
   const ring=[],nring=[];
   for(let i=0;i<sides;i++){
    const ang=TAU*i/sides;
    const cA=cos(ang),sA=sin(ang);
    // Optional 3-strand helical rope lobe modulation
    let lobe=1;
    if(opts.ropePitch){
     const phase=3*ang-(TAU/opts.ropePitch)*arcLens[j];
     lobe=.94+.135*cos(phase);
    }
    const dir=add(scale(uAxis,cA*rx*lobe),scale(vAxis,sA*ry*lobe));
    ring.push(add(p,dir));
    // Analytical outward normal (approx for ellipse/lobe)
    const nLocal=unit(add(scale(uAxis,cA/max(rx,1e-5)),scale(vAxis,sA/max(ry,1e-5))));
    nring.push(nLocal);
   }
   rings.push(ring);norms.push(nring);
  }

  const segs=closed?m:m-1;
  for(let j=0;j<segs;j++){
   const j2=(j+1)%m;
   const tMid=(j+.5)/segs;
   const col=typeof colorFn==='function'?colorFn(tMid,j):colorFn;
   for(let i=0;i<sides;i++){
    const i2=(i+1)%sides;
    const p0=rings[j][i],p1=rings[j][i2],p2=rings[j2][i2],p3=rings[j2][i];
    if(uvMode==='rope'){
     const s0=arcLens[j],s1=j2===0?arcLens[m-1]+hypot(...sub(path[0],path[m-1])):arcLens[j2];
     const a0=i/sides,a1=(i+1)/sides;
     quad(p0,p1,p2,p3,col,mat,[[s0,a0],[s0,a1],[s1,a1],[s1,a0]],opts);
    }else{
     quad(p0,p1,p2,p3,col,mat,null,{...opts,smoothN:[norms[j][i],norms[j][i2],norms[j2][i2],norms[j2][i]]});
    }
   }
  }

  if(cap){
   const col0=typeof colorFn==='function'?colorFn(0,0):colorFn;
   const col1=typeof colorFn==='function'?colorFn(1,m-1):colorFn;
   const c0=path[0],c1=path[m-1];
   for(let i=0;i<sides;i++){
    const i2=(i+1)%sides;
    tri(c0,rings[0][i2],rings[0][i],col0,mat,null,opts);
    tri(c1,rings[m-1][i],rings[m-1][i2],col1,mat,null,opts);
   }
  }
 }

 // Forged dome-head rivet seated on point `base` pointing along unit `normal`.
 function domeRivet(base,normal,r,h,color,sides=8){
  const n=unit(normal);
  const ref=abs(n[2])>.9?[1,0,0]:[0,0,1];
  const u=unit(cross(ref,n)),v=cross(n,u);
  const ring0=[],ring1=[],n0=[],n1=[];
  const apex=add(base,scale(n,h));
  for(let i=0;i<sides;i++){
   const a=TAU*i/sides,ca=cos(a),sa=sin(a);
   const radial=add(scale(u,ca),scale(v,sa));
   ring0.push(add(base,scale(radial,r)));
   ring1.push(add(add(base,scale(radial,r*.62)),scale(n,h*.68)));
   n0.push(unit(add(scale(radial,.88),scale(n,.47))));
   n1.push(unit(add(scale(radial,.46),scale(n,.89))));
  }
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   quad(ring0[i],ring0[j],ring1[j],ring1[i],color,MAT_IRON,null,{smoothN:[n0[i],n0[j],n1[j],n1[i]]});
   tri(ring1[i],ring1[j],apex,color,MAT_IRON,null,{smoothN:[n1[i],n1[j],n]});
  }
 }

 return {
  setBand(b){currentBand=b},
  mark:()=>pos.length/3,
  markIndex:()=>idx.length,
  quad,tri,sweep,domeRivet,
  finish(){
   return {
    positions:new Float32Array(pos),
    rgba:new Uint8Array(rgba),
    uv:new Float32Array(uv),
    visibility:new Uint8Array(vis),
    tier:new Uint8Array(tier),
    index:pos.length/3<65536?new Uint16Array(idx):new Uint32Array(idx)
   };
  }
 };
}

// Color helper with subtle village tone shift.
function tint(rgb,mul){return [rgb[0]*mul[0],rgb[1]*mul[1],rgb[2]*mul[2]]}

// 16 individual coopered oak staves with beveled vertical V-seams, 24 mm wall
// thickness, 40-deg outer beveled rim arris (so end-grain & stave thickness
// catch sky/lantern light even from standing eye height below the rim), full
// flat sawn end-grain crown (木口), inner beveled arris, inner stave wall, and
// closed chine foot dipped 8.5 mm into the well water.
function buildStaves(B,site){
 const N=D.staves,dA=TAU/N;
 const z0=D.foot,z1=D.lip;
 const bevelZ=.0065; // 6.5 mm vertical bevel on outer lip arris
 const bevelR=.0055; // 5.5 mm radial bevel on outer lip arris
 const inBevel=.0035;
 const grooveDepth=.0034; // 3.4 mm V-seam depth between adjacent staves
 const grooveFrac=.085;   // angular fraction of each bevel cheek
 const zChine=D.innerFloor;

 for(let s=0;s<N;s++){
  const a0=s*dA,a1=(s+1)*dA;
  const aL=a0+dA*grooveFrac,aR=a1-dA*grooveFrac;
  const h=hash(s*17.3+site.seed*41.7);
  const h2=hash(s*29.1+site.seed*13.3);
  // Subtle cooper's oak stave variation (heartwood to warm honeyed oak)
  const baseOak=tint([.52+.10*(h-.5),.33+.07*(h-.5),.19+.045*(h2-.5)],site.woodTone);
  const endOak=tint([.58+.09*(h-.5),.38+.065*(h-.5),.23+.04*(h2-.5)],site.woodTone);
  const seamOak=tint([baseOak[0]*.72,baseOak[1]*.72,baseOak[2]*.72],[1,1,1]);
  const innerOak=tint([baseOak[0]*.82,baseOak[1]*.80,baseOak[2]*.76],[1,1,1]);
  // Tiny hand-sawn height irregularity (±1.2 mm) so the rim feels handmade
  const dz=(h2-.5)*.0024;
  const zTop=z1+dz,zBev=zTop-bevelZ;

  const pt=(r,a,z)=>[r*cos(a),r*sin(a),z];
  const rOut0=outerRadius(z0),rOutB=outerRadius(zBev),rOutT=outerRadius(zTop)-bevelR;
  const rInT=innerRadius(zTop)+inBevel,rInB=innerRadius(zTop-inBevel),rInC=innerRadius(zChine),rIn0=innerRadius(z0);

  // Stave UV: u = circumferential width offset per stave, v = height z (long grain along z!)
  const uOff=s*.17+.03*h;
  const uW=rOutB*dA;

  // Main outer stave face (z0 -> zBev)
  B.quad(
   pt(rOut0,aL,z0),pt(rOut0,aR,z0),pt(rOutB,aR,zBev),pt(rOutB,aL,zBev),
   baseOak,MAT_OAK,
   [[z0,uOff],[z0,uOff+uW*.83],[zBev,uOff+uW*.83],[zBev,uOff]]
  );
  // Left & right V-seam bevel cheeks between adjacent staves
  B.quad(
   pt(rOut0-grooveDepth,a0,z0),pt(rOut0,aL,z0),pt(rOutB,aL,zBev),pt(rOutB-grooveDepth,a0,zBev),
   seamOak,MAT_OAK,
   [[z0,uOff-.01],[z0,uOff],[zBev,uOff],[zBev,uOff-.01]],{aoMul:.78}
  );
  B.quad(
   pt(rOut0,aR,z0),pt(rOut0-grooveDepth,a1,z0),pt(rOutB-grooveDepth,a1,zBev),pt(rOutB,aR,zBev),
   seamOak,MAT_OAK,
   [[z0,uOff+uW*.83],[z0,uOff+uW],[zBev,uOff+uW],[zBev,uOff+uW*.83]],{aoMul:.78}
  );

  // Outer beveled end-grain crown (40-deg sloped arris, catches light at eye height!)
  const ec=[.02*(h-.5),.02*(h2-.5)];
  B.quad(
   pt(rOutB,aL,zBev),pt(rOutB,aR,zBev),pt(rOutT,aR,zTop),pt(rOutT,aL,zTop),
   endOak,MAT_ENDGRAIN,
   [[ec[0]+.012,ec[1]-.022],[ec[0]+.012,ec[1]+.022],[ec[0]+.005,ec[1]+.022],[ec[0]+.005,ec[1]-.022]]
  );
  // Corner notches on outer beveled crown
  B.quad(
   pt(rOutB-grooveDepth,a0,zBev),pt(rOutB,aL,zBev),pt(rOutT,aL,zTop),pt(rOutT-grooveDepth*.6,a0,zTop),
   seamOak,MAT_ENDGRAIN,
   [[ec[0]+.01,ec[1]-.028],[ec[0]+.012,ec[1]-.022],[ec[0]+.005,ec[1]-.022],[ec[0]+.005,ec[1]-.028]],{aoMul:.82}
  );
  B.quad(
   pt(rOutB,aR,zBev),pt(rOutB-grooveDepth,a1,zBev),pt(rOutT-grooveDepth*.6,a1,zTop),pt(rOutT,aR,zTop),
   seamOak,MAT_ENDGRAIN,
   [[ec[0]+.012,ec[1]+.022],[ec[0]+.01,ec[1]+.028],[ec[0]+.005,ec[1]+.028],[ec[0]+.005,ec[1]+.022]],{aoMul:.82}
  );

  // Flat sawn top end-grain face (木口, full stave thickness ~15 mm flat + 9 mm bevels = 24 mm)
  B.quad(
   pt(rOutT,a0,zTop),pt(rOutT,a1,zTop),pt(rInT,a1,zTop),pt(rInT,a0,zTop),
   endOak,MAT_ENDGRAIN,
   [[ec[0]+.005,ec[1]-.025],[ec[0]+.005,ec[1]+.025],[ec[0]-.012,ec[1]+.023],[ec[0]-.012,ec[1]-.023]]
  );
  // Inner lip chamfer
  B.quad(
   pt(rInT,a0,zTop),pt(rInT,a1,zTop),pt(rInB,a1,zTop-inBevel),pt(rInB,a0,zTop-inBevel),
   innerOak,MAT_ENDGRAIN,
   [[ec[0]-.012,ec[1]-.023],[ec[0]-.012,ec[1]+.023],[ec[0]-.016,ec[1]+.023],[ec[0]-.016,ec[1]-.023]],{inside:true}
  );
  // Inner stave wall down to recessed bottom croze
  B.quad(
   pt(rInB,a0,zTop-inBevel),pt(rInB,a1,zTop-inBevel),pt(rInC,a1,zChine),pt(rInC,a0,zChine),
   innerOak,MAT_OAK,
   [[zTop-inBevel,uOff],[zTop-inBevel,uOff+uW*.9],[zChine,uOff+uW*.9],[zChine,uOff]],{inside:true}
  );
  // Lower inner chine skirt & solid bottom rim at foot (watertight underside)
  B.quad(
   pt(rInC,a0,zChine),pt(rInC,a1,zChine),pt(rIn0,a1,z0),pt(rIn0,a0,z0),
   seamOak,MAT_OAK,
   [[zChine,uOff],[zChine,uOff+uW*.8],[z0,uOff+uW*.8],[z0,uOff]],{inside:true,aoMul:.7}
  );
  B.quad(
   pt(rIn0,a0,z0),pt(rIn0,a1,z0),pt(rOut0,a1,z0),pt(rOut0,a0,z0),
   seamOak,MAT_ENDGRAIN,
   [[ec[0]-.01,ec[1]-.02],[ec[0]-.01,ec[1]+.02],[ec[0]+.01,ec[1]+.02],[ec[0]+.01,ec[1]-.02]],{aoMul:.65}
  );
 }
}

// Recessed 4-plank coopered bottom + dark residual well-water meniscus (band 1).
function buildBottomAndWater(B,site){
 const rFloor=innerRadius(D.innerFloor)+.004;
 const zF=D.innerFloor;
 // 4 planks spanning -rFloor..+rFloor along Y, seams along X
 const planks=4,step=2*rFloor/planks;
 for(let i=0;i<planks;i++){
  const y0=-rFloor+i*step+.0015,y1=-rFloor+(i+1)*step-.0015;
  const x0=sqrt(max(0,rFloor*rFloor-y0*y0)),x1=sqrt(max(0,rFloor*rFloor-y1*y1));
  const h=hash(i*19.7+site.seed*7.1);
  const col=tint([.36+.05*(h-.5),.23+.03*(h-.5),.13+.02*(h-.5)],site.woodTone);
  B.quad([-x0,y0,zF],[x0,y0,zF],[x1,y1,zF],[-x1,y1,zF],col,MAT_OAK,
   [[-x0,y0],[x0,y0],[x1,y1],[-x1,y1]],{inside:true,aoMul:.85});
 }
 // Glistening residual dark well water inside bottom (16-gon disc at innerWater)
 const rW=innerRadius(D.innerWater)+.002,zW=D.innerWater,N=16;
 const waterCol=[.045,.075,.062];
 for(let i=0;i<N;i++){
  const a0=TAU*i/N,a1=TAU*(i+1)/N;
  B.tri([0,0,zW],[rW*cos(a0),rW*sin(a0),zW],[rW*cos(a1),rW*sin(a1),zW],
   waterCol,MAT_WATER,[[0,0],[rW*cos(a0),rW*sin(a0)],[rW*cos(a1),rW*sin(a1)]],{inside:true});
 }
}

// Lower and upper conical forged iron hoops (band 0), plus lap joints & rivets (band 2).
function buildHoops(B,site,band){
 const ironCol=[.21,.205,.215];
 const ironEdge=[.27,.265,.275];
 const ironDark=[.16,.155,.16];
 const N=24;
 const hoops=[D.lowerHoop,D.upperHoop];

 if(band===0){
  for(const [zLo,zHi] of hoops){
   const bev=.0022;
   const zA=zLo+bev,zB=zHi-bev;
   const rLoIn=outerRadius(zLo)-.001,rHiIn=outerRadius(zHi)-.001;
   const rLoOut=outerRadius(zLo)+D.hoopProud-.0015;
   const rAOut=outerRadius(zA)+D.hoopProud;
   const rBOut=outerRadius(zB)+D.hoopProud;
   const rHiOut=outerRadius(zHi)+D.hoopProud-.0015;
   for(let i=0;i<N;i++){
    const a0=TAU*i/N,a1=TAU*(i+1)/N;
    const p=(r,a,z)=>[r*cos(a),r*sin(a),z];
    const n0=[cos(a0),sin(a0),0],n1=[cos(a1),sin(a1),0];
    // Main outer hoop face
    B.quad(p(rAOut,a0,zA),p(rAOut,a1,zA),p(rBOut,a1,zB),p(rBOut,a0,zB),
     ironCol,MAT_IRON,null,{smoothN:[n0,n1,n1,n0]});
    // Forged upper chamfer & top ledge
    B.quad(p(rBOut,a0,zB),p(rBOut,a1,zB),p(rHiOut,a1,zHi),p(rHiOut,a0,zHi),ironEdge,MAT_IRON);
    B.quad(p(rHiOut,a0,zHi),p(rHiOut,a1,zHi),p(rHiIn,a1,zHi),p(rHiIn,a0,zHi),ironEdge,MAT_IRON);
    // Forged lower chamfer & bottom underside
    B.quad(p(rLoOut,a0,zLo),p(rLoOut,a1,zLo),p(rAOut,a1,zA),p(rAOut,a0,zA),ironDark,MAT_IRON,null,{aoMul:.82});
    B.quad(p(rLoIn,a0,zLo),p(rLoIn,a1,zLo),p(rLoOut,a1,zLo),p(rLoOut,a0,zLo),ironDark,MAT_IRON,null,{aoMul:.75});
   }
  }
 }else if(band===2){
  // Overlapped forged scarf lap-joint + 2 dome-head rivets on each hoop
  for(let hi=0;hi<hoops.length;hi++){
   const [zLo,zHi]=hoops[hi],zMid=(zLo+zHi)*.5;
   const lapAng=((site.lapStave+hi*5)%D.staves)*(TAU/D.staves)+.12;
   const span=.16; // ~48 mm overlap arc
   const step=.0034; // 3.4 mm stepped lap thickness
   const segs=4;
   for(let k=0;k<segs;k++){
    const a0=lapAng-span*.5+span*k/segs,a1=lapAng-span*.5+span*(k+1)/segs;
    const r0=outerRadius(zLo)+D.hoopProud+step,r1=outerRadius(zHi)+D.hoopProud+step;
    const p=(r,a,z)=>[r*cos(a),r*sin(a),z];
    B.quad(p(r0,a0,zLo+.001),p(r0,a1,zLo+.001),p(r1,a1,zHi-.001),p(r1,a0,zHi-.001),ironEdge,MAT_IRON);
    B.quad(p(r1,a0,zHi-.001),p(r1,a1,zHi-.001),p(r1-step-.001,a1,zHi-.001),p(r1-step-.001,a0,zHi-.001),ironEdge,MAT_IRON);
    B.quad(p(r0-step-.001,a0,zLo+.001),p(r0-step-.001,a1,zLo+.001),p(r0,a1,zLo+.001),p(r0,a0,zLo+.001),ironDark,MAT_IRON);
   }
   // Lap end walls
   for(const [ang,flip] of [[lapAng-span*.5,true],[lapAng+span*.5,false]]){
    const r0=outerRadius(zLo)+D.hoopProud,r1=outerRadius(zHi)+D.hoopProud;
    const p=(r,z)=>[r*cos(ang),r*sin(ang),z];
    if(flip)B.quad(p(r0,zLo+.001),p(r0+step,zLo+.001),p(r1+step,zHi-.001),p(r1,zHi-.001),ironDark,MAT_IRON);
    else B.quad(p(r0+step,zLo+.001),p(r0,zLo+.001),p(r1,zHi-.001),p(r1+step,zHi-.001),ironDark,MAT_IRON);
   }
   // Two forged dome-head rivets clamping the lap joint
   const rMid=outerRadius(zMid)+D.hoopProud+step;
   for(const dz of [-.009,.009]){
    const aR=lapAng+(dz<0?-.025:.025);
    const rr=outerRadius(zMid+dz)+D.hoopProud+step;
    B.domeRivet([rr*cos(aR),rr*sin(aR),zMid+dz],[cos(aR),sin(aR),0],.0055,.0042,ironEdge,7);
   }
  }
 }
}

// Forged iron bail ears (吊り耳) riveted onto opposite sides (localX = ±r, localY = 0).
// Band 0: vertical cheek straps hugging the stave & hoop + true pierced annular
// eye-lug rising above the rim so the iron bail hook visibly passes through it.
// Band 2: outer dome-head rivets + inner peened iron washers inside the stave.
function buildBailEars(B,site,band){
 const ironCol=[.22,.215,.225];
 const ironBright=[.30,.295,.305];
 const ironDark=[.16,.155,.16];

 for(const side of [-1,1]){
  const wHalf=.019; // 38 mm strap width along Y
  const thick=.0085; // 8.5 mm forged cheek thickness
  if(band===0){
   // Cheek strap rising along tapered outer stave from z = 0.232 to z = 0.382
   const zs=[.232,.284,.334,.382];
   for(let k=0;k<zs.length-1;k++){
    const z0=zs[k],z1=zs[k+1];
    // Step slightly proud over the upper hoop band [0.286..0.332]
    const over=(k===1)?.0082:.0018;
    const r0in=outerRadius(z0)+over-.003,r0out=outerRadius(z0)+over+thick;
    const r1in=outerRadius(z1)+over-.003,r1out=outerRadius(z1)+over+thick;
    const x=(r)=>side*r;
    // Outer cheek face
    B.quad([x(r0out),-wHalf,z0],[x(r0out),wHalf,z0],[x(r1out),wHalf,z1],[x(r1out),-wHalf,z1],ironCol,MAT_IRON);
    // Side edges (±Y)
    B.quad([x(r0in),wHalf,z0],[x(r0out),wHalf,z0],[x(r1out),wHalf,z1],[x(r1in),wHalf,z1],ironDark,MAT_IRON);
    B.quad([x(r0out),-wHalf,z0],[x(r0in),-wHalf,z0],[x(r1in),-wHalf,z1],[x(r1out),-wHalf,z1],ironDark,MAT_IRON);
    if(k===0)B.quad([x(r0in),-wHalf,z0],[x(r0in),wHalf,z0],[x(r0out),wHalf,z0],[x(r0out),-wHalf,z0],ironDark,MAT_IRON);
    // Horizontal shoulder caps where strap steps over upper hoop & terminates at rim
    if(k===1){
     const rBelow=outerRadius(z0)+.0018+thick;
     B.quad([x(rBelow),-wHalf,z0],[x(rBelow),wHalf,z0],[x(r0out),wHalf,z0],[x(r0out),-wHalf,z0],ironDark,MAT_IRON);
     const rAbove=outerRadius(z1)+.0018+thick;
     B.quad([x(r1out),-wHalf,z1],[x(r1out),wHalf,z1],[x(rAbove),wHalf,z1],[x(rAbove),-wHalf,z1],ironBright,MAT_IRON);
    }
    if(k===2)B.quad([x(r1out),-wHalf,z1],[x(r1out),wHalf,z1],[x(r1in),wHalf,z1],[x(r1in),-wHalf,z1],ironBright,MAT_IRON);
   }
   // True pierced annular forged eye-lug above rim (axis along X, hole in YZ plane!)
   // Centre at (xEye, 0, D.earEyeZ), outer radius 0.024, inner aperture 0.011.
   const rRim=outerRadius(D.lip);
   const xIn=side*(rRim-.004),xOut=side*(rRim+.011);
   const rO=.024,rI=D.earEyeR,zC=D.earEyeZ,seg=12;
   for(let i=0;i<seg;i++){
    const a0=TAU*i/seg,a1=TAU*(i+1)/seg;
    const yO0=rO*cos(a0),zO0=zC+rO*sin(a0),yO1=rO*cos(a1),zO1=zC+rO*sin(a1);
    const yI0=rI*cos(a0),zI0=zC+rI*sin(a0),yI1=rI*cos(a1),zI1=zC+rI*sin(a1);
    // Outer & inner annular faces
    B.quad([xOut,yO0,zO0],[xOut,yO1,zO1],[xOut,yI1,zI1],[xOut,yI0,zI0],ironBright,MAT_IRON);
    B.quad([xIn,yI0,zI0],[xIn,yI1,zI1],[xIn,yO1,zO1],[xIn,yO0,zO0],ironCol,MAT_IRON);
    // Outer rim edge
    B.quad([xIn,yO0,zO0],[xOut,yO0,zO0],[xOut,yO1,zO1],[xIn,yO1,zO1],ironBright,MAT_IRON);
    // Inner pierced eye bore
    B.quad([xOut,yI0,zI0],[xIn,yI0,zI0],[xIn,yI1,zI1],[xOut,yI1,zI1],ironDark,MAT_IRON,null,{aoMul:.72});
   }
  }else if(band===2){
   // Two heavy forged dome rivets through the strap + inner peened iron washers
   for(const [zR,over] of [[.258,.0018],[.309,.0082]]){
    const rOut=outerRadius(zR)+over+thick;
    const rIn=innerRadius(zR);
    B.domeRivet([side*rOut,0,zR],[side,0,0],.0075,.0055,ironBright,8);
    // Inner iron rove/washer + peened rivet head visible inside the bucket
    B.domeRivet([side*rIn,0,zR],[-side,0,0],.0095,.0032,ironDark,8);
   }
  }
 }
}

// Hand-forged curved iron bail arch ("手で掴める曲げ金物") + forged suspension ring.
// Band 0: main arch with palm-worn flattened-oval grip shoulders and central saddle
//         dip + perpendicular forged iron suspension ring in YZ plane.
// Band 1: forged end scroll-curls passing out through the pierced ear holes +
//         two forged keeper collars flanking the central saddle.
function buildBail(B,site,band){
 const ironDark=[.20,.195,.205];
 const ironWorn=[.36,.355,.35]; // palm-polished brighter iron on grip shoulders
 const ironRing=[.27,.265,.27];
 const xEar=outerRadius(D.lip)+.003; // passes right through the pierced ear!
 const zEar=D.earEyeZ;

 if(band===0){
  // Smooth arch from (-xEar, 0, zEar) up over saddle apex (0, 0, D.bailApex) to (+xEar, 0, zEar)
  const pts=[];
  const steps=28;
  for(let i=0;i<=steps;i++){
   const u=i/steps; // 0..1
   const phi=PI*(1-u); // PI -> 0
   const x=xEar*cos(phi);
   const sP=sin(phi);
   // Slight central saddle dip (-9 mm) right under the suspension ring so the ring seats naturally
   const dip=.009*Math.exp(-(((u-.5)/.055)**2));
   const z=zEar+(D.bailApex+.009-zEar)*Math.pow(sP,.86)-dip;
   pts.push([x,0,z]);
  }
  B.sweep(
   pts,
   (t)=>{
    // Hand-forged bar swells into comfortable rounded-oval grip along shoulders
    const shoulder=Math.exp(-(((abs(t-.5)-.22)/.14)**2));
    const r=D.bailBarR;
    return [r*(1+.22*shoulder),r*(1-.08*shoulder)];
   },
   10,
   (t)=>{
    // Palm-polished bright iron on hand-grip shoulders
    const grip=Math.exp(-(((abs(t-.5)-.20)/.15)**2));
    return [
     ironDark[0]+(ironWorn[0]-ironDark[0])*grip,
     ironDark[1]+(ironWorn[1]-ironDark[1])*grip,
     ironDark[2]+(ironWorn[2]-ironDark[2])*grip
    ];
   },
   MAT_IRON,
   {closed:false,cap:false,upHint:[0,1,0]}
  );

  // Forged iron suspension ring in YZ plane looping cleanly around bail saddle (x=0)
  // Ring inner bottom = 0.642 - (0.036 - 0.0062) = 0.6122 (wraps cleanly below bail bar 0.618-0.0078=0.6102!)
  // Wait: lower ring center by 3mm -> z=0.639, R=0.037, tube=0.0062 -> inner bottom=0.6082, bail bottom=0.6102!
  const rPts=[],rSeg=16,zRC=D.ringCenterZ-.002,R=D.ringMajorR+.001;
  for(let i=0;i<rSeg;i++){
   const a=TAU*i/rSeg;
   rPts.push([0,R*cos(a),zRC+R*sin(a)]);
  }
  B.sweep(rPts,D.ringTubeR,8,ironRing,MAT_IRON,{closed:true,upHint:[1,0,0]});
 }else if(band===1){
  // Forged end scroll-curls (shepherd's hook) passing outward through each pierced ear eye
  for(const side of [-1,1]){
   const curl=[];
   // Starts slightly inside ear, exits through hole, curls outward & upward into a forged scroll tip
   const x0=side*(xEar-.006),x1=side*(xEar+.017);
   curl.push([x0,0,zEar]);
   curl.push([x1,0,zEar-.002]);
   const cR=.0155,cX=side*(xEar+.030),cZ=zEar+.013;
   for(let k=0;k<=10;k++){
    const a=-PI*.68+k*(PI*1.38/10);
    curl.push([cX+side*cR*cos(a),0,cZ+cR*sin(a)]);
   }
   B.sweep(
    curl,
    (t)=>D.bailBarR*(.95-.28*t),
    8,
    ironDark,
    MAT_IRON,
    {closed:false,cap:true,upHint:[0,1,0]}
   );
  }
  // Two forged keeper collars flanking the central saddle (prevent ring sliding sideways)
  for(const sx of [-.021,.021]){
   const colPts=[];
   const zBar=D.bailApex+.006;
   for(let i=0;i<10;i++){
    const a=TAU*i/10;
    colPts.push([sx,(D.bailBarR+.0032)*cos(a),zBar+(D.bailBarR+.0032)*sin(a)]);
   }
   B.sweep(colPts,.0034,6,ironRing,MAT_IRON,{closed:true,upHint:[1,0,0]});
  }
 }
}

// 3-strand laid hemp rope, eye-splice loop through forged ring, seized throat
// collar, tucked splice tail, and clean embedment into the overhead pulley.
function buildRope(B,site,band){
 const hempMain=tint([.68,.55,.37],site.ropeTone);
 const hempWet=tint([.46,.36,.24],site.ropeTone);
 const marline=tint([.36,.26,.17],site.ropeTone);
 const [zSeizeLo,zSeizeHi]=D.seizingZ;

 if(band===0){
  // 1) Rope eye-splice loop in XZ plane threading through top of YZ suspension ring.
  //    Inner top of ring is at z = 0.640 + (0.037 - 0.0062) = 0.6708 m.
  //    Eye-loop centerline passes at z = 0.660 m (top = 0.6705 m, kissing ring!).
  const eyePts=[];
  const nEye=16;
  for(let i=0;i<=nEye;i++){
   const t=i/nEye; // 0 (left neck) -> 0.5 (bottom through ring) -> 1 (right neck)
   const phi=-PI*.5+PI*(2*t-1); // -3PI/2 .. +PI/2? Better: parametric tear-drop!
   const u=t*2-1; // -1 .. +1
   const x=.022*sin(PI*u);
   const z=zSeizeLo-(zSeizeLo-.660)*Math.pow(cos(PI*.5*u),.82);
   eyePts.push([x,0,z]);
  }
  B.sweep(eyePts,D.ropeRadius*.86,8,hempWet,MAT_ROPE,{
   closed:false,cap:false,uvMode:'rope',upHint:[0,1,0],ropePitch:.058
  });

  // 2) Seized throat core (visible as distinct rigging knot swell even at 40 m)
  const collarPts=[[0,0,zSeizeLo-.004],[0,0,(zSeizeLo+zSeizeHi)*.5],[0,0,zSeizeHi+.004]];
  B.sweep(collarPts,(t)=>D.ropeRadius*(1.46-.10*abs(t-.5)*2),10,marline,MAT_ROPE,{
   closed:false,cap:true,uvMode:'rope',upHint:[1,0,0]
  });

  // 3) Main hanging 3-strand helical laid hemp rope up into the existing pulley!
  //    Subtle organic weighted hang (±2.2 mm natural lay) clamped to 0 at both ends.
  const zStart=zSeizeHi,zEnd=site.ropeTopZ;
  const span=zEnd-zStart;
  const rings=Math.max(28,Math.round(span/.032)); // ~32 mm vertical ring spacing
  const ropePts=[];
  for(let i=0;i<=rings;i++){
   const t=i/rings,z=zStart+span*t;
   const env=sin(PI*t);
   const swayX=.0020*env*sin(PI*2.3*t+site.seed*1.7);
   const swayY=.0018*env*cos(PI*1.9*t+site.seed*2.4);
   ropePts.push([swayX,swayY,z]);
  }
  B.sweep(
   ropePts,
   D.ropeRadius,
   12,
   (t)=>{
    // Damp darkened rope right above the seizing, drying to warm golden hemp above
    const dry=clamp(t*4.5,0,1);
    return [
     hempWet[0]+(hempMain[0]-hempWet[0])*dry,
     hempWet[1]+(hempMain[1]-hempWet[1])*dry,
     hempWet[2]+(hempMain[2]-hempWet[2])*dry
    ];
   },
   MAT_ROPE,
   {closed:false,cap:true,uvMode:'rope',upHint:[1,0,0],ropePitch:D.ropePitch}
  );
 }else if(band===1){
  // Tucked rope splice tail neatly tapering back into standing part above seizing
  const tailPts=[
   [.011,.003,zSeizeHi-.004],
   [.013,.005,zSeizeHi+.016],
   [.008,.006,zSeizeHi+.038],
   [.002,.004,zSeizeHi+.058]
  ];
  B.sweep(tailPts,(t)=>D.ropeRadius*(.72-.42*t),7,hempWet,MAT_ROPE,{
   closed:false,cap:true,uvMode:'rope',upHint:[0,1,0],ropePitch:.048
  });
 }else if(band===2){
  // Seven tight individual turns of tarred marline whipping around the seized throat
  const turns=7;
  for(let k=0;k<turns;k++){
   const u=k/(turns-1);
   const zT=zSeizeLo+.004+u*(zSeizeHi-zSeizeLo-.008);
   const rRing=D.ropeRadius*(1.46-.08*abs(u-.5)*2);
   const ring=[];
   for(let i=0;i<12;i++){
    const a=TAU*i/12;
    ring.push([rRing*cos(a),rRing*sin(a),zT+.0012*sin(a)]);
   }
   B.sweep(ring,.0042,6,marline,MAT_ROPE,{closed:true,uvMode:'rope',upHint:[0,0,1]});
  }
 }
}

// Build complete indexed geometry for one well bucket (horunka or medai).
// Returns {positions, rgba, uv, visibility, tier, index, cut, stats}.
export function buildWellBucketData(site){
 const B=makeBuilder(site);
 const cut=[],triCounts=[];

 // Band 0 (core bucket + hoops + bail + ring + eye-loop + helical rope)
 B.setBand(0);
 const i0=B.markIndex();
 buildStaves(B,site);
 buildHoops(B,site,0);
 buildBailEars(B,site,0);
 buildBail(B,site,0);
 buildRope(B,site,0);
 cut.push(B.markIndex());
 triCounts.push((B.markIndex()-i0)/3);

 // Band 1 (recessed bottom + residual water + bail curls + keeper collars + splice tail)
 B.setBand(1);
 const i1=B.markIndex();
 buildBottomAndWater(B,site);
 buildBail(B,site,1);
 buildRope(B,site,1);
 cut.push(B.markIndex());
 triCounts.push((B.markIndex()-i1)/3);

 // Band 2 (hoop scarf lap-joints + dome rivets + inner washers + 7 whipping turns)
 B.setBand(2);
 const i2=B.markIndex();
 buildHoops(B,site,2);
 buildBailEars(B,site,2);
 buildRope(B,site,2);
 cut.push(B.markIndex());
 triCounts.push((B.markIndex()-i2)/3);

 const geom=B.finish();
 return {
  ...geom,
  cut,
  stats:{
   key:site.key,
   vertices:geom.positions.length/3,
   triangles:geom.index.length/3,
   bandTriangles:triCounts,
   cumulativeTriangles:cut.map(c=>c/3)
  }
 };
}
