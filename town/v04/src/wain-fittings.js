// Narrow profile sweeps for the hoops, bent iron, leather and rope ends.
// All axes and dimensions in the wain's local frame, in metres.
export const sides=[-1,1],tau=Math.PI*2;
export const iron=['iron','#545050'],black=['iron','#342f2b'],edge=['iron','#8e8c7d'],polish=['iron','#aaa48c'];
export const hemp=['linen','#cdae79'],twine=['linen','#e0c486'],pitch=['walnut','#543226'],hide=['wood','#804322'];
export const brass=['brass','#cba361'],gilt=['gold','#e0b15a'],ivory=['linen','#e5cfaa'],bark=['wood','#64412c'];
const {sin,cos,hypot,min,max}=Math;
const unit=a=>{const s=1/(hypot(...a)||1);return [s*a[0],s*a[1],s*a[2]]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function curve(k,points,r,mat,axis,n=5,closed=false){
 const m=points.length;
 let prev,first;
 for(let j=0;j<m;j++){
  const p=points[j],a=points[j-1]||(closed?points[m-1]:p),b=points[j+1]||(closed?points[0]:p);
  const t=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),v=unit(cross(t,axis)),u=cross(v,t),ring=[];
  for(let i=0;i<n;i++){
   const s=r*sin(tau*i/n),c=r*cos(tau*i/n);
   ring.push([p[0]+c*u[0]+s*v[0],p[1]+c*u[1]+s*v[1],p[2]+c*u[2]+s*v[2]]);
  }
  if(prev)strip(k,prev,ring,mat);else first=ring;
  prev=ring;
 }
 if(closed)strip(k,prev,first,mat);
 else{k.face(first,mat);k.face(prev,mat)}
}
export function strip(k,a,b,m){
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length;
  k.face([a[i],a[j],b[j],b[i]],typeof m==='function'?m(i):m);
 }
}
export function circle(k,n,p,r,m,axis,t=5){
 const q=[];
 for(let i=0;i<n;i++)q.push(p(tau*i/n));
 curve(k,q,r,m,axis,t,true);
}
// Thread the standing part behind the crossing, turn twice around the
// bight, then bring the shorter tail out where it can be unfastened.
export function hitch(k,x,y,z,s=1){
 const p=(a,b,c)=>[x+s*a,y+b,z+c];
 for(let j=0;j<2;j++)circle(k,9,a=>p(.031*cos(a),.039*sin(a),j*.023-.011+.011*cos(a)),.011,hemp,[0,0,1],4);
 curve(k,[p(.014,-.021,.035),p(.045,.016,.055),p(.048,.043,.013),p(.031,.039,-.036),p(.023,.063,-.084),p(.017,.052,-.121)],.011,twine,[1,0,0],5);
 k.rod(p(.017,.052,-.119),p(.014,.05,-.144),.013,hide,5,.01);
}
export function stud(k,x,y,z,dir=1,m=brass,r=.017,s=0){
 k.rod([x,y,z],[x+dir*s*.012,y+dir*(1-s)*.012,z],r,m,6,r*.77);
}
export function strake(k,a,b,w,m,edge=.009){
 k.beam(a,b,w,edge,m);
}
export const recipes={
 boards:{rail:['wood','#905036'],paint:['wood','#6d3422'],ink:['linen','#8c4226'],canvas:ivory,wood:['wood','#a7693a']},
 timber:{rail:['wood','#784729'],paint:['wood','#465432'],ink:['linen','#66653f'],canvas:ivory,wood:['wood','#936441']},
 fish:{rail:['wood','#6a533e'],paint:['wood','#29595a'],ink:['linen','#246364'],canvas:['linen','#ddcba8'],wood:['wood','#978060']},
 cordage:{rail:['wood','#815134'],paint:['wood','#40576a'],ink:['linen','#365574'],canvas:['linen','#d7bb8c'],wood:['wood','#a26e44']},
 flour:{rail:['wood','#8b5731'],paint:['wood','#53512e'],ink:['linen','#596442'],canvas:['linen','#ebd6ae'],wood:['wood','#a56d45']},
 clock:{rail:['wood','#774025'],paint:['wood','#792e22'],ink:['linen','#873729'],canvas:['linen','#e1c394'],wood:['wood','#924d33']},
 dyer:{rail:['wood','#835032'],paint:['wood','#534459'],ink:['linen','#454d73'],canvas:['linen','#cab79f'],wood:['wood','#996541']}
};

