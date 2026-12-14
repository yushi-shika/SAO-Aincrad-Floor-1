// A lidded oak carrying crate with taut braided-hemp rope handles shaped for
// the two-handed waist-height carry pose of parcel-crate-pose.js. Built at load
// in the catalogue's 16-byte vertex format (mtl 150, matching shipped lid 406
// and latch 141) inside crate 140's own quantisation frame.
// Model units: 1 u = 0.343 of standing height (~0.60 m).
// +X left, -Y front (latch side), +Z up from bottom plank.
const {sin,cos,abs,min,max,hypot,sqrt,PI,round}=Math;
const sat=v=>min(1,max(0,v));

// [scale, palm height above crate origin, lateral palm half-span] in body heights.
// Shared with roadlife-goods.js (`loads.crate`) and parcel-crate-pose.js.
export const crateLoad=[0.343,0.05419,0.14235];

const MTL=150;
// 4th-degree Bezier centerline of the taut braided hemp rope handle (+X side;
// -X is mirrored). Anchors bore into the front/rear oak cleat bosses (z=0.138)
// and rise smoothly under tension into the cupped fingers & palm (z=0.221).
export const ropeCtrl=[
 [0.3560,-0.1120,0.1380],
 [0.3640,-0.0580,0.1870],
 [0.3910, 0.0040,0.2520],
 [0.4220, 0.0620,0.2440],
 [0.3560, 0.1120,0.1380]
];
export const ropeRadius=0.0130; // ~7.8 mm radius (15.6 mm diameter cargo rope)

export const crateSpec={
 box:{hx:0.350,hy:0.194,z0:-0.006,z1:0.300},
 cleat:{x0:0.350,xMid:0.360,xBoss:0.371,y0:-0.132,y1:0.132,yBoss:0.094,z0:0.122,z1:0.158},
 rope:{ctrl:ropeCtrl,radius:ropeRadius},
 staple:{x0:-0.007,x1:0.004,y0:-0.210,y1:-0.194,z0:0.246,z1:0.266}
};

// LOD tier settings (0 = finest <= 5 m, 3 = distant <= 146 m).
const tiers=[
 {bevel:0.0035,seams:true,ropeSegs:28,ropeSides:10,twist:0.00045,collars:true,bosses:true,staple:true},
 {bevel:0.0025,seams:true,ropeSegs:18,ropeSides:7,twist:0,collars:true,bosses:true,staple:true},
 {bevel:0,seams:true,ropeSegs:12,ropeSides:5,twist:0,collars:false,bosses:true,staple:true},
 {bevel:0,seams:false,ropeSegs:8,ropeSides:4,twist:0,collars:false,bosses:false,staple:false}
];

function octahedron(n){
 const l=abs(n[0])+abs(n[1])+abs(n[2])||1;
 let x=n[0]/l,y=n[1]/l;
 if(n[2]<0){const u=(1-abs(y))*(x>=0?1:-1),v=(1-abs(x))*(y>=0?1:-1);x=u;y=v}
 return [x*.5+.5,y*.5+.5];
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];

// Evaluate 4th-degree Bezier rope spine on side (+1 or -1).
export function ropePoint(t,side=1){
 const mt=1-t,C=[1,4,6,4,1];
 let x=0,y=0,z=0;
 for(let i=0;i<5;i++){
  const b=C[i]*(mt**(4-i))*(t**i);
  x+=b*ropeCtrl[i][0];y+=b*ropeCtrl[i][1];z+=b*ropeCtrl[i][2];
 }
 return [side*x,y,z];
}

