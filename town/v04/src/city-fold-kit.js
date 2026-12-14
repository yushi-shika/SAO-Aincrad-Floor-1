// Smooth cloth, rope and hardware geometry packer for the town's HARD shader.
// Uses the exact 16-byte vertex layout (pointKey + uvOct) and released material IDs
// from parameters.bin so closed stalls share the town's GI, lanterns, sun cascades,
// wet-stone reflections, linen weave maps and stipple LOD fade with zero extra samplers.
const {abs,cos,sin,PI,max,min,round,hypot}=Math,TAU=2*PI;

// Released material table rows from parameters.bin (verified against survey.mjs).
export const stock={
 flax:{id:145,tile:.92},       // Textile • sun bleached flax (rough_linen, subtle translucency)
 coarse:{id:268,tile:.88},     // Exchange / coarse cloth (heavy matte unbleached linen, 0.971 normal)
 twine:{id:146,tile:.45},      // Textile • flax twine (natural hemp rope & tie cords)
 crimson:{id:144,tile:.89},    // Awning 0 crimson canvas (POMONA)
 teal:{id:162,tile:.89},       // Awning 1 deep teal canvas (MAJOLICA / FONTANA)
 ochre:{id:166,tile:.89},      // Awning 2 ochre canvas (FLORA)
 taupe:{id:161,tile:.89},      // Awning 3 warm taupe canvas
 mahogany:{id:165,tile:.89},   // Awning 4 mahogany canvas (SOLIS)
 slate:{id:167,tile:.89},      // Awning 5 slate-blue canvas (VERDE)
 madder:{id:269,tile:.88},     // Dyed coarse linen stripe (madder terracotta)
 indigo:{id:295,tile:.88},     // Dyed coarse linen stripe (dusty indigo-slate)
 forest:{id:298,tile:.88},     // Dyed coarse linen stripe (deep forest-teal)
 oak:{id:41,tile:1.71},        // M09 oiled oak (curtain rod, weighted hem-bar)
 chestnut:{id:62,tile:1.57},   // M10 chestnut (finials, side rods)
 iron:{id:37,tile:1},          // M07 deep bronze/iron (suspension straps)
 copper:{id:39,tile:1},        // Copper rivets / collars
 brass:{id:64,tile:1}          // M05 hammered brass (grommet rings, eyelets, ferrules, cleats)
};

export const matById=new Map(Object.values(stock).map(m=>[m.id,m]));

