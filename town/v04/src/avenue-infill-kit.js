// Joinery and masonry for additions to the old town, written straight into
// the town's own vertex layout. The pack's materials, baked street light and
// both sun cascades then apply to a new part exactly as to its neighbours.
//
// Lengths are metres in the frame of the object the part is fixed to. As in
// compose.py, a face takes its texture from the two axes it lies in, divided
// by the tile of its material, so a new stone course continues the old one.
const {abs,sqrt,cos,sin,PI,max,min,round,hypot}=Math;

// Rows of the released parameter table. The numbers were matched to the
// colours in compose.py, interiors.py and weather.py (see the survey).
export const stock={
 plinth:{id:63,tile:2.52},     // M04 traces of limewash, the arcade's base and pier
 limestone:{id:66,tile:3.17},  // M01 chiselled champagne limestone
 portland:{id:78,tile:1.26},   // M20 scalloped Portland, the shop arches
 rail:{id:72,tile:2.5},        // M24 oak rail, boards run along U
 plank:{id:41,tile:1.71},      // M09 oiled oak, boards run along U
 chestnut:{id:62,tile:1.57},   // M10 chestnut, no direction
 cedar:{id:65,tile:2.79},      // cedar panelling, boards run along V
 shutter:{id:86,tile:2.55},    // blue shutters of the covered market
 limewash:{id:95,tile:2.41},   // smoky limewash of the store rooms
 bronze:{id:37,tile:1},        // M07 deep bronze, the town's ironwork
 brass:{id:64,tile:1},         // M05 hammered brass
 slate:{id:92,tile:3.54},      // grey roof slate of the avenue houses
 soil:{id:99,tile:1}           // bed soil of the limestone planters
};

export function shape(){
 let p=new Float32Array(3072),nrm=new Float32Array(3072),uv=new Float32Array(2048),key=new Uint16Array(1024),index=new Uint32Array(4096),n=0,m=0;
 const grow=(a,size)=>{if(size<=a.length)return a;let s=a.length;while(s<size)s*=2;const b=new a.constructor(s);b.set(a);return b};
 // One flat polygon. `sky` is the share of open sky the face sees, kept in
 // the same seven bits as the baked occlusion of the pack. `turn` lays the
 // texture across the face for a member that runs the other way.
 function face(points,mat,sky=.92,turn=false){
  const count=points.length;
  if(count<3)return;
  const a=points[0],b=points[1],c=points[count-1];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const len=hypot(nx,ny,nz);
  if(len<1e-12)return;
  nx/=len;ny/=len;nz/=len;
  const ax=abs(nx),ay=abs(ny),az=abs(nz);
  const j=az>=max(ax,ay)?0:ax>ay?1:0,k=az>=max(ax,ay)?1:2;
  p=grow(p,(n+count)*3);nrm=grow(nrm,(n+count)*3);uv=grow(uv,(n+count)*2);key=grow(key,n+count);
  index=grow(index,m+3*(count-2));
  for(let i=2;i<count;i++){index[m++]=n;index[m++]=n+i-1;index[m++]=n+i}
  const code=mat.id+512*round(127*min(1,max(0,sky)));
  for(const q of points){
   p[3*n]=q[0];p[3*n+1]=q[1];p[3*n+2]=q[2];
   nrm[3*n]=nx;nrm[3*n+1]=ny;nrm[3*n+2]=nz;
   const s=q[j]/mat.tile,t=q[k]/mat.tile;
   uv[2*n]=turn?t:s;uv[2*n+1]=turn?s:t;
   key[n++]=code;
  }
 }
 // Axis-aligned block between two corners. `open` names faces that are
 // buried in a wall or in the next member: x0 x1 y0 y1 z0 z1.
 function box(x0,x1,y0,y1,z0,z1,mat,{open='',sky=.92,turn=false,under=.62,top=1}={}){
  const has=f=>!open.includes(f);
  if(has('x1'))face([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],mat,sky,turn);
  if(has('x0'))face([[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],mat,sky*.8,turn);
  if(has('y0'))face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],mat,sky*.9,turn);
  if(has('y1'))face([[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],mat,sky*.9,turn);
  if(has('z1'))face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],mat,min(1,sky*top),turn);
  if(has('z0'))face([[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]],mat,sky*under,turn);
 }
 // A straight bar of n sides between two points, for pintles and rings.
 function rod(a,b,r,mat,sides=6,sky=.9){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d);
  if(l<1e-9)return;
  const w=d.map(v=>v/l),t=abs(w[2])>.9?[1,0,0]:[0,0,1];
  let u=[w[1]*t[2]-w[2]*t[1],w[2]*t[0]-w[0]*t[2],w[0]*t[1]-w[1]*t[0]];
  const ul=hypot(...u);u=u.map(v=>v/ul);
  const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  const ring=o=>Array.from({length:sides},(_,i)=>{const c=cos(2*PI*i/sides)*r,s=sin(2*PI*i/sides)*r;return [o[0]+u[0]*c+v[0]*s,o[1]+u[1]*c+v[1]*s,o[2]+u[2]*c+v[2]*s]});
  const lo=ring(a),hi=ring(b);
  for(let i=0;i<sides;i++){const k=(i+1)%sides;face([lo[i],lo[k],hi[k],hi[i]],mat,sky)}
  face(hi,mat,sky);face(lo.slice().reverse(),mat,sky);
 }
 const mark=()=>m;
 function finish(){
  return {positions:p.slice(0,3*n),normals:nrm.slice(0,3*n),uv:uv.slice(0,2*n),key:key.slice(0,n),index:index.slice(0,m),points:n,faces:m/3};
 }
 return {face,box,rod,mark,finish};
}

