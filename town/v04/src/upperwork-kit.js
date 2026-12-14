// Small shop fittings. Work in the vertical XZ plane with -Y outwards.
const {sin,cos,PI}=Math;
export const tau=PI*2,sides=[-1,1];
export const ink=['walnut','#39271f'],bark=['wood','#553423'],honey=['oak','#a86d3d'],elm=['wood','#795036'],bone=['wood','#ecd39a'];
export const bronze=['brass','#935b32'],brass=['gilt','#cf953e'],gold=['gilt','#f2cb74'],pitch=['iron','#342e2b'];
export const glass=['glass','#354d5d'],cobalt=['jewel','#215366'],emerald=['jewel','#2f7368'],oxblood=['jewel','#893329'];
export function pane(k,x,y,z,w,h,mat=glass){
 k.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],mat);
}
export function pin(k,x,y,z,r,mat=brass,depth=.015,n=8){
 k.rod([x,y+depth,z],[x,y,z],r,mat,n);
}
export function ring(k,x,y,z,r,w,mat,n=24,a=0,b=tau,thickness=0){
 // Make the end grain visible underneath a corbel or dial.
 const p=(i,d,off=0)=>[x+cos(a+(b-a)*i/n)*d,y+off,z+sin(a+(b-a)*i/n)*d];
 for(let i=0;i<n;i++){
  k.face([p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w)],mat);
  if(thickness){
   for(const d of [r,r-w])k.face([p(i,d),p(i+1,d),p(i+1,d,thickness),p(i,d,thickness)],mat);
   k.face([p(i,r,thickness),p(i+1,r,thickness),p(i+1,r-w,thickness),p(i,r-w,thickness)],mat);
  }
 }
}
export function line(k,path,r,mat,n=5){
 for(let i=1;i<path.length;i++)k.rod(path[i-1],path[i],r,mat,n);
}
export function petal(k,x,y,z,a,l,w,mat){
 const u=cos(a),v=sin(a);
 const p=(t,o,d)=>[x+u*t*l-v*o*w,y-d,z+v*t*l+u*o*w];
 const q=[p(0,0,0),p(.48,-.5,.003),p(.72,-.41,.002),p(1,0,0),p(.72,.41,.002),p(.48,.5,.003)];
 for(let i=0;i<6;i++)k.face([q[i],q[(i+1)%6],p(.58,0,.023)],mat);
}
export function blossom(k,x,y,z,r,mat,c,leaves=6){
 for(let i=0;i<leaves;i++)petal(k,x,y,z,tau*i/leaves,r,r*.52,mat);
 pin(k,x,y-.025,z,r*.189,c,.027,8);
}
export function bracket(k,x,y,z,w,mat){
 // A cut ogee. The front point is 0.44 m out from the inner heel.
 const shape=[[0,.0],[.107,.019],[.144,.125],[.163,.242],[.24,.302],[.331,.343],[.379,.435],[.442,.519],[.445,.61],[0,.61]];
 const p=(i,s)=>[x+s*w/2,y-shape[i][0],z+shape[i][1]];
 const edges=[[0,1,2,3],[0,3,9],[3,4,5,9],[5,6,7,8,9]];
 for(const side of sides)for(const row of edges)k.face(row.map(i=>p(i,side)),mat);
 for(let i=0;i<shape.length;i++){
  const j=(i+1)%shape.length;k.face([p(i,1),p(j,1),p(j,-1),p(i,-1)],mat);
 }
}
