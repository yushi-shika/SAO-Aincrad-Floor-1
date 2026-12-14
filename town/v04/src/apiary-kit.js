// Building in the meadows. The same little pierced honeycomb and bevelled
// sandstone edge recur in the hedgerow, candle shelter and street shop.
const {sin,cos,PI,abs,sqrt,min,max}=Math;
export const tau=PI*2, half=PI/2;
export const bone=['limestone','#efdfb9'],sugar=['marble','#ffe6b5'],ochre=['plaster','#bf8852'],lime=['plaster','#eed8ae'],
 dark=['walnut','#532f20'],heart=['oak','#935334'],stave=['wood','#b37743'],darkest=['timber','#302326'],green=['jewel','#1e5256'],
 salt=['verdigris','#34837b'],sky=['jewel','#317e87'],gold=['gilt','#e2a850'],bronze=['cast','#8f5c2c'],honey=['amber','#ffb63c'],
 slate=['slate','#344857'],mortar=['basalt','#807263'],claret=['red','#91382d'],white=['linen','#fff3cd'];
export const wall=[['stone','#bf9e75'],['stone','#cfaf83'],['stone','#b89c79'],['limestone','#d6bd91'],['limestone','#c9af88'],['stone','#cfa578']];
export const clay=[['roof','#a3462b'],['roof','#b65029'],['roof','#8a4029'],['roof','#9c4934'],['roof','#c35e36']];
export const lod=(k,a,b,c)=>k.detail===2?c:k.detail?b:a;
export const hash=i=>{const x=sin(113.125*i+23.13)*3335.152;return x-Math.floor(x)};
export const pick=(a,i)=>a[Math.floor(hash(i)*a.length)];
export function timber(k,a,r,m=heart,n=6){for(let j=1;j<a.length;j++)k.rod(a[j-1],a[j],r,m,n)}
// A sectional turning. Repeated heights cut actual ledges; profile rows are
// [height, radius, finish from preceding ring to this one].
export function turned(k,x,y,z,profile,n=12,mark=0){
 let last;
 for(const [v,r,m] of profile){
  const ring=r>0?Array.from({length:n},(_,i)=>[x+r*sin(mark+tau*i/n),y-r*cos(mark+tau*i/n),z+v]):null;
  if(last&&m){
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(!ring)k.face([last.ring[i],last.ring[j],[x,y,z+v]],m);
    else if(!last.ring)k.face([[x,y,z+last.v],ring[j],ring[i]],m);
    else k.face([last.ring[i],last.ring[j],ring[j],ring[i]],m);
   }
  }
  last={ring,v};
 }
}
export function stone(k,x,y,z,w,d,h,m,s=.02,a=0){
 if(!k.detail||k.detail===1&&s<.037)return k.box(x,y,z,w,d,h,m,a);
 const t=k.frame(x,y,z,a),b=min(w*.23,d*.23,h*.28,s);
 const course=(cw,cd,v)=>[[-cw,-cd,v],[cw,-cd,v],[cw,cd,v],[-cw,cd,v]];
 const A=course(.5*w-b,.5*d-b,0),B=course(.5*w,.5*d,b),C=course(.5*w,.5*d,h-b),D=course(.5*w-b,.5*d-b,h);
 t.face(A,m);t.face(D,m);
 for(const [p,q] of [[A,B],[B,C],[C,D]])for(let i=0;i<4;i++){
  const j=(i+1)%4;
  t.face([p[i],p[j],q[j],q[i]],m);
 }
}
export function slab(k,poly,y,depth,mat){
 const a=poly.map(([x,z])=>[x,y-depth*.5,z]),b=a.map(([x,_,z])=>[x,y+depth*.5,z]);
 k.face(a,mat);k.face(b,mat);
 for(let j=0;j<a.length;j++){const h=(j+1)%a.length;k.face([a[j],a[h],b[h],b[j]],mat)}
}
export function ring(k,x,y,z,r,t,d,m,n=18,start=0,end=tau,split=0){
 const arc=(a,b)=>[x+cos(a)*b,z+sin(a)*b];
 for(let i=0;i<n;i++){
  const a=start+(end-start)*i/n+split,b=start+(end-start)*(i+1)/n-split;
  const c=typeof m==='function'?m(i):m;
  if(d>.0001)slab(k,[arc(a,r),arc(a,r+t),arc(b,r+t),arc(b,r)],y,d,c);
  else k.face([arc(a,r),arc(a,r+t),arc(b,r+t),arc(b,r)].map(([u,v])=>[u,y,v]),c);
 }
}
export function cap(k,x,y,z,r,h,m,n=10){
 const H=lod(k,3,5,9),profile=[[0,r]];
 for(let j=1;j<=H;j++){const t=j*half/H;profile.push([sin(t)*h,j===H?0:r*cos(t),m])}
 turned(k,x,y,z,profile,n);
}
export function finial(k,x,y,z,r){
 if(!k.detail)return k.post(x,y,z,r*5.3,r,'brass',5,.015);
 const p=[[0,1.54],[.36,1.54,bronze],[.44,1.22,gold],[1.53,.39,salt],[1.92,.39,bronze],[2.08,.87,gold],[2.86,1,gold],[3.51,.62,gold],[4.14,.3,bronze],[5.76,0,gold]];
 turned(k,x,y,z,p.map(([h,w,m])=>[h*r,w*r,m]),lod(k,4,7,12));
}
export function paver(k,x,y,w,d,a,mat,thick=.032){
 const p=k.frame(x,y,0,a),A=w*.5,B=d*.5;
 const corners=[[-A+.016,-B],[A-.038,-B],[A,-B+.027],[A,B-.04],[A-.072,B],[-A+.04,B],[-A,B-.031],[-A,-B+.053]]
    .map(([u,v])=>[u,v,p.g(u,v)+thick]);
 const centre=[0,0,p.g(0,0)+thick+.007];
 for(let j=0;j<8;j++){
  const a=corners[j],b=corners[(j+1)%8];
  p.face([centre,a,b],mat);
  p.face([a,b,[b[0],b[1],b[2]-.104],[a[0],a[1],a[2]-.104]],mat);
 }
}