// Build one carried oak crate mesh at LOD `tier` (0..3) inside quantisation frame `box`.
export function crate(tier,box){
 const T=tiers[min(3,max(0,tier|0))];
 const words=[],index=[];
 const {base:b0,span:s0}=box;
 let outside=0;
 const q=(v,k)=>{
  const t=(v-b0[k])/s0[k];
  if(t<-1e-6||t>1+1e-6)outside=max(outside,t<0?-t*s0[k]:(t-1)*s0[k]);
  return round(sat(t)*65535);
 };
 function vtx(p,n,ao,u,v){
  const o=octahedron(n),id=words.length/8;
  words.push(q(p[0],0),q(p[1],1),q(p[2],2),(round(sat(ao)*127)<<9)|MTL,q(u,3),q(v,4),round(o[0]*65535),round(o[1]*65535));
  return id;
 }
 // Add an outward-facing quad (a,b,c,d in CCW order looking from outside).
 function face(pts,uvs,aos,nOverride){
  const n=nOverride||unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
  const ids=pts.map((p,i)=>vtx(p,n,aos[i],uvs[i][0],uvs[i][1]));
  index.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
 }
 // Axis-aligned plank / box helper with exact per-face UV rectangles [u0,u1,v0,v1]
 // and optional edge chamfer along X, Y, Z.
 // uvMap: {px,nx,py,ny,pz,nz} where each entry is [u0,u1,v0,v1,swap]
 //   (swap=false: horizontal -> u, vertical -> v; swap=true: horizontal -> v, vertical -> u)
 function uvRect(rect,s,t){
  const [u0,u1,v0,v1,swap]=rect;
  return swap?[u0+(u1-u0)*t,v0+(v1-v0)*s]:[u0+(u1-u0)*s,v0+(v1-v0)*t];
 }
 function slab(x0,x1,y0,y1,z0,z1,uvs,aoFace,ch=0,skip=null){
  const c=min(ch,(x1-x0)*.22,(y1-y0)*.22,(z1-z0)*.22);
  const ao=k=>aoFace?.[k]??0.92;
  const emit=(key,p0,p1,p2,p3,rect,a0,a1,a2,a3)=>{
   if(skip?.has(key))return;
   face([p0,p1,p2,p3],[uvRect(rect,0,0),uvRect(rect,1,0),uvRect(rect,1,1),uvRect(rect,0,1)],[a0,a1,a2,a3]);
  };
  const midU=r=>[(r[0]+r[1])*.5,(r[0]+r[1])*.5,r[2],r[3],r[4]];
  if(c<=1e-6){
   // Crisp 6-face box
   emit('ny',[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],uvs.ny,ao('ny'),ao('ny'),ao('ny'),ao('ny'));
   emit('py',[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],uvs.py,ao('py'),ao('py'),ao('py'),ao('py'));
   emit('px',[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],uvs.px,ao('px'),ao('px'),ao('px'),ao('px'));
   emit('nx',[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],uvs.nx,ao('nx'),ao('nx'),ao('nx'),ao('nx'));
   emit('pz',[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],uvs.pz,ao('pz'),ao('pz'),ao('pz'),ao('pz'));
   emit('nz',[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0],uvs.nz,ao('nz'),ao('nz'),ao('nz'),ao('nz'));
   return;
  }
  const ix0=x0+c,ix1=x1-c,iy0=y0+c,iy1=y1-c,iz0=z0+c,iz1=z1-c;
  // 6 inset main faces
  emit('ny',[ix0,y0,iz0],[ix1,y0,iz0],[ix1,y0,iz1],[ix0,y0,iz1],uvs.ny,ao('ny'),ao('ny'),ao('ny'),ao('ny'));
  emit('py',[ix1,y1,iz0],[ix0,y1,iz0],[ix0,y1,iz1],[ix1,y1,iz1],uvs.py,ao('py'),ao('py'),ao('py'),ao('py'));
  emit('px',[x1,iy0,iz0],[x1,iy1,iz0],[x1,iy1,iz1],[x1,iy0,iz1],uvs.px,ao('px'),ao('px'),ao('px'),ao('px'));
  emit('nx',[x0,iy1,iz0],[x0,iy0,iz0],[x0,iy0,iz1],[x0,iy1,iz1],uvs.nx,ao('nx'),ao('nx'),ao('nx'),ao('nx'));
  emit('pz',[ix0,iy0,z1],[ix1,iy0,z1],[ix1,iy1,z1],[ix0,iy1,z1],uvs.pz,ao('pz'),ao('pz'),ao('pz'),ao('pz'));
  emit('nz',[ix0,iy1,z0],[ix1,iy1,z0],[ix1,iy0,z0],[ix0,iy0,z0],uvs.nz,ao('nz'),ao('nz'),ao('nz'),ao('nz'));
  // 12 edge chamfers (smooth wood edge highlights!)
  const bAo=0.84;
  // 4 vertical edges
  face([[ix1,y0,iz0],[x1,iy0,iz0],[x1,iy0,iz1],[ix1,y0,iz1]],[uvRect(midU(uvs.ny),0,0),uvRect(midU(uvs.ny),1,0),uvRect(midU(uvs.ny),1,1),uvRect(midU(uvs.ny),0,1)],[bAo,bAo,bAo,bAo]);
  face([[x1,iy1,iz0],[ix1,y1,iz0],[ix1,y1,iz1],[x1,iy1,iz1]],[uvRect(midU(uvs.py),0,0),uvRect(midU(uvs.py),1,0),uvRect(midU(uvs.py),1,1),uvRect(midU(uvs.py),0,1)],[bAo,bAo,bAo,bAo]);
  face([[ix0,y1,iz0],[x0,iy1,iz0],[x0,iy1,iz1],[ix0,y1,iz1]],[uvRect(midU(uvs.py),0,0),uvRect(midU(uvs.py),1,0),uvRect(midU(uvs.py),1,1),uvRect(midU(uvs.py),0,1)],[bAo,bAo,bAo,bAo]);
  face([[x0,iy0,iz0],[ix0,y0,iz0],[ix0,y0,iz1],[x0,iy0,iz1]],[uvRect(midU(uvs.ny),0,0),uvRect(midU(uvs.ny),1,0),uvRect(midU(uvs.ny),1,1),uvRect(midU(uvs.ny),0,1)],[bAo,bAo,bAo,bAo]);
  // 4 top horizontal edges
  face([[ix0,y0,iz1],[ix1,y0,iz1],[ix1,iy0,z1],[ix0,iy0,z1]],[uvRect(midU(uvs.ny),0,0),uvRect(midU(uvs.ny),1,0),uvRect(midU(uvs.ny),1,1),uvRect(midU(uvs.ny),0,1)],[bAo,bAo,bAo,bAo]);
  face([[ix1,y1,iz1],[ix0,y1,iz1],[ix0,iy1,z1],[ix1,iy1,z1]],[uvRect(midU(uvs.py),0,0),uvRect(midU(uvs.py),1,0),uvRect(midU(uvs.py),1,1),uvRect(midU(uvs.py),0,1)],[bAo,bAo,bAo,bAo]);
  face([[x1,iy0,iz1],[x1,iy1,iz1],[ix1,iy1,z1],[ix1,iy0,z1]],[uvRect(midU(uvs.px),0,0),uvRect(midU(uvs.px),1,0),uvRect(midU(uvs.px),1,1),uvRect(midU(uvs.px),0,1)],[bAo,bAo,bAo,bAo]);
  face([[x0,iy1,iz1],[x0,iy0,iz1],[ix0,iy0,z1],[ix0,iy1,z1]],[uvRect(midU(uvs.nx),0,0),uvRect(midU(uvs.nx),1,0),uvRect(midU(uvs.nx),1,1),uvRect(midU(uvs.nx),0,1)],[bAo,bAo,bAo,bAo]);
  // 4 bottom horizontal edges
  face([[ix1,y0,iz0],[ix0,y0,iz0],[ix0,iy0,z0],[ix1,iy0,z0]],[uvRect(midU(uvs.ny),0,0),uvRect(midU(uvs.ny),1,0),uvRect(midU(uvs.ny),1,1),uvRect(midU(uvs.ny),0,1)],[0.70,0.70,0.62,0.62]);
  face([[ix0,y1,iz0],[ix1,y1,iz0],[ix1,iy1,z0],[ix0,iy1,z0]],[uvRect(midU(uvs.py),0,0),uvRect(midU(uvs.py),1,0),uvRect(midU(uvs.py),1,1),uvRect(midU(uvs.py),0,1)],[0.70,0.70,0.62,0.62]);
  face([[x1,iy1,iz0],[x1,iy0,iz0],[ix1,iy0,z0],[ix1,iy1,z0]],[uvRect(midU(uvs.px),0,0),uvRect(midU(uvs.px),1,0),uvRect(midU(uvs.px),1,1),uvRect(midU(uvs.px),0,1)],[0.70,0.70,0.62,0.62]);
  face([[x0,iy0,iz0],[x0,iy1,iz0],[ix0,iy1,z0],[ix0,iy0,z0]],[uvRect(midU(uvs.nx),0,0),uvRect(midU(uvs.nx),1,0),uvRect(midU(uvs.nx),1,1),uvRect(midU(uvs.nx),0,1)],[0.70,0.70,0.62,0.62]);
  // 8 corner triangles closing the bevel watertight
  const tri=(p0,p1,p2,r,a)=>{
   const n=unit(cross(sub(p1,p0),sub(p2,p0)));
   const u0=uvRect(r,0.5,0.5);
   const i0=vtx(p0,n,a,u0[0],u0[1]),i1=vtx(p1,n,a,u0[0],u0[1]),i2=vtx(p2,n,a,u0[0],u0[1]);
   index.push(i0,i1,i2);
  };
  tri([ix1,y0,iz1],[x1,iy0,iz1],[ix1,iy0,z1],uvs.ny,bAo);
  tri([x1,iy1,iz1],[ix1,y1,iz1],[ix1,iy1,z1],uvs.py,bAo);
  tri([ix0,y1,iz1],[x0,iy1,iz1],[ix0,iy1,z1],uvs.py,bAo);
  tri([x0,iy0,iz1],[ix0,y0,iz1],[ix0,iy0,z1],uvs.ny,bAo);
  tri([x1,iy0,iz0],[ix1,y0,iz0],[ix1,iy0,z0],uvs.ny,0.66);
  tri([ix1,y1,iz0],[x1,iy1,iz0],[ix1,iy1,z0],uvs.py,0.66);
  tri([x0,iy1,iz0],[ix0,y1,iz0],[ix0,iy1,z0],uvs.py,0.66);
  tri([ix0,y0,iz0],[x0,iy0,iz0],[ix0,iy0,z0],uvs.ny,0.66);
 }

 // Exact verified oak plank UV patches from crate 140 on mtl 150 (grain runs along v!).
 const UV={
  frontLo:[0.782,0.846,0.066,0.250,true],
  frontHi:[0.008,0.070,0.733,0.917,true],
  backLo: [0.871,0.935,0.685,0.869,true],
  backHi: [0.874,0.936,0.375,0.559,true],
  endPLo: [0.356,0.452,0.010,0.356,true],
  endPMd: [0.458,0.558,0.010,0.356,true],
  endPHi: [0.566,0.601,0.010,0.356,true],
  endNLo: [0.014,0.110,0.010,0.356,true],
  endNMd: [0.116,0.216,0.010,0.356,true],
  endNHi: [0.224,0.258,0.010,0.356,true],
  botOut: [0.295,0.575,0.525,0.668,false],
  topRim: [0.295,0.575,0.372,0.514,false],
  cleatP: [0.776,0.790,0.694,0.754,true],
  cleatN: [0.740,0.754,0.694,0.754,true],
  cleatTop:[0.739,0.745,0.800,0.860,true],
  cleatBot:[0.477,0.483,0.790,0.850,true],
  iron:   [0.677,0.685,0.250,0.258,false]
 };

 const {hx,z0,z1}=crateSpec.box,hy=tier===3?0.1925:crateSpec.box.hy;
 const ch=T.bevel;
 if(T.seams){
  // Build honest stacked oak courses with real plank seam V-grooves & subtle AO!
  // Lower course (z0 .. 0.145) + Upper course (0.147 .. z1) with recessed seam strip between.
  const zMid0=0.1445,zMid1=0.1475;
  slab(-hx,hx,-hy,hy,z0,zMid0,{
   ny:UV.frontLo,py:UV.backLo,px:UV.endPLo,nx:UV.endNLo,pz:UV.topRim,nz:UV.botOut
  },{ny:0.95,py:0.92,px:0.93,nx:0.93,pz:0.55,nz:0.58},ch);
  slab(-hx,hx,-hy,hy,zMid1,z1,{
   ny:UV.frontHi,py:UV.backHi,px:UV.endPMd,nx:UV.endNMd,pz:UV.topRim,nz:UV.botOut
  },{ny:0.96,py:0.93,px:0.94,nx:0.94,pz:0.78,nz:0.55},ch);
  // Darkened inner core joining the two courses inside the 3 mm V-groove seam (watertight!).
  const inset=0.004;
  slab(-hx+inset,hx-inset,-hy+inset,hy-inset,zMid0-0.002,zMid1+0.002,{
   ny:UV.frontLo,py:UV.backLo,px:UV.endPMd,nx:UV.endNMd,pz:UV.topRim,nz:UV.botOut
  },{ny:0.56,py:0.56,px:0.56,nx:0.56,pz:0.56,nz:0.56},0);
  // Extra upper plank reveal groove on the two short ends (matching 140's 3-board ends)
  if(tier===0){
   const zE=0.232;
   for(const side of [1,-1]){
    const xOut=side*hx,xIn=side*(hx-0.002);
    const uv=side>0?UV.endPHi:UV.endNHi;
    // Thin decorative battening bevel line on end walls near top
    if(side>0){
     face([[xOut,-hy+ch,zE-0.001],[xOut,hy-ch,zE-0.001],[xIn,hy-ch,zE],[xIn,-hy+ch,zE]],
      [uvRect(uv,0,0),uvRect(uv,1,0),uvRect(uv,1,1),uvRect(uv,0,1)],[0.64,0.64,0.52,0.52]);
    }else{
     face([[xOut,hy-ch,zE-0.001],[xOut,-hy+ch,zE-0.001],[xIn,-hy+ch,zE],[xIn,hy-ch,zE]],
      [uvRect(uv,0,0),uvRect(uv,1,0),uvRect(uv,1,1),uvRect(uv,0,1)],[0.64,0.64,0.52,0.52]);
    }
   }
  }
 }else{
  // Distant tier 3: clean solid box
  slab(-hx,hx,-hy,hy,z0,z1,{
   ny:UV.frontLo,py:UV.backLo,px:UV.endPMd,nx:UV.endNMd,pz:UV.topRim,nz:UV.botOut
  },{ny:0.94,py:0.91,px:0.92,nx:0.92,pz:0.78,nz:0.58},0);
 }

 // Front wrought-iron staple below latch 141 (-Y face)
 if(T.staple){
  const st=crateSpec.staple;
  slab(st.x0,st.x1,st.y0,st.y1,st.z0,st.z1,{
   ny:UV.iron,py:UV.iron,px:UV.iron,nx:UV.iron,pz:UV.iron,nz:UV.iron
  },{ny:0.78,py:0.55,px:0.72,nx:0.72,pz:0.84,nz:0.62},0.001);
 }

 // Oak cleats & bored rope-anchor bosses on both ends (+X and -X)
 const cl=crateSpec.cleat;
 for(const side of [1,-1]){
  const uvSide=side>0?UV.cleatP:UV.cleatN;
  const xA=side>0?cl.x0-0.002:-cl.xMid, xB=side>0?cl.xMid:-cl.x0+0.002;
  // Main horizontal oak cleat rail (stays <= 0.360, completely clear of curled fingers!)
  slab(xA,xB,cl.y0,cl.y1,cl.z0+0.003,cl.z1-0.003,{
   ny:uvSide,py:uvSide,px:uvSide,nx:uvSide,pz:UV.cleatTop,nz:UV.cleatBot
  },{ny:0.82,py:0.82,px:0.90,nx:0.90,pz:0.92,nz:0.66},min(ch,0.002));
  // Proud oak rope-anchor bosses at front (y=-0.132..-0.094) and rear (y=+0.094..+0.132)
  if(T.bosses){
   const bxA=side>0?cl.x0-0.002:-cl.xBoss, bxB=side>0?cl.xBoss:-cl.x0+0.002;
   for(const [by0,by1] of [[cl.y0,-cl.yBoss],[cl.yBoss,cl.y1]]){
    slab(bxA,bxB,by0,by1,cl.z0,cl.z1,{
     ny:uvSide,py:uvSide,px:uvSide,nx:uvSide,pz:UV.cleatTop,nz:UV.cleatBot
    },{ny:0.84,py:0.84,px:0.92,nx:0.92,pz:0.94,nz:0.65},min(ch,0.0025));
   }
  }
 }

 // Braided hemp rope handles on both ends (+X and -X), mapped cleanly to mtl 150's
 // braided rope UV strip (u in [0.942, 0.965], v advancing along rope length).
 function buildRope(side){
  const segs=T.ropeSegs,sides=T.ropeSides;
  const u0=0.9425,u1=0.9645,vStart=side>0?0.015:0.430,vSpan=0.380;
  const spine=[];
  for(let k=0;k<=segs;k++)spine.push(ropePoint(k/segs,side));
  // Cumulative arc length for uniform rope texture scale
  const dist=[0];
  for(let k=1;k<=segs;k++)dist.push(dist[k-1]+hypot(...sub(spine[k],spine[k-1])));
  const totalLen=dist[segs]||1;
  // Build smooth parallel-transport frame along the arch
  const rings=[];
  for(let k=0;k<=segs;k++){
   const p=spine[k];
   const prev=spine[max(0,k-1)],next=spine[min(segs,k+1)];
   const t=unit(sub(next,prev));
   // Reference outward vector: +side*X mixed slightly with +Z for stable non-twisting frame
   const ref=[side,0,0.25];
   const o=unit(add(ref,t,-dot(ref,t)));
   const s=cross(t,o);
   const uFrac=dist[k]/totalLen;
   // Slight swell right where rope enters the oak bore collars, taper tucked inside boss
   const endTaper=(k===0||k===segs)?0.78:1.0;
   const ring=[];
   for(let e=0;e<=sides;e++){
    const ang=2*PI*(e%sides)/sides;
    const braid=T.twist?T.twist*sin(3*ang+uFrac*28):0;
    const rad=ropeRadius*endTaper+braid;
    const d=add([o[0]*cos(ang),o[1]*cos(ang),o[2]*cos(ang)],s,sin(ang));
    const pt=add(p,d,rad);
    // Subtle AO: darker on underside and box-facing side, brighter on outer crest
    const ao=sat(0.76+0.18*(d[0]*side*0.6+d[2]*0.4)-0.10*(1-sin(uFrac*PI)));
    // Helical UV wrap within the braided rope strip
    const uu=u0+(u1-u0)*(e/sides);
    const vv=vStart+vSpan*uFrac;
    ring.push(vtx(pt,d,ao,uu,vv));
   }
   rings.push(ring);
  }
  for(let k=0;k<segs;k++){
   const a=rings[k],b=rings[k+1];
   for(let e=0;e<sides;e++){
    // (a[e+1]-a[e]) x (b[e]-a[e]) = s x t = +o (always outward on both +X and -X)
    index.push(a[e],a[e+1],b[e+1],a[e],b[e+1],b[e]);
   }
  }
  // Cap rope ends inside the oak bosses so the tube is strictly closed/watertight
  for(const [k,dir] of [[0,-1],[segs,1]]){
   const p=spine[k],t=unit(sub(spine[min(segs,k+1)],spine[max(0,k-1)]));
   const n=[t[0]*dir,t[1]*dir,t[2]*dir];
   const cId=vtx(p,n,0.55,(u0+u1)*.5,vStart+vSpan*(k/segs));
   const r=rings[k];
   for(let e=0;e<sides;e++){
    if(dir>0)index.push(cId,r[e],r[e+1]);
    else index.push(cId,r[e+1],r[e]);
   }
  }
  // Decorative hemp-rope collars/knots where the rope exits the front & rear oak bosses
  if(T.collars){
   for(const tc of [0.04,0.96]){
    const p=ropePoint(tc,side);
    const p0=ropePoint(max(0,tc-0.02),side),p1=ropePoint(min(1,tc+0.02),side);
    const t=unit(sub(p1,p0)),ref=[side,0,0.25],o=unit(add(ref,t,-dot(ref,t))),s=cross(t,o);
    const cSides=max(5,sides-2),cRings=[];
    for(let j=-1;j<=1;j++){
     const cp=add(p,t,j*0.005),cr=j===0?ropeRadius*1.26:ropeRadius*1.04;
     const ring=[];
     for(let e=0;e<=cSides;e++){
      const ang=2*PI*(e%cSides)/cSides;
      const d=add([o[0]*cos(ang),o[1]*cos(ang),o[2]*cos(ang)],s,sin(ang));
      ring.push(vtx(add(cp,d,cr),d,0.72,u0+(u1-u0)*(e/cSides),vStart+0.04+0.02*(j+1)));
     }
     cRings.push(ring);
    }
    for(let j=0;j<2;j++){
     const a=cRings[j],b=cRings[j+1];
     for(let e=0;e<cSides;e++){
      index.push(a[e],a[e+1],b[e+1],a[e],b[e+1],b[e]);
     }
    }
   }
  }
 }
 buildRope(1);
 buildRope(-1);

 const n=words.length/8;
 if(n>65534)throw Error('Crate mesh too fine');
 return {words:new Uint16Array(words),index:new Uint16Array(index),n,f:index.length/3,outside};
}