// Notes for the builder, in vertex ranges of the open batch: sky access of
// a sheltered run, sawn end grain, and the pith of a round section.
let notes=null;
export function ledger(list){notes=list}
function note(k,kind,data,draw){
 const a=k.mark();draw();
 const b=k.mark();
 if(notes&&b>a)notes.push({a,b,kind,...data});
}
export const tilted=(k,draw)=>note(k,'canvas',{},draw);
export const shaded=(k,value,draw)=>note(k,'sky',{value},draw);
export const lit=(k,value,draw)=>note(k,'lit',{value},draw);
export const sawn=(k,draw)=>note(k,'grain',{},draw);
// Sky access corner by corner for the face laid since the mark, so that a
// fold darkens across one quad and leaves no step along its edge.
export function dimmed(k,from,values){
 if(!notes||k.mark()-from!==values.length)return;
 for(let i=0,j;i<values.length;i=j){
  for(j=i+1;j<values.length&&values[j]===values[i];j++);
  if(values[i]<.925)notes.push({a:from+i,b:from+j,kind:'sky',value:values[i]});
 }
}
// A cross-cut disc. The chart is laid in the plane of the cut, in metres
// from the pith, which the finish then offsets by a couple of centimetres.
export function crosscut(k,o,axis,r,m,n=12,squash=1,turn=0){
 const t=unit(axis),e=unit(Math.abs(t[2])>.9?cross(t,[1,0,0]):cross(t,[0,0,1])),f=cross(t,e);
 const ring=[];
 for(let i=0;i<n;i++){
  const a=turn+tau*i/n,c=r*cos(a),s=r*squash*sin(a);
  ring.push([o[0]+c*e[0]+s*f[0],o[1]+c*e[1]+s*f[1],o[2]+c*e[2]+s*f[2]]);
 }
 // The kit turns local axes into the site frame through two of its points.
 const O=k.point(...o),E=k.point(o[0]+e[0],o[1]+e[1],o[2]+e[2]),G=k.point(o[0]+f[0],o[1]+f[1],o[2]+f[2]);
 note(k,'rings',{o:O,e:[E[0]-O[0],E[1]-O[1],E[2]-O[2]],f:[G[0]-O[0],G[1]-O[1],G[2]-O[2]]},()=>k.face(ring,m));
 return ring;
}
// Smooth tube with authored normals, for cloth rolls, logs and coils.
export function tube(k,path,radius,mat,n=8,caps=true){
 let prev,prevN,u;
 const m=path.length;
 for(let j=0;j<m;j++){
  const p=path[j],a=path[j-1]||p,b=path[j+1]||p,t=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
  if(!u)u=Math.abs(t[2])<.9?[0,0,1]:[1,0,0];
  const v=unit(cross(t,u));u=cross(v,t);
  const r=typeof radius==='function'?radius(j/(m-1)):radius,ring=[],normal=[];
  for(let i=0;i<n;i++){
   const c=cos(tau*i/n),s=sin(tau*i/n),d=[c*u[0]+s*v[0],c*u[1]+s*v[1],c*u[2]+s*v[2]];
   normal.push(d);ring.push([p[0]+r*d[0],p[1]+r*d[1],p[2]+r*d[2]]);
  }
  if(prev)for(let i=0;i<n;i++){
   const h=(i+1)%n;
   k.face([prev[i],prev[h],ring[h],ring[i]],typeof mat==='function'?mat(i,j):mat,[prevN[i],prevN[h],normal[h],normal[i]]);
  }else if(caps)k.face(ring,typeof mat==='function'?mat(0,0):mat);
  prev=ring;prevN=normal;
 }
 if(caps)k.face(prev,typeof mat==='function'?mat(0,m-1):mat);
}
// Catmull-Rom through the given stations, m pieces to a span.
export function spline(points,m=4,closed=false){
 const n=points.length,out=[],at=i=>closed?points[(i+n)%n]:points[min(n-1,max(0,i))];
 for(let i=0;i<(closed?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  for(let j=0;j<m;j++){
   const t=j/m,t2=t*t,t3=t2*t;
   out.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)));
  }
 }
 if(!closed)out.push(points[n-1].slice());
 return out;
}
