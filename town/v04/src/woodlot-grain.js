// Wood in the round. Work in local metres and use the same cross sections
// for the outside bark, cut cambium, pith and checks in the drying end.
const {sin,cos,abs,hypot,floor,max,PI}=Math;
export const full=2*PI;
export const rind=['#533d32','#765540','#654734','#886549','#49392f'].map(t=>['cedar',t]);
export const pale=['wood','#ddba80'],split=['wood','#c5935c'],crease=['walnut','#3d2a22'],
 hemp=['rope','#ccaa72'],twine=['rope','#976a40'],madder=['red','#ad4127'],flax=['linen','#eadab4'],
 stain=['wood','#345b58'],bronze=['cast','#b47940'],char=['iron','#464540'],green=['leaves','#739340'];
export const leafColors=[['leaves','#506c32'],['leaves','#839f42'],['leaves','#a4b34b'],['leaves','#668137'],['leaves','#4b733d']];
export const seed=j=>{const x=sin(31.75*j+7.652)*7369.403;return x-floor(x)};
export const pick=(a,i)=>a[floor(seed(i)*a.length)];
export const line=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n*full,i));
export const mix=(a,b,f)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const unit=a=>{const s=1/(hypot(...a)||1);return [s*a[0],s*a[1],s*a[2]]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const offset=(p,a,r)=>[p[0]+a[0]*r,p[1]+a[1]*r,p[2]+a[2]*r];
export function join(k,p,q,color){
 const n=p.length;
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  k.face([p[i],p[j],q[j],q[i]],typeof color==='function'?color(i):color);
 }
}
export function fan(k,loop,o,color){
 for(let i=0;i<loop.length;i++)k.face([loop[i],loop[(i+1)%loop.length],o],color);
}
// Parallel transport keeps the stripes running through a bend. Optional radii
// belong to the centreline, not to a particular tessellation of its surface.
function sections(points,n,loop,base,flute,phase){
 const end=points.length-1;
 let side;
 return points.map((p,i)=>{
  const tangent=unit(sub(points[i===end?loop?0:i:i+1],points[i?i-1:loop?end:0]));
  const ref=side||((abs(tangent[2])>.85)?[1,0,0]:[0,0,1]);
  const v=unit(cross(tangent,ref)),u=side=cross(v,tangent);
  const radius=p[3]??base;
  const ring=line(n,(a,j)=>{
   const t=i/end;
   const e=flute*(.046*sin(3*a+phase)+.041*cos(5*a+t+phase)+.025*sin(11*a+phase+t*.44)+.044*(seed(j+phase)-.5));
   const rad=radius*(1+e);
   a+=flute*.086*sin(2.7*t+phase);
   return offset(offset(p,u,rad*cos(a)),v,rad*sin(a));
  });
  return {ring,center:p,axis:tangent,u,v,radius};
 });
}
export function cord(k,points,r,mat,n=5,loop=false){
 const bands=sections(points,n,loop,r,0,0);
 for(let i=1;i<bands.length;i++)join(k,bands[i-1].ring,bands[i].ring,mat);
 if(loop)join(k,bands[bands.length-1].ring,bands[0].ring,mat);
 else{k.face(bands[0].ring,mat);k.face(bands[bands.length-1].ring,mat)}
}
// A spokeshave leaves an irregular pale edge. Rings crowd the older,
// slower-growing side of the branch. The last few seasons are sapwood.
function section(k,q,sign,age,phase){
 const {ring,center,axis,u,v,radius:r}=q,n=ring.length;
 const rev=sign<0?axis.map(x=>-x):axis;
 const pith=offset(offset(center,u,.115*r*sin(phase+.6)),v,.075*r*cos(phase));
 const scale=(i,t,h=0)=>{
  const w=i-floor(i),a=(floor(i)%n+n)%n;
  const edge=mix(ring[a],ring[(a+1)%n],w);
  const a0=i*full/n;
  const delta=.055*t*(1-t)*sin(2*a0+phase+4*t)+.022*t*(1-t)*sin(7*a0+phase-2*t);
  return offset(mix(pith,edge,t+delta),rev,h);
 };
 if(!k.detail||!age){fan(k,ring,center,age?split:rind[1]);return}
 const years=k.detail===2?age:0;
 const strip=(r,mat,h=0)=>{
  const inner=ring.map((_,i)=>scale(i,r,h));
  join(k,outer,inner,mat);outer=inner;
 };
 let outer=ring;
 strip(.933,crease);
 strip(.889,'#eed19e');
 if(!years){fan(k,outer,pith,split);return}
 strip(.874,'#b4814f');
 const weights=Array.from({length:years},(_,i)=>(.64+seed(i+phase*.79)*.57)*(1+.29*sin(i*.31+phase)));
 const sum=weights.reduce((a,b)=>a+b,0);
 let at=.874;
 for(let i=0;i<years;i++){
  const d=.82*weights[i]/sum;
  const shell=i<years*.22;
  const hue=shell?['#dda972','#e8c38f','#dfb77f']:['#c78e57','#c89156','#d19a5d','#c58a54'];
  strip(at-d*.31,shell?'#ba8355':i%7?'#9a6643':'#855339');
  strip(at-=d,pick(hue,phase+i));
 }
 fan(k,outer,pith,['wood','#895239']);
 // Splits start in the exposed rim and die away to a point towards the core.
 const count=r>.45?7:r>.1?3:1;
 for(let j=0;j<count;j++){
  const i=n*(j+.15+.74*seed(phase+j))/count,w=n*(.003+.001*seed(j));
  const pos=(s,t)=>scale(s,t,.0018);
  const f=seed(phase+3*j);
  const a=pos(i-w,.932),b=pos(i+w,.932),jog=i-.4*w,c=pos(jog-w*.68,.72),d=pos(jog+w*.68,.72);
  const e=pos(i-1.31*w,.59),g=pos(i-.55*w,.59);
  k.face([a,b,d,c],crease);k.face([c,d,g,e],crease);
  k.face([e,g,pos(i+w*.8,.54-.32*f)],crease);
  if(f>.53)k.face([e,g,pos(i-n*.034,.49)],crease);
 }
}
export function wood(k,points,n,phase,{start=0,end=0,bark=rind,flute=1,furrows=0}={}){
 const rings=sections(points,n,false,0,flute,phase);
 const tint=j=>pick(bark,phase+.71*j);
 for(let i=1;i<rings.length;i++){
  const prev=rings[i-1],next=rings[i];
  join(k,prev.ring,next.ring,tint);
  if(k.detail!==2||furrows===0)continue;
  const at=(j,t,lift)=>{
   const e=j-floor(j),l=(floor(j)+n)%n,m=(l+1)%n;
   const g=q=>mix(mix(q.ring[l],q.ring[m],e),q.center,-lift);
   return mix(g(prev),g(next),t);
  };
  for(let j=0;j<furrows;j++){
   const g=j*4+phase+i*123;
   const a=floor(n*seed(g))+.14+.68*seed(g+1),s=.21*seed(g+2),f=.64+seed(g+3)*.35;
   const x=at(a,s,.008),y=at(a+.089,f,.008),b=at(a-.041,(s+f)*.5,.021);
   k.face([x,b,y,at(a+.08,(s+f)*.5,.005)],'#3a2c22');
   k.face([x,b,at(a-.149,s*.68+f*.32,.011)],'#86634b');
  }
 }
 section(k,rings[0],-1,start,phase+17);
 section(k,rings[rings.length-1],1,end,phase);
 return rings;
}
// Small carrier's sign cut or stamped on the face of the material.
// An unequal fork and two short tally cuts. 'loc' can follow a curved face.
export function mark(k,loc,s,mat=stain){
 if(k.detail!==2)return;
 const stroke=(a,b,c,d,w,ink)=>{
  const q=w*s/hypot(c-a,d-b)*.5,x=(d-b)*q,y=(a-c)*q;
  k.face([loc(a*s+x,b*s+y),loc(a*s-x,b*s-y),loc(c*s-x,d*s-y),loc(c*s+x,d*s+y)],ink);
 };
 stroke(0,-.53,0,.05,.135,mat);stroke(0,0,-.4,.31,.136,mat);stroke(-.02,0,.32,.58,.127,mat);
 for(const t of [-.17,-.34])stroke(.15,t,.4,t+.09,.083,mat);
}
// Grounded frame for a hand-carried, rigid object. Wheels, shoes and posts
// can then touch the real surface independently with f.g().
export function seat(k,x,y,angle=0,w=0,d=0){
 const f=k.frame(x,y,0,angle);
 let h=f.g(0,0);
 if(w||d)for(const i of [-.5,.5])for(const j of [-.5,.5])h=max(h,f.g(w*i,d*j));
 return f.frame(0,0,h);
}
export function ridge(k,x,y,z,r,mat,n=9,turns=2){
 const steps=turns*n;
 const path=Array.from({length:steps+1},(_,i)=>{
  const a=i*full/n;
  return [x+r*cos(a),y+r*sin(a),z+.023*(i/n-turns*.5)+.006*cos(a+.52)];
 });
 cord(k,path,.012,mat,5);
}
export function gravel(k,x,y,r,h,dye,i){
 const z=k.g(x,y),n=k.detail===2?7:5,a=i*.39,sy=.57+seed(i)*.4;
 const rim=(mul,v)=>line(n,(t,j)=>{
  const u=r*mul*(.86+.23*seed(j+i));
  return [x+u*cos(a+t),y+u*sy*sin(a+t),z+v*h+(.19*seed(i+j)-.10)*h];
 });
 const p=rim(1,-.56),q=rim(.87,.57),top=rim(.66,1);
 join(k,p,q,dye);join(k,q,top,dye);fan(k,top,[x,y,z+1.02*h],dye);
}
export function chips(k,x,y,count,spread,phase){
 if(k.detail!==2)return;
 for(let i=0;i<count;i++){
  const s=phase+i*5,t=seed(s)*full,r=spread*seed(s+1)**.5;
  const px=x+r*cos(t),py=y+.72*r*sin(t),h=k.g(px,py);
  const w=.015+.031*seed(s+2),f=k.frame(px,py,h,t+sin(2*i));
  f.face([[-w,w*.4,.003],[1.8*w,.22*w,.006],[2*w,-.28*w,.014],[-w*.66,-w*.54,.009]],i%3?pale:split);
 }
}