// A brass six-cell motif. An open centre gets a sun boss and folded wings.
export function seal(k,x,y,z,r,glass=green,rich=true){
 const n=lod(k,6,6,12);
 if(glass)k.rod([x,y+.056,z],[x,y,z],r*.965,glass,n);
 if(!k.detail)return;
 ring(k,x,y-.012,z,r*.85,r*.15,.028,gold,n,PI/6,PI/6+tau);
 if(k.detail<2){
  k.rod([x,y+.007,z],[x,y-.025,z],r*.31,honey,6);return;
 }
 for(let i=0;i<6;i++){
  const a=PI*i/3,u=x+.515*r*cos(a),v=z+.515*r*sin(a);
  ring(k,u,y-.024,v,r*.211,r*.04,.056,rich?sugar:gold,6,PI/6,PI/6+tau);
 }
 k.ellipsoid(x,y-.018,z,.202*r,.029+.086*r,.221*r,honey,8,4);
 if(r>.42){
  for(let i=0;i<6;i++){
   const a=PI*i/3+PI/6;k.ellipsoid(x+.907*r*cos(a),y-.034,z+.907*r*sin(a),.046*r,.037*r,.046*r,bronze,6,3);
  }
 }
}
const greenery=[['leaves','#426234'],['leaves','#667c3a'],['leaves','#495c28'],['leaves','#809447'],['leaves','#879941']];
const bloom=[['linen','#d88364'],['linen','#dd7846'],['linen','#edb464'],['linen','#f6d18a'],['linen','#be4638']];
function leaf(k,p,q,b,w,c){
 const a=[.5*(p[0]+q[0]),.5*(p[1]+q[1]),.55*p[2]+.45*q[2]+.04];
 const l=[a[0]+w*cos(b),a[1]-w*sin(b),a[2]-.014],r=[a[0]-w*cos(b),a[1]+w*sin(b),a[2]-.025];
 k.face([p,l,a],c);k.face([a,l,q],c);k.face([q,r,a],c);k.face([p,a,r],c);
}
export function briar(k,line,seed=0,vivid=true){
 if(!k.detail)return;
 timber(k,line,.022,['oak','#535434'],5);
 for(let m=1;m<line.length;m++){
  const a=line[m-1],b=line[m],len=Math.hypot(...a.map((u,j)=>u-b[j]));
  const count=Math.ceil(len*(k.detail===1?4:14));
  for(let i=0;i<count;i++){
   const t=(i+.28)/count,o=seed+31*m+7.29*i;
   const p=a.map((x,j)=>x+(b[j]-x)*t);
   let tip;
   for(let j=0;j<(k.detail===1?2:4);j++){
    const angle=(hash(o+j)*.93+.04)*tau,r=(.21+hash(o+3*j+4)*.23)*(k.detail===1?1.12:.8);
    tip=[p[0]+sin(angle)*r,p[1]+cos(angle)*r,p[2]+r*(hash(o+8+j)-.45)*1.64];
    leaf(k,p,tip,angle,r*(.27+hash(o+11)*.11),pick(greenery,o-j*12));
   }
   if(!vivid||hash(o+23)>.27)continue;
   const [x,y,z]=tip;
   if(k.detail===1){k.face([[x-.083,y,z-.055],[x+.086,y,z-.062],[x,y,z+.1]],['linen','#ffdab0']);continue}
   const color=pick(bloom,o+42),r=.033+hash(o+3)*.038;
   for(let h=0;h<5;h++){
    const a=h*tau/5+.7,point=t=>[x+r*cos(t),y-.033-.36*r*sin(t),z+r*sin(t)];
    k.face([tip,point(a-.49),point(a),point(a+.53)],color);
   }
   k.ellipsoid(x,y-.021,z,r*.37,r*.31,r*.35,['gilt','#e3a857'],5,3);
  }
 }
}
export function pot(k,x,y,z,r,h,m=ochre){
 const n=lod(k,6,8,15);
 const p=[[0,0],[0,.67,m],[.09,.67,m],[.36,.95,m],[.64,1,m],[.835,.66,m],[.92,.67,m],[.937,.74,sugar],[1,.74,m],[1,.58,m],[.8,.57,dark],[.8,0,darkest]];
 if(!k.detail){k.post(x,y,z,h,r*.7,m,6,r*.97);return}
 turned(k,x,y,z,p.map(([a,b,c])=>[a*h,b*r,c]),n);
 if(k.detail===2)turned(k,x,y,z,[[.342*h,.89*r],[.36*h,.95*r+.004,green],[.424*h,.971*r+.004,green],[.455*h,.977*r+.003,bone],[.516*h,.99*r+.004,salt],[.542*h,.999*r+.002,bone],[.566*h,.95*r,bone]],n);
}

