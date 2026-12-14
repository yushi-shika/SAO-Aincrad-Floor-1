// Goods that travel on the seven wains. Every piece is given in the wain's
// own frame: x across, y towards the shafts, z above the district datum.
import {sides,tau,hemp,twine,hide,iron,black,edge,brass,gilt,bark,pitch,curve,circle,strip,tube,sawn,crosscut,shaded,spline} from './wain-fittings.js';
const {sin,cos,PI,hypot,min,max,abs,sqrt}=Math;
const turnXY=(c,s,x,y)=>[c*x+s*y,-s*x+c*y];

// A sawn member lying along y, turned about z. The two cut ends carry
// end grain. The four long faces keep the plank chart of the kit.
export function baulk(k,x,y,z,w,l,h,mat,turn=0,endMat=mat,lean=0){
 const c=cos(turn),s=sin(turn);
 const p=(u,v,q)=>{const [a,b]=turnXY(c,s,u,v);return [x+a,y+b,z+q+lean*v]};
 const a=[p(-w/2,-l/2,0),p(w/2,-l/2,0),p(w/2,-l/2,h),p(-w/2,-l/2,h)];
 const d=[p(-w/2,l/2,0),p(w/2,l/2,0),p(w/2,l/2,h),p(-w/2,l/2,h)];
 strip(k,a,d,mat);
 sawn(k,()=>{k.face(a,endMat);k.face(d,endMat)});
}
// A round stick between two points with rings on both cuts and a thin
// collar of bark around them. Radius may taper from butt to top.
export function log(k,a,b,r0,r1,skin,wood,n=10,sweep=0){
 const m=sweep?4:1,path=[];
 for(let i=0;i<=m;i++){
  const t=i/m;
  path.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+sweep*sin(PI*t)]);
 }
 tube(k,path,t=>r0+(r1-r0)*t,skin,n,true);
 const axis=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...axis),u=axis.map(q=>q/l);
 crosscut(k,[a[0]-u[0]*.002,a[1]-u[1]*.002,a[2]-u[2]*.002],u,r0*.93,wood,n);
 crosscut(k,[b[0]+u[0]*.002,b[1]+u[1]*.002,b[2]+u[2]*.002],u,r1*.93,wood,n);
}
// A filled sack lying on its side: a soft pillow with a flattened base.
export function sack(k,x,y,z,l,w,h,turn,mat,n=8,m=5){
 const c=cos(turn),s=sin(turn),rows=[],normals=[];
 for(let j=0;j<=m;j++){
  const phi=(j/m-.5)*PI,cp=cos(phi),sp=sin(phi),row=[],nr=[];
  for(let i=0;i<n;i++){
   const a=tau*i/n,ca=cos(a),sa=sin(a);
   // Squarer in plan than an ellipse, and settled under its own weight.
   const e=.62,px=Math.sign(ca)*abs(ca)**e*cp**.7,py=Math.sign(sa)*abs(sa)**e*cp**.7,pz=sp<0?sp*.82:sp;
   const [u,v]=turnXY(c,s,px*w/2,py*l/2),[nu,nv]=turnXY(c,s,ca*cp/w,sa*cp/l),nz=sp/h,q=1/(hypot(nu,nv,nz)||1);
   row.push([x+u,y+v,z+h*.45+pz*h/2]);nr.push([nu*q,nv*q,nz*q]);
  }
  rows.push(row);normals.push(nr);
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const h2=(i+1)%n;
  k.face([rows[j][i],rows[j][h2],rows[j+1][h2],rows[j+1][i]],mat,[normals[j][i],normals[j][h2],normals[j+1][h2],normals[j+1][i]]);
 }
}
// Sewn mouth with its two ears and the twine that closes it.
export function sackMouth(k,b,x,y,z,l,w,h,turn,mat){
 const c=cos(turn),s=sin(turn);
 const p=(u,v,q)=>{const [a,d]=turnXY(c,s,u,v);return [x+a,y+d,z+q]};
 if(b===1){
  k.face([p(-w*.36,l*.47,h*.3),p(w*.36,l*.47,h*.3),p(w*.33,l*.53,h*.47),p(-w*.33,l*.53,h*.47)],mat);
  for(const a of sides)k.rod(p(a*w*.33,l*.49,h*.42),p(a*w*.44,l*.56,h*.6),.028,mat,5,.012);
 }else if(b===2){
  for(let i=0;i<7;i++)k.rod(p(-w*.3+i*w*.1,l*.515,h*.3),p(-w*.26+i*w*.1,l*.535,h*.46),.004,twine,3);
 }
}
// Coopered cask standing on its head, staves visible between iron hoops.
export function cask(k,b,x,y,z,r,h,wood,band=iron,n=12,lid=true){
 const bulge=t=>r*(.86+.14*sin(PI*t));
 if(b===0){
  let prev;
  for(let j=0;j<=4;j++){
   const t=j/4,ring=[];
   for(let i=0;i<n;i++)ring.push([x+bulge(t)*cos(tau*i/n),y+bulge(t)*sin(tau*i/n),z+h*t]);
   if(prev)strip(k,prev,ring,i=>i%3?wood:['wood','#8a6240']);
   else k.face(ring,wood);
   prev=ring;
  }
  if(lid)k.face(prev.map(p=>[x+(p[0]-x)*.93,y+(p[1]-y)*.93,p[2]-.03]),['wood','#7b5637']);
 }else if(b===1){
  for(const t of [.1,.28,.72,.9]){
   const a=bulge(t)+.004,c=bulge(t+.045)+.004,lo=[],hi=[];
   for(let i=0;i<n;i++){lo.push([x+a*cos(tau*i/n),y+a*sin(tau*i/n),z+h*t]);hi.push([x+c*cos(tau*i/n),y+c*sin(tau*i/n),z+h*(t+.045)])}
   strip(k,lo,hi,band);
  }
  if(lid){
   const top=[];
   for(let i=0;i<n;i++)top.push([x+r*.86*cos(tau*i/n),y+r*.86*sin(tau*i/n),z+h]);
   const inner=top.map(p=>[x+(p[0]-x)*.93,y+(p[1]-y)*.93,p[2]]);
   strip(k,top,inner,wood);strip(k,inner,inner.map(p=>[p[0],p[1],p[2]-.03]),['wood','#6d4a31']);
  }
 }
}
// A fisherman's creel: narrow foot, full belly, a neck and a lid on a peg.
export function creel(k,b,x,y,z,r,h,willow,dark,open=false,turn=0){
 const profile=[[0,.62],[.1,.8],[.38,1],[.62,.97],[.8,.74],[.9,.6],[1,.64]],n=10;
 const ring=(t,w,d=0)=>Array.from({length:n},(_,i)=>[x+(r*w+d)*cos(turn+tau*i/n),y+(r*w+d)*sin(turn+tau*i/n),z+h*t]);
 if(b===0){
  let prev;
  profile.forEach(([t,w],j)=>{
   const q=ring(t,w);
   if(prev)strip(k,prev,q,j%2?willow:dark);else k.face(q,dark);
   prev=q;
  });
  if(open)shaded(k,.4,()=>k.face(ring(.93,.56),['linen','#2e2a24']));
  else k.face(ring(1.02,.5),willow),strip(k,ring(1,.66),ring(1.02,.5),dark);
 }else if(b===1){
  // Twisted rims and a rope bail from ear to ear.
  for(const [t,w] of [[.38,1],[.9,.6]])circle(k,n,a=>[x+(r*w+.008)*cos(a),y+(r*w+.008)*sin(a),z+h*t],.012,hemp,[0,0,1],3);
  const u=cos(turn),v=sin(turn),path=[];
  for(let i=0;i<=8;i++){
   const a=PI*i/8;
   path.push([x+u*r*.62*cos(a),y+v*r*.62*cos(a),z+h*(.92+.34*sin(a))]);
  }
  curve(k,path,.009,twine,[-v,u,0],4);
  if(!open)k.rod([x,y,z+h*1.02],[x,y,z+h*1.07],.02,dark,6,.014);
 }else if(b===2){
  // Every other stake of the weave stands proud of the randing.
  for(let i=0;i<n;i+=2){
   const a=turn+tau*(i+.5)/n,p=[profile[0],profile[2],profile[4],profile[6]].map(([t,w])=>[x+(r*w+.006)*cos(a),y+(r*w+.006)*sin(a),z+h*t]);
   for(let j=0;j<p.length-1;j++)k.rod(p[j],p[j+1],.0055,dark,3);
  }
 }
}
// Hawser laid down in a flat coil. Far off it is a plain ring of rope
// colour. Nearer, each flake is a separate round turn.
export function coil(k,b,x,y,z,R,r,turns,mat,lay=0){
 const n=14;
 if(b===0){
  const prof=[[R+r*.8,0],[R+r*.8,2*r*turns-.004],[R-r*.8,2*r*turns-.004],[R-r*.8,0]];
  for(let j=0;j<3;j++){
   const a=prof[j],c=prof[j+1],lo=[],hi=[];
   for(let i=0;i<n;i++){
    const u=cos(tau*i/n),v=sin(tau*i/n);
    lo.push([x+a[0]*u,y+a[0]*v,z+a[1]+lay*u*a[0]]);hi.push([x+c[0]*u,y+c[0]*v,z+c[1]+lay*u*c[0]]);
   }
   strip(k,lo,hi,mat);
  }
 }else if(b===1){
  const path=[],count=n*turns;
  for(let i=0;i<=count;i++){
   const a=tau*i/n,w=R+r*.35*sin(a*.37+z*9);
   path.push([x+w*cos(a),y+w*sin(a),z+r+2*r*i/n*(turns-1)/turns+lay*w*cos(a)]);
  }
  tube(k,path,r,mat,5,true);
 }
}
// Cloth wound on a board: a smooth roll, the folded fent, and the spiral
// of layers that shows on the end.
export function bolt(k,b,a,c,r,dye,pale=['linen','#e6d6b0']){
 const axis=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],l=hypot(...axis),u=axis.map(q=>q/l);
 if(b===0)tube(k,[a,c],r,dye,9,true);
 else if(b===1){
  for(const [o,d] of [[a,-1],[c,1]]){
   const at=q=>[o[0]+u[0]*q*d,o[1]+u[1]*q*d,o[2]+u[2]*q*d];
   crosscutFlat(k,at(.002),u,r*.82,pale,9);
   crosscutFlat(k,at(.004),u,r*.42,dye,9);
   crosscutFlat(k,at(.006),u,r*.16,['wood','#9b7a55'],6);
  }
  // Selvedge thread wound a hand's breadth from each end.
  for(const t of [.06,.94]){
   const o=[a[0]+axis[0]*t,a[1]+axis[1]*t,a[2]+axis[2]*t];
   tube(k,[[o[0]-u[0]*.012,o[1]-u[1]*.012,o[2]-u[2]*.012],[o[0]+u[0]*.012,o[1]+u[1]*.012,o[2]+u[2]*.012]],r+.003,pale,9,false);
  }
 }
}
function crosscutFlat(k,o,t,r,m,n){
 const e=abs(t[2])>.9?[1,0,0]:[t[1],-t[0],0].map((q,_,v)=>q/(hypot(v[0],v[1])||1)),f=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]];
 const ring=[];
 for(let i=0;i<n;i++){const c=r*cos(tau*i/n),s=r*sin(tau*i/n);ring.push([o[0]+c*e[0]+s*f[0],o[1]+c*e[1]+s*f[1],o[2]+c*e[2]+s*f[2]])}
 k.face(ring,m);
}
// Slatted packing case with corner battens, straw showing between slats.
export function crate(k,b,x,y,z,w,l,h,turn,wood,fill=['linen','#c9a557']){
 const q=k.frame(x,y,z,turn);
 if(b===0){
  shaded(k,.6,()=>q.box(0,0,.012,w-.03,l-.03,h-.03,fill));
  for(const a of sides)for(const d of sides)q.box(a*(w/2-.02),d*(l/2-.02),0,.045,.045,h,wood);
  for(const t of [0,h-.06])q.box(0,0,t,w,l,.06,wood);
 }else if(b===1){
  const n=Math.max(2,Math.round(h/.13));
  for(let j=1;j<n;j++){
   const t=h*j/n-.035;
   for(const a of sides){q.box(a*(w/2-.007),0,t,.014,l-.05,.07,wood);q.box(0,a*(l/2-.007),t,w-.05,.014,.07,wood)}
  }
  for(let j=0;j<3;j++)q.box((j-1)*w*.31,0,h-.004,w*.26,l-.02,.016,j%2?wood:['wood','#b08a5e']);
 }else if(b===2){
  for(const a of sides)for(const d of sides)for(const t of [.03,h-.03])q.rod([a*(w/2+.001),d*(l/2-.02),t],[a*(w/2+.006),d*(l/2-.02),t],.007,black,5);
 }
}
// A cast wheel for the clock: rim, crossings, collet and cut teeth.
export function trainWheel(k,b,o,axis,R,teeth,th,mat,dark,spokes=5,phase=0){
 const t=axis,e=abs(t[2])>.9?[1,0,0]:(()=>{const l=hypot(t[0],t[1]);return [t[1]/l,-t[0]/l,0]})(),f=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]];
 const P=(a,r,d)=>[o[0]+r*(cos(a)*e[0]+sin(a)*f[0])+d*t[0],o[1]+r*(cos(a)*e[1]+sin(a)*f[1])+d*t[1],o[2]+r*(cos(a)*e[2]+sin(a)*f[2])+d*t[2]];
 const n=24,ring=(r,d)=>Array.from({length:n},(_,i)=>P(phase+tau*i/n,r,d));
 if(b===0){
  for(const d of [-th/2,th/2])strip(k,ring(R,d),ring(R*.84,d),mat);
  strip(k,ring(R,-th/2),ring(R,th/2),dark);strip(k,ring(R*.84,-th/2),ring(R*.84,th/2),dark);
  for(let i=0;i<spokes;i++){
   const a=phase+tau*i/spokes,w=.11;
   for(const d of [-th*.4,th*.4])k.face([P(a-w*1.6,R*.17,d),P(a+w*1.6,R*.17,d),P(a+w*.42,R*.85,d),P(a-w*.42,R*.85,d)],mat);
  }
  for(const d of [-th*.6,th*.6]){
   const hub=Array.from({length:10},(_,i)=>P(tau*i/10,R*.2,d));
   k.face(hub,mat);
  }
  strip(k,Array.from({length:10},(_,i)=>P(tau*i/10,R*.2,-th*.6)),Array.from({length:10},(_,i)=>P(tau*i/10,R*.2,th*.6)),dark);
 }else if(b===1){
  for(let i=0;i<teeth;i++){
   const a=phase+tau*i/teeth,w=tau/teeth*.26,h=R*.075;
   const lo=[P(a-w,R-.002,-th/2),P(a+w,R-.002,-th/2),P(a+w,R-.002,th/2),P(a-w,R-.002,th/2)];
   const hi=[P(a-w*.55,R+h,-th/2),P(a+w*.55,R+h,-th/2),P(a+w*.55,R+h,th/2),P(a-w*.55,R+h,th/2)];
   strip(k,lo,hi,i=>i%2?dark:mat);k.face(hi,mat);
  }
  k.rod(P(0,0,-th*1.4),P(0,0,th*1.4),R*.07,dark,8);
 }
}
// A small lake fish for the open creels and trays: back, flank, tail.
export function catchFish(k,x,y,z,l,turn,back,flank,roll=0){
 const c=cos(turn),s=sin(turn);
 const p=(u,v,q)=>{const [a,d]=turnXY(c,s,u,v);return [x+a,y+d,z+q]};
 const w=l*.13,h=l*.05;
 k.face([p(0,-l/2,0),p(w,-l*.2,h*.4+roll),p(w*.8,l*.22,h*.3+roll),p(0,l*.36,0)],flank);
 k.face([p(0,-l/2,0),p(-w,-l*.2,h*.4-roll),p(-w*.8,l*.22,h*.3-roll),p(0,l*.36,0)],back);
 k.face([p(0,l*.33,0),p(w*.9,l/2,.004),p(0,l*.45,.002),p(-w*.9,l/2,.004)],back);
}
// Padding quilt thrown over a load: a draped sheet with a stitched grid.
export function quilt(k,rows,mat){
 const n=rows.length,m=rows[0].length;
 for(let j=0;j<n-1;j++)for(let i=0;i<m-1;i++)k.face([rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]],typeof mat==='function'?mat(j,i):mat);
}
export {spline};
