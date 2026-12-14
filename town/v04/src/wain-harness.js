// Leather over the bows of the five covered wains. A strap is led across the
// cloth on each chosen bow and hauled down to a staple on the body, so the
// linen is nipped on the ash and stands proud beside it. Every trade sets
// its straps up its own way. Sections are [x,z] at one station, in metres.
import {sides,tau,iron,black,edge,polish,brass,curve,circle} from './wain-fittings.js';
const {sin,cos,PI,hypot,min,max,abs}=Math;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const hide=(top,side,thread='#dcc79a')=>({top:['walnut',top],side:['walnut',side],thread:['linen',thread]});
const tarred=['rope','#6f5740'],punched=['walnut','#1d1410'],copper=['copper','#a96941'];

// bows: stations that carry a strap. half, thick: the leather. bite: how far
// the cloth is drawn on to the bow, puff: how far it stands beside the strap.
// low: height of the buckle. reeve: the hem lacing shares the strap's staple.
export const gear={
 // Broad russet harness leather on every bow, floured where hands reach.
 flour:{bows:[-1.686,-.843,0,.843,1.686],half:.024,thick:.005,bite:.009,puff:.012,low:1.405,tack:'roller',metal:black,bar:edge,
  hides:[hide('#9c6c3f','#6c4527')],dust:['walnut','#bda27c'],tail:.15,curl:.006,keepers:1,reeve:true},
 // Two straps dark with fish oil. They cross the rolled side and hold it up.
 fish:{bows:[-.843,.843],half:.021,thick:.0055,bite:.008,puff:.014,low:1.405,tack:'dee',metal:['verdigris','#4f8676'],bar:['verdigris','#6a9a86'],
  hides:[hide('#45322b','#2a1e19','#b5a88a')],tail:.17,curl:.03,keepers:0,reeve:true},
 // Set up like shrouds: a ring sewn in the end and a tarred lanyard.
 cordage:{bows:[-1.686,0,1.686],half:.022,thick:.0055,bite:.009,puff:.013,low:1.405,tack:'lanyard',metal:black,bar:black,
  hides:[hide('#5f4533','#3b2a20','#c9b68c')],tail:0,curl:0,keepers:0,reeve:true},
 // Narrow oxblood bridle leather, welted along both edges, on polished brass.
 clock:{bows:[.843,1.686],half:.018,thick:.0045,bite:.008,puff:.009,low:1.405,tack:'double',metal:brass,bar:polish,
  hides:[hide('#70302a','#47201c','#e0c68e')],tail:.11,curl:.002,keepers:2,welt:true,reeve:true},
 // One strap from each vat, buckled below the pinked tongues of the hem.
 dyer:{bows:[-1.686,0,1.686],half:.022,thick:.005,bite:.009,puff:.012,low:1.265,tack:'roller',metal:brass,bar:brass,
  hides:[hide('#7d3328','#4f201b'),hide('#34496f','#1f2c46'),hide('#8a6c2c','#5a4519')],tail:.13,curl:.012,keepers:1,reeve:false}
};
export const strapped=(g,y)=>!!g&&g.bows.some(b=>abs(b-y)<.004);
// Rows of the cloth either side of a strap: its edge, the crest, the run-out.
export const nip=g=>g?[g.half,g.half+.028,g.half+.09]:[];
// Displacement along the bow's normal and the sky left to the cloth, at e
// from the middle of a strap that bears down by P.
export function grip(g,e,P){
 const h=g.half,a=h+.028,c=h+.09,share=min(1,P/g.bite),dark=1-.36*share;
 const crest=max(0,g.puff*share-.45*max(0,P-g.bite));
 if(e<=h+1e-7)return [-P,dark];
 if(e<a){const t=smooth((e-h)/(a-h));return [-P+(P+crest)*t,dark+(1-dark)*t]}
 if(e<c)return [crest*(1-smooth((e-a)/(c-a))),1];
 return [0,1];
}

