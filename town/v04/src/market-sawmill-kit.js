// Timber shapes for the sawyers' stock on Horunka's square. All dimensions
// in metres, in the frame of one deck or stack (see market-sawmill-survey.js).
const {sin,cos,hypot,PI,floor,abs,min,max}=Math;
export const tau=PI*2,sides=[-1,1];
export const jitter=i=>{const v=sin(i*12.9898+4.1)*43758.5453;return v-floor(v)-.5};
export const unit=a=>{const s=1/(hypot(...a)||1);return [s*a[0],s*a[1],s*a[2]]};
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Notes for the builder, in vertex ranges of the open batch: sawn end
// grain, the pith of a round section, and sky access of a sheltered run.
let notes=null;
export function ledger(list){notes=list}
function note(k,kind,data,draw){
 const a=k.mark();draw();
 const b=k.mark();
 if(notes&&b>a)notes.push({a,b,kind,...data});
}
export const sawn=(k,draw)=>note(k,'grain',{},draw);
export const shaded=(k,value,draw)=>note(k,'sky',{value},draw);
export const lit=(k,value,draw)=>note(k,'lit',{value},draw);

export function strip(k,a,b,m){
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length;
  k.face([a[i],a[j],b[j],b[i]],typeof m==='function'?m(i):m);
 }
}
// A squared timber lying along its own length l, turned in plan. Its two
// cuts carry end grain. `lean` lifts the far end (metres per metre).
export function baulk(k,x,y,z,w,l,h,mat,turn=0,endMat=mat,lean=0){
 const c=cos(turn),s=sin(turn);
 const p=(u,v,q)=>[x+c*u+s*v,y-s*u+c*v,z+q+lean*v];
 const a=[p(-w/2,-l/2,0),p(w/2,-l/2,0),p(w/2,-l/2,h),p(-w/2,-l/2,h)];
 const d=[p(-w/2,l/2,0),p(w/2,l/2,0),p(w/2,l/2,h),p(-w/2,l/2,h)];
 strip(k,a,d,mat);
 sawn(k,()=>{k.face(a,endMat);k.face(d,endMat)});
}
// A wedge on a flat seat: toe at `toe`, rising along `run` (a horizontal
// vector whose length is the wedge's) to `rise`, `w` wide across it.
export function wedge(k,toe,run,rise,w,mat,endMat=mat){
 const l=hypot(run[0],run[1]),u=[run[0]/l,run[1]/l],v=[-u[1]*w/2,u[0]*w/2];
 const P=(a,b,c)=>[toe[0]+u[0]*a+v[0]*b,toe[1]+u[1]*a+v[1]*b,toe[2]+c];
 k.face([P(0,-1,0),P(0,1,0),P(l,1,rise),P(l,-1,rise)],mat);
 sawn(k,()=>k.face([P(l,-1,0),P(l,-1,rise),P(l,1,rise),P(l,1,0)],endMat));
 k.face([P(0,-1,0),P(l,-1,rise),P(l,-1,0)],mat);
 k.face([P(0,1,0),P(l,1,0),P(l,1,rise)],mat);
}
// Points of one saw cut. The cut is square to the stick within a couple of
// degrees: `tilt` is its slope along the two axes of the section.
export function cut(o,out,e,f,tilt=[0,0]){
 return (a,b,proud=0)=>{
  const d=a*tilt[0]+b*tilt[1]+proud;
  return [o[0]+a*e[0]+b*f[0]+d*out[0],o[1]+a*e[1]+b*f[1]+d*out[1],o[2]+a*e[2]+b*f[2]+d*out[2]];
 };
}
// Part of a cut, charted in metres from the pith so that the growth rings
// of the heart and the sapwood are one set. `outer` and `inner` are closed
// outlines in the plane of the cut; without `inner` the outline is filled.
export function ringed(k,at,outer,inner,mat,pith,proud=0){
 const O=k.point(...at(pith[0],pith[1],proud)),E=k.point(...at(pith[0]+1,pith[1],proud)),G=k.point(...at(pith[0],pith[1]+1,proud));
 const P=q=>at(q[0],q[1],proud),n=outer.length;
 note(k,'rings',{o:O,e:[E[0]-O[0],E[1]-O[1],E[2]-O[2]],f:[G[0]-O[0],G[1]-O[1],G[2]-O[2]]},()=>{
  if(!inner)k.face(outer.map(P),mat);
  else for(let i=0;i<n;i++){
   const j=(i+1)%n;
   k.face([P(outer[i]),P(outer[j]),P(inner[j]),P(inner[i])],mat);
  }
 });
}
export function oval(n,r,centre=[0,0],squash=1){
 const out=[];
 for(let i=0;i<n;i++){const a=tau*i/n;out.push([centre[0]+r*cos(a),centre[1]+r*squash*sin(a)])}
 return out;
}
// One stick of round timber from the cut at `a` to the cut at `b`, smooth
// all round. Returns the two cuts for whatever is drawn on them.
// Share of the radius inside the bark.
export const bast=.945;
export function stick(k,a,b,ra,rb,skin,n=16,m=1,tilts=[[0,0],[0,0]]){
 const t=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
 // Section axes: e towards the sky, f across. The same at both cuts.
 const f=unit(cross(t,[0,0,1])),e=cross(f,t);
 const ends=[cut(a,[-t[0],-t[1],-t[2]],e,f,tilts[0]),cut(b,t,e,f,tilts[1])];
 const rows=[],normals=[];
 for(let i=0;i<n;i++){
  const q=tau*i/n;
  normals.push([cos(q)*e[0]+sin(q)*f[0],cos(q)*e[1]+sin(q)*f[1],cos(q)*e[2]+sin(q)*f[2]]);
 }
 for(let j=0;j<=m;j++){
  const s=j/m,r=ra+(rb-ra)*s,o=lerp(a,b,s),row=[];
  for(let i=0;i<n;i++){
   const q=tau*i/n,ce=r*cos(q),cf=r*sin(q);
   if(j===0)row.push(ends[0](ce,cf));
   else if(j===m)row.push(ends[1](ce,cf));
   else row.push([o[0]+ce*e[0]+cf*f[0],o[1]+ce*e[1]+cf*f[1],o[2]+ce*e[2]+cf*f[2]]);
  }
  rows.push(row);
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const h=(i+1)%n;
  k.face([rows[j][i],rows[j][h],rows[j+1][h],rows[j+1][i]],skin(i,j),[normals[i],normals[h],normals[h],normals[i]]);
 }
 return {ends,t,e,f,rims:[rows[0],rows[m]]};
}
// Short rod between two points with an optional taper (stubs, pegs, nails).
export function peg(k,a,b,r,mat,n=6,top=r){k.rod(a,b,r,mat,n,top)}
// Circles in one section: where a stick of radius r rests on two others.
export function rest(r,p,rp,q,rq,slack=.002){
 const a=r+rp+slack,b=r+rq+slack,dx=q[0]-p[0],dz=q[1]-p[1],d=hypot(dx,dz);
 const along=(a*a-b*b+d*d)/(2*d),up=Math.sqrt(max(0,a*a-along*along));
 // The upper of the two intersections.
 const ux=dx/d,uz=dz/d;
 return [p[0]+along*ux-up*uz*Math.sign(dx||1),p[1]+along*uz+up*abs(ux)];
}
export const clamp=(t,a=0,b=1)=>min(b,max(a,t));
