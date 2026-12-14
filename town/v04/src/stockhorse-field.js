// A body as one blended distance field, and the structured skins cast on
// it. Bones and muscle bellies are rounded cones and ellipsoids joined with
// a polynomial smooth minimum, so a shoulder runs into the ribs without a
// seam. Each limb is then sampled along rays from its own axis. Two limbs
// that meet lie on the same level surface. The one that does not own a
// point passes just under the one that does.
const {sqrt,abs,min,max,cos,sin,hypot,PI}=Math;
const tau=2*PI;

export function makeField(groups){
 // Flat records. kind 0 rounded cone, 1 ellipsoid with its own axes.
 const add=[],cut=[];
 const lows=new Float64Array(groups);
 function cone(a,b,r1,r2,k,g,list=add){
  const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],l2=bx*bx+by*by+bz*bz;
  if(l2<1e-10)return ball(a,max(r1,r2),k,g,list);
  const rr=r1-r2,span=sqrt(l2);
  list.push({kind:0,ax:a[0],ay:a[1],az:a[2],bx,by,bz,l2,rr,a2:l2-rr*rr,il2:1/l2,r1,r2,k,g,
   cx:a[0]+bx*.5,cy:a[1]+by*.5,cz:a[2]+bz*.5,reach:span*.5+max(r1,r2)});
 }
 function ball(c,r,k,g,list=add){
  list.push({kind:2,cx:c[0],cy:c[1],cz:c[2],r,k,g,reach:r});
 }
 // axes: three orthonormal rows. radii along each of them.
 function ellipsoid(c,radii,axes,k,g,list=add){
  const [u,v,w]=axes||[[1,0,0],[0,1,0],[0,0,1]];
  list.push({kind:1,cx:c[0],cy:c[1],cz:c[2],ux:u[0],uy:u[1],uz:u[2],vx:v[0],vy:v[1],vz:v[2],wx:w[0],wy:w[1],wz:w[2],
   ia:1/radii[0],ib:1/radii[1],ic:1/radii[2],k,g,
   reach:max(radii[0],radii[1],radii[2]),low:min(radii[0],radii[1],radii[2])});
 }
 function distance(q,x,y,z){
  if(q.kind===2){const dx=x-q.cx,dy=y-q.cy,dz=z-q.cz;return sqrt(dx*dx+dy*dy+dz*dz)-q.r}
  if(q.kind===1){
   const dx=x-q.cx,dy=y-q.cy,dz=z-q.cz;
   const a=(dx*q.ux+dy*q.uy+dz*q.uz)*q.ia,b=(dx*q.vx+dy*q.vy+dz*q.vz)*q.ib,c=(dx*q.wx+dy*q.wy+dz*q.wz)*q.ic;
   const k0=sqrt(a*a+b*b+c*c);
   if(k0<1e-7)return -q.low;
   const e=a*q.ia,f=b*q.ib,g=c*q.ic;
   return k0*(k0-1)/sqrt(e*e+f*f+g*g);
  }
  const px=x-q.ax,py=y-q.ay,pz=z-q.az;
  const yy=px*q.bx+py*q.by+pz*q.bz,zz=yy-q.l2;
  const ex=px*q.l2-q.bx*yy,ey=py*q.l2-q.by*yy,ez=pz*q.l2-q.bz*yy;
  const x2=ex*ex+ey*ey+ez*ez,y2=yy*yy*q.l2,z2=zz*zz*q.l2;
  const kk=(q.rr<0?-1:1)*q.rr*q.rr*x2;
  if((zz<0?-1:1)*q.a2*z2>kk)return sqrt(x2+z2)*q.il2-q.r2;
  if((yy<0?-1:1)*q.a2*y2<kk)return sqrt(x2+y2)*q.il2-q.r1;
  return (sqrt(x2*q.a2*q.il2)+yy*q.rr)*q.il2-q.r1;
 }
 let calls=0;
 // lows[g] keeps the nearest unblended member of each group. It is only
 // exact within 12 cm of the surface, which is where ownership is read.
 function value(x,y,z){
  calls++;
  let acc=1e9;
  for(let i=0;i<groups;i++)lows[i]=1e9;
  for(let i=0;i<add.length;i++){
   const q=add[i];
   const dx=x-q.cx,dy=y-q.cy,dz=z-q.cz;
   let t=acc+q.k;if(t<.12)t=.12;
   t+=q.reach;
   if(dx*dx+dy*dy+dz*dz>t*t)continue;
   const d=distance(q,x,y,z);
   if(d<lows[q.g])lows[q.g]=d;
   if(acc>1e8){acc=d;continue}
   const gap=acc>d?acc-d:d-acc;
   if(gap>=q.k){if(d<acc)acc=d;continue}
   const h=(q.k-gap)/q.k;
   acc=(acc<d?acc:d)-h*h*h*q.k*(1/6);
  }
  for(let i=0;i<cut.length;i++){
   const q=cut[i];
   const dx=x-q.cx,dy=y-q.cy,dz=z-q.cz,t=q.k-acc+q.reach;
   if(t<=0||dx*dx+dy*dy+dz*dz>t*t)continue;
   const d=-distance(q,x,y,z);
   const gap=acc>d?acc-d:d-acc;
   if(gap>=q.k){if(d>acc)acc=d;continue}
   const h=(q.k-gap)/q.k;
   acc=(acc>d?acc:d)+h*h*h*q.k*(1/6);
  }
  return acc;
 }
 // How far the point lies in another limb's keeping (metres, about).
 function foreign(g,also=-1){
  let mine=lows[g],other=1e9;
  if(also>=0)mine=min(mine,lows[also]);
  for(let i=0;i<groups;i++)if(i!==g&&i!==also&&lows[i]<other)other=lows[i];
  return mine-other;
 }
 function normal(x,y,z,h=.0016,f0=null){
  let a,b,c;
  if(f0!==null){a=value(x+h,y,z)-f0;b=value(x,y+h,z)-f0;c=value(x,y,z+h)-f0}
  else{a=value(x+h,y,z)-value(x-h,y,z);b=value(x,y+h,z)-value(x,y-h,z);c=value(x,y,z+h)-value(x,y,z-h)}
  const s=1/(sqrt(a*a+b*b+c*c)||1);
  return [a*s,b*s,c*s];
 }
 // First exit along a ray that starts inside. NaN beyond the limit.
 function exit(o,d,limit,guess=0){
  let t=guess>0?guess*.82:0,inside=0;
  let f=value(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t);
  if(f>=0){
   if(t===0)return NaN;
   t=0;f=value(o[0],o[1],o[2]);
   if(f>=0)return NaN;
  }
  let fi=f;
  for(let n=0;n<80;n++){
   inside=t;fi=f;
   t+=max(-f*.72,.0035);
   if(t>limit)return NaN;
   f=value(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t);
   if(f>=0)break;
  }
  if(f<0)return NaN;
  let lo=inside,hi=t,flo=fi,fhi=f;
  for(let n=0;n<6&&hi-lo>.00008;n++){
   let m=lo+(hi-lo)*(-flo/(fhi-flo));
   if(n>2)m=.5*(lo+hi);
   const fm=value(o[0]+d[0]*m,o[1]+d[1]*m,o[2]+d[2]*m);
   if(fm<0){lo=m;flo=fm}else{hi=m;fhi=fm}
   if(abs(fm)<.00004)return m;
  }
  return lo+(hi-lo)*(-flo/((fhi-flo)||1));
 }
 // First entry along a ray that starts outside.
 function entry(o,d,limit){
  let t=0,f=value(o[0],o[1],o[2]),last=0,fl=f;
  if(f<=0)return 0;
  for(let n=0;n<90;n++){
   last=t;fl=f;
   t+=max(f*.8,.0012);
   if(t>limit)return NaN;
   f=value(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t);
   if(f<=0)break;
  }
  if(f>0)return NaN;
  let lo=last,hi=t,flo=fl,fhi=f;
  for(let n=0;n<7&&hi-lo>.0001;n++){
   const m=.5*(lo+hi),fm=value(o[0]+d[0]*m,o[1]+d[1]*m,o[2]+d[2]*m);
   if(fm>0){lo=m;flo=fm}else{hi=m;fhi=fm}
  }
  return lo+(hi-lo)*(flo/((flo-fhi)||1));
 }
 return {cone,ball,ellipsoid,carve:{cone:(a,b,r1,r2,k)=>cone(a,b,r1,r2,k,0,cut),ball:(c,r,k)=>ball(c,r,k,0,cut),
  ellipsoid:(c,r,axes,k)=>ellipsoid(c,r,axes,k,0,cut)},value,foreign,normal,exit,entry,lows,
  inside:(x,y,z)=>add.map((q,i)=>[i,q.g,q.kind,+distance(q,x,y,z).toFixed(3)]).filter(r=>r[3]<.01),
  get calls(){return calls},get size(){return add.length+cut.length}};
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const unit=a=>{const s=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*s,a[1]*s,a[2]*s]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const vec={sub,mix,unit,cross,add:(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>hypot(a[0],a[1],a[2])};

// rings: [{o,u,v,lean?,w?,limit}] — rays are u cos t + v sin t, tipped by
// `lean` towards w for the rounded ends. A ring shares its angles with its
// neighbours. `poles` closes the first and/or last ring on the axis.
// Returns a grid of {p,n,far} (or null) and the quads that survive.
export function skin(F,rings,count,{limit=.6,phase=0,head=null,tail=null,dip=.014,lap=.04,reach=.1,foreign=null,covered=null,warp=null,graze=.3,square=.3,jump=0}={}){
 const vertex=(o,d,r)=>{
  const p=[o[0]+d[0]*r,o[1]+d[1]*r,o[2]+d[2]*r];
  // foreign(p) > 0: metres into a neighbour's keeping.
  const f0=F.value(p[0],p[1],p[2]),far=foreign?foreign(p):-1;
  const n=F.normal(p[0],p[1],p[2],.0016,f0);
  const facing=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];
  // Past its own border a skin is kept only where it was met squarely.
  return {p,n,far,r,d,thin:facing<(far>.004?(typeof square==='function'?square():square):graze),under:covered?covered(p):false};
 };
 const grid=[];
 for(let i=0;i<rings.length;i++){
  const R=rings[i],row=[];
  let guess=0;
  for(let j=0;j<count;j++){
   let t=tau*(j+phase)/count;
   if(warp)t=warp(t);
   const c=cos(t),s=sin(t);
   let d=[R.u[0]*c+R.v[0]*s,R.u[1]*c+R.v[1]*s,R.u[2]*c+R.v[2]*s];
   if(R.lean){
    const cl=cos(R.lean),sl=sin(R.lean);
    d=[d[0]*cl+R.w[0]*sl,d[1]*cl+R.w[1]*sl,d[2]*cl+R.w[2]*sl];
   }
   const above=grid[i-1]?.[j];
   const reach=R.limit??limit,r=F.exit(R.o,d,reach,guess||(above?above.r:0));
   if(!(r>0)){
    // The ray never left the body: it ran on into a neighbouring limb.
    // Keep the skin closed with a point sunk on that ray, where the
    // neighbour's own skin covers it.
    const deep=min(.12,reach*.4),p=[R.o[0]+d[0]*deep,R.o[1]+d[1]*deep,R.o[2]+d[2]*deep];
    row.push(F.value(p[0],p[1],p[2])<-.004?{p,n:d,far:0,r:deep,d,thin:false,under:false,sunk:true}:null);
    guess=0;continue;
   }
   row.push(vertex(R.o,d,r));guess=r;
  }
  grid.push(row);
 }
 const cap=(R,sign)=>{
  if(!R)return null;
  const d=[R.w[0]*sign,R.w[1]*sign,R.w[2]*sign],r=F.exit(R.o,d,R.limit??limit);
  return r>0?vertex(R.o,d,r):null;
 };
 const first=head?cap(rings[0],-1):null,last=tail?cap(rings.at(-1),1):null;
 // Pass under the neighbour that owns this part of the surface.
 // Both skins stay true for `lap` metres past the join, so no groove forms.
 const shed=lap+reach;
 const settle=v=>{
  if(!v||v.done||!(v.far>lap||v.under))return;
  const s=v.under?dip:min(dip,(v.far-lap)*.65);
  v.p=[v.p[0]-v.n[0]*s,v.p[1]-v.n[1]*s,v.p[2]-v.n[2]*s];v.done=true;
 };
 for(const row of grid)row.forEach(settle);
 settle(first);settle(last);
 // With `jump`, a quad whose rays end at very different depths spans two
 // bodies and is left to the one that meets it squarely.
 const quads=[],lost=v=>v.thin&&v.far>.004;
 for(let i=1;i<grid.length;i++)for(let j=0;j<count;j++){
  const l=(j+1)%count,a=grid[i-1][j],b=grid[i-1][l],c=grid[i][l],d=grid[i][j];
  if(!a||!b||!c||!d)continue;
  // A ray that only brushes a neighbour's limb would stretch a web to it.
  if(lost(a)||lost(b)||lost(c)||lost(d))continue;
  if(a.under&&b.under&&c.under&&d.under)continue;
  if(a.sunk&&b.sunk&&c.sunk&&d.sunk)continue;
  if(max(a.far,b.far,c.far,d.far)>shed)continue;
  if(jump&&!(a.sunk||b.sunk||c.sunk||d.sunk)&&max(a.r,b.r,c.r,d.r)>jump*min(a.r,b.r,c.r,d.r))continue;
  quads.push({v:[a,b,c,d],i,j});
 }
 const fan=(pole,row,i,flip)=>{
  if(!pole)return;
  for(let j=0;j<count;j++){
   const l=(j+1)%count,a=row[j],b=row[l];
   if(!a||!b||lost(a)||lost(b)||(a.under&&b.under&&pole.under)||max(a.far,b.far,pole.far)>shed)continue;
   quads.push({v:flip?[pole,b,a]:[pole,a,b],i,j});
  }
 };
 fan(first,grid[0],0,false);fan(last,grid.at(-1),grid.length,true);
 return {grid,quads,first,last};
}