// The body's face at a stake, which a chock repeats between the stakes.
const post=1.0715,staked=y=>abs(y)<.01||abs(abs(y)-1.686)<.01;
// Staple, the lie of the chape and its outward normal, on the off side.
function lie(g){
 const S=[post+.013,g.low-.085],to=[1.1-S[0],g.low+.026-S[1]],l=hypot(to[0],to[1]),d=[to[0]/l,to[1]/l],m=[d[1],-d[0]];
 const reach=g.tack==='lanyard'?.143:.111;
 return {S,d,m,reach,at:(r,o=0)=>[S[0]+d[0]*r+m[0]*o,S[1]+d[1]*r+m[1]*o]};
}
// Where the strap leaves the cloth for its buckle or ring.
export const moor=g=>lie(g).at(lie(g).reach,.0085);
export function staple(job,y,side){
 const g=gear[job];
 return strapped(g,y)&&g.reeve?[side*(post+.013),y,g.low-.085]:null;
}
// Convex path round the outside of a set of points, from a to b, for a
// section whose outside is +x and whose a lies below b.
export function taut(points,a,b){
 const p=[a,b,...points].sort((u,v)=>u[0]-v[0]||u[1]-v[1]),cr=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]);
 const lo=[],up=[];
 for(const q of p){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=1e-12)lo.pop();lo.push(q)}
 for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=1e-12)up.pop();up.push(q)}
 const ring=lo.slice(0,-1).concat(up.slice(0,-1)),i=ring.indexOf(a),out=[];
 if(i<0||!ring.includes(b))return [a,b];
 for(let j=i;;j=(j+1)%ring.length){out.push(ring[j]);if(ring[j]===b||out.length>ring.length)break}
 return out;
}

// Bottom face of the leather with its outward normal and half width, from
// the near tail over the bow to the off tail. On a rolled side it starts
// under the roll.
function course(g,line,rolled){
 const f=lie(g),run=[];
 if(g.tack!=='lanyard'){
  // Over the staple, then down the body's face to a pointed end.
  const A=f.at(0,.0085),B=[post+.0115,f.S[1]-.05],E=[post+.0115+g.curl,f.S[1]-g.tail];
  run.push([E[0],E[1],0],[E[0]-g.curl*.3,E[1]+.032,1],[B[0],B[1],1],[A[0],A[1],1]);
 }
 const pts=[...(rolled?[]:run.map(([x,z,w])=>[-x,z,w])),...line.map(([x,z])=>[x,z,1]),...run.reverse()];
 let length=0;
 const along=pts.map((p,i)=>i?length+=hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0);
 return pts.map(([x,z,w],i)=>{
  const a=pts[max(0,i-1)],c=pts[min(pts.length-1,i+1)],l=hypot(c[0]-a[0],c[1]-a[1])||1;
  // The leather necks a little where it carries most, over the crown.
  return {q:[x,z],n:[-(c[1]-a[1])/l,(c[0]-a[0])/l],h:g.half*w*(1-.05*sin(PI*along[i]/length)**2),s:along[i]};
 });
}
// Point on the leather at arc s, lifted off its bottom face.
function upon(R,s,lift){
 let i=1;
 while(i<R.length-1&&R[i].s<s)i++;
 const a=R[i-1],c=R[i],t=min(1,max(0,(s-a.s)/(c.s-a.s||1))),l=hypot(c.q[0]-a.q[0],c.q[1]-a.q[1])||1;
 const n=[a.n[0]+(c.n[0]-a.n[0])*t,a.n[1]+(c.n[1]-a.n[1])*t];
 return {x:a.q[0]+(c.q[0]-a.q[0])*t+n[0]*lift,z:a.q[1]+(c.q[1]-a.q[1])*t+n[1]*lift,t:[(c.q[0]-a.q[0])/l,(c.q[1]-a.q[1])/l],h:a.h+(c.h-a.h)*t};
}

function leather(k,R,y,g,skin){
 const T=g.thick,top=(r,d)=>[r.q[0]+r.n[0]*T,y+d*r.h,r.q[1]+r.n[1]*T],base=(r,d)=>[r.q[0]-r.n[0]*.002,y+d*r.h,r.q[1]-r.n[1]*.002];
 for(let i=0;i<R.length-1;i++){
  const a=R[i],c=R[i+1],low=g.dust&&max(a.q[1],c.q[1])<1.74,m=low?g.dust:skin.top;
  if(a.h<1e-6)k.face([top(a,0),top(c,1),top(c,-1)],m);
  else if(c.h<1e-6)k.face([top(a,-1),top(a,1),top(c,0)],m);
  else k.face([top(a,-1),top(a,1),top(c,1),top(c,-1)],m);
  for(const d of sides){
   if(a.h<1e-6)k.face([base(a,0),top(a,0),top(c,d),base(c,d)],skin.side);
   else if(c.h<1e-6)k.face([base(a,d),top(a,d),top(c,0),base(c,0)],skin.side);
   else k.face([base(a,d),top(a,d),top(c,d),base(c,d)],skin.side);
  }
 }
}
// A flat figure on the leather: u along it, v across, a hair above the grain.
function figure(k,R,y,s,lift,shape,m){
 const o=upon(R,s,lift);
 k.face(shape.map(([u,v])=>[o.x+o.t[0]*u,y+v,o.z+o.t[1]*u]),m);
}
const round=(r,n=6,long=1)=>Array.from({length:n},(_,i)=>[r*long*cos(tau*i/n),r*sin(tau*i/n)]);
const dash=(u,v,l,w=.0016)=>[[u-l/2,v-w/2],[u+l/2,v-w/2],[u+l/2,v+w/2],[u-l/2,v+w/2]];