function octahedral(x,y,z){
 const s=1/(abs(x)+abs(y)+abs(z)||1);
 let u=x*s,v=y*s;
 if(z<0){const a=(1-abs(v))*(u<0?-1:1),b=(1-abs(u))*(v<0?-1:1);u=a;v=b}
 return [u*.5+.5,v*.5+.5];
}
// The town's sixteen-byte vertex: position and texture are fractions of the
// bounds stored in the shape table, the normal is octahedral, and the last
// word of the first half holds the material with its sky share.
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
 return {words,index:points<65536?new Uint16Array(index):index,base:lo,span,
  // One row of the shape table: bounds, no wind, and the texture frame.
  row:[lo[0],lo[1],lo[2],0,span[0],span[1],span[2],0,lo[3],lo[4],span[3],span[4]],
  centre,radius:.5*hypot(span[0],span[1],span[2]),points,faces:index.length/3};
}
// Read a packed vertex back. Only the checks use this.
export function unpackPoint(packed,i){
 const w=packed.words,{base,span}=packed;
 const e=[w[8*i+6]/65535*2-1,w[8*i+7]/65535*2-1];
 const nn=[e[0],e[1],1-abs(e[0])-abs(e[1])],t=max(0,-nn[2]);
 nn[0]+=nn[0]>=0?-t:t;nn[1]+=nn[1]>=0?-t:t;
 const l=hypot(...nn);
 return {p:[0,1,2].map(k=>base[k]+span[k]*w[8*i+k]/65535),uv:[0,1].map(k=>base[3+k]+span[3+k]*w[8*i+4+k]/65535),
  n:nn.map(v=>v/l),material:w[8*i+3]%512,sky:(w[8*i+3]>>9)/127};
}
// Quaternion of a turn about the vertical and its use on a local point.
export function settle(pose,x,y,z){
 const [px,py,pz,qx,qy,qz,qw,sx,sy,sz]=pose;
 const a=x*sx,b=y*sy,c=z*sz;
 const tx=2*(qy*c-qz*b),ty=2*(qz*a-qx*c),tz=2*(qx*b-qy*a);
 return [px+a+qw*tx+qy*tz-qz*ty,py+b+qw*ty+qz*tx-qx*tz,pz+c+qw*tz+qx*ty-qy*tx];
}
