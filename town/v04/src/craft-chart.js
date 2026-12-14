// Two exact 24-bit float integers per vertex. Each carries a signed
// 1/1024 chart coordinate in [-8,8) and ten bits of an equal-area
// disk normal. Rotate the latter to the site before interpolation.
const {round,hypot,sqrt,max}=Math;
const pack=(x,n)=>1024*round((x+8)*1024)+round(511.5*(1+n));
export function chartNormal(frame,normals,local){
 const [x0,y0]=frame.point(0,0,0),[x1,y1]=frame.point(1,0,0);
 const w=hypot(x1-x0,y1-y0),c=(x1-x0)/w,s=(y1-y0)/w;
 return normals.map(([x,y,z],i)=>{
  const r=hypot(x,y),a=r>1e-8?sqrt(max(0,(1-z)*.5))/r:0;
  const u=r>1e-8?(c*x-s*y)*a:z<0?1:0,v=(c*y+s*x)*a;
  const q=local?local[i]:[0,0];
  return [pack(q[0],u),pack(q[1],v)];
 });
}