export function clothShape(){
 let p=new Float32Array(6144),nrm=new Float32Array(6144),uv=new Float32Array(4096);
 let key=new Uint16Array(2048),index=new Uint32Array(8192),n=0,m=0;
 const grow=(a,size)=>{
  if(size<=a.length)return a;
  let s=a.length;while(s<size)s*=2;
  const b=new a.constructor(s);b.set(a);return b;
 };
 const codeOf=(matId,sky)=>(matId&511)+512*round(127*min(1,max(0,sky)));

 function pushVert(pt,nr,st,matId,sky){
  p=grow(p,(n+1)*3);nrm=grow(nrm,(n+1)*3);uv=grow(uv,(n+1)*2);key=grow(key,n+1);
  p[3*n]=pt[0];p[3*n+1]=pt[1];p[3*n+2]=pt[2];
  const l=hypot(nr[0],nr[1],nr[2])||1;
  nrm[3*n]=nr[0]/l;nrm[3*n+1]=nr[1]/l;nrm[3*n+2]=nr[2]/l;
  uv[2*n]=st[0];uv[2*n+1]=st[1];
  key[n]=codeOf(matId,sky);
  return n++;
 }
 function pushTri(a,b,c){
  index=grow(index,m+3);
  index[m++]=a;index[m++]=b;index[m++]=c;
 }

 // Flat polygon (hardware straps, cleats, end caps).
 function face(points,mat,sky=.85,turn=false){
  const count=points.length;if(count<3)return;
  const a=points[0],b=points[1],c=points[count-1];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const len=hypot(nx,ny,nz);if(len<1e-12)return;
  nx/=len;ny/=len;nz/=len;
  const ax=abs(nx),ay=abs(ny),az=abs(nz);
  const j=az>=max(ax,ay)?0:ax>ay?1:0,k=az>=max(ax,ay)?1:2;
  const ids=[];
  for(const q of points){
   const s=q[j]/mat.tile,t=q[k]/mat.tile;
   ids.push(pushVert(q,[nx,ny,nz],turn?[t,s]:[s,t],mat.id,sky));
  }
  for(let i=2;i<count;i++)pushTri(ids[0],ids[i-1],ids[i]);
 }

 // Axis-aligned block with optional omitted faces.
 function box(x0,x1,y0,y1,z0,z1,mat,{open='',sky=.86,turn=false,under=.62,top=1}={}){
  const has=f=>!open.includes(f);
  if(has('x1'))face([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],mat,sky,turn);
  if(has('x0'))face([[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],mat,sky*.86,turn);
  if(has('y0'))face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],mat,sky*.92,turn);
  if(has('y1'))face([[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],mat,sky*.92,turn);
  if(has('z1'))face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],mat,min(1,sky*top),turn);
  if(has('z0'))face([[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]],mat,sky*under,turn);
 }

 // Smooth cloth grid with averaged vertex normals, arc-length warp/weft UVs,
 // and crisp material seams (vertices split only where adjacent quads differ in mtl
 // so flat-interpolated `mtl` never bleeds across woven borders).
 // evalFn(iu, iv, u, v) => { p:[x,y,z], sky:0..1 }
 // matFn(iu, iv, uMid, vMid) => material object from stock
 function grid(cols,rows,evalFn,matFn,{flip=false,wrapU=false,uvOffset=[0,0],tileScale=1}={}){
  const nu=cols+1,nv=rows+1;
  const pts=new Array(nv*nu),skies=new Float32Array(nv*nu);
  for(let j=0;j<nv;j++){
   const v=j/rows;
   for(let i=0;i<nu;i++){
    const u=i/cols;
    const res=evalFn(i,j,u,v);
    pts[j*nu+i]=res.p;
    skies[j*nu+i]=res.sky;
   }
  }
  // Arc-length UVs along columns (warp) and rows (weft) so rough_linen weave never stretches.
  const uCoord=new Float32Array(nv*nu),vCoord=new Float32Array(nv*nu);
  for(let j=0;j<nv;j++){
   let acc=0;uCoord[j*nu]=uvOffset[0];
   for(let i=1;i<nu;i++){
    const a=pts[j*nu+i-1],b=pts[j*nu+i];
    acc+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    uCoord[j*nu+i]=uvOffset[0]+acc;
   }
  }
  for(let i=0;i<nu;i++){
   let acc=0;vCoord[i]=uvOffset[1];
   for(let j=1;j<nv;j++){
    const a=pts[(j-1)*nu+i],b=pts[j*nu+i];
    acc+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    vCoord[j*nu+i]=uvOffset[1]+acc;
   }
  }
  // Smooth vertex normals from central differences across the full surface (continuous across material borders).
  const norms=new Array(nv*nu);
  for(let j=0;j<nv;j++){
   for(let i=0;i<nu;i++){
    const il=i>0?i-1:(wrapU?cols-1:0),ir=i<cols?i+1:(wrapU?1:cols);
    const jd=j>0?j-1:0,ju=j<rows?j+1:rows;
    const pl=pts[j*nu+il],pr=pts[j*nu+ir],pd=pts[jd*nu+i],pu=pts[ju*nu+i];
    const tx=pr[0]-pl[0],ty=pr[1]-pl[1],tz=pr[2]-pl[2];
    const bx=pu[0]-pd[0],by=pu[1]-pd[1],bz=pu[2]-pd[2];
    let nx=ty*bz-tz*by,ny=tz*bx-tx*bz,nz=tx*by-ty*bx;
    if(flip){nx=-nx;ny=-ny;nz=-nz}
    const l=hypot(nx,ny,nz);
    norms[j*nu+i]=l>1e-9?[nx/l,ny/l,nz/l]:[0,0,1];
   }
  }
  // Cache vertex index per (gridIndex, matId) so vertices are shared within each material region
  // and cleanly duplicated only along material boundaries.
  const vertCache=new Map();
  const getV=(idx,mat)=>{
   const k=idx*512+mat.id;
   let id=vertCache.get(k);
   if(id===undefined){
    const invTile=tileScale/mat.tile;
    id=pushVert(pts[idx],norms[idx],[uCoord[idx]*invTile,vCoord[idx]*invTile],mat.id,skies[idx]);
    vertCache.set(k,id);
   }
   return id;
  };
  const triOk=(ia,ib,ic)=>{
   const a=pts[ia],b=pts[ib],c=pts[ic];
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   return hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>1e-9;
  };
  for(let j=0;j<rows;j++){
   const vm=(j+.5)/rows;
   for(let i=0;i<cols;i++){
    const um=(i+.5)/cols;
    const mat=matFn(i,j,um,vm);
    const i00=j*nu+i,i10=j*nu+i+1,i11=(j+1)*nu+i+1,i01=(j+1)*nu+i;
    const a=getV(i00,mat),b=getV(i10,mat),c=getV(i11,mat),d=getV(i01,mat);
    if(flip){
     if(triOk(i00,i11,i10))pushTri(a,c,b);
     if(triOk(i00,i01,i11))pushTri(a,d,c);
    }else{
     if(triOk(i00,i10,i11))pushTri(a,b,c);
     if(triOk(i00,i11,i01))pushTri(a,c,d);
    }
   }
  }
 }

 // Swept smooth tube along a polyline (for ropes, curtain rods, hem-bars, cord tails).
 function tube(pts,radius,sides,mat,sky=.78,{capStart=true,capEnd=true,closed=false}={}){
  const count=pts.length;
  if(count<2)return;
  const rAt=typeof radius==='function'?radius:()=>radius;
  const sAt=typeof sky==='function'?sky:()=>sky;
  const rings=[],arc=new Float32Array(count);
  for(let i=1;i<count;i++){
   const a=pts[i-1],b=pts[i];
   arc[i]=arc[i-1]+hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  }
  let prevU=null;
  for(let i=0;i<count;i++){
   const p0=pts[i>0?i-1:(closed?count-2:0)];
   const p1=pts[i<count-1?i+1:(closed?1:count-1)];
   let tx=p1[0]-p0[0],ty=p1[1]-p0[1],tz=p1[2]-p0[2];
   const tl=hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
   let ux,uy,uz;
   if(!prevU){
    const ref=abs(tz)>.88?[1,0,0]:[0,0,1];
    ux=ty*ref[2]-tz*ref[1];uy=tz*ref[0]-tx*ref[2];uz=tx*ref[1]-ty*ref[0];
   }else{
    // Parallel transport to prevent twist along curved ropes.
    const dot=prevU[0]*tx+prevU[1]*ty+prevU[2]*tz;
    ux=prevU[0]-dot*tx;uy=prevU[1]-dot*ty;uz=prevU[2]-dot*tz;
   }
   const ul=hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;
   prevU=[ux,uy,uz];
   const vx=ty*uz-tz*uy,vy=tz*ux-tx*uz,vz=tx*uy-ty*ux;
   const rad=rAt(i/(count-1)),sk=sAt(i/(count-1)),pt=pts[i];
   const ring=[];
   for(let j=0;j<=sides;j++){
    const ang=TAU*j/sides,ca=cos(ang),sa=sin(ang);
    const nx=ux*ca+vx*sa,ny=uy*ca+vy*sa,nz=uz*ca+vz*sa;
    const pos=[pt[0]+rad*nx,pt[1]+rad*ny,pt[2]+rad*nz];
    ring.push(pushVert(pos,[nx,ny,nz],[arc[i]/mat.tile,(j/sides)*(TAU*rad)/mat.tile],mat.id,sk));
   }
   rings.push(ring);
  }
  for(let i=0;i<count-1;i++){
   const a=rings[i],b=rings[i+1];
   for(let j=0;j<sides;j++){
    pushTri(a[j],b[j],b[j+1]);
    pushTri(a[j],b[j+1],a[j+1]);
   }
  }
  if(!closed&&capStart){
   const d=[pts[0][0]-pts[1][0],pts[0][1]-pts[1][1],pts[0][2]-pts[1][2]];
   const cId=pushVert(pts[0],d,[0,0],mat.id,sAt(0));
   for(let j=0;j<sides;j++)pushTri(cId,rings[0][j+1],rings[0][j]);
  }
  if(!closed&&capEnd){
   const e=count-1,d=[pts[e][0]-pts[e-1][0],pts[e][1]-pts[e-1][1],pts[e][2]-pts[e-1][2]];
   const cId=pushVert(pts[e],d,[arc[e]/mat.tile,0],mat.id,sAt(1));
   for(let j=0;j<sides;j++)pushTri(cId,rings[e][j],rings[e][j+1]);
  }
 }

 // Smooth torus ring (brass curtain rings, eyelets, lashing collars).
 function ring(center,axisU,axisV,majorR,minorR,segs,sides,mat,sky=.84){
  const pts=[];
  for(let i=0;i<=segs;i++){
   const a=TAU*i/segs,ca=cos(a),sa=sin(a);
   pts.push([
    center[0]+majorR*(axisU[0]*ca+axisV[0]*sa),
    center[1]+majorR*(axisU[1]*ca+axisV[1]*sa),
    center[2]+majorR*(axisU[2]*ca+axisV[2]*sa)
   ]);
  }
  tube(pts,minorR,sides,mat,sky,{capStart:false,capEnd:false,closed:true});
 }

 // Small sculpted knot bead with true single-vertex poles (zero degenerate triangles).
 function knot(center,rx,ry,rz,mat,sky=.72){
  const lat=3,lon=5;
  const botId=pushVert([center[0],center[1],center[2]-rz],[0,0,-1],[.5,0],mat.id,sky*.78);
  const topId=pushVert([center[0],center[1],center[2]+rz],[0,0,1],[.5,1],mat.id,sky*.96);
  const rings=[];
  for(let j=1;j<lat;j++){
   const phi=(j/lat-.5)*PI,cp=cos(phi),sp=sin(phi),ringIds=[];
   for(let i=0;i<lon;i++){
    const th=TAU*i/lon,ct=cos(th),st=sin(th);
    const pos=[center[0]+rx*cp*ct,center[1]+ry*cp*st,center[2]+rz*sp];
    const nr=[cp*ct/(rx||1),cp*st/(ry||1),sp/(rz||1)];
    ringIds.push(pushVert(pos,nr,[i/lon,j/lat],mat.id,sky*(.86+.14*sp)));
   }
   rings.push(ringIds);
  }
  for(let i=0;i<lon;i++){
   const h=(i+1)%lon;
   pushTri(botId,rings[0][h],rings[0][i]);
   pushTri(topId,rings[rings.length-1][i],rings[rings.length-1][h]);
  }
  for(let j=0;j<rings.length-1;j++){
   for(let i=0;i<lon;i++){
    const h=(i+1)%lon;
    pushTri(rings[j][i],rings[j][h],rings[j+1][h]);
    pushTri(rings[j][i],rings[j+1][h],rings[j+1][i]);
   }
  }
 }

 // Smooth triangle fan from a single apex vertex to a closed ring of points (zero degenerate poles).
 function cap(apex,apexNrm,apexSky,ringPts,ringNrms,ringSkies,mat){
  const cId=pushVert(apex,apexNrm,[0,0],mat.id,apexSky);
  const ids=ringPts.map((pt,i)=>pushVert(pt,ringNrms[i],[(pt[0]-apex[0])/mat.tile,(pt[1]-apex[1])/mat.tile],mat.id,ringSkies[i]));
  for(let i=0;i<ids.length;i++){
   const h=(i+1)%ids.length;
   pushTri(cId,ids[i],ids[h]);
  }
 }

 function finish(){
  return {
   positions:p.slice(0,3*n),normals:nrm.slice(0,3*n),uv:uv.slice(0,2*n),
   key:key.slice(0,n),index:index.slice(0,m),points:n,faces:m/3
  };
 }
 return {face,box,grid,tube,ring,knot,cap,finish};
}

