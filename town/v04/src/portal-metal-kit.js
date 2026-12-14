// Turned and forged door furniture. Every face carries an authored normal,
// so a shallow dome reads as one surface and a moulding keeps its arris.
// Local X is east, -Y faces out of the door, Z is up. Metres throughout.
const {sin,cos,hypot,PI,exp,abs}=Math;
export const tau=PI*2;
// The door's own palette, as surveyed from the packed leaves.
export const gilt=['gold','#b58c4a'],oldGilt=['gold','#a58452'],teal=['jewel','#3a7b73'];
export const bronze=['brass','#73523a'],umber=['brass','#845229'],dark=['brass','#57402f'];

const unit=(x,y,z)=>{const k=1/(hypot(x,y,z)||1);return [x*k,y*k,z*k]};
// Revolve [along, radius, finish] about any axis. A crease is kept where
// two segments meet at more than about 50 degrees, as on a lathe-cut bead.
export function turn(k,origin,axis,u,v,path,n,phase=0){
 const count=path.length-1,normal=[];
 for(let i=1;i<=count;i++){
  const dt=path[i][0]-path[i-1][0],dr=path[i][1]-path[i-1][1],l=hypot(dt,dr)||1;
  normal[i]=[-dr/l,dt/l];
 }
 const blend=(a,b)=>{
  if(!a||!b||a[0]*b[0]+a[1]*b[1]<.64)return b||a;
  const l=hypot(a[0]+b[0],a[1]+b[1]);return [(a[0]+b[0])/l,(a[1]+b[1])/l];
 };
 const ring=(t,r,a)=>{
  const c=cos(a),s=sin(a);
  return [origin[0]+axis[0]*t+(u[0]*c+v[0]*s)*r,origin[1]+axis[1]*t+(u[1]*c+v[1]*s)*r,origin[2]+axis[2]*t+(u[2]*c+v[2]*s)*r];
 };
 const lean=(m,a)=>{
  const c=cos(a),s=sin(a);
  return [axis[0]*m[0]+(u[0]*c+v[0]*s)*m[1],axis[1]*m[0]+(u[1]*c+v[1]*s)*m[1],axis[2]*m[0]+(u[2]*c+v[2]*s)*m[1]];
 };
 for(let i=1;i<=count;i++){
  const [t0,r0]=path[i-1],[t1,r1,mat]=path[i];
  let lo=blend(normal[i-1],normal[i]),hi=blend(normal[i+1],normal[i]);
  // A rounded crown ends square to the axis.
  if(r0<=0&&abs(lo[0])>.3)lo=[Math.sign(lo[0]),0];
  if(r1<=0&&abs(hi[0])>.3)hi=[Math.sign(hi[0]),0];
  for(let j=0;j<n;j++){
   const a=phase+tau*j/n,b=phase+tau*(j+1)/n,m=(a+b)/2;
   if(r0<=0)k.face([ring(t0,0,m),ring(t1,r1,a),ring(t1,r1,b)],mat,[lean(lo,m),lean(hi,a),lean(hi,b)]);
   else if(r1<=0)k.face([ring(t0,r0,a),ring(t0,r0,b),ring(t1,0,m)],mat,[lean(lo,a),lean(lo,b),lean(hi,m)]);
   else k.face([ring(t0,r0,a),ring(t0,r0,b),ring(t1,r1,b),ring(t1,r1,a)],mat,[lean(lo,a),lean(lo,b),lean(hi,b),lean(hi,a)]);
  }
 }
}
const out=[0,-1,0],east=[1,0,0],up=[0,0,1];
// Outward from a seat on the door: depth, radius, finish.
export function boss(k,x,seat,z,path,n,phase=0){
 turn(k,[x,seat,z],out,east,up,path,n,phase);
}
// A ring or part of one, hanging in the plane of the door. The tube radius
// may vary along the arc. Normals follow the swept surface, not the facets.
export function hoop(k,x,y,z,R,tube,mat,arcs,sides,from=0,to=tau,caps=false){
 const at=(f,p)=>{
  const r=tube(f),c=cos(f),s=sin(f),w=R+r*cos(p);
  return [x+w*c,y-r*sin(p),z+w*s];
 };
 const lean=(f,p)=>{
  const e=.0007,a=at(f-e,p),b=at(f+e,p),c=at(f,p-e),d=at(f,p+e);
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];
  const n=unit(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
  const q=cos(p)*(n[0]*cos(f)+n[2]*sin(f))-sin(p)*n[1];
  return q<0?[-n[0],-n[1],-n[2]]:n;
 };
 const steps=typeof arcs==='number'?Array.from({length:arcs+1},(_,i)=>from+(to-from)*i/arcs):arcs;
 for(let i=1;i<steps.length;i++){
  const f=steps[i-1],g=steps[i],m=typeof mat==='function'?mat((f+g)/2):mat;
  for(let j=0;j<sides;j++){
   const p=tau*j/sides,q=tau*(j+1)/sides;
   k.face([at(f,p),at(g,p),at(g,q),at(f,q)],m,[lean(f,p),lean(g,p),lean(g,q),lean(f,q)]);
  }
 }
 if(!caps)return;
 for(const f of [steps[0],steps[steps.length-1]]){
  const centre=[x+R*cos(f),y,z+R*sin(f)],face=f===steps[0]?-1:1,n=[-sin(f)*face,0,cos(f)*face];
  for(let j=0;j<sides;j++)k.face([centre,at(f,tau*j/sides),at(f,tau*(j+1)/sides)],typeof mat==='function'?mat(f):mat,[n,n,n]);
 }
}
// A forged rivet over a surveyed stud. The old tablet stays inside: the
// skirt clears its corners and the cap its face. R is the old radius, h
// its projection from the seat and rise the new cap above that.
export function rivet(k,x,seat,z,R,h,rise,n,rings,head,collar,phase=0){
 const r=1.1*R+.004,top=h+.005;
 const path=[[0,r+.012]];
 if(collar)path.push([.007,r+.012,collar],[.012,r+.001,collar]);
 else path[0][1]=r;
 path.push([top,r,head]);
 for(let i=1;i<=rings;i++){
  const a=.5*PI*i/rings;
  path.push([top+rise*sin(a),i===rings?0:r*cos(a),head]);
 }
 boss(k,x,seat,z,path,n,phase);
}
// A rosehead nail: four hammered facets and a small struck flat. The
// facets are meant to be seen, so they keep their own plane normals.
export function nail(k,x,seat,z,R,h,rise,mat,turned=0){
 const a=1.06*R+.003,top=h+.004,c=cos(turned),s=sin(turned);
 const at=(u,v,d)=>[x+c*u-s*v,seat-d,z+s*u+c*v];
 const square=(w,d)=>[at(-w,-w,d),at(w,-w,d),at(w,w,d),at(-w,w,d)];
 const foot=square(a+.004,0),waist=square(a,top),flat=square(a*.3,top+rise);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  k.face([foot[i],foot[j],waist[j],waist[i]],mat);
  k.face([waist[i],waist[j],flat[j],flat[i]],mat);
 }
 k.face(flat,mat);
}
export const bump=(x,w)=>exp(-x*x/(w*w));
export {abs,sin,cos,PI};
