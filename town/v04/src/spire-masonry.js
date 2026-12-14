import * as T from '../../../work/node_modules/three/build/three.module.js';

// Four nested index ranges share a single silhouette. With distance only the
// appliqué disappears. Cloisters, flying ribs and openings always stay open.
// Coordinates are in metres, about the original drum rather than world zero.
export const tau=2*Math.PI;
export const stone=[164,151,129,0],cream=[190,176,148,0],grey=[133,128,117,0],
  joint=[80,79,73,0],soffit=[96,89,75,0],shadow=[56,55,50,0],
  bronze=[152,105,50,1],gilt=[205,155,82,1],copper=[65,111,110,2],
  slate=[39,75,78,2],glass=[45,80,95,3],lamp=[108,95,61,4],
  watch=[44,65,75,6];
export function around(n,f,phase=0){
 for(let i=0;i<n;i++)f(phase+tau*i/n,i);
}
export function polar(a,r,z,x=0){
 return [r*Math.sin(a)+x*Math.cos(a),-r*Math.cos(a)+x*Math.sin(a),z];
}
export function masonry(){
 const pos=[],col=[],ranges=[[],[],[],[]];
 let indices=ranges[0];
 function detail(k){indices=ranges[k]}
 function point(p,t){
  const i=pos.length/3;
  pos.push(p[0],p[1],p[2]);col.push(t[0],t[1],t[2],t[3]);return i;
 }
 function face(a,b,c,d,t){
  const i=point(a,t);point(b,t);point(c,t);
  indices.push(i,i+1,i+2);
  if(d){point(d,t);indices.push(i,i+2,i+3)}
 }
 // A profile can fold back to make undercuts, returns and capstones.
 // The final entry of each segment gives the finish of that face.
 function turn(n,path,a=0,r=0,phase=0){
  const [ox,oy]=polar(a,r,0);
  function make(i){
   const [x,y]=polar(a+phase+(i-.5)*tau/n,1,0);
   return path.map(([z,w])=>[ox+w*x,oy+w*y,z]);
  }
  let left=make(0);
  for(let i=1;i<=n;i++){
   const right=make(i);
   for(let k=1;k<path.length;k++){
    const l=left[k-1],v=right[k-1],u=right[k],t=left[k],m=path[k][2];
    if(path[k-1][1]===0)face(l,u,t,null,m);
    else if(path[k][1]===0)face(l,v,t,null,m);
    else face(l,v,u,t,m);
   }
   left=right;
  }
 }
 function box(a,x,r,z,w,d,h,t,caps=true){
  const f=(u,v,b)=>polar(a,r+v*d*.5,z+b*h*.5,x+u*w*.5);
  const l=f(-1,1,-1),j=f(-1,-1,-1),v=f(1,1,-1),u=f(1,-1,-1);
  const L=f(-1,1,1),J=f(-1,-1,1),V=f(1,1,1),U=f(1,-1,1);
  face(l,v,V,L,t);face(u,j,J,U,t);face(j,l,L,J,t);face(v,u,U,V,t);
  if(caps){face(l,j,u,v,soffit);face(V,U,J,L,t)}
 }
 function plaque(a,x,r,z,w,h,t){
  face(polar(a,r,z-h*.5,x-w*.5),polar(a,r,z-h*.5,x+w*.5),polar(a,r,z+h*.5,x+w*.5),polar(a,r,z+h*.5,x-w*.5),t);
 }
 // Radial bridges with a rising, curved intrados. The coping is a distinct
 // extrusion, so light can catch its upper arris as the camera circles.
 function bridge(a,r0,z0,r1,z1,w,h,curve,m,n=4){
  function section(b){
   const r=r0+b*(r1-r0),z=z0+b*(z1-z0)+curve*(1-(1-b)**2-b);
   return [polar(a,r,z-h,-w),polar(a,r,z-h,w),polar(a,r,z,w),polar(a,r,z,-w)];
  }
  let l=section(0);
  for(let i=1;i<=n;i++){
   const v=section(i/n);
   for(let k=0;k<4;k++)face(l[k],v[k],v[(k+1)%4],l[(k+1)%4],k===0?soffit:m);
   l=v;
  }
 }
 // Sweep the archivolt in a tangent plane. The inner curve is cut all
 // the way through the wall, including the underside seen from the road.
 function arch(a,x,r,z,rx,ry,w,d,m,n=10,from=0,to=Math.PI){
  function curve(i,delta,y){
   const f=from+(to-from)*i/n;
   return polar(a,r+y,z+(ry+delta)*Math.sin(f),x+(rx+delta)*Math.cos(f));
  }
  for(let i=0;i<n;i++){
   const q=curve(i,0,0),v=curve(i,w,0),u=curve(i+1,w,0),s=curve(i+1,0,0);
   face(q,v,u,s,m);
   if(d>0){
    const Q=curve(i,0,-d),V=curve(i,w,-d),U=curve(i+1,w,-d),S=curve(i+1,0,-d);
    face(q,s,S,Q,soffit);face(u,v,V,U,m);face(Q,S,U,V,m);
   }
  }
 }
 function fan(a,x,r,z,rx,ry,t,n=12,full=true){
  const q=polar(a,r,z,x),v=i=>polar(a,r,z+ry*Math.sin(i),x+rx*Math.cos(i));
  const step=(full?tau:Math.PI)/n;
  for(let i=0;i<n;i++)face(q,v(step*i),v(step*(i+1)),null,t);
 }
 // Day and night use the same tracery. Type 5 can carry the window's
 // normalized coordinates in place of a constant glass pigment.
 function chapel(a,x,r,z,w,h,rise,seed){
  const pt=(u,v)=>{
   const colour=[Math.round(127.5*(u+1)),Math.min(255,Math.round(255*v/(h+rise))),seed,5];
   return point(polar(a,r,z+v,x+w*u),colour);
  };
  const l=pt(-1,0),b=pt(1,0),k=pt(1,h),j=pt(-1,h),f=pt(0,h);
  indices.push(l,b,k,l,k,j);
  let previous=k;
  for(let i=1;i<=8;i++){
   const v=Math.PI*i/8,next=i===8?j:pt(Math.cos(v),h+rise*Math.sin(v));
   indices.push(f,previous,next);previous=next;
  }
 }
 function line(a,r,x,z,u,y,w,t){
  const f=.5*w/Math.hypot(u-x,y-z),du=(y-z)*f,dv=(x-u)*f;
  face(polar(a,r,z+dv,x+du),polar(a,r,y+dv,u+du),polar(a,r,y-dv,u-du),polar(a,r,z-dv,x-du),t);
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('tint',new T.Uint8BufferAttribute(col,4,true));
  const steps=[];let n=0;
  for(const list of ranges)steps.push(n+=list.length);
  g.setIndex(new T.BufferAttribute(pos.length>196605?new Uint32Array(n):new Uint16Array(n),1));
  for(let i=0;i<4;i++)g.index.array.set(ranges[i],i?steps[i-1]:0);
  g.computeBoundingBox();g.computeBoundingSphere();
  g.userData.steps=steps;
  return g;
 }
 return {detail,face,turn,box,plaque,arch,bridge,fan,chapel,line,finish};
}