function octahedral(x,y,z){
 const s=1/(abs(x)+abs(y)+abs(z)||1);
 let u=x*s,v=y*s;
 if(z<0){const a=(1-abs(v))*(u<0?-1:1),b=(1-abs(u))*(v<0?-1:1);u=a;v=b}
 return [u*.5+.5,v*.5+.5];
}

export function pack(part){
 const {positions:p,normals:nr,uv,key,index,points}=part;
 const lo=[Infinity,Infinity,Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity];
 for(let i=0;i<points;i++){
  for(let k=0;k<3;k++){lo[k]=min(lo[k],p[3*i+k]);hi[k]=max(hi[k],p[3*i+k])}
  for(let k=0;k<2;k++){lo[3+k]=min(lo[3+k],uv[2*i+k]);hi[3+k]=max(hi[3+k],uv[2*i+k])}
 }
 const span=hi.map((v,k)=>max(1e-6,v-lo[k]));
 const words=new Uint16Array(points*8);
 for(let i=0;i<points;i++){
  for(let k=0;k<3;k++)words[8*i+k]=round(65535*(p[3*i+k]-lo[k])/span[k]);
  words[8*i+3]=key[i];
  for(let k=0;k<2;k++)words[8*i+4+k]=round(65535*(uv[2*i+k]-lo[3+k])/span[3+k]);
  const [a,b]=octahedral(nr[3*i],nr[3*i+1],nr[3*i+2]);
  words[8*i+6]=round(65535*a);words[8*i+7]=round(65535*b);
 }
 const centre=[0,1,2].map(k=>.5*(lo[k]+hi[k]));
 return {
  words,index:points<65536?new Uint16Array(index):index,base:lo,span,
  row:[lo[0],lo[1],lo[2],0,span[0],span[1],span[2],0,lo[3],lo[4],span[3],span[4]],
  centre,radius:.5*hypot(span[0],span[1],span[2]),points,faces:index.length/3
 };
}

