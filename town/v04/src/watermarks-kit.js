// Working dimensions in metres. In each site +Y runs towards the lake.
// The outlying shoes, sleepers and trestles reset their datum independently.
const {PI,cos,sin,hypot,abs,min,max}=Math;
export const tau=2*PI,quarter=PI/2,sides=[-1,1];
export const seat=(k,x,y,turn=0)=>k.frame(x,y,k.g(x,y),turn);
export const lod=(k,far,mid,near)=>k.detail===2?near:k.detail?mid:far;
export const point=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
export const colors={
 pine:['wood','#ba8960'],oak:['oak','#805434'],bark:['cedar','#6b4936'],ash:['wood','#cf9e68'],
 drift:['cedar','#9b8268'],tar:['walnut','#3d2d27'],old:['oak','#685344'],pitch:['slate','#302827'],
 iron:['iron','#383234'],redIron:['iron','#9a4830'],brown:['cast','#774630'],bronze:['cast','#ae723d'],
 brass:['gilt','#daaa57'],rim:['gilt','#f7c56e'],patina:['verdigris','#397369'],deep:['verdigris','#214949'],
 lake:['wood','#176470'],paint:['wood','#29888c'],blue:['linen','#236d79'],night:['linen','#233d53'],
 red:['linen','#b6412b'],ochre:['linen','#dc8d36'],cloud:['linen','#f0ddaf'],flax:['linen','#cfb792'],
 hemp:['rope','#c29a65'],cord:['rope','#e1bd85'],barkCord:['rope','#875c3c'],brick:['wood','#a9422f'],
 salt:['lime','#e2cdae'],sand:['limestone','#bfa887'],darkStone:['basalt','#675e54'],stain:['slate','#525646'],
 honey:['jewel','#c45622'],green:['jewel','#207075'],light:['amber','#ffb759']
};
const C=colors;
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const unit=v=>{const f=1/(hypot(...v)||1);return [v[0]*f,v[1]*f,v[2]*f]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function strip(k,a,b,c,d,mat){k.face([a,b,c],mat);k.face([c,d,a],mat)}
export function grade(k,x,y,w,d){
 let low=Infinity,high=-Infinity;
 for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
  const z=k.g(x+i*w,y+j*d);
  low=min(z,low);high=max(z,high);
 }
 return [low,high];
}
// A turned hollow casting or wooden vessel. The colour belongs to the
// preceding span. A zero radius closes a lid or the inside of a basin.
export function lathe(k,x,y,z,steps,n,axis='z',start=0){
 let prev,r0;
 for(const [h,r,mat] of steps){
  const ring=[];
  for(let j=0;j<n;j++){
   const a=start+j*tau/n,c=cos(a)*r,s=sin(a)*r;
   ring.push(axis==='z'?[x+c,y+s,z+h]:axis==='y'?[x+c,y+h,z+s]:[x+h,y+c,z+s]);
  }
  if(prev)for(let j=0;j<n;j++){
   const i=(j+1)%n;
   k.face(!r?[prev[j],prev[i],ring[j]]:!r0?[prev[j],ring[i],ring[j]]:[prev[j],prev[i],ring[i],ring[j]],mat);
  }
  prev=ring;r0=r;
 }
}
// Join the swept rings directly. No caps between segments of a line or hoop.
export function line(k,p,r,mat,n=5,closed=false){
 if(p.length===2){k.rod(p[0],p[1],r,mat,n);return}
 let last,first,u;
 for(let i=0;i<p.length;i++){
  const a=p[i],prev=p[i-1]||(closed?p[p.length-1]:a),next=p[i+1]||(closed?p[0]:a);
  const t=unit(minus(next,prev));
  if(!u)u=abs(t[2])<.88?[0,0,1]:[1,0,0];
  const v=unit(cross(t,u));u=cross(v,t);
  const ring=[];
  for(let j=0;j<n;j++){
   const c=r*cos(j*tau/n),s=r*sin(j*tau/n);
   ring.push([a[0]+c*u[0]+s*v[0],a[1]+c*u[1]+s*v[1],a[2]+c*u[2]+s*v[2]]);
  }
  if(last)span(last,ring);else first=ring;
  last=ring;
 }
 if(closed)span(last,first);
 else {k.face(first,mat);k.face(last,mat)}
 function span(a,b){
  for(let j=0;j<n;j++){
   const h=(j+1)%n;
   k.face([a[j],a[h],b[h],b[j]],mat);
  }
 }
}
export function hoop(k,x,y,z,rx,rz,r,m=C.iron,axis='y',n=16){
 const p=[];
 for(let i=0;i<n;i++){
  const u=rx*cos(tau*i/n),v=rz*sin(tau*i/n);
  p.push(axis==='z'?[x+u,y+v,z]:axis==='x'?[x,y+u,z+v]:[x+u,y,z+v]);
 }
 line(k,p,r,m,k.detail===2?6:4,true);
}
export function sag(k,a,b,r,drop,mat=C.hemp,n=10){
 if(k.detail<2)n=3;
 const p=[];
 for(let i=0;i<=n;i++){
  const f=i/n,q=point(a,b,f);q[2]-=4*f*(1-f)*drop;
  p.push(q);
 }
 line(k,p,r,mat,k.detail===2?6:4);
}
export function coil(k,x,y,z,R,turns=5,r=.024,m=C.hemp){
 if(k.detail<2)return;
 const p=[],count=turns*22;
 for(let i=0;i<=count;i++){
  const a=i*tau/22,w=max(2*r,R-2.08*r*(turns-i/22));
  p.push([x+w*cos(a),y+w*.91*sin(a),z+r+.004*sin(a*3)]);
 }
 line(k,p,r,m,6);
}
// Ripple and sun mark of the ferrymen, mostly painted on moving equipment.
export function sunset(k,x,y,z,r,disk=C.red,ripple=C.cloud){
 const at=(u,v)=>[x+u*r,y,z+v*r];
 const n=k.detail===2?24:10;
 const sun=[];
 for(let j=0;j<=n/2;j++)sun.push(at(.67*cos(tau*j/n),.04+.67*sin(tau*j/n)));
 k.face(sun,disk);
 for(let row=0;row<2;row++){
  const p=(i,t)=>at((i/n-.5)*(row?1.58:2.02),-.18-row*.246+.064*sin(i/n*tau*2)+t);
  for(let j=0;j<n;j++)k.face([p(j,0),p(j+1,0),p(j+1,-.117),p(j,-.117)],ripple);
 }
}
// Iron straps, end pins and a pair of square setbacks around a green-oak post.
export function shoe(k,x,y,top,w,d,wood=C.bark){
 const [lo,hi]=grade(k,x,y,w+.18,d+.18),base=hi+.14;
 if(!k.detail){k.box(x,y,lo-.09,w,d,top-lo+.09,wood);return}
 k.box(x,y,lo-.13,w+.18,d+.18,base-lo+.13,C.darkStone);
 k.box(x,y,base,w+.11,d+.11,.109,C.sand);
 k.box(x,y,base+.106,w,d,top-base-.106,wood);
 k.box(x,y,base+.132,w+.026,d+.026,.118,C.iron);
 if(k.detail<2)return;
 for(const s of sides){
  const h=base+.656;
  k.box(x,y+s*(d*.5+.011),base+.162,w*.32,.023,.494,C.redIron);
  k.face([[x-w*.16,y+s*(d*.5+.023),h],[x+w*.16,y+s*(d*.5+.023),h],[x,y+s*(d*.5+.023),h+.097]],C.redIron);
  for(const z of [base+.29,base+.581])k.rod([x,y+s*d*.5,z],[x,y+s*(d*.5+.045),z],.035,C.iron,6);
 }
}
export function bench(k,w,d,h,wood=C.pine){
 k.block(0,0,w,d);
 const upper=grade(k,0,0,w,d)[1];
 const z=max(h,upper+.51);
 const n=k.detail===2?4:1;
 for(let i=0;i<n;i++)k.box(0,((i+.5)/n-.5)*d,z-.094,w,d/n-.006,.094,i===2?C.ash:wood);
 for(const s of sides){
  const x=s*(w*.5-.235);
  for(const t of sides){
   const y=t*(d*.5-.106),a=k.g(x,y);
   k.beam([x,y,a-.105],[x,y*.78,z-.083],.105,.116,C.bark);
   if(k.detail===2)k.post(x,y*.78,z-.002,.008,.027,C.iron,7);
  }
  if(k.detail){
   k.box(x,0,z-.195,.123,d-.02,.104,C.oak);
   k.beam([x,0,z-.438],[x-s*.461,0,z-.115],.085,.08,C.old);
  }
 }
 return k.frame(0,0,z);
}
export function jug(k,x,y,z,w,h,mat,handle=true){
 if(k.detail<2){k.post(x,y,z,h,w*.9,mat,6,w*.63);return}
 lathe(k,x,y,z,[[0,0],[0,.64,mat],[.035,.72,C.tar],[.184,.9,mat],[.45,1,mat],[.608,.952,mat],
  [.668,.912,C.salt],[.812,.585,mat],[.87,.39,mat],[.935,.393,mat],[.96,.49,mat],[1,.48,mat],
  [1,.31,C.sand],[.912,.305,C.tar],[.89,0,C.pitch]].map(([a,b,c])=>[a*h,b*w,c]),14);
 if(handle)line(k,[[.37,.88],[.7,.94],[1,.91],[1.21,.799],[1.17,.676],[.89,.588]].map(([u,v])=>[x+w*u,y,z+h*v]),w*.092,mat,6);
}
// Flexible basket with alternating under/over willow strands. The upper lip
// and handle stay open, so a catch or a coil can sit below the rim.
export function hamper(k,x,y,z,r,h,handles=true,straw=C.hemp){
 if(k.detail<2){
  if(k.detail)k.post(x,y,z,h,r*.73,straw,9,r);
  return;
 }
 const n=20,rows=11;
 const knot=(j,t,d=0)=>{
  const a=tau*j/n,s=r*(.72+.28*t+.082*sin(PI*t))+d;
  return [x+s*cos(a),y+s*sin(a),z+h*t];
 };
 k.post(x,y,z,.78*h,r*.71,C.barkCord,12,r*.952);
 k.post(x,y,z+.78*h,.012,r*.951,C.tar,16);
 for(let j=0;j<n;j++){
  const m=j%4?C.pine:C.ash;
  line(k,[knot(j,0),knot(j,.54),knot(j,1.012)],.013,m,4);
  for(let t=0;t<rows;t++){
   const h0=t/rows,h1=(t+.928)/rows,w=(j+t)%2?.016:-.009;
   strip(k,knot(j,h0,w),knot(j+1,h0,-w+.007),knot(j+1,h1,-w+.007),knot(j,h1,w),t%4===1?C.cord:straw);
  }
 }
 for(const t of [0,1])hoop(k,x,y,z+h*t,r*(t?1:.72),r*(t?1:.72),.024,C.barkCord,'z',n);
 if(handles)for(const s of sides){
  const p=[];
  for(let j=0;j<=10;j++)p.push([x+s*r*(.906+.102*sin(PI*j/10)),y+r*.381*cos(PI*j/10),z+h+.152*sin(PI*j/10)]);
  line(k,p,.022,C.cord,5);
 }
}
// Twenty centimetres between whipping knots, two whippings at danger.
// The red crosspiece is shared by the gauge in the inlet and the dry copy
// up at the bell. The upper station compares the hauled line against its rule.
export function rule(k,x,y,z,rope=false){
 if(!k.detail)return;
 const a=k.frame(x,y,z);
 a.box(0,-.022,-.888,.258,.066,1.446,C.deep);
 a.box(0,-.063,-.037,.391,.03,.074,C.brick);
 for(const v of [-.916,.517])a.box(0,-.046,v,.31,.078,.056,C.brown);
 if(k.detail===2){
  for(let j=-8;j<=4;j++){
   if(j===0)continue;
   const len=j%4===0?.197:j%2===0?.141:.078;
   a.box(-.112+len/2,-.06,j*.1-.011,len,.015,.022,C.salt);
  }
  for(const h of [-.874,.48])a.rod([.074,-.046,h],[.074,-.086,h],.019,C.brass,6);
  for(const u of sides)a.rod([u*.157,-.077,0],[u*.157,-.09,0],.021,C.brass,7);
  sunset(a,.047,-.076,.348,.064,C.rim,C.salt);
 }
 if(!rope)return;
 a.rod([.27,.041,.53],[.27,-.191,.53],.031,C.brown,8);
 a.rod([.27,-.09,.53],[.27,-.097,-.81],.017,C.hemp,6);
 if(k.detail===2){
  for(let j=-4;j<=2;j++){
   const h=j*.2;
   a.ellipsoid(.27,-.096,h,.032,.032,.037,j?C.cord:C.red,7,4);
   if(j===0){
    a.post(.27,-.096,h+.034,.031,.028,C.red,7);
    strip(a,[.28,-.095,.044],[.444,-.156,.046],[.478,-.179,-.009],[.278,-.109,.014],C.red);
   }
  }
  hoop(a,.27,-.101,.506,.051,.067,.014,C.cord);
  hoop(a,.27,-.092,-.868,.043,.058,.013,C.brown);
 }
 lathe(a,.27,-.094,-1.043,[[0,0],[.022,.078,C.brown],[.05,.084,C.brass],[.151,.042,C.brown],[.161,0,C.iron]],10);
}