function fasten(part,g,skin,y,side,R,ends){
 const {k,b,F}=part,f=lie(g),T=g.thick,H=g.half;
 const P=([x,z],dy=0)=>[side*x,y+dy,z],at=(r,o=0,dy=0)=>P(f.at(r,o),dy),axis=[side*f.m[0],0,f.m[1]];
 // Arc on the leather of the point that lies r up the chape from the staple.
 const U=side<0?ends[0]:ends[1],arc=r=>U+(side<0?1:-1)*(r-f.reach);
 if(b===1){
  // A chock stands in for the stake where the bow has none below it.
  if(!staked(y))k.box(side*1.043,y,f.S[1]-max(.1,g.tail)-.04,.057,.092,max(.1,g.tail)+.11,F.rail);
  k.box(side*(post+.004),y,f.S[1]-.032,.008,.066,.064,iron);
  k.beam(P(f.S,-.035),P(f.S,.035),.008,.008,black);
  if(g.tack==='lanyard'){
   // Three parts of the lanyard between the staple and the ring in the strap.
   const ring=f.at(.118,.006);
   circle(k,8,a=>[side*(ring[0]+f.d[0]*.021*cos(a)),y+.021*sin(a),ring[1]+f.d[1]*.021*cos(a)],.0045,g.metal,axis,4);
   for(const d of [-.013,0,.013])k.rod(at(.004,.006,d),at(.099,.006,d*.8),.0048,tarred,4);
   // The end is turned round the ring and laid back on itself.
   const a=upon(R,arc(f.reach),T*1.5),c=upon(R,arc(f.reach+.075),T*1.5);
   k.beam([a.x,y,a.z],[c.x,y,c.z],2*H*.98,T,skin.top);
  }else{
   k.beam(at(-.006,.004),at(.066,.004),2*H*.94,.008,skin.side);
   const heel=g.tack==='double'?.05:.066,over=.0085+T+.004,w=H+.0075;
   k.beam(at(heel,.006,-w-.003),at(heel,.006,w+.003),.006,.006,g.metal);
   if(g.tack==='dee'){
    curve(k,[[-1,0],[-1,.5],[-.62,.9],[0,1.06],[.62,.9],[1,.5],[1,0]].map(([v,u])=>at(.066+.05*u,.006+(over-.006)*min(1,u),v*w)),.0038,g.metal,axis,4);
   }else{
    for(const d of sides)k.beam(at(heel,.006,d*w),at(.113,over,d*w),.006,.006,g.metal);
    k.beam(at(.113,over,-w-.003),at(.113,over,w+.003),.008,.008,g.bar);
    if(g.tack==='double')k.beam(at(.082,.0085+T+.003,-w),at(.082,.0085+T+.003,w),.005,.005,g.metal);
   }
   for(let j=0;j<g.keepers;j++)k.beam(at(.03-j*.024,.0085+T+.002,-H-.004),at(.03-j*.024,.0085+T+.002,H+.004),.013,.004,skin.side);
  }
 }else if(b===2){
  if(g.tack==='lanyard'){
   // Frapping turns draw the three parts together. The end is tucked under them.
   for(let j=0;j<3;j++)circle(k,6,a=>at(.044+j*.0098,.006+.0105*cos(a),.0215*sin(a)),.0042,tarred,[side*f.d[0],0,f.d[1]],3);
   curve(k,[at(.04,.016,.012),at(.02,.02,.018),at(-.012,.016,.022),at(-.05,.012,.02)],.0045,tarred,[0,1,0],3);
   for(const d of sides)figure(k,R,y,arc(f.reach+.052),T*2+.0012,round(.0052).map(([u,v])=>[u,v+d*H*.45]),copper);
  }else{
   const heel=g.tack==='double'?.082:.066;
   k.rod(at(heel,.0085+T+.003),at(.117,.0085+T+.0095),.003,g.bar,4,.0022);
   // Punched holes: two above the buckle, the rest down the tail.
   for(const r of [.139,.167,.049,-.012,-.04,-.068])if(r>-g.tail+.05)figure(k,R,y,arc(r),T+.0009,round(.0034),punched);
   if(g.welt&&side>0)for(const d of sides){
    // A welt of waxed thread a quarter inch inside each edge, the strap's whole length.
    for(let i=0;i<R.length-1;i++){
     const a=R[i],c=R[i+1];
     if(min(a.h,c.h)<H*.9)continue;
     const p=(r,v)=>[r.q[0]+r.n[0]*(T+.0007),y+d*(r.h-.0045)+v,r.q[1]+r.n[1]*(T+.0007)];
     k.face([p(a,-.0011),p(a,.0011),p(c,.0011),p(c,-.0011)],skin.thread);
    }
   }
  }
 }else if(b===3){
  if(g.tack==='lanyard'){
   // Box stitch through the lap, crossed corner to corner.
   for(let j=0;j<6;j++){
    const s=arc(f.reach+.018+j*.011);
    for(const d of sides)figure(k,R,y,s,T*2+.0012,dash(0,d*(H-.006),.007),skin.thread);
    figure(k,R,y,s,T*2+.0012,dash(0,(H-.006)*(1-j/2.5),.008),skin.thread);
    figure(k,R,y,s,T*2+.0012,dash(0,-(H-.006)*(1-j/2.5),.008),skin.thread);
   }
   return;
  }
  // The hole in use has drawn long, and the grain has opened round it.
  figure(k,R,y,arc(.088),T+.0006,round(.0062,8,1.7),g.dust||skin.side);
  figure(k,R,y,arc(.09),T+.0011,round(.0034,6,2.1),punched);
  // Creases where the strap breaks over the hem and over the staple.
  for(const r of [.126,.132,.153,-.004,.006])figure(k,R,y,arc(r),T+.0006,dash(0,0,.0018,H*1.5),skin.side);
  if(!g.welt)for(let j=0;j<7;j++){
   // Saddle stitch round the point of the tail.
   const r=-g.tail+.036+j*.0095;
   if(r<-.02)for(const d of sides)figure(k,R,y,arc(r),T+.0008,dash(0,d*(H-.005),.006),skin.thread);
  }
 }
}