export function unpackPoint(packed,i){
 const w=packed.words,{base,span}=packed;
 const e=[w[8*i+6]/65535*2-1,w[8*i+7]/65535*2-1];
 const nn=[e[0],e[1],1-abs(e[0])-abs(e[1])],t=max(0,-nn[2]);
 nn[0]+=nn[0]>=0?-t:t;nn[1]+=nn[1]>=0?-t:t;
 const l=hypot(...nn)||1;
 return {
  p:[0,1,2].map(k=>base[k]+span[k]*w[8*i+k]/65535),
  uv:[0,1].map(k=>base[3+k]+span[3+k]*w[8*i+4+k]/65535),
  n:nn.map(v=>v/l),material:w[8*i+3]%512,sky:(w[8*i+3]>>9)/127
 };
}

export function settle(pose,x,y,z){
 const [px,py,pz,qx,qy,qz,qw,sx,sy,sz]=pose;
 const a=x*sx,b=y*sy,c=z*sz;
 const tx=2*(qy*c-qz*b),ty=2*(qz*a-qx*c),tz=2*(qx*b-qy*a);
 return [px+a+qw*tx+qy*tz-qz*ty,py+b+qw*ty+qz*tx-qx*tz,pz+c+qw*tz+qx*ty-qy*tx];
}
