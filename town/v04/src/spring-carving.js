// Ranks of carved feathers and turned ornaments. Each rail is a list
// of centres and two independent radii, expressed in the maker's frame.
const {sin,cos,PI,hypot,min,max}=Math;
export const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function unit(a){
 const f=1/max(1e-12,hypot(a[0],a[1],a[2]));
 return [a[0]*f,a[1]*f,a[2]*f];
}
export const offset=(p,u,d)=>[p[0]+u[0]*d,p[1]+u[1]*d,p[2]+u[2]*d];
export function rail(path,steps=2){
 const out=[];
 for(let i=1;i<path.length;i++){
  const a=path[max(0,i-2)],b=path[i-1],c=path[i],d=path[min(path.length-1,i+1)];
  for(let j=0;j<steps;j++){
   const t=j/steps,t2=t*t,t3=t*t2;
   out.push(b.map((p,n)=>{
    const q=p+(c[n]-p)*(3*t2-2*t3)+.5*(c[n]-a[n])*(t3-2*t2+t)+.5*(d[n]-p)*(t3-t2);
    return n<3?q:max(.001,q);
   }));
  }
 }
 out.push(path[path.length-1]);
 return out;
}

export function sweep(k,spine,mat,n,guide=[1,0,0],style){
 const pos=[],normals=[],ix=[],m=spine.length;
 const facing=[];
 for(let i=0;i<m;i++){
  const p=spine[i],w=p[3],h=p[4]??w;
  const dir=unit(minus(spine[min(i+1,m-1)],spine[max(i-1,0)]));
  const minor=unit(cross(dir,guide)),major=cross(minor,dir);
  facing.push(dir);
  for(let j=0;j<n;j++){
   const a=2*PI*j/n,y=sin(a);
   // A slow return along each vane and a low ridge down the shaft.
   const bend=style?.carved ? .36*(1-Math.abs(cos(a))):0;
   pos.push(offset(offset(p,major,w*cos(a)),minor,h*y*(1+bend)));
   if(i===0)continue;
   const a0=(i-1)*n+j,b0=(i-1)*n+(j+1)%n;
   ix.push(a0,b0,b0+n,a0,b0+n,a0+n);
  }
 }
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const u=minus(pos[i*n+(j+1)%n],pos[i*n+(j+n-1)%n]);
  const v=minus(pos[min(i+1,m-1)*n+j],pos[max(i-1,0)*n+j]);
  const normal=unit(cross(u,v));
  normals.push(normal);
 }
 // Both tips close on the axis. As the last ring is tiny, its shading
 // converges on the tangent instead of a visibly flat terminal plate.
 for(const i of [0,m-1]){
  const c=pos.length;
  pos.push(spine[i].slice(0,3));normals.push(i?facing[i]:facing[i].map(x=>-x));
  for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;
   ix.push(c,i?a:b,i?b:a);
  }
 }
 k.indexed(pos,mat,normals,ix);
}
export function gem(k,x,y,z,a,b,c,mat,n=10,m=6){
 const spine=[];
 for(let j=0;j<=m;j++){
  const u=.06+(PI-.12)*j/m;
  spine.push([x,y,z-c*cos(u),a*sin(u),b*sin(u)]);
 }
 sweep(k,spine,mat,n);
}