// Rings along a polyline. Each plane is square to the smoothed axis unless
// the station brings its own (u,v). `up` fixes where angle zero points.
export function along(points,up=[0,0,1],{limits=null,fix=null}={}){
 const rings=[];
 for(let i=0;i<points.length;i++){
  const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
  let w=unit(sub(b,a));
  if(fix)w=fix(w,i);
  let u=cross(up,w);
  if(hypot(...u)<1e-5)u=[1,0,0];
  u=unit(u);
  const v=cross(w,u);
  rings.push({o:points[i],u,v,w,limit:limits?.[i]});
 }
 return rings;
}
// Extra rings at one end that fan from the last origin towards the axis.
export function crown(ring,leans,sign=1){
 return leans.map(a=>({...ring,lean:a*sign}));
}
// A small relief cast from outside, along -n, on an ellipse of the surface.
// The outermost ring lies on the body. Used for the lids and nostrils.
export function relief(F,c,n,u,half,rounds,count,{above=.03,depth=.07,bias=1}={}){
 n=unit(n);
 u=unit(sub(u,[n[0]*vec.dot(u,n),n[1]*vec.dot(u,n),n[2]*vec.dot(u,n)]));
 const v=cross(n,u),grid=[];
 const cast=(a,b)=>{
  const o=[c[0]+u[0]*a+v[0]*b+n[0]*above,c[1]+u[1]*a+v[1]*b+n[1]*above,c[2]+u[2]*a+v[2]*b+n[2]*above];
  const t=F.entry(o,[-n[0],-n[1],-n[2]],above+depth);
  // A start already inside another limb says nothing about this surface.
  if(!(t>0))return null;
  const p=[o[0]-n[0]*t,o[1]-n[1]*t,o[2]-n[2]*t];
  return {p,n:F.normal(p[0],p[1],p[2],.0009),a,b,far:0};
 };
 const centre=cast(0,0);
 for(let i=1;i<=rounds;i++){
  const rho=(i/rounds)**bias,row=[];
  for(let j=0;j<count;j++){
   const t=tau*j/count;
   const q=cast(half[0]*rho*cos(t),half[1]*rho*sin(t));
   if(q)q.rho=rho;
   row.push(q);
  }
  grid.push(row);
 }
 const quads=[];
 for(let j=0;j<count;j++){
  const l=(j+1)%count,a=grid[0][j],b=grid[0][l];
  if(centre&&a&&b)quads.push({v:[centre,a,b],i:0,j});
 }
 for(let i=1;i<rounds;i++)for(let j=0;j<count;j++){
  const l=(j+1)%count,a=grid[i-1][j],b=grid[i-1][l],cc=grid[i][l],d=grid[i][j];
  if(a&&b&&cc&&d)quads.push({v:[a,b,cc,d],i,j});
 }
 // Inside test for the coarse skin underneath: >0 means covered.
 const cover=p=>{
  const d=sub(p,c),a=vec.dot(d,u)/half[0],b=vec.dot(d,v)/half[1],h=vec.dot(d,n);
  if(abs(h)>above+depth)return -1;
  return (.93-hypot(a,b))*min(half[0],half[1]);
 };
 return {grid,quads,centre,cover,u,v,n};
}
