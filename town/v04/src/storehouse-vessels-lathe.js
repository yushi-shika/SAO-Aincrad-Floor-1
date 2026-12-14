// Smooth-normal lathe, swept ribbon handles, and cooperage primitives for
// storehouse vessels. Uses craft.js indexed/face octahedral normal charts so
// ceramic vessels shade smoothly without faceting while coopered staves keep
// rectangular panel grain along their length.
const {PI,sin,cos,hypot,sqrt,max,min,abs}=Math;
const TAU=PI*2;

function unit3(x,y,z){
 const l=hypot(x,y,z)||1;
 return [x/l,y/l,z/l];
}

// Revolve a meridian profile into smooth-normal indexed bands grouped by
// material. Each row is [r, z, mat, crease?]. When crease is truthy the ring
// splits normals so turned lips, foot steps and glaze-stop beads stay crisp.
// Rows must traverse from bottom exterior up over the lip and down the inner
// throat (or close to r=0) so normals point consistently outward/inward.
export function revolve(k,rows,n,phase=0,wobble=null){
 // Split into smooth runs separated by crease flags or material changes that
 // request a break; within a run, vertices are shared per material segment.
 const m=rows.length;
 if(m<2)return;
 // Compute segment outward normals (dr, dz) -> outward normal in (r, z) plane:
 // Along increasing row index (going UP on exterior: dz > 0), outward normal
 // is (dz, -dr). Going DOWN on interior (dz < 0), (dz, -dr) points INWARD
 // toward the axis, which is exact for a hollow interior throat!
 const segN=[];
 for(let i=0;i<m-1;i++){
  const dr=rows[i+1][0]-rows[i][0],dz=rows[i+1][1]-rows[i][1];
  const l=hypot(dr,dz)||1;
  segN.push([dz/l,-dr/l]);
 }
 // Group consecutive segments of the same material into one indexed batch so
 // craft.js emits compact shared vertices with smooth normals.
 const groups=[];
 for(let i=0;i<m-1;i++){
  const mat=rows[i+1][2]??rows[i][2];
  const key=Array.isArray(mat)?mat[0]+'|'+mat[1]:String(mat);
  let g=groups[groups.length-1];
  if(!g||g.key!==key){g={key,mat,segs:[]};groups.push(g);}
  g.segs.push(i);
 }
 // Smooth meridian normal at row i for side (-1 = entering row i, +1 = leaving row i).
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
 const cs=[],sn=[];
 for(let j=0;j<n;j++){
  const a=phase+TAU*j/n;
  cs.push(cos(a));sn.push(sin(a));
 }
 for(const g of groups){
  const pts=[],nrms=[],tris=[];
  const ringCache=new Map();
  const addRing=(rowIdx,side)=>{
   const tag=rowIdx*3+(side+1);
   if(ringCache.has(tag))return ringCache.get(tag);
   const [r0,z0]=rows[rowIdx];
   const [nr,nz]=rowNormal(rowIdx,side);
   const start=pts.length;
   if(r0<=1e-6){
    pts.push([0,0,z0]);
    nrms.push([0,0,nz>=0?1:-1]);
    ringCache.set(tag,{start,pole:true});
    return {start,pole:true};
   }
   for(let j=0;j<n;j++){
    const a=phase+TAU*j/n;
    const rad=wobble?r0*wobble(a,z0,rowIdx):r0;
    const c=cs[j],s=sn[j];
    pts.push([rad*c,rad*s,z0]);
    nrms.push(unit3(nr*c,nr*s,nz));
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
  if(tris.length)k.indexed(pts,g.mat,nrms,tris);
 }
}

// Sweep a continuous smooth-normal elliptical strap or ribbed handle along a
// 3D spine in the XZ plane (or arbitrary 3D points). Each sample is
// [x, y, z, rx, ry] where rx is radial thickness (in the handle arch plane)
// and ry is lateral strap width (perpendicular to the arch plane). Optional
// groove adds a subtle ergonomic central flute along the outer back of the
// handle.
export function sweptStrap(k,samples,mat,segN=8,groove=.14){
 const m=samples.length;
 if(m<2)return;
 const pts=[],nrms=[],tris=[];
 const mid=samples[m>>1],p0=samples[0],p1=samples[m-1];
 const bow=[mid[0]-(p0[0]+p1[0])*.5,mid[1]-(p0[1]+p1[1])*.5,mid[2]-(p0[2]+p1[2])*.5];
 const frames=[];
 for(let i=0;i<m;i++){
  const p=samples[i];
  const a=samples[max(0,i-1)],b=samples[min(m-1,i+1)];
  const t=unit3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  // Binormal prefers +Y (lateral width of XZ-plane handle).
  let bx=0,by=1,bz=0;
  const d=t[0]*bx+t[1]*by+t[2]*bz;
  bx-=t[0]*d;by-=t[1]*d;bz-=t[2]*d;
  const bl=hypot(bx,by,bz);
  const B=bl>1e-5?[bx/bl,by/bl,bz/bl]:[1,0,0];
  // Normal N = B x T lies in the arch plane; align +N with outward bow.
  const N=unit3(B[1]*t[2]-B[2]*t[1],B[2]*t[0]-B[0]*t[2],B[0]*t[1]-B[1]*t[0]);
  frames.push({p,N,B});
 }
 const midN=frames[m>>1].N;
 if(midN[0]*bow[0]+midN[1]*bow[1]+midN[2]*bow[2]<0){
  for(const fr of frames){
   fr.N=[-fr.N[0],-fr.N[1],-fr.N[2]];
   fr.B=[-fr.B[0],-fr.B[1],-fr.B[2]];
  }
 }
 for(let i=0;i<m;i++){
  const {p,N,B}=frames[i];
  const rx=p[3],ry=p[4];
  for(let j=0;j<segN;j++){
   const ang=TAU*j/segN,ca=cos(ang),sa=sin(ang);
   // Subtle double-rib flute on outer back (ca > 0) for ceramic strap handles.
   const flute=groove&&ca>0?1-groove*ca*ca*cos(2*ang):1;
   const u=rx*ca*flute,v=ry*sa;
   pts.push([p[0]+N[0]*u+B[0]*v,p[1]+N[1]*u+B[1]*v,p[2]+N[2]*u+B[2]*v]);
   const nx=N[0]*(ca/rx)+B[0]*(sa/ry);
   const ny=N[1]*(ca/rx)+B[1]*(sa/ry);
   const nz=N[2]*(ca/rx)+B[2]*(sa/ry);
   nrms.push(unit3(nx,ny,nz));
  }
 }
 for(let i=0;i<m-1;i++){
  const r0=i*segN,r1=(i+1)*segN;
  for(let j=0;j<segN;j++){
   const j1=(j+1)%segN;
   tris.push(r0+j,r0+j1,r1+j1,r0+j,r1+j1,r1+j);
  }
 }
 k.indexed(pts,mat,nrms,tris);
}

// Smooth sculptural raised bead/medallion applied to a curved vessel wall.
// Uses authored outward normals so the medallion integrates cleanly with glaze.
export function reliefBoss(k,cx,cy,cz,nx,ny,nz,rx,ry,depth,mat,n=8){
 const N=unit3(nx,ny,nz);
 const up=abs(N[2])<.9?[0,0,1]:[1,0,0];
 const U=unit3(up[1]*N[2]-up[2]*N[1],up[2]*N[0]-up[0]*N[2],up[0]*N[1]-up[1]*N[0]);
 const V=unit3(N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]);
 const pts=[[cx+N[0]*depth,cy+N[1]*depth,cz+N[2]*depth]];
 const nrms=[N];
 const tris=[];
 for(let j=0;j<n;j++){
  const a=TAU*j/n,ca=cos(a),sa=sin(a);
  pts.push([
   cx+U[0]*rx*ca+V[0]*ry*sa,
   cy+U[1]*rx*ca+V[1]*ry*sa,
   cz+U[2]*rx*ca+V[2]*ry*sa
  ]);
  nrms.push(unit3(
   N[0]*.55+U[0]*ca*.8+V[0]*sa*.8,
   N[1]*.55+U[1]*ca*.8+V[1]*sa*.8,
   N[2]*.55+U[2]*ca*.8+V[2]*sa*.8
  ));
  tris.push(0,1+j,1+(j+1)%n);
 }
 k.indexed(pts,mat,nrms,tris);
}

// Cubic Catmull-Rom / Bezier helper for smooth graceful handle arches.
export function cubicCurve(p0,p1,p2,p3,steps,rStart,rMid,rEnd,wStart,wMid,wEnd){
 const out=[];
 for(let i=0;i<=steps;i++){
  const t=i/steps,u=1-t;
  const b0=u*u*u,b1=3*u*u*t,b2=3*u*t*t,b3=t*t*t;
  const x=b0*p0[0]+b1*p1[0]+b2*p2[0]+b3*p3[0];
  const y=b0*p0[1]+b1*p1[1]+b2*p2[1]+b3*p3[1];
  const z=b0*p0[2]+b1*p1[2]+b2*p2[2]+b3*p3[2];
  const bell=sin(PI*t);
  const rx=u*rStart+t*rEnd+(rMid-(rStart+rEnd)*.5)*bell;
  const ry=u*wStart+t*wEnd+(wMid-(wStart+wEnd)*.5)*bell;
  out.push([x,y,z,rx,ry]);
 }
 return out;
}