// On the rolled side the strap is passed round the roll and buckled on its
// flank, where a hand can reach it from the ground with a boat hook.
function girdle(part,g,skin,y,R){
 const {k,b}=part,T=g.thick,w=g.half+.0075,s0=R[0].s+.2,o=upon(R,s0,0);
 const at=(u,v,lift)=>{const p=upon(R,s0+u,lift);return [p.x,y+v,p.z]};
 if(b===1){
  k.beam(at(0,-w-.003,T+.003),at(0,w+.003,T+.003),.006,.006,g.metal);
  curve(k,[[-1,0],[-1,.5],[-.62,.9],[0,1.06],[.62,.9],[1,.5],[1,0]].map(([v,u])=>at(.05*u,v*w,T+.004)),.0038,g.metal,[-o.t[1],0,o.t[0]],4);
 }else if(b===2){
  k.rod(at(0,0,T+.006),at(.053,0,T+.0085),.003,g.bar,4,.0022);
  for(const u of [.078,.106,-.034,-.062,-.09])figure(k,R,y,s0+u,T+.0009,round(.0034),punched);
 }else if(b===3){
  figure(k,R,y,s0+.022,T+.0006,round(.0062,8,1.7),skin.side);
  figure(k,R,y,s0+.024,T+.0011,round(.0034,6,2.1),punched);
  for(const u of [.066,.072,-.012])figure(k,R,y,s0+u,T+.0006,dash(0,0,.0018,g.half*1.5),skin.side);
 }
}

// line(y): where the strap on bow y bears, from the near side to the off.
export function straps(part,line){
 const {k,b,job}=part,g=gear[job];
 if(!g||b<1)return;
 g.bows.forEach((y,n)=>{
  const skin=g.hides[n%g.hides.length],{points,rolled}=line(y),R=course(g,points,rolled);
  const tail=g.tack==='lanyard'?0:4,ends=[R[rolled?0:tail].s,R[R.length-1-tail].s];
  if(b===1)leather(k,R,y,g,skin);
  for(const side of sides){
   if(side<0&&rolled)girdle(part,g,skin,y,R);
   else fasten(part,g,skin,y,side,R,ends);
  }
 });
}
