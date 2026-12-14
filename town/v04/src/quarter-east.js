import {counterAt,inventory} from './counter-stock.js';
// The lake road. Each work yard is laid out in the bearing of its own
// stretch of road. In the small building frames the front is always -y.
import {fountainSpouts} from './fountain-outlets.js';
import {kilnYard,potterySite,potteryStall,potteryWheel} from './kiln-yard.js';
import {kilnJar,hangingDish,throwingWheel} from './kiln-ware.js';
import {oliveOilJar} from './storehouse-vessels.js';
import {fitSole} from './skiff-sole.js';
import {sunset} from './watermarks-kit.js';
import {bathSurface} from './dye-bath.js';
import {aqueductCarp} from './aqueduct-carp.js';
import {buildBridgeMoor} from './bridge-moor.js';
import {yardFish} from './lake-fishery.js';
import {buildFishStall} from './fish-stall.js';
export const east = [];

const {PI,sin,cos,abs,min,max,hypot,ceil,floor} = Math;
const TAU=PI*2, right=PI/2, both=[-1,1];
const jade=['verdigris','#2b696a'], peacock=['teal','#135863'], glaze=['roof','#32777c'];
const milk=['lime','#f0dcaf'], ochre=['sandstone','#c89a67'], shell=['limestone','#e5ca9f'];
const ink=['slate','#253943'], wine=['red','#a64434'], amber=['amber','#ffcf73'];
const madder=['linen','#b74634'], saffron=['linen','#dfa042'], sea=['linen','#25787c'];
const indigo=['linen','#364a72'], sage=['leaves','#8d9d61'], myrtle=['leaves','#446347'];
const mix=i=>{const a=sin(i*567.239+32.18)*1932.531;return a-floor(a)};
const lod=(k,a,b,c)=>k.detail===2?c:k.detail?b:a;
const at=(k,x,y,turn=0)=>k.frame(x,y,k.g(x,y),turn);
const line=(k,p,w,m,n=6)=>{for(let i=1;i<p.length;i++)k.rod(p[i-1],p[i],w,m,n)};
const strip=(k,a,b,c,d,m)=>{k.face([a,b,c],m);k.face([a,c,d],m)};
const polar=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z];
const edge=(k,x,y,z,top,w,m)=>k.box(x,y,z,w,w,top-z,m);
function bounds(k,w,d){
 let lo=Infinity,hi=-Infinity;
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const z=k.g(i*w/4,j*d/4);lo=min(lo,z);hi=max(hi,z);
 }
 return [lo,hi];
}
// A turned profile, including returned lips and the inside of open vessels.
// Each colour describes the band from the previous ring to this one.
function turned(k,x,y,z,profile,n=12,phase=0){
 let last;
 for(const [h,r,m] of profile){
  const ring=Array.from({length:n},(_,j)=>polar(x,y,z+h,r,phase+j*TAU/n));
  if(last)for(let i=0;i<n;i++){
   const a=last[i],b=last[(i+1)%n],c=ring[(i+1)%n],d=ring[i];
   k.face(r===0?[a,b,c]:last[0][0]===x&&last[0][1]===y?[a,c,d]:[a,b,c,d],m);
  }
  last=ring;
 }
}
function finial(k,x,y,z,s=1){
 k.post(x,y,z,.9*s,.055*s,'brass',6,.022*s);
 if(!k.detail)return;
 if(k.detail===1){
  k.post(x,y,z+.11*s,.437*s,.132*s,jade,6,.047*s);return;
 }
 turned(k,x,y,z,[[0,.16],[.13,.12,'brass'],[.18,.045,'gold'],[.32,.14,jade],[.46,.045,jade],
  [.51,.072,'gold'],[.76,0,'brass']].map(([h,r,m])=>[s*h,s*r,m]),8);
 k.ellipsoid(x,y,z+.9*s,.055*s,.055*s,.07*s,'gold',6,3);
}
// A star cut from two layers of enamel. Used in the kiln's dishes, the
// fountain and the bolts that retain the aqueduct's dressed arch stones.
function star(k,x,y,z,r,n=8,m='gold',ground=peacock){
 const p=(i,s)=>[x+r*s*cos(i*PI/n),y,z+r*s*sin(i*PI/n)];
 if(ground){
  if(k.detail===2)k.rod([x,y+.055,z],[x,y+.006,z],r,ground,n*2);
  else k.face(Array.from({length:n*2},(_,i)=>[x+r*cos(i*PI/n),y+.006,z+r*sin(i*PI/n)]),ground);
 }
 for(let i=0;i<2*n;i+=2)strip(k,[x,y-.012,z],p(i-1,.41),p(i,.92),p(i+1,.41),m);
 if(k.detail===2)k.rod([x,y-.014,z],[x,y-.034,z],.185*r,'brass',n);
}
function urn(k,x,y,z,r,h,m,ears=false){
 if(!k.detail){k.post(x,y,z,h,r*.79,m,6,r*.59);return}
 const rows=k.detail===1?
  [[0,.52],[.52,1,m],[.85,.49,m],[1,.56,m]]:
  [[0,.5],[.08,.55,'clay'],[.28,.86,m],[.54,1,m],[.64,.97,m],[.67,.94,milk],
   [.79,.73,m],[.86,.45,m],[.932,.47,m],[.957,.56,'brass'],[1,.55,m],[1,.40,milk],[.87,.36,ink],[.86,0,ink]];
 turned(k,x,y,z,rows.map(([a,b,c])=>[a*h,b*r,c]),k.detail===1?8:12);
 if(k.detail===2&&ears&&r>.311){
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   const p=(h0,r0,t)=>polar(x,y,z+h*h0,r*r0,a+t);
   strip(k,p(.401,.937,0),p(.494,.972,.171),p(.585,1.01,0),p(.494,.972,-.171),i%2?'gold':milk);
  }
 }
 if(k.detail===2&&ears)for(const s of both){
  const p=[[.44,.9],[.92,.92],[1.13,.8],[1.08,.69],[.93,.59]];
  line(k,p.map(([u,v])=>[x+s*r*u,y,z+h*v]),r*.101,m,5);
 }
}
function leaf(k,p,q,w,m,roll){
 const [x,y,z]=p,[a,b,h]=q;
 const u=(x+a)*.5,v=(y+b)*.5,l=(z+h)*.5+.27*w;
 const A=[u-w*cos(roll),v-w*sin(roll),l-.21*w],B=[u+w*cos(roll),v+w*sin(roll),l+.19*w];
 k.face([p,A,q],m);k.face([p,q,B],m);
}
function blooms(k,x,y,z,r,count,seed=0){
 if(!k.detail)return;
 if(k.detail===1){k.ellipsoid(x,y,z+.14*r,r,r,.57*r,myrtle,6,3);return}
 for(let i=0;i<count;i++){
  const a=i*2.401+seed,b=mix(i+seed),u=x+cos(a)*r*b,v=y+sin(a)*r*b;
  const h=z+r*(.14+.78*mix(i+seed+22)-.31*b);
  const stem=[u,v,h];
  k.rod([x,y,z-.08*r],stem,.011,'green',4);
  for(let j=0;j<4;j++){
   const w=a+j*1.66+.17;
   leaf(k,stem,polar(u,v,h+r*(mix(i*4+j)-.54)*.55,.53*r,w),.107*r,j%2?myrtle:sage,w+right);
  }
  if(i%4===0)continue;
  const dye=[wine,['linen','#f2b6a0'],milk,saffron][floor(mix(seed+i*4)*4)];
  for(let j=0;j<5;j++){
   const w=j*TAU/5+a,t=r*.18;
   strip(k,stem,polar(u,v,h+.054*r,t,w-.52),polar(u,v,h+.123*r,t*1.2,w),polar(u,v,h+.054*r,t,w+.52),dye);
  }
  k.post(u,v,h,.044*r,.055*r,'gold',5);
 }
}
function flowerpot(k,x,y,r,seed){
 const h=1.56*r,z=k.g(x,y);
 k.circle(x,y,r);
 urn(k,x,y,z-.07,r,h,seed%2?jade:'clay');
 blooms(k,x,y,z+h-.09,r*1.1,13,seed);
}
// Espalier stems follow the joints in the masonry. Use paired leaves,
// smaller fresh tips and scattered flowers rather than a solid green mass.
function vine(k,points,seed,count=3){
 if(k.detail!==2)return;
 line(k,points,.031,'oak',5);
 let j=seed;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=ceil(hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/.169);
  for(let h=0;h<n;h++,j++){
   const p=a.map((v,q)=>v+(b[q]-v)*(h+.33)/n);
   const side=j%2?1:-1,dx=(.108+.217*mix(j+3))*side;
   const tip=[p[0]+dx,p[1]-.047-.074*mix(j),p[2]+.201*mix(j+21)-.116];
   k.rod(p,tip,.012,myrtle,4,.007);
   for(let t=0;t<count;t++){
    const u=(t+.47)/count,q=p.map((v,l)=>v+(tip[l]-v)*u);
    const v=1.917*j+t*2.208;
    const end=[q[0]+.197*cos(v),q[1]-.12*mix(t+j*4),q[2]+.186*sin(v)-.037];
    leaf(k,q,end,.084,t%2?myrtle:t===0?sage:'leaves',v+.973);
   }
   if(mix(j+143)<.253)for(let t=0;t<5;t++){
    const a=t*TAU/5,R=.091;
    const p=b=>[tip[0]+R*cos(b),tip[1]-.043,tip[2]+R*sin(b)];
    k.face([tip,p(a-.533),p(a+.533)],j%2?milk:['linen','#d46e57']);
   }
  }
 }
}
function lantern(k,x,y,top,s=1){
 const z=top-1.47*s;
 k.post(x,y,z+.32*s,.65*s,.225*s,amber,6,.285*s);
 k.post(x,y,z+.97*s,.32*s,.38*s,ink,6,.081*s);
 k.post(x,y,z+1.24*s,.25*s,.055*s,'iron',6);
 k.post(x,y,z+.08*s,.25*s,.07*s,'brass',6,.25*s);
 if(k.detail===2){
  for(const [a,r] of [[.32,.26],[.94,.311]])k.post(x,y,z+a*s,.054*s,r*s,'gold',6);
  for(let i=0;i<6;i++)k.rod(polar(x,y,z+.33*s,.23*s,i*PI/3),polar(x,y,z+.98*s,.287*s,i*PI/3),.024*s,'iron',4);
  k.ellipsoid(x,y,z+.079*s,.092*s,.092*s,.104*s,'brass',6,3);
 }
}
// Setts follow the actual floor independently. Feather the paving at each
// edge into the original grass, leaving the travelled strip untouched.
function setts(k,x,y,w,d,turn=0){
 if(k.detail!==2)return;
 const f=k.frame(x,y,0,turn),nx=ceil(w/.59),ny=ceil(d/.43);
 for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){
  const u=((j+.32+.36*(i%2))/nx-.5)*w,v=((i+.5)/ny-.5)*d,n=i*nx+j;
  if(mix(n)<(min(i,j,ny-1-i,nx-1-j)?.045:.38)||f.road(u,v)<3.63||f.wet(u,v))continue;
  const p=(a,b)=>{const X=u+a*w/nx,Y=v+b*d/ny;return [X,Y,f.g(X,Y)+.016]};
  strip(f,p(-.47,-.43),p(.46,-.45),p(.47,.446),p(-.465,.461),
   [['basalt','#938375'],['sandstone','#af997d'],['limestone','#bdaa8d'],['slate','#8a8175']][floor(mix(n+99)*4)]);
 }
}
function peg(k,x,y,top,r=.12,m='oak',solid=true){
 const base=k.g(x,y);
 if(solid)k.block(x,y,r*2.65,r*2.65);
 edge(k,x,y,base-.12,top,r*2,m);
 if(k.detail){
  edge(k,x,y,base-.13,base+.24,r*2.66,'basalt');
  edge(k,x,y,base+.24,base+.33,r*2.46,ochre);
  edge(k,x,y,top-.21,top-.08,r*2.4,'walnut');
  if(k.detail===2)for(const h of [base+.37,top-.29])edge(k,x,y,h,h+.043,r*2.135,'iron');
 }
}
function sill(k,x,y,z,w,d,m='walnut'){
 k.box(x,y,z,w,d,.092,m);
 if(k.detail===2)k.box(x,y,z+.087,w+.046,d+.038,.046,'cedar');
}
// All window and door elements stand proud of the render. A dark recessed
// field behind raised jambs receives the fanlight and wood or glass panels.
function light(k,x,y,z,w,h,door=false,shutters=false){
 const f=k.frame(x,y,z),r=w/2,shoulder=h-r*.87;
 if(!k.detail){
  const far=(x,z,l,h,y,mat)=>f.face([[x-l,y,z],[x+l,y,z],[x+l,y,z+h],[x-l,y,z+h]],mat);
  far(0,0,r+.06,shoulder,-.086,door?'walnut':'glass');
  f.face(Array.from({length:6},(_,i)=>[r*cos(i*PI/5),-.091,shoulder+.87*r*sin(i*PI/5)]),ink);
  far(0,-.055,r+.186,.11,-.132,'limestone');
  if(shutters)for(const s of both)far((1.48*r+.16)*s,.025,.42*r,shoulder-.06,-.116,jade);
  return;
 }
 f.box(0,-.03,0,w+.12,.11,shoulder,door?'walnut':'glass');
 const n=k.detail===2?12:6;
 const p=(a,R,depth)=>[R*cos(a),depth,shoulder+R*.87*sin(a)];
 const pane=[...Array.from({length:n+1},(_,i)=>p(PI*i/n,r,-.091))];
 f.face(pane,ink);
 for(const s of both)f.box((r+.05)*s,-.115,0,.117,.2,shoulder,door?'oak':ochre);
 sill(f,0,-.13,shoulder-.032,w+.3,.25,door?'oak':'limestone');
 sill(f,0,-.105,-.055,w+.37,.41,'limestone');
 for(let i=0;i<n;i++){
  const a=i*PI/n,b=(i+1)*PI/n;
  f.face([p(a,r,-.114),p(a,r+.141,-.114),p(b,r+.141,-.114),p(b,r,-.114)],i%3?milk:ochre);
  if(k.detail===2){
   f.face([p(a,r+.141,-.114),p(a,r+.141,.015),p(b,r+.141,.015),p(b,r+.141,-.114)],'sandstone');
   if(i&&!(i%2))f.beam([0,-.119,shoulder],p(a,r,-.119),.024,.024,'brass');
  }
 }
 if(shutters)for(const s of both){
  const a=(1.48*r+.16)*s;
  f.box(a,-.087,.025,r*.84,.112,shoulder-.06,jade);
  if(k.detail===2){
   for(let j=0;j<5;j++)f.box(a,-.152,shoulder*(.15+j*.173),r*.75,.067,.073,peacock);
   for(const d of [.06,shoulder-.17])f.box(a,-.15,d,r*.87,.061,.073,'brass');
  }
 }
 if(k.detail!==2)return;
 if(door){
  for(let i=0;i<8;i++)f.box((i-3.5)*w/8,-.103,.035,w/8-.014,.063,shoulder-.078,i%3?'oak':'cedar');
  for(const s of both){
   for(const a of [.15,.83])f.box(s*r*.63,-.155,shoulder*a,r*.72,.066,.084,'iron');
   f.box(s*.045,-.133,.035,.07,.08,shoulder-.07,'walnut');
   f.ellipsoid(s*.16,-.177,1.04,.072,.069,.086,'brass',7,4);
  }
 }else{
  for(const i of [-1,0,1])f.box(i*r*.51,-.107,.025,i?.028:.056,.055,shoulder-.034,'walnut');
  for(let i=1;i<4;i++)f.box(0,-.11,shoulder*i/4,w,.07,i===2?.058:.033,'walnut');
 }
}
function rosette(k,x,y,z,r){
 k.rod([x,y+.1,z],[x,y-.115,z],r,ochre,k.detail===2?12:8);
 if(k.detail){
  k.rod([x,y-.102,z],[x,y-.156,z],r*.86,'brass',k.detail===2?16:8);
  star(k,x,y-.19,z,r*.78);
 }
}
// Broken pitch, deep bargeboards and a heavy beam under each eave. Open
// sheds use a king-post truss. Enclosed gables have a rosette under it.
function gable(k,w,d,z,h,m,closed=false,flare=.48){
 const r=w/2,l=d/2,X=r+flare,Y=l+flare*.9,A=.77*r,zc=z+.28*h;
 const surface=(u,v)=>[u,v,abs(u)<A?z+h-(h*.72*abs(u)/A):zc-.28*h*(abs(u)-A)/(X-A)];
 for(const s of both){
  const e=s*Y;
  if(closed){
   const top=surface(r,0)[2];
   for(const t of both){
    k.face([[t*r,s*l,z-.06],[t*A,s*l,z-.06],surface(t*A,s*l),surface(t*r,s*l)],milk);
    k.face([[t*A,s*l,z-.06],[0,s*l,z-.06],surface(0,s*l),surface(t*A,s*l)],milk);
   }
   k.box(s*(r-.08),0,z-.025,.16,d,top-z+.028,milk);
  }
  k.box(0,s*l,z-.205,w+.27,.207,.25,'walnut');
  for(const t of both){
   const a=surface(0,e),b=surface(t*A,e),c=surface(t*X,e);
   k.beam(a,b,.164,.191,'walnut');k.beam(b,c,.164,.19,'walnut');
   if(k.detail===2)for(const [j,v] of [[a,b],[b,c]]){
    k.beam([j[0],j[1]+s*.086,j[2]+.025],[v[0],v[1]+s*.086,v[2]+.025],.036,.047,'brass');
   }
  }
  for(const [u,v] of [[0,A],[A,X]]){
   const p=surface(u*s,-Y),q=surface(v*s,-Y),b=surface(v*s,Y),a=surface(u*s,Y);
   k.face([p,q,b,a],m);
  }
  k.box(s*X,0,z-.165,.19,Y*2+.11,.186,'walnut');
  {
   const g=k.frame(0,s*l,z,s<0?0:PI);
   if(!closed){
    g.box(0,0,-.25,.182,.182,h+.23,'oak');
    for(const t of both)g.beam([0,0,.04],[t*.54*r,0,.43*h],.137,.137,'oak');
   }else rosette(g,0,-.048,.419*h,min(h*.22,.61));
   g.box(0,-.09,-.184,w+.28,.12,.056,jade);
   k.box(s*X,0,z-.041,.225,2*Y+.14,.084,'copper');
   if(k.detail===2){
    const n=ceil(Y/.32);
    for(let i=0;i<=n;i++){
     const y=(-1+2*i/n)*Y;
     k.beam([s*X,y,z-.065],[s*A,y,zc-.065],.084,.105,'oak');
     k.beam([s*A,y,zc-.065],[0,y,z+h-.065],.084,.105,'oak');
    }
    // Thin rolled tile courses catch the light along the eaves.
    for(let j=1;j<=ceil(X/.43);j++){
     const [u,,v]=surface(s*(X-.12)*j/ceil(X/.43),0);
     k.rod([u,-Y,v],[u,Y,v],.043,m,5);
    }
   }
  }
 }
 k.beam([0,-Y-.21,z+h],[0,Y+.21,z+h],.21,.206,'copper');
 if(k.detail)for(const t of both)finial(k,0,t*(Y+.025),z+h+.02,.83);
}
function wallhouse(k,w,d,z,h,m,colour,front,side,windows=3){
 const [lo,hi]=bounds(k,w,d);
 k.block(0,0,w+.455,d+.455);
 k.box(0,0,lo-.18,w+.19,d+.19,hi-lo+.52,'basalt');
 k.box(0,0,hi+.3,w,d,z-hi-.26,colour);
 gable(k,w,d,z,h,m,true);
 {
  k.box(0,0,hi+.29,w+.27,d+.27,.145,'limestone');
  k.box(0,0,z-.37,w+.19,d+.19,.195,'oak');
  for(const s of both){
   for(const t of both)k.box(s*(w/2-.03),t*(d/2-.03),hi+.407,.275,.278,z-hi-.606,'oak');
   const a=k.frame(0,s*d/2,.015,s===1?PI:0);
   if(s<0)front(a,hi);else{
    for(let i=0;i<windows;i++)light(a,((i+.5)/windows-.5)*w,0,hi+1.01,1.035,1.835,false,i%2===0);
   }
   const b=k.frame(s*w/2,0,0,-s*right);
   side(b,hi,s);
   if(k.detail===2){
    for(const [f,len] of [[a,w],[b,d]]){
     f.box(0,-.088,hi+.49,len,.106,.095,ochre);
     for(let j=0;j<floor(len/.6);j++){
      const x=(j+.5)*len/floor(len/.6)-len/2;
      f.box(x,-.157,z-.35,.15,.337,.216,'walnut');
     }
    }
   }
  }
 }
}
// A canvas shelter stretched between a high ledger and a pair of posts.
// Garlands use the same seam and catenary on both sides of a stripe.
function awning(k,w,d,back,front,n,colours){
 const span=w/n,steps=lod(k,2,3,7),p=(x,t)=>[x,-d*t,back+(front-back)*t-.193*sin(PI*t)];
 for(const s of both){
  const x=s*(w/2-.111);
  peg(k,x,-d+.06,front+.14,.082);
  k.beam([x,0,back-.255],[x,-d,front-.254],.09,.119,'oak');
  if(k.detail)k.beam([x,-d+.06,front-.65],[x,-d+.75,front+.027],.094,.106,'cedar');
 }
 k.box(0,0,back-.097,w+.14,.148,.149,'walnut');
 k.box(0,-d,front-.096,w+.17,.117,.097,'oak');
 for(let i=0;i<n;i++){
  const a=i*span-w/2,b=a+span,m=colours[i%colours.length];
  for(let j=0;j<steps;j++)k.face([p(a,j/steps),p(b,j/steps),p(b,(j+1)/steps),p(a,(j+1)/steps)],m);
  {
   const hem=(u,h)=>[a+u*span,-d-.069,front-h];
   k.face([hem(0,0),hem(1,0),hem(1,.15),hem(.79,.246),hem(.46,.288),hem(.17,.24),hem(0,.15)],m);
   if(k.detail===2){
    k.face([hem(.06,.119),hem(.94,.119),hem(.94,.148),hem(.06,.148)].map(([x,y,z])=>[x,y-.01,z]),i%2?jade:milk);
    k.post(a,-d-.069,front-.273,.127,.021,'gold',5);
   }
  }
 }
}

// Stone rings are actual through arches. The radial joints continue across
// the intrados. A positive deck height fills the spandrels up to a lintel.
function arch(k,r,rise,base,band,d,deck,palette=[shell,ochre],count=21,trim=jade){
 const n=lod(k,r<3?5:7,11,count);
 const p=(i,t,y)=>[-(r+t)*cos(PI*i/n),y,base+(rise+t)*sin(PI*i/n)];
 for(let i=0;i<n;i++){
  const key=i===(n-1)/2,m=k.detail?palette[i%palette.length]:palette[0];
  const D=d/2+(!k.detail?0:key?.088:i%2?.018:.008);
  for(const s of both){
   const y=s*D;
   k.face([p(i,0,y),p(i+1,0,y),p(i+1,band,y),p(i,band,y)],key&&k.detail?ochre:m);
   if(deck){
    const a=p(i,band,s*d/2),b=p(i+1,band,s*d/2);
    k.face([a,b,[b[0],b[1],deck],[a[0],a[1],deck]],'limestone');
   }
   if(k.detail===2)for(const [a,b,mat] of [[.05,.108,trim],[.8,.88,'brass']]){
    k.face([p(i,band*a,y+s*.009),p(i+1,band*a,y+s*.009),p(i+1,band*b,y+s*.009),p(i,band*b,y+s*.009)],mat);
   }
  }
  k.face([p(i,0,-D),p(i,0,D),p(i+1,0,D),p(i+1,0,-D)],m);
  if(k.detail||!deck)k.face([p(i,band,-D),p(i,band,D),p(i+1,band,D),p(i+1,band,-D)],m);
  if(k.detail===2){
   for(const s of both){
    const j=s<0?i:i+1;
    k.face([p(j,0,-D),p(j,0,D),p(j,band,D),p(j,band,-D)],'sandstone');
   }
   if(key&&band>.34)for(const s of both)star(k.frame(0,s*D,0,s<0?0:PI),0,-.023,base+rise+.46*band,.249*band,8,'gold',peacock);
  }
 }
}
function trestle(k,x,y,z,w,d,solid=true){
 if(solid)k.block(x,y,w,d);
 k.box(x,y,z-.105,w,d,.107,'oak');
 if(!k.detail){
  for(const s of both){
   const u=x+s*(w/2-.183);
   k.box(u,y,k.g(u,y)-.125,.161,d-.191,z-k.g(u,y)+.032,'walnut');
  }
  return;
 }
 for(const a of both){
  for(const b of both)edge(k,x+a*(w/2-.102),y+b*(d/2-.11),k.g(x+a*(w/2-.102),y+b*(d/2-.11))-.065,z-.086,.103,'walnut');
  k.box(x,y+a*(d/2-.108),z-.245,w-.06,.089,.157,'cedar');
  if(k.detail===2)k.beam([x+a*(w/2-.105),y-d/2+.112,z-.46],[x+a*(w/2-.51),y-d/2+.112,z-.104],.085,.091,'oak');
 }
}
function kiln(k){
 k.circle(0,0,2.909);
 const rows=k.detail?
  [[-.32,2.65],[.28,2.65,'basalt'],[.44,2.55,ochre],[.53,2.51,'iron'],
   [2.53,2.48,'brick'],[2.67,2.56,'sandstone'],[2.84,2.5,'brick'],[3.25,2.24,'brick'],
   [3.91,1.6,'brick'],[4.3,1.14,'brick'],[4.47,1.23,ochre],[4.62,1.05,peacock],[7.95,.78,'brick'],
   [8.04,.87,ochre],[8.42,.89,'brick'],[8.56,.995,ochre],[8.68,.992,'basalt'],[8.68,.626,'brick'],[8.26,.6,ink],[8.26,0,ink]]:
  [[-.32,2.65],[.37,2.57,'basalt'],[.53,2.51,ochre],[2.53,2.48,'brick'],[2.74,2.51,'sandstone'],
   [3.91,1.6,'brick'],[4.36,1.18,'brick'],[4.62,1.05,peacock],
   [7.95,.78,'brick'],[8.15,.87,ochre],[8.53,.988,'brick'],[8.68,.992,'basalt'],[8.68,0,ink]];
 const n=lod(k,10,16,24);
 turned(k,0,0,0,rows,n);
 for(const [a,scale] of [[0,1],[2.19,.71],[-2.19,.71]]){
  const f=k.frame(0,0,0,a);
  const w=1.47*scale,h=.94*scale;
  f.box(0,-2.358,-.19,w+.61,.588,h+.43,'brick');
  f.box(0,-2.664,.13,w,.047,h+.19,ink);
  if(!k.detail)continue;
  const g=f.frame(0,-2.43,0);
  arch(g,w/2,.663*scale,h+.27,.291,.52,0,[ochre,'brick'],13,'iron');
  g.face(Array.from({length:13},(_,i)=>[-w/2*cos(PI*i/12),-.207,h+.27+.658*scale*sin(PI*i/12)]),ink);
  for(const s of both)g.box(s*(w/2+.141),0,-.19,.301,.528,h+.462,ochre);
  g.box(0,-.213,.066,w+.56,.351,.165,'basalt');
  if(k.detail===2){
   for(let i=-3;i<=3;i++)g.box(i*w*.138,-.316,.22,.037,.067,h+.448-.024*i*i,'iron');
   g.box(0,-.366,.583,w+.093,.056,.106,'iron');
   for(let i=0;i<6;i++)g.ellipsoid(w*(i-2.5)/6,-.277,.284+.078*mix(i),.105,.056,.078,i%3?wine:amber,6,3);
  }
 }
 if(k.detail!==2)return;
 for(const [h,r] of [[.73,2.528],[2.3,2.525],[3.271,2.247],[4.734,1.055],[6.38,.929],[7.736,.808]]){
  turned(k,0,0,h,[[0,r],[.09,r-.007,'iron'],[.099,r-.052,'brass']],n);
  for(let j=0;j<12;j++){
   const a=(j+.5)*TAU/12;
   k.ellipsoid(...polar(0,0,h+.041,r,a),.055,.055,.051,'brass',5,3);
  }
 }
 // Vitrified wedges are bedded between the shoulder hoop and the neck.
 for(let i=0;i<24;i++){
  const a=i*PI/12;
  k.face([polar(0,0,3.374,2.152,a+.017),polar(0,0,3.375,2.152,a+.245),
   polar(0,0,3.608,1.923,a+.13)],i%2?jade:ochre);
  k.face([polar(0,0,7.639,.833,a),polar(0,0,7.641,.833,a+.26),
   polar(0,0,7.196,.857,a+.131)],i%2?peacock:milk);
 }
 for(let j=0;j<16;j++){
  const a=j*PI/8;
  k.beam(polar(0,0,2.76,2.54,a),polar(0,0,3.92,1.63,a),.098,.111,'brick');
  k.beam(polar(0,0,3.92,1.63,a),polar(0,0,4.36,1.124,a),.092,.107,'brick');
 }
}
function ceramic(k){
 const house=at(k,-12.1,-4.12,-right+.047);
 wallhouse(house,8.32,6.29,4.43,2.935,glaze,['plaster','#e3ae79'],
  (f,h)=>{
   light(f,-2.65,0,h+.108,1.551,2.881,true);
   light(f,1.029,0,h+1.194,2.141,1.936,false,true);
  },(f,h,s)=>{
   light(f,-1.505,0,h+.968,1.132,1.997,false,true);
   light(f,1.505,0,h+1.09,1.112,1.881,false,s>0);
  });
 const stem=house.frame(0,-3.148,0);
 vine(stem,[[3.791,-.127,-.044],[3.772,-.137,1.121],[3.879,-.16,2.249],[3.742,-.16,3.477],[3.648,-.22,3.912],[2.827,-.225,3.886]],41);
 vine(house.frame(4.171,0,0,-right),[[-2.855,-.156,-.117],[-2.744,-.188,1.706],[-2.851,-.185,2.633],[-2.478,-.217,3.206],[-1.431,-.2,3.399]],23);
 const shop=house.frame(1.006,-3.148,0);
 awning(shop,5.13,2.51,3.595,2.65,9,[madder,'linen']);
 const ware=shop.frame(-.06,-1.84,0);
 trestle(ware,0,0,.864,4.091,.815);
 {
  for(let i=0;i<7;i++){
   const r=.213+.037*mix(i),h=.461+.388*mix(i+2);
   kilnJar(ware,(i-3)*.558,.06,.866,r,h,[0,1,2,3,6,5,4][i],[2,1,3,0,1,2,0][i],i%3===0);
  }
  for(let i=0;i<7;i++)hangingDish(shop,(i-3)*.609,-.082,3.888,.238,i,false);
  if(k.detail)for(const s of both)lantern(shop,s*2.181,-.174,3.317,.73);
 }
 setts(shop,-1.192,-2.34,8.96,4.26);
 const oven=at(k,-10.02,5.511,-1.809);
 kiln(oven);
 setts(oven,0,-3.091,5.712,2.82);
 // Short split billets are packed against a lean-to, away from the canvas.
 const shed=at(k,-15.82,4.869,-right-.045);
 shed.block(0,0,4.319,1.93);
 shed.face([[-2.35,-1.15,2.095],[2.35,-1.15,2.095],[2.35,1.15,2.94],[-2.35,1.15,2.94]],'shingle');
 for(const a of both){
  for(const b of both)peg(shed,a*2.036,b*.834,b>0?2.858:2.225,.112,'oak',false);
  shed.beam([a*2.035,-1.13,2.034],[a*2.035,1.124,2.891],.155,.171,'walnut');
 }
 if(k.detail===2){
  for(let j=0;j<6;j++)for(let i=0;i<12-j%2;i++){
   const x=(i-5.5+.5*(j%2))*.311,z=.127+.25*j,front=-.815-.14*mix(i+j*5);
   shed.rod([x,front,z],[x,.741,z],.148,'oak',7,.157);
   shed.rod([x,front-.011,z],[x,front+.013,z],.125,i%3?'cedar':'wood',7);
  }
 }else{
  // Keep the wavy cut ends and the shrinking top row when the separate
  // billets are sub-pixel. The hidden long faces remain a single stack.
  shed.box(0,.04,-.114,3.712,1.41,1.422,['oak','#62432d']);
  for(let j=0;j<6;j++){
   const n=12-j%2,z=.127+.25*j;
   for(let i=0;i<n;i++){
    const x=(i-5.5+.5*(j%2))*.311,y=-.815-.14*mix(i+j*5);
    const wood=['wood',i%3?'#ad7c51':'#956b46'];
    shed.face(Array.from({length:6},(_,a)=>[x+.147*cos(a*PI/3),y,z+.147*sin(a*PI/3)]),wood);
    if(j===5)shed.rod([x,y+.004,z],[x,.741,z],.145,'oak',5,.157);
    else shed.face([[x-.141,y,z+.04],[x+.141,y,z+.04],[x+.141,-.661,z+.121],[x-.141,-.661,z+.121]],'cedar');
   }
  }
 }
 // A stall opposite the oven faces the street. The stepped back supports
 // plates, with the bowls on a lower shelf and the potter's wheel outside.
 const stall=at(k,...potteryStall);
 awning(stall,6.3,2.583,3.527,2.69,11,[sea,'linen']);
 for(const s of both)peg(stall,s*3.011,0,3.548,.105);
 const counter=stall.frame(0,-.29,0);
 trestle(counter,0,0,1.007,5.467,.991);
 counter.box(0,.378,.94,5.16,.121,1.723,'walnut');
 {
  for(let i=0;i<6;i++){
   hangingDish(counter,(i-2.5)*.825,.294,2.131,.338,i+1,true);
   kilnJar(counter,(i-2.5)*.82,-.119,1.009,.268,[.518,.592,.461,.568,.569,.509][i],[4,2,1,0,6,3][i],[0,2,1,0,2,3][i],i===0||i===3);
  }
  counter.box(0,.168,1.674,5.238,.41,.12,'cedar');
  counter.box(0,.227,2.57,5.344,.315,.097,ochre);
  if(k.detail===2)for(const s of both)counter.box(s*2.557,.241,1.011,.126,.376,1.632,'oak');
 }
 const wheel=at(k,...potteryWheel);
 throwingWheel(wheel);
 setts(stall,0,-1.77,6.741,3.726);
 kilnYard(stall);
 for(const [x,y,r,m,kind] of [[-6.454,3.995,.477,4,0],[-6.843,3.126,.385,1,2],[7.491,2.641,.553,2,0],[8.962,3.368,.672,0,2]]){
  k.circle(x,y,r*1.159);kilnJar(k,x,y,k.g(x,y)-.031,r,r*2.171,m,kind,true);
 }
 flowerpot(k,-6.433,-8.802,.464,5);
 flowerpot(k,6.573,-5.974,.5,6);
}
east.push({
 id:'ceramic',name:'青釉の窯場',...potterySite,radius:22,
 view:[0,11.41,-2.245,.189],note:'鉄の輪で締めた煉瓦の窯。左手にろくろがあり、縞の天幕の下に青釉の器が並ぶ。',build:ceramic
});

// A low hipped roof with a second, flatter course at the eave.
function hip(k,w,d,z,h,m){
 const x=w/2,y=d/2,r=max(0,x-y),a=min(y*.32,.81);
 const ring=(u,v,t)=>[[-u,-v,t],[u,-v,t],[u,v,t],[-u,v,t]];
 const A=ring(x,y,z),B=ring(x-a,y-a,z+h*.145),C=ring(r,0,z+h);
 k.box(0,0,z-.21,w,d,.213,'walnut');
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  k.face([A[i],A[j],B[j],B[i]],m);
  k.face(i%2||!r?[B[i],B[j],C[i]]:[B[i],B[j],C[j],C[i]],m);
  if(k.detail){
   line(k,[A[i],B[i],C[i]],.077,'copper',5);
   if(k.detail===2){
    k.beam(A[i],A[j],.16,.108,'brass');
    const count=ceil((i%2?d:w)/.61),lerp=(p,q,t)=>p.map((n,j)=>n+(q[j]-n)*t);
    for(let j1=1;j1<count;j1++){
     const t=j1/count;
     k.beam(lerp(A[i],A[j],t),lerp(B[i],B[j],t),.053,.063,'verdigris');
     k.beam(lerp(B[i],B[j],t),lerp(C[i],C[j],t),.047,.068,'verdigris');
    }
   }
  }
 }
 if(r)k.beam(C[0],C[1],.215,.18,'copper');
}
function cupola(k,z,r,h,m=jade){
 const n=lod(k,10,16,24);
 const rows=k.detail?
  [[0,1],[.14,.972,m],[.37,.86,m],[.585,.665,m],[.754,.413,m],[.874,.172,m],[1,.055,m]]:
  [[0,1],[.38,.86,m],[.742,.465,m],[1,.055,m]];
 turned(k,0,0,z,rows.map(([u,v,c])=>[h*u,r*v,c]),n);
 if(k.detail){
  for(let i=0;i<n;i+=2){
   const a=i*TAU/n;
   const path=rows.map(([u,v])=>polar(0,0,z+h*u,r*v,a));
   if(k.detail===2)line(k,path,.044,'copper',5);
   else for(let j=1;j<path.length;j+=2)k.beam(path[j-1],path[min(j+1,path.length-1)],.052,.052,'copper');
  }
 }
 k.post(0,0,z+h-.145,.27,.273,'brass',8,.13);
 finial(k,0,0,z+h+.106,1.107);
}
function pillar(k,x,y,top){
 const ground=k.g(x,y),z=ground+.018;
 k.block(x,y,1.075,1.075);
 if(!k.detail){
  edge(k,x,y,ground-.166,top,.791,'limestone');return;
 }
 edge(k,x,y,ground-.135,z+.282,1.072,'basalt');
 edge(k,x,y,z+.281,z+.456,.984,'limestone');
 edge(k,x,y,top-.268,top+.053,1.093,shell);
 const rows=k.detail===1?
  [[z+.45,.487],[z+.75,.439,jade],[z+.91,.391,'limestone'],[top-.684,.337,milk],[top-.268,.55,ochre]]:
  [[z+.44,.495],[z+.537,.49,ochre],[z+.578,.455,'brass'],[z+.879,.446,peacock],
   [z+.94,.478,'gold'],[z+1.034,.397,ochre],[z+1.12,.368,shell],[top-1.055,.325,milk],
   [top-.992,.354,'brass'],[top-.815,.365,peacock],[top-.63,.448,ochre],
   [top-.572,.491,'brass'],[top-.389,.478,jade],[top-.268,.531,ochre]];
 turned(k,x,y,0,rows,k.detail===2?12:8,PI/12);
 if(k.detail===2){
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   k.ellipsoid(...polar(x,y,z+.721,.45,a),.061,.061,.074,'gold',6,2);
   k.beam(polar(x,y,top-.82,.355,a),polar(x,y,top-.362,.495,a),.085,.078,'brass');
  }
  for(const h of [1.95,3.11])k.post(x,y,z+h,.023,h<2?.369:.358,'sandstone',12);
  k.box(x,y,top-.212,1.111,1.111,.062,peacock);
 }
}
function basin(k){
 k.course?.('arcade');
 fountainSpouts(k,'arcade');
 k.circle(0,0,2.31);
 if(!k.detail){
  // Keep the landing basin open while a jet can still be seen. Match
  // the medium tier's inner polygon so spray never meets a stone cap.
  turned(k,0,0,0,[[-.22,2.225],[.866,2.226,'limestone'],[.9,1.938,milk],
   [.638,1.873,jade],[.638,0,'water']],12);
  k.post(0,0,.605,3.052,.36,ochre,8,.17);
  k.post(0,0,1.923,.464,.52,jade,8,1.127);
  return;
 }
 const n=k.detail===2?24:12;
 turned(k,0,0,0,[[-.18,2.308],[.166,2.308,'basalt'],[.248,2.181,ochre],[.673,2.09,peacock],
  [.735,2.159,'brass'],[.865,2.226,shell],[.9,1.938,milk],[.638,1.873,jade],[.638,0,'water']],n);
 turned(k,0,0,0,[[.53,.81],[.814,.71,ochre],[.994,.462,milk],[1.215,.334,jade],[1.824,.28,'limestone'],
  [1.877,.41,'gold'],[2.14,.976,peacock],[2.36,1.126,ochre],[2.437,1.114,'brass'],[2.452,.981,milk],[2.332,.937,jade],
  [2.332,.217,'water'],[2.605,.267,ochre],[3.219,.166,'limestone'],[3.375,.397,jade],[3.468,.362,'gold'],[3.731,.065,jade]],n);
 finial(k,0,0,3.651,.64);
 if(k.detail===2){
  for(let i=0;i<24;i++){
   const a=i*TAU/24,b=k.frame(0,0,0,a);
   star(b,0,-2.137,.462,.163,i%2?6:8,i%2?'brass':milk,null);
  }
 }
}
function bench(k,w){
 k.block(0,0,w+.08,.765);
 k.box(0,0,.476,w,.66,.113,'cedar');
 k.box(0,.281,.683,w,.126,.305,'oak');
 if(k.detail===2){
  k.box(0,.277,1.028,w+.046,.154,.078,'walnut');
  k.box(0,.207,.732,w,.03,.051,jade);
 }
 for(const t of both){
  edge(k,t*(w/2-.245),0,k.g(t*(w/2-.245),0)-.078,.494,.411,'sandstone');
  k.box(t*(w/2-.156),.274,.451,.115,.117,.634,'iron');
  if(k.detail===2)for(const a of both)k.box(t*(w/2-.146),a*.225,.541,.068,.065,.274,'iron');
  if(k.detail===2)k.box(t*(w/2-.14),0,.784,.12,.689,.071,'oak');
 }
}
function arcade(k){
 // The fork approaches from -u. Keep its westward arm and the existing
 // direction board in the foreground. The centre bay frames a water bowl.
 const f=at(k,8.587,.02,right);
 const bays=[-12.772,-7.88,-3.011,3.011,7.88,12.772],width=5.89,z=5.244,deck=8.49;
 for(const s of both){
  for(const x of bays)pillar(f,x,s*width/2,z);
  for(let i=0;i<5;i++){
   const w=bays[i+1]-bays[i],a=f.frame((bays[i+1]+bays[i])/2,s*width/2,0);
   arch(a,w/2-.533,i===2?2.619:2.205,z,.533,.832,deck,[shell,jade,shell,ochre,shell],19);
   if(k.detail===2){
    for(const t of both){
     const j=a.frame(0,t*.417,0,t<0?0:PI);
     for(const sign of both)star(j,sign*(w*.5-.554),-.038,7.556,.283,8,'gold',jade);
    }
   }
  }
  arch(f.frame(s*bays[5],0,0,right),width/2-.536,2.551,z,.536,.832,deck,[ochre,shell,jade,shell],19);
 }
 // Continue the exterior square of each return up to the cornice.
 for(const x of both)for(const y of both)f.box(x*(bays[5]+.21),y*(width/2+.21),z+.018,.432,.432,deck-z,'limestone');
 f.box(0,0,deck-.038,26.567,6.955,.335,jade);
 if(f.detail){
  for(const [a,m] of [[-.085,ochre],[.239,shell]])f.box(0,0,deck+a,26.718,7.111,.104,m);
  for(const s of both){
   for(const x of bays){
    const j=f.frame(x,s*(width/2+.441),0,s<0?0:PI);
    j.box(0,0,8.061,.46,.25,.447,'limestone');
    if(f.detail===2)star(j,0,-.141,8.256,.181,8,'gold',peacock);
   }
  }
  if(f.detail===2){
   for(const s of both){
    for(let j=0;j<41;j++)f.box((j-20)*.64,s*3.55,deck+.314,.207,.337,.156,ochre);
    for(let j=0;j<9;j++)f.box(s*13.318,(j-4)*.68,deck+.315,.317,.195,.142,ochre);
   }
   for(let j=-10;j<=10;j++){
    f.box(j*1.204,0,deck-.207,.136,5.554,.186,'walnut');
    f.box(j*1.204,0,deck-.249,.054,5.553,.054,'brass');
   }
   for(const s of both)f.box(0,s*1.666,deck-.232,25.762,.117,.134,'walnut');
   for(const x of [-10.836,-6.02,0,6.02,10.836]){
    f.post(x,0,7.328,.991,.029,'iron',5);
    f.post(x,0,8.119,.183,.165,'brass',8,.216);
    lantern(f,x,0,7.375,x===0?1.422:.941);
   }
  }
 }
 hip(f,27.396,7.738,8.985,1.745,glaze);
 for(const s of both){
  const j=f.frame(s*10.76,0,0);
  j.post(0,0,9.71,1.542,1.133,ochre,8);
  j.post(0,0,11.183,1.977,1.456,jade,8,.128);
  if(j.detail){
   j.post(0,0,10.786,.44,1.172,peacock,8);
   j.post(0,0,11.152,.123,1.344,'brass',8);
   finial(j,0,0,13.081,.805);
  }
 }
 f.post(0,0,9.373,2.262,3.517,'limestone',12);
 if(f.detail){
  f.post(0,0,10.759,.746,3.544,peacock,12);
  f.post(0,0,11.358,.176,3.737,ochre,12);
  if(f.detail===2)for(let i=0;i<12;i++){
   const a=f.frame(0,0,0,(i+.5)*PI/6);
   star(a,0,-3.459,11.062,.254,8,'gold',null);
   a.box(0,-3.413,10.027,1.873,.121,.114,ochre);
   for(const s of both)a.box(s*.822,-3.431,9.692,.134,.164,.991,shell);
   for(let j=-2;j<=2;j++){
    const x=j*.291;
    a.face([[x-.121,-3.421,10.389],[x,-3.421,10.186],[x+.121,-3.421,10.389],[x,-3.421,10.592]],j%2?jade:ochre);
   }
  }
 }
 cupola(f,11.501,3.691,3.814,jade);
 basin(at(k,16.738,-.175));
 for(const s of both){
  bench(at(k,14.492,7.544*s,right-.165*s),3.37);
  flowerpot(k,14.923,s*10.128,.57,s+3);
  flowerpot(k,5.689,s*10.511,.607,s+6);
  setts(k,8.595,s*6.352,12.604,6.505,right);
 }
 setts(k,14.611,0,6.23,7.947);
}
east.push({
 id:'arcade',name:'瑠璃の回廊',x:661,y:821,yaw:.26922,radius:23,
 view:[-12.72,.947,1.586,.229],note:'三叉路から藍色のアーチをくぐり、丸屋根の向こうの泉でひと休み。',build:arcade
});

// Each width of cloth has its own cut, hem, pleats and woven border.
// Neither face is a decal. Both sides meet on the same fold lines.
function hanging(k,x,y,z,w,h,cloth,border,seed,breeze=.22){
 const nx=lod(k,2,5,16),ny=lod(k,1,3,16);
 function p(u,v){
  const curl=sin(6*PI*u+seed+v*1.232),wave=sin(v*2.21+seed+u*3.611);
  return [x+w*(u-.5)+v*v*breeze*.4,
   y-.058*curl*(.2+.8*v)-breeze*v*(1.314+.65*wave),
   z-h*v-.061*v*wave-.032*sin(u*PI)*(1-v)];
 }
 // Select the diagonal of each folded cell along the woven motif.
 // This gives the lozenges a continuous, sharp edge on both faces.
 const pattern=seed%3;
 const accents=border===milk||border==='linen'?saffron:milk;
 function thread(a,b,cx,cy){
  const d=abs(a-cx)+abs(b-cy),edge=min(a,16-a),end=min(b,16-b);
  if(edge<1||end<1)return border;
  if(end<2&&floor(a)%2)return accents;
  if(pattern===1){
   if(d<1||d>=3&&d<4)return border;
   if(d<2)return accents;
  }else if(pattern===2){
   if(d<2||d>=4&&d<5)return border;
   if(d<3||d>=6&&d<7)return accents;
  }else{
   if(d<1||d>=2&&d<3)return border;
   if(d<2)return accents;
  }
  return cloth;
 }
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const a=p(i/nx,j/ny),b=p((i+1)/nx,j/ny),c=p((i+1)/nx,(j+1)/ny),d=p(i/nx,(j+1)/ny);
  if(k.detail!==2){strip(k,a,b,c,d,cloth);continue}
  const cx=pattern===2?8:i<8?4:12,cy=pattern===0?(j<8?5:11):8;
  if((i<cx)===(j<cy)){
   k.face([a,b,d],thread(i+1/3,j+1/3,cx,cy));
   k.face([d,b,c],thread(i+2/3,j+2/3,cx,cy));
  }else{
   k.face([a,b,c],thread(i+2/3,j+1/3,cx,cy));
   k.face([a,c,d],thread(i+1/3,j+2/3,cx,cy));
  }
 }
 if(k.detail===2)for(const t of both){
  for(let i=0;i<16;i++){
   const band=(u,v)=>{const q=p(u,t===1?1-v:v);q[1]-=.011;return q};
   strip(k,band(i/16,.039),band((i+1)/16,.039),band((i+1)/16,.05),band(i/16,.05),cloth);
  }
 }
 if(k.detail===2)for(let i=0;i<13;i++){
  const [a,b,c]=p((i+.5)/13,1);
  k.rod([a,b,c],[a+.045,b-.023,c-.082-.053*mix(i+seed)],.014,i%3?border:milk,4,.007);
 }
}
function drying(k,wide,count,seed){
 const top=3.661,hues=[indigo,madder,sea,saffron,['linen','#844663'],['linen','#9dbbbe']];
 k.block(0,-.193,wide+.397,.943);
 for(const s of both){
  const x=s*wide/2;
  peg(k,x,0,top+.248,.129,'oak',false);
  if(k.detail){
   k.beam([x,0,top-.81],[x-s*.821,0,top-.108],.143,.143,'cedar');
   k.post(x,0,top+.191,.213,.191,ochre,8,.063);
   if(k.detail===2)for(let j=0;j<3;j++)k.post(x,0,top-.113+j*.077,.055,.183,'rope',8);
  }
 }
 k.rod([-wide/2-.293,0,top],[wide/2+.293,0,top],.095,'oak',8);
 const step=(wide-.747)/count;
 for(let i=0;i<count;i++){
  const x=(i-(count-1)/2)*step,a=hues[(i+seed)%6];
  hanging(k,x,-.081,top,step*.908,2.02+.696*mix(i+seed),a,i%2?'linen':saffron,i+seed,.238);
  if(k.detail)for(const s of both)k.box(x+s*.322*step,-.081,top-.118,.069,.143,.228,'wood');
 }
}
// Liquor, the line it leaves on the oak, what floats on it and how
// lately it was worked. The indigo vat is left to rest under its flower.
const vats=new Map([
 [indigo,[['vat','#1d2c47'],['oak','#343d52'],1,0]],
 [sea,[['vat','#1f4a4b'],['oak','#33504c'],2,1]],
 [madder,[['vat','#5b2226'],['oak','#6a3a30'],2,1]]
]);
function bath(k,hue,turn){
 const n=lod(k,8,12,20),r=.904;
 const [liquor,wet,froth,agit]=vats.get(hue);
 k.circle(0,0,1.031);
 // Inner face of the staves. The liquor stands 0.209 m below the lip
 // at every distance, so the far vat is never a lidded post.
 const lip=(z,j)=>polar(0,0,z,.786+(z-.851)*.14354,j*TAU/n);
 const level=Array.from({length:n},(_,j)=>lip(.851,j));
 bathSurface(k,[0,0,.851],level,liquor,{board:.209,agit,froth});
 if(!k.detail){
  turned(k,0,0,0,[[-.081,.76],[1.06,r,'oak'],[1.06,.816,'oak'],[.851,.786,'oak']],n);
  return;
 }
 turned(k,0,0,0,[[-.085,.741],[1.06,r,'cedar'],[1.06,.816,'wood']],n);
 // Each dipping leaves its colour on the oak a hand above the liquor.
 const tide=j=>k.detail===2?.921+.019*sin(j*2.4+turn*5)+.011*sin(j*5.1):.925;
 for(let j=0;j<n;j++){
  const l=(j+1)%n;
  k.face([lip(.851,j),lip(.851,l),lip(tide(l),l),lip(tide(j),j)],wet);
  k.face([lip(tide(j),j),lip(tide(l),l),lip(1.06,l),lip(1.06,j)],'oak');
 }
 for(const z of [.115,.817,.946]){
  // Shrink-fitted hoops sit on the outer facets. A capped cylinder
  // here would cover the dye when the camera comes close to the vat.
  const q=.741+(z+.085)*(.904-.741)/1.145;
  turned(k,0,0,z,[[0,q-.003],[0,q+.012,'iron'],
   [.005,q+.017,'iron'],[.056,q+.024,'iron'],
   [.061,q+.020,'iron'],[.061,q+.005,'iron']],n);
 }
 const f=k.frame(0,0,0,turn);
 // The pole stands on the floor of the vat and leans on this facet of
 // the lip. Its dipped end keeps the colour.
 const az=1.215,facet=TAU/n,off=(((az-turn)%facet)+facet)%facet-facet/2;
 const brim=.816*cos(facet/2)/cos(off);
 let slant=1.18;
 for(let i=0;i<5;i++)slant=Math.atan2(1.01+.042*cos(slant),brim-.042*sin(slant)-.35);
 const along=d=>{
  const u=brim-.042*sin(slant)+d*cos(slant);
  return [u*cos(az),u*sin(az),1.06+.042*cos(slant)+d*sin(slant)];
 };
 f.rod([.35*cos(az),.35*sin(az),.05],along(-.09),.051,wet,7,.043);
 f.rod(along(-.09),along(.62),.043,'wood',7,.037);
 if(k.detail!==2)return;
 for(let i=0;i<n;i++){
  const a=i*TAU/n;
  k.beam(polar(0,0,-.025,.755,a),polar(0,0,1.06,.904,a),.018,.016,'walnut');
 }
 // Cloth turns over the lip and falls back down the outside of the vat.
 const q=[[-.56,.829],[-.778,1.059],[-.861,1.084],[-.924,1.063],[-.961,.87],[-.901,.31]];
 const p=(i,j)=>[(j-4)*.089,q[i][0]-.025*sin(j*1.73+i*.2),q[i][1]+.032*sin(j*2.04)*i/5];
 for(let i=0;i<5;i++)for(let j=0;j<8;j++)strip(f,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),j%6===1?milk:hue);
}
function loom(k){
 k.block(0,.051,3.265,1.524);
 const height=2.763;
 for(const s of both){
  const x=s*1.389;
  peg(k,x,0,height,.11,'oak',false);
  k.box(x,0,-.126,.245,1.456,.304,'walnut');
  k.beam([x,.624,.12],[x,.034,1.275],.125,.137,'cedar');
  k.beam([x,-.584,.131],[x,-.034,.652],.113,.125,'cedar');
 }
 k.box(0,0,height-.279,3.293,.22,.201,'oak');
 k.box(0,.045,.252,2.869,.149,.166,'walnut');
 k.rod([-1.525,-.1,1.43],[1.525,-.1,1.43],.088,'cedar',8);
 k.rod([-1.638,0,2.378],[1.638,0,2.378],.118,'cedar',10);
 hanging(k,0,-.12,2.378,2.392,.919,indigo,saffron,2,.033);
 if(!k.detail)return;
 const count=k.detail===2?48:16;
 for(let j=0;j<count;j++){
  const x=(j-(count-1)/2)*2.275/count;
  const group=floor(j*12/count),u=(group-5.5)*.194;
  k.rod([x,-.081,1.481],[u,.131,.615],.011,j%4?'linen':madder,4);
 }
 for(let i=0;i<12;i++){
  const x=(i-5.5)*.194;
  k.post(x,.129,.419,.211,.075,i%4?'clay':'brick',6,.037);
 }
 for(const s of both){
  k.rod([s*1.521,0,2.379],[s*1.646,0,2.379],.189,'brass',8,.137);
  if(k.detail===2){
   k.rod([s*1.228,-.165,1.486],[s*.962,-.59,1.071],.029,'rope',5);
   k.box(s*1.006,-.551,.923,.068,.116,.384,'walnut');
  }
 }
 if(k.detail===2){
  k.box(0,-.549,.91,2.127,.129,.102,'oak');
  k.box(0,-.549,1.167,2.125,.109,.077,'oak');
  for(let i=-17;i<=17;i++)k.box(i*.054,-.543,.978,.018,.038,.207,'wood');
  k.ellipsoid(.224,-.58,1.259,.341,.065,.046,'cedar',10,4,-.033);
  k.rod([.094,-.58,1.302],[.345,-.58,1.302],.037,'linen',7);
 }
}
function dyer(k){
 const house=at(k,-12.781,.864,-1.423);
 wallhouse(house,9.394,6.804,7.496,3.068,'roof',['plaster','#e3c7a0'],
  (f,h)=>{
   light(f,0,0,h+.073,1.679,2.701,true);
   for(const s of both){
    light(f,s*2.873,0,h+1.037,1.462,1.919,false,true);
    light(f,s*3.157,0,4.377,1.247,1.926,false,true);
   }
   light(f,0,0,3.576,1.699,2.823,true);
  },(f,h,s)=>{
   for(const t of both){
    light(f,t*1.557,0,h+1.119,1.236,1.893,false,s===t);
    light(f,t*1.557,0,4.348,1.189,2.026,false,true);
   }
  });
 house.box(0,0,3.184,9.692,6.991,.278,'walnut');
 if(house.detail){
  for(const s of both)light(house.frame(0,3.408,0,PI),2.637*s,0,4.341,1.478,2.072,false,true);
  light(house.frame(0,3.408,0,PI),0,0,4.311,1.316,2.173);
  for(const s of both)for(const t of both){
   const a=house.frame(s*4.751,0,0,-s*right);
   a.beam([t*2.888,0,3.381],[t*1.179,0,4.294],.135,.146,'oak');
   a.box(t*2.844,0,3.365,.127,.112,3.925,'oak');
  }
 }
 const gallery=house.frame(0,-4.312,0);
 gallery.box(0,0,3.249,9.671,2.057,.243,'cedar');
 gallery.box(0,-.915,4.486,9.673,.155,.128,'walnut');
 for(const x of [-4.581,-1.527,1.527,4.581]){
  peg(gallery,x,-.802,3.302,.138);
  gallery.box(x,-.915,3.433,.165,.165,1.255,'oak');
  if(k.detail){
   gallery.beam([x,-.8,2.568],[x,.033,3.239],.142,.15,'oak');
   for(const t of both)if(abs(x+t*.66)<4.79)gallery.beam([x,-.812,2.594],[x+t*.672,-.812,3.263],.126,.128,'oak');
  }
 }
 for(const s of both)gallery.box(s*4.586,0,4.467,.145,1.941,.156,'walnut');
 const silk=[madder,sea,indigo,saffron,madder,sea];
 for(let i=0;i<6;i++){
  hanging(gallery,(i-2.5)*1.471,-1.028,4.579,1.197,1.492+mix(i+39)*.389,silk[i],i%2?milk:saffron,i+7,.16);
 }
 if(k.detail){
  for(const s of both)lantern(gallery,s*2.821,-.691,3.249,.657);
  if(k.detail===2){
   for(let j=-15;j<=15;j++)gallery.box(j*.293,-.914,3.481,.056,.055,1.026,'oak');
   for(const s of both)for(let i=-3;i<=3;i++)gallery.box(s*4.582,i*.255,3.47,.056,.056,1.064,'oak');
  }
 }
 vine(gallery,[[-4.628,-.868,-.193],[-4.717,-.931,.86],[-4.514,-.983,1.588],[-4.717,-.967,2.457],[-4.166,-.939,3.003],[-3.257,-1.047,3.315],[-2.912,-1.037,3.212]],8);
 vine(gallery,[[4.552,-.908,-.142],[4.392,-.941,.727],[4.481,-.958,1.471],[4.699,-.879,2.244],[4.618,-.929,3.17],[4.161,-1.119,3.334]],72);
 setts(house,0,-5.019,10.007,3.682);
 const frame=at(k,-7.847,-7.47,-1.043);
 loom(frame);
 setts(frame,0,0,4.597,3.422);
 const thread=at(k,-11.717,-8.847,-1.459);
 trestle(thread,0,0,.815,2.853,.925);
 if(k.detail){
  for(let i=0;i<6;i++){
   const x=(i-2.5)*.412,h=.361+.217*mix(i);
   thread.post(x,0,.815,h+.147,.041,'wood',6);
   thread.post(x,0,.819,h,.152,silk[i],10);
   if(k.detail===2)for(let j=0;j<5;j++)thread.post(x,0,.884+j*h*.171,.033,.163,silk[i],10,.15);
  }
 }
 drying(at(k,8.278,-7.293,1.801),8.644,5,2);
 for(const [x,y,hue,a] of [[-6.999,7.787,indigo,.121],[-8.451,9.695,sea,-.291],[-10.844,8.128,madder,.949]]){
  bath(at(k,x,y,-1.312),hue,a);
 }
 setts(k,-8.714,8.781,6.583,5.593);
 flowerpot(k,-6.465,-3.358,.434,1);
 flowerpot(k,7.241,-2.365,.485,2);
}
east.push({
 id:'dyer',name:'彩糸の染め庭',x:763,y:1280,yaw:-.78079,radius:23,
 view:[.671,-12.353,-.742,.213],note:'織り機の藍の菱形を、二階に干した布の中にも探してみよう。',build:dyer
});

// Clinker-built skiff. The keel, lapped strakes and gunwale follow the
// same rising sheer, with the thwarts let into the inner ribs.
function skiff(k,length=6.96,beam=2.071,yard=false){
 const n=lod(k,6,10,yard?20:16);
 const station=(u,j,s)=>{
  const t=2*u/n-1, q=abs(t), breadth=.04+.96*(1-q**2.23);
  const x=(t*length/2)*(.928+.018*j);
  const y=s*beam/2*breadth*[.23,.657,.89,1,1.028][j];
  const z=[0,.211,.474,.761,.87][j]+(.373+.139*(t+1))*q**2.44;
  return [x,y,z];
 };
 for(const s of both){
  for(let i=0;i<n;i++){
   const p=j=>station(i,j,s),q=j=>station(i+1,j,s);
   for(let j=0;j<4;j++){
    strip(k,p(j),q(j),q(j+1),p(j+1),(yard?['walnut',yardBark,yardPaint,yardIvory]:['walnut','cedar',peacock,milk])[j]);
    if(k.detail===2&&j!==0)k.beam(p(j),q(j),.058,.056,j===3?'brass':'oak');
   }
   if(k.detail){
    k.beam(p(4),q(4),.148,.112,'oak');
    if(k.detail===2&&i%2===0&&(!yard||i>0))for(let j=0;j<4;j++){
     const rib=l=>{const [x,y,z]=p(l);return yard?[x*.984,y-s*min(.091,abs(y)*.216),z+.068-.019*l]:[x,y*.919,z+.063]};
     k.beam(rib(j),rib(j+1),.066,.097,'wood');
    }
   }
   if(s===1)strip(k,p(0),q(0),station(i+1,0,-1),station(i,0,-1),'oak');
  }
  const j=s===1?n:0;
  for(let i=0;i<4;i++)strip(k,station(j,i,-1),station(j,i,1),station(j,i+1,1),station(j,i+1,-1),'walnut');
  const stem=i=>[station(j,i,s)[0],0,station(j,i,s)[2]];
  const a=stem(4);k.beam(stem(0),[a[0]+s*.087,0,a[2]+.211],.184,.176,'oak');
  if(k.detail)k.post(a[0]+s*.08,0,a[2]+.174,.098,.124,'brass',8);
 }
 if(!yard)fitSole(k,station,n);
 if(k.detail)for(const t of [.231,.476,.731]){
  const [x,y,z]=station(t*n,3,1);
  k.box(x,0,z-.147,.364,y*(yard?1.585:1.735),.087,'cedar');
  if(k.detail===2)for(const s of both){
   if(yard)k.beam([x,s*y*.722,z-.169],[x,s*y*.877,z-.126],.111,.084,yardBark);
   k.post(x,y*s*(yard?.709:.874),z-.067,.022,.033,'brass',6);
  }
 }
 if(k.detail===2){
  for(const s of both){
   const x=(yard?-.243:-.512)+s*.357;
   k.rod([x-1.388,s*.248,.791],[x+1.419,s*.328,.866],.047,'wood',7,.042);
   k.ellipsoid(x-1.677,s*.238,.787,.452,.126,.035,'cedar',9,4,-s*.02);
  }
 }
 if(yard&&k.detail)fitOut(k,station,n);
}
// The repair skiff is distinct from the waterworks boat. Its lapped board
// ends have rivets, two paint lines and brass-lined crutches on the rails.
function fitOut(k,station,n){
 for(const s of both){
  for(const i of [.386,.687]){
   const [x,y,z]=station(i*n,4,s);
   k.box(x,y-s*.018,z+.009,.281,.175,.092,'walnut');
   k.post(x,y,z+.073,.056,.079,'brass',7);
   if(k.detail===2){
    for(const t of both){
     k.rod([x+t*.059,y,z+.095],[x+t*.105,y,z+.239],.026,'brass',6,.021);
     k.post(x+t*.106,y,z+.228,.043,.028,'iron',6);
    }
    for(const t of both)k.post(x+t*.111,y-s*.039,z+.089,.023,.016,'iron',5);
   }
  }
  if(k.detail!==2)continue;
  const at=(i,j,t,extra=0)=>{
   const a=station(i,j,s),b=station(i,j+1,s);
   return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])+s*extra,a[2]+t*(b[2]-a[2])];
  };
  for(let i=0;i<n;i++){
   for(const [v,m] of [[.131,yardIvory],[.24,yardWash]]){
    strip(k,at(i,2,v,.011),at(i+1,2,v,.011),at(i+1,2,v+.054,.011),at(i,2,v+.054,.011),m);
   }
   // A bent copper rove on each exposed plank lap.
   for(const j of [1,2]){
    const a=at(i,j,j===1?.237:.838,.004),b=at(i,j,j===1?.237:.838,.025);
    if(i>1&&i<n-1)k.rod(a,b,.024,j===1?'iron':'brass',5,.018);
   }
  }
  // A painted mark follows the actual slope of a single strake, so the
  // disc and waves cannot drift away from the rising side of the boat.
  const index=n-4;
  const project=([u,,v])=>{
   const a=at(index,2,.57+v*3.23,.019),b=at(index+1,2,.57+v*3.23,.019);
   const q=.498+u*2.612*s;
   return [a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1]),a[2]+q*(b[2]-a[2])];
  };
  const badge={detail:1,face(p,m){
   const q=p.map(project);
   for(let i=2;i<q.length;i++)k.face([q[0],q[i-1],q[i]],m);
  }};
  sunset(badge,0,0,0,.126,['linen','#ed9154'],yardIvory);
  // Worn metal bindings at the two stems.
  const tip=station(s>0?n:0,4,s);
  k.post(tip[0]+s*.076,0,tip[2]+.237,.087,.099,yardWash,8,.079);
  k.post(tip[0]+s*.076,0,tip[2]+.308,.029,.081,'brass',8);
  for(const t of both)k.rod([tip[0]+s*.042,0,tip[2]+.114],[tip[0]+s*.042,t*.117,tip[2]+.114],.044,'brass',7);
  const x=-.243+s*.357;
  for(const t of [.617,.653,.742,.936]){
   const p=q=>[x-1.388+2.807*q,s*(.248+.08*q),.791+.075*q];
   k.rod(p(t),p(t+.026),.053,t===.742?yardPaint:yardHemp,7);
  }
 }
 if(k.detail===2)for(let i=-1;i<=1;i++)k.box(0,.119*i,.117,3.25,.11,.046,i===0?yardElm:'oak');
}

// The copper fish under the gable and the catch drying on the slatted
// counter share a profile. The latter rest on their flank on the boards.
function fish(k,s,m,sign=false,tilt=0){
 yardFish(k,s,m,sign,tilt);
}
// Four facets between knots. The line ends are buried at the crossings,
// where a closed cap would add two coincident faces at every junction.
function knotLine(k,a,b,r,m=yardHemp){
 const x=b[0]-a[0],z=b[2]-a[2],q=r/hypot(x,z);
 const section=(p,i)=>[p[0]+q*z*cos(i*right),p[1]+r*sin(i*right),p[2]-q*x*cos(i*right)];
 for(let i=0;i<4;i++)k.face([section(a,i),section(a,i+1),section(b,i+1),section(b,i)],m);
}
function cork(k,point,t,i){
 const [x,y,z]=point(t,0);
 const a=point(t-.01,0),b=point(t+.01,0);
 const theta=Math.atan2(b[2]-a[2],b[0]-a[0]),u=cos(theta),v=sin(theta);
 const scale=.981+.154*mix(i+133),c=i%3?yardElm:yardWash;
 let last;
 for(const [d,r,m] of [[-.148,.032],[-.137,.06,yardTar],[-.089,.101,yardIvory],
  [-.032,.123,c],[.031,.123,i%3?yardHemp:yardIvory],[.089,.101,c],[.137,.06,yardIvory],[.148,.032,yardTar]]){
  const ring=Array.from({length:8},(_,j)=>{
   const w=r*scale*cos(j*PI/4);
   return [x+u*d-v*w,y+scale*r*sin(j*PI/4),z+v*d+u*w];
  });
  if(last)for(let j=0;j<8;j++){
   const n=(j+1)%8;
   k.face([last[j],last[n],ring[n],ring[j]],m);
  }
  last=ring;
 }
}

function netRack(k,span){
 const h=3.791;
 k.block(0,0,span+.545,1.109);
 for(const s of both){
  const x=s*span*.5;
  peg(k,x,0,h+.41,.143,'oak',false);
  k.rod([x-s*.38,.441,.055],[x,0,1.574],.084,'wood',6);
  if(k.detail){
   k.rod([x,-.244,h],[x,.323,h],.099,'wood',6);
   k.post(x,0,h+.392,.206,.214,'copper',8,.059);
   if(k.detail===2){
    for(let i=0;i<4;i++)k.post(x,0,h-.236+i*.072,.041,.202,'rope',8);
    for(let i=0;i<3;i++)k.post(x,0,1.276+i*.056,.043,.204,yardHemp,8);
    k.rod([x,-.229,h],[x,-.296,h],.112,yardPaint,7,.102);
    k.rod([x,-.293,h],[x,-.319,h],.051,'brass',7);
    for(const t of both){
     k.rod([x-.156*t,-.156,h-.248],[x+.156*t,-.159,h-.029],.026,yardHemp,5);
     k.box(x,0,h+.2+t*.046,.328,.329,.091,t===1?yardPaint:'walnut');
    }
   }
  }
 }
 // The top line and foot rope carry different loads. Cork floats follow
 // one, paired weights the other. The dry mesh bellies between them.
 const p=(u,v)=>[(u-.5)*span,-.038-.183*sin(v*PI)-.069*sin(u*PI*3)*v,
  h-2.448*v-(.654+.244*v)*sin(u*PI)+v*.086*sin(5*PI*u)];
 const n=lod(k,6,12,24),rows=lod(k,2,4,10);
 for(const t of [0,1])line(k,Array.from({length:n+1},(_,i)=>p(i/n,t)),t?.024:.034,t?'walnut':'rope',5);
 for(let i=0;i<(k.detail?12:6);i++){
  const a=(i+.5)/(k.detail?12:6);
  if(k.detail===2)cork(k,p,a,i);
  else k.ellipsoid(...p(a,0),.139,.098,.119,i%3?ochre:madder,5,2);
  if(k.detail===2){
   const [x,y,z]=p(a,1);
   k.rod([x,y,z],[x,y,z-.083],.022,'rope',4);
   k.ellipsoid(x,y,z-.104,.062,.057,.091,'basalt',6,3);
  }
 }
 for(let j=0;j<rows;j++){
  for(let i=0;i<n;i++){
   const from=(i+(j%2?.5:0))/n,to=(i+(j%2?0:.5))/n;
   const mid=p(from,j/rows);
   knotLine(k,mid,p(to,(j+1)/rows),.013);
   const other=to+(j%2?1:-1)/n;
   if(other>=0&&other<=1)knotLine(k,mid,p(other,(j+1)/rows),.012);
  }
  if(j%2===0)knotLine(k,p(1,j/rows),p(1-.5/n,(j+1)/rows),.012);
 }
}
function creel(k,r,h,fruit=false){
 k.circle(0,0,r+.031);
 if(!k.detail){k.post(0,0,-.04,h,r*.77,'wood',4,r);return}
 const n=k.detail===2?16:8;
 turned(k,0,0,0,[[-.086,r*.705],[.821*h,r,'wood'],[.929*h,r*.968,'rope'],[h,r*.925,'cedar'],
  [h,r*.82,'rope'],[.63*h,r*.714,'walnut'],[.63*h,0,'oak']],n);
 if(k.detail===2){
  for(let i=0;i<n;i++){
   const a=i*TAU/n;
   k.rod(polar(0,0,.02,r*.748,a),polar(0,0,h*.903,r*.991,a),.022,i%3?'rope':'cedar',4);
  }
  for(let j=1;j<=5;j++){
   const q=r*(.759+j*.051);
   turned(k,0,0,j*h*.165,[[0,q],[.033,q+.008,'rope']],n);
  }
  if(fruit){
   k.ellipsoid(0,0,h*.853,r*.894,r*.876,.246,myrtle,9,4);
   for(let i=0;i<34;i++){
    const a=i*2.403,b=r*Math.sqrt((i+1)/35)*.798;
    k.ellipsoid(...polar(0,0,h+.12-b*b*.64,b,a),.058,.052,.06,i%3?myrtle:sage,5,3);
   }
  }else{
   for(const s of both){
    const arc=Array.from({length:7},(_,i)=>[s*(r*.895+.055*sin(i*PI/6)),.167*cos(i*PI/6),h*.831+.227*sin(i*PI/6)]);
    line(k,arc,.022,'rope',4);
   }
  }
 }
}
function windlass(k){
 k.block(.116,0,2.393,1.193);
 for(const s of both){
  const x=s*.832;
  k.box(x,0,-.168,.247,1.073,.361,'basalt');
  k.box(x,0,.16,.223,.274,1.183,'walnut');
  if(k.detail){
   for(const t of both)k.beam([x,t*.438,.173],[x,0,.831],.126,.139,'cedar');
   k.rod([x-.103*s,0,1.042],[x-.171*s,0,1.042],.501,'oak',12);
   k.rod([x+.18*s,0,1.042],[x+.074*s,0,1.042],.149,'brass',8);
  }
 }
 k.rod([-.713,0,1.042],[.713,0,1.042],.343,k.detail===2?yardHemp:'rope',k.detail?16:7);
 if(!k.detail)return;
 k.rod([-1.04,0,1.042],[1.154,0,1.042],.068,'iron',8);
 k.beam([1.085,0,1.042],[1.085,-.211,1.391],.074,.082,'iron');
 k.rod([1.077,-.211,1.391],[1.337,-.211,1.391],.049,'wood',6);
 if(k.detail===2){
  // Continuous helical winding, fitted to a drum darkened by tar.
  const ring=(j,t)=>{
   const a=j*TAU/16,b=t*right,r=.362+.036*cos(b);
   return [1.267*(j/320-.5)+.031*sin(b),r*cos(a),1.042+r*sin(a)];
  };
  for(let j=0;j<320;j++)for(let t=0;t<4;t++){
   const m=t===1||t===2?yardHemp:floor(j/16)%5===0?['rope','#b98c5d']:['rope','#d7b77d'];
   strip(k,ring(j,t),ring(j,t+1),ring(j+1,t+1),ring(j+1,t),m);
  }
  for(const s of both){
   const x=.835*s;
   k.box(x,0,1.293,.28,.311,.081,'iron');
   k.box(x,0,1.369,.256,.278,.047,yardPaint);
   k.box(x,0,.566,.244,.306,.114,'iron');
   k.rod([x,-.151,.629],[x,-.198,.629],.034,'brass',7);
   k.rod([x,-.151,1.332],[x,-.181,1.332],.031,'brass',7);
   k.rod([s*.659,0,1.042],[s*.694,0,1.042],.473,yardPaint,18);
  }
  for(const x of [1.114,1.285])k.rod([x,-.211,1.391],[x+.038,-.211,1.391],.063,'brass',7);
  k.rod([1.316,-.211,1.391],[1.368,-.211,1.391],.067,yardBark,8,.056);
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   for(const s of both){
    const x=s*.716;
    k.rod([x,.425*cos(a),1.042+.425*sin(a)],[x+.028*s,.425*cos(a),1.042+.425*sin(a)],.039,'brass',6);
   }
  }
 }
}
// The lakeside boatwright's shop is a working shelter. Both openings in
// the windbreak pass clear through to the skiff, below its rack of oars.
const yardPaint=['wood','#246465'], yardLight=['wood','#3d8182'];
const yardBark=['cedar','#76503b'], yardTar=['walnut','#482f28'];
const yardElm=['wood','#cc975e'], yardIvory=['lime','#f0d4a2'];
const yardWash=['wood','#a64432'], yardHemp=['rope','#bc945e'];

function yardRoof(k){
 if(!k.detail)return;
 const r=4.721,A=r*.77,X=r+.48,Y=3.6135,z=4.329,H=2.499;
 const f=(u,v,h)=>[u,v,z+H*(u<=A?1-.72*u/A:.28*(X-u)/(X-A))+h];
 // Lapped boards span the rafters. The shingle courses remain outside.
 for(const s of both){
  const p=(u,v,h)=>{const q=f(u,v,h);q[0]*=s;return q};
  for(const [a,b] of [[0,A],[A,X]]){
   const n=k.detail===2?ceil((b-a)/.294):1;
   for(let i=0;i<n;i++){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    const board=['wood',['#895733','#975f39','#935c37','#895638','#95623c'][i%5]];
    k.face([p(u,-Y,-.047),p(u,Y,-.047),p(v,Y,-.047),p(v,-Y,-.047)],board);
    if(k.detail===2)k.face([p(u,-Y,-.052),p(u,Y,-.052),p(u+.014,Y,-.052),p(u+.014,-Y,-.052)],yardTar);
   }
  }
  for(const u of [A,A*.527])k.beam(p(u,-3.338,-.172),p(u,3.338,-.172),.17,.205,'oak');
  const x=s*4.539;
  k.beam([x,0,4.207],p(A,0,-.272),.182,.223,yardBark);
  k.beam(p(A,0,-.272),p(0,0,-.272),.182,.223,yardBark);
  k.beam([s*1.209,0,4.274],p(.698*A,0,-.318),.146,.137,'oak');
 }
 k.box(0,0,4.111,9.386,.228,.201,'walnut');
 k.box(0,0,4.24,.153,.168,2.436,yardBark);
 // The lower apron of the gable admits air above the window heads.
 for(const i of [-2,-1,0,1,2])k.box(i*2.172,3.114,3.694,.114,.274,.487,'walnut');
 for(const s of both){
  k.box(s*2.262,3.137,3.757,4.522,.179,.091,yardPaint);
  k.box(s*2.262,3.137,3.927,4.522,.179,.091,yardPaint);
 }
 if(k.detail!==2)return;
 for(const s of both)for(const y of [-3.171,0,3.171]){
  const x=s*4.479;
  k.box(x,y,4.02,.373,.267,.121,'iron');
  k.box(x,y,4.258,.421,.271,.063,'brass');
  k.rod([x,y-.183,4.126],[x,y+.183,4.126],.051,'brass',7);
  if(y===0)k.beam([s*.734,y,4.268],[s*.046,y,4.989],.137,.162,yardBark);
  else k.beam([s*.253,y,4.293],[s*.744,y,4.654],.104,.116,yardBark);
 }
 for(const y of [-3.219,0,3.219]){
  k.box(0,y,4.123,.323,.269,.126,'brass');
  k.box(0,y,4.254,.241,.249,.347,yardTar);
  k.rod([0,y-.159,4.397],[0,y+.159,4.397],.057,'brass',7);
 }
}

function yardWindow(k,x){
 // The sill can hold tools on both sides, above the full-height lower wall.
 const f=k.frame(x,0,0),h=2.419,base=1.109;
 for(const s of both){
  f.box(s*.937,0,base-.092,.176,.321,h-base+.26,yardBark);
  f.box(s*.857,0,base-.034,.062,.341,h-base+.079,yardElm);
 }
 f.box(0,0,base-.162,2.186,.509,.162,'oak');
 f.box(0,0,h,2.192,.326,.179,'walnut');
 for(const s of both){
  const a=s*1.423;
  f.box(a,-.177,base+.032,.841,.113,h-base-.068,yardPaint);
  if(k.detail===1)continue;
  // Shutter stiles, slats and the forged hinge strap.
  for(let i=0;i<6;i++)f.box(a+(i-2.5)*.12,-.244,base+.095,.109,.039,h-base-.184,i%3?yardPaint:yardLight);
  for(const t of both)f.box(a+t*.384,-.256,base+.04,.075,.079,h-base-.088,yardLight);
  for(const z of [base+.158,h-.224]){
   f.box(a,-.269,z-.036,.828,.086,.095,yardLight);
   f.box(a-s*.141,-.322,z-.017,.713,.042,.052,'iron');
   f.box(a-s*.458,-.234,z-.039,.081,.208,.089,'iron');
   f.post(a-s*.458,-.334,z-.103,.196,.043,'iron',7);
   for(let j=0;j<3;j++){
    const u=a+s*(.131-.226*j);
    f.rod([u,-.314,z+.01],[u,-.362,z+.01],.021,'brass',5);
   }
  }
 }
 if(k.detail!==2)return;
 for(const s of both){
  const u=s*.738;
  f.beam([u,-.12,.641],[u,-.31,.942],.133,.155,yardBark);
  f.box(u,-.183,.891,.192,.329,.067,'walnut');
 }
 f.box(0,-.266,base-.135,2.197,.091,.055,yardElm);
 for(const s of both){
  f.box(0,s*.123,h+.133,2.285,.226,.083,yardPaint);
  f.box(0,s*.205,h+.144,2.302,.135,.025,'brass');
 }
}

function yardScreen(k){
 const f=k.frame(0,3.107,0,PI);
 const c=2.288,a=1.36,b=3.216;
 // Five solid sections form the wall. None crosses the two window voids.
 f.box(0,0,-.276,9.214,.172,1.308,'oak');
 f.box(0,0,2.46,9.214,.172,1.204,'oak');
 f.box(0,0,1.032,2*a,.172,1.428,'oak');
 for(const s of both)f.box(s*(b+4.607)/2,0,1.032,4.607-b,.172,1.428,'oak');
 if(!k.detail)return;
 for(const h of [.213,.861,3.574])f.box(0,-.016,h,9.35,.347,.17,'walnut');
 f.box(0,-.052,2.623,9.262,.204,.116,yardBark);
 for(const s of both){
  yardWindow(f,s*c);
  // A diagonal on the end bay leaves the opening and the oar rack clear.
  f.beam([s*4.491,.188,.274],[s*3.331,.188,2.547],.145,.136,'cedar');
  f.beam([s*.131,.189,.307],[s*1.237,.189,2.387],.146,.141,'cedar');
 }
 if(k.detail!==2)return;
 for(let i=-14;i<=14;i++){
  const x=i*.31;
  if(abs(x)>a-.039&&abs(x)<b+.039){
   f.box(x,0,-.227,.047,.215,1.192,yardBark);
   f.box(x,0,2.567,.047,.215,1.03,yardBark);
  }else f.box(x,0,-.227,.048,.215,3.801,yardBark);
 }
 for(const s of both){
  f.box(s*4.349,-.086,.274,.132,.276,3.417,yardBark);
  f.box(s*.521,-.109,.282,.116,.211,3.309,yardTar);
 }
}


// The bench is sized for a plank end, a wooden plane and a handful of
// shavings. The curls rise and settle back onto the worktop.
function planingBench(k){
 const z=.943;
 k.box(0,-.322,z-.129,2.184,.451,.129,'oak');
 for(const s of both){
  k.box(s*.779,-.421,.099,.169,.154,z-.205,yardBark);
  k.box(s*.779,-.418,-.136,.19,.191,.337,'basalt');
  k.beam([s*.766,-.416,.332],[s*.307,-.416,.813],.122,.123,yardBark);
 }
 if(k.detail!==2)return;
 k.box(0,-.371,.241,1.695,.231,.093,'walnut');
 k.box(0,-.537,.744,1.789,.056,.108,'walnut');
 k.box(0,-.555,.893,2.189,.038,.051,yardElm);
 for(const s of both){
  k.box(.779*s,-.419,.648,.193,.186,.071,'iron');
  k.rod([s*.777,-.5,.791],[s*.777,-.589,.791],.039,'brass',6);
 }
 // A tilted wedge and a transverse pin lock the iron in a wooden plane.
 const f=k.frame(-.123,-.408,z,.047);
 f.box(0,0,0,1.611,.147,.053,['wood','#c59862']);
 f.box(.011,0,.05,.435,.134,.101,'oak');
 f.box(.011,0,.054,.446,.142,.023,'iron');
 for(const s of both)f.box(.011,.062*s,.128,.236,.029,.044,'walnut');
 f.beam([-.035,0,.091],[.113,0,.239],.098,.029,'iron');
 f.beam([-.065,0,.076],[.038,0,.212],.081,.042,yardElm);
 f.rod([.022,-.091,.18],[.022,.091,.18],.017,'brass',6);
 f.post(-.163,0,.127,.089,.037,yardBark,7,.026);
 f.ellipsoid(-.163,0,.214,.046,.052,.026,'walnut',7,3);
 f.beam([.207,0,.114],[.186,0,.198],.055,.051,'walnut');
 f.beam([.186,0,.184],[.139,0,.179],.055,.047,'walnut');
 // Short stop dogs catch the stock on either end.
 for(const s of both)f.box(s*.832,0,-.025,.057,.129,.097,'iron');
 for(let i=0;i<11;i++){
  const x=i%2?.317+.316*mix(i)-.146:-.371-.249*mix(i+2)-.146;
  const plank=i%3!==1,y=plank?-.408-.047*x-.017:-.237,h=z+(plank?.053:.002);
  const rad=.014+.019*mix(i+89),ang=TAU*mix(i+49);
  const g=k.frame(x,y,h,plank?.047:ang);
  const p=(j,b)=>{const a=j*.59,r=rad*(1-.041*j);return [r*sin(a),b+.001*j,rad-r*cos(a)]};
  for(let j=0;j<14;j++)g.face([p(j,0),p(j,.021),p(j+1,.021),p(j+1,0)],j<8?yardElm:yardIvory);
 }
 // Stacked offcuts and a set of pegs, kept out of the damp at ground level.
 for(let i=0;i<4;i++)k.box(.066*sin(3*i),-.36,.334+i*.057,1.156-.134*i,.168,.054,i%2?yardElm:yardBark,i*.025);
 for(let i=0;i<7;i++)k.rod([-.346+.116*i,-.137,1.775],[-.346+.116*i,-.254,1.795],.029,yardElm,6,.025);
 k.box(0,-.166,1.713,.814,.107,.114,'walnut');
 for(const [i,m] of [[0,yardBark],[2,'walnut'],[4,yardElm],[6,yardPaint]]){
  const a=k.frame(-.346+.116*i,-.226,1.795);
  const h=.428+.134*sin(i*2);
  a.box(0,0,-h,.086,.046,h+.035,m);
  a.box(0,0,-.062,.104,.047,.044,'brass');
  a.rod([0,-.047,0],[0,-.011,0],.019,'iron',6);
  for(let j=0;j<6;j++)a.box(-.028,-.024,-h+.037+j*.037,j%2?.019:.033,.006,.007,yardIvory);
 }
}

// Boards and putty are worked in the shelter. Only the small oil pots and
// the measuring stock stay at the shuttered openings where the light is best.
function yardPots(k){
 const f=k.frame(-2.288,-.019,1.108);
 const jar=(x,y,r,h,tint)=>{
  turned(f,x,y,0,[[0,r*.719],[.41*h,r,tint],[h*.777,r*.891,tint],[h*.819,r*.552,tint],
   [h*.931,r*.551,tint],[h*.95,r*.671,'brass'],[h,r*.653,'brass'],[h,r*.472,tint],[h*.771,r*.433,yardTar],[h*.771,0,yardTar]],9);
  f.post(x,y,.248*h,.068*h,r*.941,yardIvory,9,r*.963);
 };
 jar(-.617,-.053,.124,.286,yardPaint);
 jar(-.337,.016,.101,.214,'clay');
 jar(.494,-.039,.141,.281,'oak');
 for(let i=0;i<4;i++){
  const u=.457+.034*i,a=(i-1.5)*.071;
  f.rod([u,-.044,.229],[u+a,-.069,.479+.078*cos(i)],.017,i%2?'wood':yardWash,5,.013);
 }
 const g=k.frame(2.288,-.018,1.108);
 // Wooden marking gauge, chalk and line. The middle of the sill is free.
 g.box(.385,0,0,.526,.211,.052,yardBark);
 g.box(.385,-.121,.048,.529,.037,.084,'walnut');
 g.box(.385,.098,.048,.529,.037,.084,'walnut');
 for(const s of both)g.box(.387+s*.248,0,.048,.036,.23,.086,'oak');
 for(let i=0;i<7;i++){
  const x=.203+i*.061;
  g.post(x,.009,.046,.087+.036*cos(i),.024,i%2?'cedar':'wood',6);
  g.post(x,.009,.128+.036*cos(i),.014,.026,i%3?'brass':'iron',6);
 }
 for(const t of [0,1]){
  const x=-.617+.235*t;
  g.post(x,-.016,0,.181,.079,yardElm,9);
  g.post(x,-.016,.016,.144,.095,t?yardHemp:'rope',10);
  for(let i=0;i<4;i++)g.post(x,-.016,.025+i*.036,.02,.099,i%2?'rope':yardHemp,9);
  g.post(x,-.016,.171,.025,.108,'walnut',9);
  g.post(x,-.016,.191,.018,.036,'oak',7);
 }
}

function sternBoard(k){
 // A transom offcut reused as the workshop sign. It bears the same
 // setting sun and two ripples painted on the Medai landing and boats.
 const f=k.frame(0,-.195,3.106);
 f.face([[-1.028,-.027,.214],[-.763,-.027,-.304],[.763,-.027,-.304],[1.028,-.027,.214]],yardPaint);
 for(const s of both){
  f.beam([s*1.023,-.036,.214],[s*.748,-.036,-.302],.103,.092,yardBark);
  f.box(s*.871,.037,-.149,.143,.194,.326,'walnut');
 }
 f.box(0,-.021,.186,2.158,.123,.078,yardBark);
 f.box(0,-.021,-.347,1.604,.121,.071,yardBark);
 if(k.detail!==2)return;
 sunset(f,0,-.034,-.039,.287,['linen','#da6241'],yardIvory);
 for(const s of both){
  f.rod([s*.734,.021,0],[s*.734,-.066,0],.042,'brass',7,.033);
  for(const t of both){
   const n=.103*t;
   f.face([[s*.336,-.038,n],[s*.611,-.038,n+.021],[s*.658,-.038,n],[s*.611,-.038,n-.021]],yardIvory);
  }
 }
}

function yardBack(k){
 if(!k.detail)return;
 const f=k.frame(0,3.107,0,PI);
 planingBench(f);
 sternBoard(f);
 // The projecting rain hood is held from above. Its struts are clear
 // of the shutters and the working edge stays within the old footprint.
 for(const s of both){
  f.rod([s*.779,-.141,2.789],[s*.779,-.662,2.362],.027,'iron',6);
  f.box(s*.767,-.164,2.45,.119,.187,.39,'walnut');
 }
 f.box(0,-.64,2.298,2.204,.085,.084,'walnut');
 f.box(0,-.649,2.293,2.228,.088,.027,'brass');
 for(const s of both)f.beam([s*1.056,-.133,2.551],[s*1.056,-.665,2.334],.072,.092,'walnut');
 const n=k.detail===2?11:1;
 for(let i=0;i<n;i++){
  const u=(i/n-.5)*2.173,v=((i+1)/n-.5)*2.173;
  f.face([[u,-.13,2.591],[v,-.13,2.591],[v,-.668,2.377],[u,-.668,2.377]],i%3===2?yardLight:yardPaint);
 }
 if(k.detail===2)yardPots(f);
}

// Each timber cradle is level on its own pair of stone footings. A wedge
// at the centre of each crossbeam follows the rocker of the keel.
function slipCradle(k,x){
 const t=x/(6.96*.464),rise=(.373+.139*(t+1))*abs(t)**2.44;
 const keel=.586+rise;
 k.box(x,0,.382,.287,2.192,.254,'walnut');
 k.box(x,0,.621,.265,.487,keel-.604,'oak');
 for(const s of both){
  const y=s*.817,g=k.g(x,y);
  edge(k,x,y,g-.11,.46,.221,'oak');
  if(!k.detail)continue;
  k.box(x,y,g-.088,.361,.377,.22,'basalt');
  k.box(x,y,g+.129,.304,.319,.056,ochre);
  k.beam([x,s*.928,.572],[x,s*.566,keel+.258],.16,.17,yardBark);
  if(k.detail!==2)continue;
  k.box(x,y,.324,.254,.264,.077,'iron');
  // Rounded bearing pads and hardwood stop on the top of the trestle.
  k.box(x,s*.932,.625,.251,.194,.103,'oak');
  k.beam([x,s*.532,keel+.194],[x,s*.651,keel+.341],.208,.082,yardTar);
  k.box(x,s*1.023,.362,.309,.064,.302,'iron');
  k.box(x,s*1.095,.392,.274,.034,.228,yardPaint);
  for(const d of both){
   k.rod([x+d*.079,s*1.069,.576],[x+d*.079,s*1.126,.576],.023,'brass',6);
   k.rod([x+d*.125,s*1.019,.489],[x+d*.177,s*1.019,.489],.029,'brass',6);
  }
  k.rod([x,s*.89,.433],[x,s*1.13,.433],.041,'iron',8,.033);
  k.rod([x-.143,s*.91,.68],[x+.143,s*.91,.68],.036,'brass',7);
 }
}
function sling(k,s){
 if(!k.detail)return;
 const f=k.frame(s*2.094,0,0),h=s>0?3.304:3.169;
 // A block stowed high above each cradle, with its slack loop tied back.
 f.box(0,0,4.033,.247,.275,.323,'iron');
 f.box(0,0,4.101,.279,.286,.091,'brass');
 f.post(0,0,3.881,.157,.048,'iron',7);
 for(const z of [h,3.834]){
  for(const d of both)f.box(0,d*.088,z-.153,.257,.053,.302,yardBark);
  f.rod([0,-.075,z],[0,.075,z],.123,'brass',9);
  f.rod([0,-.141,z],[0,.141,z],.044,'iron',7);
 }
 for(const d of both)f.rod([d*.124,0,h],[d*.124,0,3.838],.027,'rope',5);
 f.rod([0,0,h-.131],[0,0,h-.247],.035,'iron',7);
 // Lead the return line in front of the knee brace to the belaying pin.
 line(f,[[s*.112,-.069,3.903],[s*.279,-.204,3.865],[s*1.097,-.227,3.783],
  [s*1.923,-.235,3.761],[s*2.473,-.229,3.797]],.024,yardHemp,5);
 if(k.detail!==2)return;
 for(const z of [h,3.834])for(const d of both){
  f.box(0,d*.107,z+.079,.239,.029,.043,yardPaint);
  f.box(0,d*.107,z-.112,.239,.029,.043,yardPaint);
  f.rod([0,d*.138,z],[0,d*.154,z],.032,'brass',6);
 }
 const loop=(x,y,z,w,h,r,m,n)=>{
  const q=j=>[x+w*cos(j*TAU/n),y,z+h*sin(j*TAU/n)];
  for(let j=0;j<n;j++)knotLine(f,q(j),q(j+1),r,m);
 };
 loop(0,0,h-.301,.096,.093,.027,'iron',10);
 f.rod([s*2.471,-.034,3.73],[s*2.471,-.318,3.73],.071,'walnut',7);
 f.rod([s*2.471,-.319,3.73],[s*2.471,-.378,3.73],.082,'brass',7,.062);
 for(let i=0;i<3;i++)loop(s*2.486,-.17-.046*i,3.371,.208+.012*i,.421+.026*i,.029,yardHemp,15);
}

function net(k){
 // Boat repairs occupy the sheltered (inland) side. The stall sits well
 // north of the gap so the right side still opens toward the distant lake.
 const f=at(k,-11.604,3.821,-1.401);
 gable(f,9.442,6.363,4.329,2.499,['shingle','#49616a']);
 yardRoof(f);
 for(const t of both){
  for(const s of [-1,0,1]){
   const x=t*4.595,y=s*3.113;
   peg(f,x,y,4.432,.157);
   {
    f.beam([x,y,3.099],[x-t*1.086,y,4.171],.169,.185,'oak');
    for(const d of both)if(abs(y+d)<3.18)f.beam([x,y,3.496],[x,y+d*.854,4.125],.146,.142,'cedar');
   }
  }
  f.box(t*4.579,0,4.054,.225,6.925,.263,'oak');
 }
 f.block(0,3.157,9.187,.566);
 yardScreen(f);
 yardBack(f);
 if(f.detail){
  for(const s of both)lantern(f,s*3.474,-3.066,4.027,.859);
  if(f.detail===2){
   f.box(0,2.817,2.614,6.234,.439,.144,'cedar');
   for(const s of both){
    urn(f,s*2.627,2.801,2.756,.188,.42,s>0?'clay':jade);
    // Two spare oars in their crutches and coiled lines on the pegs.
    const h=s>0?3.35:2.977;
    f.rod([-s*1.836,2.64,h],[s*2.055,2.64,h],.049,'cedar',7);
    f.ellipsoid(-s*1.693,2.638,h,.574,.046,.128,'wood',9,4);
    f.box(s*.836,2.691,2.752,.087,.11,.882,'walnut');
    for(const base of [2.977,3.35]){
     f.rod([s*.836,2.724,base-.062],[s*.836,2.548,base-.062],.029,'brass',6);
     f.post(s*.836,2.554,base-.069,.117,.024,'brass',5);
    }
    for(const dx of [.983,1.146,1.201])f.rod([s*dx,2.64,h],[s*(dx+.036),2.64,h],.056,dx>1?yardPaint:yardIvory,7);
    f.rod([s*3.694,3.061,3.287],[s*3.694,2.474,3.287],.059,'oak',7);
    for(let j=0;j<3;j++){
     const x=s*3.694+.029*j;
     line(f,Array.from({length:15},(_,i)=>[x+(.28+.026*j)*cos(i*PI/7),2.661-j*.053,2.821+.446*sin(i*PI/7)]),.038,'rope',5);
    }
   }
  }
  for(const s of both){
   f.rod([s*.568,-3.331,4.212],[s*.568,-3.331,3.463],.022,'iron',5);
   f.rod([s*.568,-3.393,4.184],[s*.568,-3.124,4.184],.047,'brass',7);
  }
  fish(f.frame(0,-3.335,3.404),2.173,'copper',true);
 }
 const boat=f.frame(0,-.265,.586);
 skiff(boat,6.96,2.071,true);
 // Three boxes trace the narrowing bow and stern without filling the
 // accessible corners of the shed.
 f.block(0,-.265,4.243,2.204);
 for(const s of both){
  f.block(s*2.816,-.265,1.639,1.541);
  slipCradle(f.frame(0,-.265),s*1.983);
  sling(f,s);
 }
 netRack(at(k,-8.615,-7.494,-1.143),7.691);
 windlass(at(k,-6.949,-9.44,-1.388));
 const stall=at(k,8.832,9.717,1.362);
 awning(stall,5.718,2.665,3.644,2.773,9,[indigo,'linen']);
 for(const s of both)peg(stall,s*2.736,0,3.677,.105);
 trestle(stall,0,-1.764,.936,4.775,1.344);
 buildFishStall(stall);
 setts(stall,0,-1.746,6.331,3.713);
 for(const [x,y,r,h] of [[-6.528,7.189,.437,.699],[-6.789,8.297,.523,.813],[-5.809,8.005,.31,.451],[7.932,5.861,.425,.679],[8.962,5.643,.521,.789]]){
  creel(at(k,x,y,.341),r,h);
 }
 flowerpot(k,-6.382,.231,.507,2);
}
east.push({
 id:'net',name:'舟大工と網干しの庭',x:724,y:1468,yaw:-.29093,radius:22,
 view:[-.331,-11.857,-.854,.118],note:'浮き玉の連なる網と、台に上げた小舟。日中は店先に魚が並ぶ。振り返ると道の向こうに湖が広がる。',build:net
});

// An inclined great circle in a local meridian. The small brass model in
// the yard and the two working lens hoops upstairs share the same geometry.
function meridian(k,x,y,z,r,tilt,angle,width,m,n){
 const f=k.frame(x,y,z,angle);
 line(f,Array.from({length:n+1},(_,i)=>{
  const a=i*TAU/n;
  return [r*cos(a),r*sin(a)*cos(tilt),r*sin(a)*sin(tilt)];
 }),width,m,5);
}
function orrery(k){
 k.circle(0,0,1.216);
 const n=lod(k,6,10,16);
 turned(k,0,0,0,[[-.187,1.173],[.169,1.173,'basalt'],[.241,1.048,ochre],[.374,.787,shell],
  [.538,.558,peacock],[.881,.404,ochre],[1.026,.556,'brass'],[1.099,.314,jade],[1.184,.125,'brass']],n);
 k.ellipsoid(0,0,2.039,.327,.327,.327,'gold',n,k.detail===2?9:4);
 k.post(0,0,1.144,1.886,.045,'iron',6);
 if(!k.detail)return;
 for(const [r,t,a,m] of [[.976,right,0,'brass'],[.902,right,1.214,'brass'],[.801,.417,.556,jade],[.721,-.556,.614,'gold']]){
  meridian(k,0,0,2.039,r,t,a,.036,m,k.detail===2?32:12);
 }
 if(k.detail===2){
  for(let i=0;i<16;i++){
   const j=k.frame(0,0,0,i*PI/8);
   j.box(0,-.964,.237,.042,.17,.068,peacock);
   const a=i*PI/8;
   k.ellipsoid(.976*cos(a),0,2.039+.976*sin(a),.054,.061,.052,'gold',6,3);
  }
  for(const [u,r,t] of [[.801,.114,.556],[-.721,.084,.614]]){
   k.ellipsoid(u*cos(t),-u*sin(t),2.039,r,r,r,jade,8,5);
  }
  for(let i=0;i<32;i++){
   const a=i*PI/16;
   const p=(d,t)=>{const x=d*cos(t),y=d*sin(t);return [x,y,k.g(x,y)+.033]};
   k.face([p(1.197,a-.082),p(i%4?1.63:2.076,a),p(1.197,a+.082)],i%4?ochre:jade);
  }
 }
}
function starChart(k){
 // Long sighting line and a double zodiac border inlaid into the panel.
 const y=-3.581*cos(PI/8)-.113;
 for(const s of both){
  k.box(.622*s,y,1.194,.047,.046,2.184,'brass');
  k.box(0,y,2.289+s*1.028,1.265,.046,.051,'brass');
  k.box(0,y,2.269+s*.717,.048,.044,.325,'gold');
  star(k,0,y-.034,2.269+s*.831,.125,6,'gold',null);
  for(let j=0;j<5;j++)k.box(s*.543,y,1.537+j*.364,.076,.052,.033,'gold');
 }
 for(let i=0;i<16;i++){
  const a=i*PI/8,r=.507;
  const from=[r*cos(a),y,2.272+r*sin(a)],to=[r*cos(a+PI/8),y,2.272+r*sin(a+PI/8)];
  k.beam(from,to,.028,.029,'brass');
  k.ellipsoid(...from,.027,.019,.028,'gold',5,2);
 }
}
function beacon(k){
 const r=PI/8,q=cos(r),sides=8;
 k.circle(0,0,3.948);
 const rows=[
  [-.477,3.935],[.185,3.935,'basalt'],[.347,3.736,ochre],[.424,3.581,'brass'],
  [4.471,3.581,'limestone'],[4.613,3.677,ochre],[4.817,3.612,peacock],[5.083,3.078,shell],
  [8.511,3.078,milk],[8.687,3.22,ochre],[8.952,3.097,jade],[9.216,2.589,shell],
  [12.619,2.589,'limestone'],[12.712,2.83,ochre],[13.419,3.58,shell],[13.647,3.787,peacock],
  [13.784,3.786,'brass'],[13.886,3.886,milk],[13.886,0,'limestone']
 ];
 turned(k,0,0,0,rows,sides,r);
 if(k.detail)for(let i=0;i<sides;i++){
  const f=k.frame(0,0,0,i*PI/4);
  if(!i){
   light(f,0,-3.581*q,.388,1.839,3.207,true);
   for(const s of both){
    f.box(s*1.111,-3.582*q-.24,3.178,.133,.591,.128,'iron');
    lantern(f,s*1.111,-3.582*q-.502,3.248,.579);
   }
   star(f,0,-3.581*q-.056,4.021,.252);
  }else if(i%2===0){
   light(f,0,-3.581*q,1.112,1.328,2.37);
   star(f,0,-3.581*q-.056,3.993,.273);
  }else{
   f.box(0,-3.581*q,1.164,1.383,.096,2.24,jade);
   f.box(0,-3.581*q-.054,1.299,1.142,.053,1.943,ink);
   star(f,0,-3.581*q-.099,2.272,.535,8,'gold',null);
   if(k.detail===2)starChart(f);
  }
  if(i%2===1)light(f,0,-3.078*q,5.649,.923,2.066);
  else rosette(f,0,-3.078*q,6.727,.687);
  light(f,0,-2.589*q,9.743,.752,2.083);
  const a=i*PI/4+r;
  for(const [R,h,b] of [[3.581,.295,4.631],[3.078,4.971,8.653],[2.589,9.092,12.741]]){
   const [x,y]=polar(0,0,0,R-.082,a);
   k.post(x,y,h,b-h,.224,ochre,k.detail===1?5:6,.178);
   if(k.detail===2){
    k.post(x,y,b-.296,.165,.258,peacock,8);
    k.post(x,y,b-.161,.118,.287,'brass',8);
   }
  }
  for(const s of both)f.beam([s*.72,-2.413,11.959],[s*.979,-3.339,13.551],.219,.262,ochre);
  if(k.detail===2&&(i===7||i===1)){
   const s=i===7?-1:1;
   vine(f,[[s*1.112,-3.579,-.144],[s*1.113,-3.371,.719],[s*1.001,-3.404,1.693],[s*1.127,-3.438,2.785],
    [s*1.174,-3.458,3.836],[s*.817,-3.427,4.12],[s*.338,-3.442,4.107]],19+i);
  }
  if(k.detail===2){
   for(const [z,radius] of [[.723,3.591],[4.193,3.591],[5.417,3.089],[8.143,3.089],[9.45,2.612],[12.269,2.612]]){
    f.box(0,-radius*q,z,2*radius*sin(r),.114,.076,'sandstone');
   }
   star(f,0,-3.41,13.444,.203,8,'gold',peacock);
  }
 }
 // The lens and its reflector turn together on a spindle. The guard rail,
 // roof columns, light source and outer lantern remain stationary.
 if(k.detail===2){
  // Alternating stone corbels under the observation gallery.
  for(let i=0;i<32;i++){
   const f=k.frame(0,0,0,i*PI/16);
   const edge=3.301/cos((i%4-2)*PI/16);
   f.box(0,-edge,13.273,.184,.334,.363,'sandstone');
   f.box(0,-edge,13.473,.233,.448,.131,'brass');
  }
 }
 k.post(0,0,13.879,.743,2.098,ochre,12,1.847);
 k.post(0,0,14.58,.246,2.143,jade,12);
 k.post(0,0,14.795,3.375,.145,'iron',k.detail===2?8:5);
 k.post(0,0,15.314,2.312,.658,amber,12);
 const drive=k.spin(0,0,16.414,'z',.182);
 drive.post(0,0,-1.632,.287,1.329,'brass',8,1.12);
 if(k.detail){
  for(let i=0;i<8;i++){
   const a=i*PI/4+r;
   k.post(...polar(0,0,14.699,1.921,a),3.506,.086,'iron',6);
   k.post(...polar(0,0,13.853,3.571,a),1.158,.088,'iron',6);
   if(k.detail===2){
    k.post(...polar(0,0,14.888,3.571,a),.227,.109,'brass',6,.033);
    for(const t of [.25,.5,.75]){
     const b=a+PI/4;
     const xy=polar(0,0,13.874,3.571,a).map((v,j)=>v*(1-t)+polar(0,0,13.874,3.571,b)[j]*t);
     k.post(...xy,1.016,.033,'iron',5);
    }
   }
  }
  for(const h of [14.237,14.913])line(k,Array.from({length:9},(_,j)=>polar(0,0,h,3.571,r+j*PI/4)),.067,h>14.4?'brass':'iron',5);
  for(const h of [15.136,17.828])k.post(0,0,h,.093,1.998,'brass',12);
  if(k.detail===2){
   for(let j=-5;j<=5;j++)k.post(0,0,16.435+j*.192,.044,.694,'brass',12);
   for(const y of [-1.21,1.21])meridian(drive,0,y,0,.921,right,0,.073,'brass',20);
   for(const x of [-.457,.457])for(const side of both)drive.beam([x,side*.975,-1.393],[x,side*1.211,-.783],.087,.095,'copper');
  }
  // A concave shield, open to the south side of the inner frame.
  const p=(i,h)=>polar(0,0,h,1.341-(h*h)*.145,.66+1.824*i/8);
  for(let j=0;j<8;j++)for(let v=-2;v<2;v++){
   strip(drive,p(j,.6*v),p(j+1,.6*v),p(j+1,.6*(v+1)),p(j,.6*(v+1)),j%2?'copper':'brass');
  }
 }
 k.post(0,0,18.091,.282,2.659,'brass',12,2.931);
 const cap=[[18.362,2.934],[18.746,2.162,jade],[19.826,1.308,jade],[21.893,.351,jade],[22.234,.129,'brass']];
 turned(k,0,0,0,cap,12);
 if(k.detail){
  for(let i=0;i<12;i++)line(k,cap.map(([h,b])=>polar(0,0,h,b,i*PI/6)),.054,'copper',5);
  k.post(0,0,22.226,1.745,.047,'brass',6);
  k.ellipsoid(0,0,22.336,.251,.251,.248,'gold',8,4);
  const vane=k.frame(0,0,0,-.312);
  vane.face([[0,0,23.717],[.893,0,23.593],[.893,0,23.086],[0,0,23.184]],madder);
  vane.face([[.893,0,23.593],[1.827,.334,23.329],[.893,0,23.086]],saffron);
  if(k.detail===2)star(vane,.372,-.044,23.398,.224,6,milk,null);
 }else k.post(0,0,22.177,1.779,.093,'brass',5);
}
function lampPost(k){
 k.circle(0,0,.419);
 k.post(0,0,-.125,.511,.42,'basalt',8,.327);
 k.post(0,0,.347,2.362,.143,'iron',8,.089);
 k.post(0,0,2.666,.204,.139,'brass',8,.215);
 if(!k.detail){k.post(0,0,2.768,.945,.21,amber,6);return}
 lantern(k,0,0,3.86,.823);
 if(k.detail===2){
  for(const z of [.414,.659,1.414,2.397,2.589])k.post(0,0,z,.061,.167,'brass',8);
  for(const s of both)k.beam([0,0,2.43],[s*.235,0,2.964],.062,.064,'iron');
 }
}
function lens(k){
 beacon(at(k,-10.8,4.571,-1.314));
 orrery(at(k,-6.951,-5.695,-1.065));
 setts(k,-7.125,-5.65,5.475,5.131);
 setts(k,-6.337,3.501,3.726,5.062);
 for(const [x,y,t] of [[-13.084,-4.262,-1.417],[-6.843,10.686,-2.793],[8.063,7.142,-1.33]]){
  bench(at(k,x,y,t),3.524);
 }
 for(const [x,y,r,s] of [[-5.54,6.171,.533,4],[-8.549,-1.27,.649,1],[-10.694,-1.751,.54,7],[-14.617,-1.121,.493,6],
  [7.524,4.594,.553,4],[-12.665,9.468,.532,6],[-5.773,-9.518,.494,2]])flowerpot(k,x,y,r,s);
 for(const [x,y] of [[-5.628,.487],[-10.732,-7.326],[8.758,9.811]])lampPost(at(k,x,y));
}
east.push({
 id:'lens',name:'湖風の灯塔',x:747,y:1810,yaw:.24477,radius:24,
 view:[1.344,-20.321,-.322,.309],note:'真鍮の天球儀を目印に見上げると、灯室の反射鏡がゆっくりと巡る。',build:lens
});

// The road is tucked under a steep bank here. The west span springs much
// higher than the other two, so the intrados stays well above the hillside.
const pierX=6.717, endX=16.635, spring=6.732, course=13.462;
function pier(k,s,outer){
 const top=spring,lo=bounds(k,2.851,4.714)[0]-.288;
 k.block(0,0,2.791,4.314);
 k.box(0,0,lo,2.084,3.101,top-lo,'limestone');
 k.box(.519*s,0,top-.016,1.041,2.635,outer-top+.024,'limestone');
 for(const t of both){
  const f=k.frame(0,t*1.539,0,t===1?PI:0);
  const z=f.g(0,-.49);
  f.box(0,-.199,lo,1.724,.77,top-lo-.421,'sandstone');
  if(f.detail){
   f.box(0,-.209,z-.37,1.967,1.018,.73,'basalt');
   f.box(0,-.213,z+.355,1.965,.991,.124,ochre);
   f.box(0,-.57,z+.487,1.478,.124,top-z-1.214,shell);
   f.box(0,-.624,z+.893,1.092,.102,3.947,jade);
   f.box(0,-.692,z+1.052,.887,.076,3.643,ink);
   rosette(f,0,-.723,z+4.157,.424);
   f.box(0,-.865,z+3.493,.133,.572,.126,'iron');
   lantern(f,0,-1.081,z+3.56,.677);
   if(f.detail===2){
    for(const u of both){
     f.box(.728*u,-.613,z+.423,.163,.226,top-z-1.153,ochre);
     for(const h of [z+.613,top-.917])f.box(.728*u,-.622,h,.253,.261,.113,'brass');
    }
    for(let i=0;i<5;i++)f.box((i-2)*.328,-.298,top-.861,.166,.726,.287,peacock);
   }
  }
 }
 if(!k.detail)return;
 for(const [a,w,d,h,m,x=0] of [[top-.581,2.31,4.479,.285,ochre],[top-.317,2.543,4.627,.084,jade],
  [top-.243,2.677,4.693,.248,shell],[outer-.239,1.029,3.031,.219,ochre,s*.514]]){
  k.box(x,0,a,w,d,h,m);
 }
 for(const s of both){
  const f=k.frame(0,s*1.328,0,s===1?PI:0);
  rosette(f,0,-.05,11.399,.953);
  if(k.detail===2){
   const j=k.frame(s*1.044,0,0,-s*right),base=j.g(0,-.067);
   j.box(0,0,base+.583,2.445,.117,.138,ochre);
   j.box(0,0,top-1.393,2.345,.107,.165,ochre);
   for(const t of both)j.box(t*1.196,0,base-.281,.262,.203,top-base-.27,'sandstone');
   rosette(j,0,0,top-2.376,.64);
   for(let i=-1;i<=1;i++){
    const fall=i===0?.983:.657;
    j.box(i*.263,-.056,top-3.173-fall,.048,.065,fall,'brass');
    star(j,i*.263,-.094,top-3.116-fall,.155,6,'gold',jade);
   }
  }
  if(k.detail===2){
   f.box(0,0,12.718,2.181,.426,.213,'limestone');
   for(const a of both)f.beam([a*.155,-.185,9.793],[a*.931,-.185,10.406],.087,.096,'brass');
   f.ellipsoid(0,-.224,9.776,.159,.119,.189,peacock,8,4);
  }
 }
}
function channel(k){
 const w=2*endX;
 k.box(0,0,course-.067,w+.08,3.042,.448,ochre);
 for(const s of both){
  const y=1.243*s;
  k.box(0,y,course+.364,w,.601,.842,peacock);
  k.box(0,y,course+1.191,w+.061,.721,.161,shell);
  if(k.detail){
   k.box(0,1.557*s,course+.473,w,.095,.081,'brass');
   k.box(0,1.544*s,course+1.076,w,.117,.083,ochre);
   for(let i=-10;i<=10;i++){
    const x=i*1.47;
    k.box(x,1.397*s,course+.316,.327,.517,.928,'limestone');
    if(k.detail===2){
     k.box(x,1.512*s,course-.323,.34,.487,.534,'sandstone');
     k.beam([x,1.331*s,course-.759],[x,1.644*s,course-.254],.247,.191,'limestone');
     k.box(x,1.507*s,course-.246,.377,.526,.094,peacock);
     if(i<10)star(k.frame(x+.735,1.619*s,0,s>0?PI:0),0,0,course+.829,.199,6,'gold',null);
    }
   }
  }
 }
 k.face([[-endX,-.996,course+.858],[endX,-.996,course+.858],[endX,.996,course+.858],[-endX,.996,course+.858]],'runnel',
  [[0,0],[2*endX,0],[2*endX,1.992],[0,1.992]]);
}
function spout(k,high,water){
 k.course?.('carp',high,water);
 if(k.mark)aqueductCarp(k.frame(0,0,high));
}
function sluiceWheel(k){
 for(const s of both){
  k.box(s*1.43,0,-.067,.276,.415,2.071,'walnut');
  k.box(s*1.43,0,1.834,.362,.491,.143,'brass');
  if(k.detail===2){
   for(const t of both)k.beam([s*1.436,.031,1.193],[s*1.436,t*.761,.013],.111,.122,'oak');
   finial(k,s*1.43,0,1.967,.808);
  }
 }
 k.box(0,.12,1.336,3.28,.277,.262,'oak');
 k.rod([0,-.478,1.458],[0,.476,1.458],.217,'brass',8);
 const n=lod(k,8,12,24);
 const p=(r,j,y=-.249)=>[r*cos(j*TAU/n),y,1.458+r*sin(j*TAU/n)];
 for(let j=0;j<n;j++){
  k.face([p(1.083,j),p(1.262,j),p(1.262,j+1),p(1.083,j+1)],'brass');
  if(j%(n===12?2:n/8)===0)k.beam(p(.156,j),p(1.169,j),.093,.105,peacock);
  if(k.detail===2){
   k.face([p(1.262,j),p(1.262,j,-.123),p(1.262,j+1,-.123),p(1.262,j+1)],'copper');
   k.face([p(1.083,j),p(1.083,j,-.123),p(1.083,j+1,-.123),p(1.083,j+1)],'copper');
   k.ellipsoid(...p(1.172,j,-.267),.061,.046,.061,'gold',6,3);
  }
 }
 if(k.detail)star(k,0,-.491,1.458,.374);
}
function sluice(k){
 const z=k.water(0,0);
 k.circle(0,0,2.537);
 k.post(0,0,-1.817,2.469,2.477,'basalt',8,2.203);
 k.post(0,0,.619,12.965,2.204,'limestone',8,2.118);
 k.post(0,0,13.578,1.717,2.537,ochre,8,2.519);
 k.post(0,0,15.284,.239,2.653,shell,8);
 spout(k.frame(0,1.992,0,PI),12.603,z);
 sluiceWheel(k.frame(0,0,15.516,PI-.619));
 if(k.detail){
  for(let i=0;i<8;i++){
   const a=i*PI/4,x=2.127*cos(a),y=2.127*sin(a);
   k.post(x,y,.329,13.081,.217,ochre,8,.14);
   k.post(x,y,15.411,.981,.112,'iron',6);
   if(k.detail===2)k.ellipsoid(x,y,16.403,.151,.151,.163,'brass',6,4);
  }
  line(k,Array.from({length:9},(_,i)=>polar(0,0,16.242,2.128,i*PI/4)),.064,'brass',5);
  for(const h of [1.071,4.689,9.111,13.239]){
   k.post(0,0,h,.176,2.337,peacock,8);
   k.post(0,0,h+.171,.117,2.376,'sandstone',8);
  }
  if(k.detail===2)for(const a of [1,2,3,4,5,6,7]){
   const f=k.frame(0,0,0,(a+.5)*PI/4);
   light(f,0,-1.987,5.77,.724,2.166);
   star(f,0,-2.064,3.192,.611);
   if(a!==3&&a!==4)rosette(f,0,-1.978,11.742,.487);
  }
 }
}
function headworks(k){
 const [lo,hi]=bounds(k,4.661,5.677);
 k.block(0,0,5.261,6.057);
 k.box(0,0,lo-.454,4.851,5.781,hi-lo+.621,'basalt');
 k.box(0,0,hi+.103,4.632,5.542,14.848-hi,'limestone');
 k.box(0,0,14.803,5.008,5.856,.352,jade);
 hip(k.frame(0,0,0,right),6.572,5.729,15.315,2.211,glaze);
 k.post(0,0,16.665,1.248,1.115,ochre,8);
 k.post(0,0,17.871,1.964,1.514,jade,8,.257);
 if(!k.detail)return;
 finial(k,0,0,19.743,1.313);
 for(const h of [hi+.212,9.546,13.122,14.751])k.box(0,0,h,4.978,5.843,.191,ochre);
 for(const s of both){
  const f=k.frame(0,s*2.774,0,s>0?PI:0);
  light(f,0,0,hi+.342,1.578,2.436,false,true);
  for(const t of both){
   f.box(2.103*t,-.004,hi+.197,.456,.316,14.727-hi,ochre);
   light(f,t*1.013,0,10.39,.806,1.892);
  }
  star(f,0,-.066,13.968,.551);
 }
 const b=k.frame(-2.329,0,0,right);
 light(b,0,-.098,hi+.134,1.627,2.899,true);
 const shaft=k.frame(2.322,0,0,-right);
 light(shaft,0,-.023,hi+.549,1.394,2.119,false,true);
 if(k.detail===2)for(const s of both){
  shaft.box(s*2.234,-.031,lo-.164,.557,.312,9.676-lo,'sandstone');
  shaft.box(s*2.234,-.064,9.298,.658,.468,.237,shell);
 }
 for(const i of [-1,0,1])light(b,i*1.588,0,10.652,.753,1.86);
}
function rushes(k,x,y,seed){
 if(k.detail!==2)return;
 const z=k.g(x,y)-.043;
 for(let i=0;i<21;i++){
  const a=i*2.402+seed,u=x+.394*mix(i)*cos(a),v=y+.317*mix(i)*sin(a),h=.64+.581*mix(i+seed);
  const p=[u,v,z];
  for(const s of both)leaf(k,p,polar(u,v,z+h*.831,.491,a+s*.443),.062,i%2?myrtle:sage,a+right);
  if(i%3===0){
   k.rod(p,[u,v,z+h],.021,'green',4);
   k.post(u,v,z+h-.031,.176,.043,'walnut',6,.032);
  }
 }
}
function aqueduct(k){
 const f=k.frame(0,-2.374,0);
 arch(f,pierX-1.04,5.319,spring,1.04,2.644,course,[shell,ochre,'limestone',shell,'sandstone'],31);
 for(const s of both){
  const west=s<0,outer=west?9.891:7.822;
  const a=f.frame(s*(pierX+endX)/2,0,0);
  arch(a,(endX-pierX)*.5-1.04,west?2.334:4.326,outer,1.04,2.644,course,[ochre,shell,'limestone'],25);
  const footing=f.frame(pierX*s,0,0);
  pier(footing,s,outer);
  const growth=footing.frame(0,s*1.561,0,s===1?PI:0);
  const low=growth.g(.967,-.24);
  vine(growth,[[.968,-.213,low-.098],[.92,-.384,low+1.148],[1.055,-.243,low+2.287],
   [.942,-.382,3.896],[.804,-.667,5.443],[.349,-.685,5.847]],s+13,4);
 }
 channel(f);
 headworks(f.frame(-17.986,0,0));
 sluice(f.frame(endX,0,0));
 // A shallow-draft tender moored clear of the cascade splash zone.
 buildBridgeMoor(k,skiff,line);
 for(const [u,v,i] of [[11.873,-8.029,4],[11.946,-7.209,9],[9.799,4.563,2],[9.214,12.513,1],[9.416,11.403,5],[9.992,1.843,6]])rushes(k,u,v,i);
}
east.push({
 id:'aqueduct',name:'湖に注ぐ水路橋',x:913,y:1952,yaw:1.28884,radius:24,
 view:[.315,23.114,3.099,.252],note:'石の大アーチの下から湖へ。左手の銅の魚の口から水が落ち、白くはじける。少し沖の杭には小舟がつないである。',build:aqueduct
});

// A field mill with an edge runner. The runner turns on a horizontal axle
// fitted to the central upright. Its weight bears on the bed of the trough.
function mill(k){
 k.circle(0,0,2.194);
 const n=lod(k,9,13,28);
 turned(k,0,0,0,[[-.25,2.144],[.251,2.144,'basalt'],[.353,2.022,'sandstone'],[.727,1.966,'limestone'],
  [.749,1.738,ochre],[.403,1.662,'basalt'],[.402,0,['basalt','#938562']]],n);
 k.post(0,0,.373,1.751,.163,'oak',8);
 k.rod([.487,0,1.417],[1.232,0,1.417],1.004,['basalt','#a6977f'],n);
 k.rod([-.537,0,1.417],[1.537,0,1.417],.126,'walnut',k.detail?8:5);
 k.box(-1.077,0,1.369,2.041,.185,.162,'oak');
 if(k.detail){
  for(const x of [.422,1.245]){
   k.rod([x-.055,0,1.417],[x+.061,0,1.417],.344,ochre,n);
   k.rod([x-.082,0,1.417],[x+.087,0,1.417],.186,'iron',8);
  }
  for(const z of [.498,1.212,1.641,2.059])k.post(0,0,z,.094,.199,'iron',8);
  k.rod([-2.066,-.441,1.491],[-2.066,.441,1.491],.072,'cedar',7);
  k.beam([-1.342,0,1.472],[0,0,1.984],.125,.154,'cedar');
  k.post(0,0,2.144,.162,.135,'brass',8,.044);
 }
 if(k.detail===2){
  for(let i=0;i<24;i++){
   const a=i*TAU/24;
   const f=k.frame(0,0,0,a);
   f.box(0,-1.887,.722,.032,.295,.039,'basalt');
   if(i%2===0)f.rod([0,-2.003,.532],[0,-2.033,.532],.077,'brass',7);
   for(const x of [.482,1.237]){
    const p=(r,t)=>[x,r*cos(t),1.417+r*sin(t)];
    k.beam(p(.374,a),p(.937,a+.197),.018,.021,'sandstone');
   }
  }
  for(let i=0;i<67;i++){
   const a=i*2.372,r=.419+mix(i)*1.156;
   if(cos(a)>0&&abs(sin(a))<.335)continue;
   k.ellipsoid(...polar(0,0,.454,r,a),.076,.048,.057,i%3?myrtle:ink,6,3,a);
  }
 }
}
function press(k){
 k.block(0,0,3.965,1.957);
 for(const s of both){
  const x=1.606*s;
  k.box(x,0,-.246,.569,1.937,.593,'basalt');
  k.box(x,0,.289,.375,.484,3.547,'oak');
  if(k.detail){
   for(const t of both)k.beam([x,t*.747,.318],[x,t*.135,1.524],.143,.19,'cedar');
   for(const h of [.449,2.899,3.579])k.box(x,0,h,.438,.526,.114,'iron');
  }
 }
 k.box(0,0,3.076,3.922,.615,.43,'walnut');
 k.box(0,0,.315,3.386,1.085,.272,'walnut');
 k.post(0,0,.518,.267,1.019,'limestone',k.detail?12:7,.96);
 k.post(0,0,.775,.693,.766,'rope',k.detail?12:7);
 k.post(0,0,1.446,.198,.945,'oak',k.detail?12:7);
 k.post(0,0,1.626,2.482,.153,'walnut',8);
 k.box(0,0,2.126,2.395,.122,.123,'cedar');
 if(k.detail){
  k.post(0,0,1.585,.225,.285,'iron',8,.165);
  k.post(0,0,2.023,.319,.262,'oak',8);
  k.post(0,0,4.041,.127,.249,'brass',8);
  for(let i=0;i<6;i++)k.post(0,0,.789+i*.108,.082,.837,i%2?'wood':'rope',12);
  for(const x of [-1.598,1.598])k.rod([x,-.38,3.289],[x,.38,3.289],.111,'brass',6);
  if(k.detail===2){
   const p=(u,z,r)=>polar(0,0,1.748+u*.147+z,r,u*TAU);
   for(let i=0;i<148;i++){
    const a=i/10,b=(i+1)/10;
    for(const s of both)strip(k,p(a,0,.216),p(b,0,.216),p(b,s*.04,.146),p(a,s*.04,.146),s===1?'cedar':'oak');
   }
   for(const x of [-1.167,1.167])k.ellipsoid(x,0,2.19,.096,.095,.116,'brass',7,4);
  }
 }
}
function oliveTree(k,size,seed){
 const bark=['wood','#745944'],lichen=['wood','#887458'],bough=['oak','#695335'];
 const leaves=[myrtle,['leaves','#6e803e'],['leaves','#8a9c6c'],['leaves','#a5a770'],['leaves','#657953']];
 const n=lod(k,4,6,8),H=size;
 k.circle(0,0,.781*H);
 const scale=p=>p.map(v=>v*H);
 const trunk=[[-.148,.113,-.32],[.04,-.064,.681],[.197,.065,1.209],[.064,.061,1.891]].map(scale);
 for(let j=0;j<3;j++)k.rod(trunk[j],trunk[j+1],H*[.621,.432,.451][j],j===0?bark:lichen,n,H*[.479,.476,.298][j]);
 if(k.detail===2){
  for(let i=0;i<7;i++){
   const a=TAU*i/7+seed;
   const p=trunk.map(([x,y,z],j)=>polar(x,y,z,H*[.564,.442,.437,.261][j],a+j*.408));
   line(k,p,.077*H,i%2?bark:bough,5);
   const [x,y]=polar(0,0,0,.857*H,a);
   k.rod(p[1],[x,y,k.g(x,y)-.041],.137*H,bark,5,.049);
  }
 }
 for(let i=0;i<6;i++){
  const a=i*2.4+seed,hh=2.895+mix(i+seed)*1.233;
  const rs=1.536+mix(34+i+seed)*.832;
  const knee=scale(polar(0,0,1.833+.151*i,.784,a-.295));
  const tip=scale(polar(0,0,hh,rs,a));
  if(k.detail){
   k.rod(trunk[i%2?2:3],knee,.228*H,bough,6,.178*H);
   k.rod(knee,tip,.179*H,bark,6,.067*H);
  }else k.rod(trunk[2],tip,.232*H,bark,4,.082*H);
  if(!k.detail){
   // Two adjoining sprays rather than an opaque point at each branch.
   const [u,v,z]=tip,c=mix(71*i+seed)*TAU;
   for(const s of both){
    const r=s>0?1.04:1.17;
    k.ellipsoid(u+s*H*.53*cos(c),v+s*H*.54*sin(c),z+(.354+.198*s)*H,r*H,1.04*H,.873*H,leaves[(i+seed+s)%3],5,3,-a+s*.66);
   }
   continue;
  }
  for(let j=0;j<4;j++){
   const key=i*4+j+seed,b=a+j*1.89;
   const [x,y,h]=tip,u=x+.884*H*cos(b),v=y+.841*H*sin(b),z=h+(.732*mix(key*22)+.081)*H;
   k.rod(tip,[u,v,z],H*.083,bough,k.detail===2?5:4,.034*H);
   if(k.detail===1){
    k.ellipsoid(u,v,z,H*(.798+.291*mix(key)),.747*H,H*(.566+.185*mix(213+key)),leaves[key%3],5,3,-b);
    continue;
   }
   // Short dark centres disappear behind sprays of silver-tipped leaves.
   // There is daylight through the crown, including from beneath it.
   k.ellipsoid(u,v,z,H*(.52+.193*mix(key)),.461*H,H*(.34+.19*mix(213+key)),leaves[key%3],6,3,-b);
   for(let t=0;t<14;t++){
    const c=t*2.404+key,l=(mix(t*8+key)-.5)*1.436;
    const twig=polar(u,v,z+H*(.791*l),H*(.612+.221*mix(t+key)),c);
    const start=polar(u,v,z+.081*H,.189*H,c);
    leaf(k,start,twig,.046*H,bough,c+right);
    for(let g=0;g<4;g++){
     const a=c+(g-1.5)*.737;
     const p=twig.map((s,x)=>s*.76+start[x]*.24);
     const reach=(.438+.29*mix(t*g+key+21))*H;
     const end=polar(...p,reach,a);
     end[2]+=(.488*mix(g*13+key+t)-.215)*H+.289*l;
     leaf(k,p,end,H*(.076+.089*mix(key+g+17)),leaves[(t+key+g)%5],a+right);
    }
    if(t===3&&j===1)k.ellipsoid(...twig,.054,.054,.083,ink,5,3);
   }
  }
 }
}
function olive(k){
 const shed=at(k,-10.065,2.136,-.281);
 const top=4.656;
 // The press is open at both ends, with a braced side screen sheltering
 // the porous terracotta jars. Its posts step individually down the grade.
 gable(shed,7.926,6.816,top,2.722,'roof');
 for(const s of both){
  for(const t of [-1,0,1]){
   const x=s*3.827,y=t*3.226;
   peg(shed,x,y,top+.058,.165);
   {
    for(const b of both)if(abs(y+b)<3.32)shed.beam([x,y,top-.994],[x,y+b*.837,top-.171],.178,.174,'oak');
    shed.beam([x,y,top-1.213],[x-s*1.091,y,top-.171],.198,.187,'cedar');
   }
  }
  shed.box(s*3.838,0,top-.25,.221,7.131,.247,'oak');
  if(k.detail)lantern(shed,s*2.786,-3.385,top-.135,.904);
 }
 shed.block(-3.751,0,.44,6.445);
 for(let i=0;i<(k.detail?10:4);i++)shed.box(-3.795,0,.311+i*(k.detail?.316:.793),.152,6.434,k.detail?.247:.622,'cedar');
 for(const s of both)shed.beam([-3.682,0,.17],[-3.682,s*3.107,3.211],.127,.183,'walnut');
 press(shed.frame(-.451,-.717,0));
 setts(shed,0,-1.935,7.373,6.773);
 const jar=shed.frame(0,2.371,0);
 trestle(jar,0,0,.874,5.008,1.085);
 for(let i=-3;i<=3;i++){
  if(!k.detail){urn(jar,i*.669,.058,.872,.262,.81+(i%2?.134:0),i%2?peacock:'clay');continue}
  oliveOilJar(jar,i*.669,.058,.872,.262,.81+(i%2?.134:0),i%2?peacock:'clay',true,i);
 }
 mill(at(k,-8.443,-6.669,.497));
 setts(k,-8.394,-6.68,5.814,5.299);
 oliveTree(at(k,8.73,-5.813,.618),1.043,4);
 oliveTree(at(k,13.114,3.117,-.228),.973,7);
 oliveTree(at(k,7.094,8.347,.133),.902,9);
 const ladder=at(k,8.237,-6.923,-.363);
 ladder.block(0,.119,.961,1.824);
 for(const s of both){
  ladder.beam([s*.39,-.782,ladder.g(s*.39,-.782)-.044],[s*.332,.986,3.657],.092,.114,'wood');
 }
 for(let i=0;i<10;i+=k.detail?1:2)ladder.rod([-.381,-.635+.166*i,.28+.343*i],[.381,-.635+.166*i,.28+.343*i],.041,'cedar',k.detail?6:4);
 for(const [x,y,r,h] of [[-5.789,-4.241,.491,.658],[-6.742,-3.487,.433,.559],[6.608,-6.511,.506,.681],[6.415,-5.391,.437,.548],[7.416,6.638,.48,.639]]){
  creel(at(k,x,y),r,h,true);
 }
 if(k.detail===2){
  const cloth=at(k,9.351,-3.348,.179);
  const p=(i,j)=>{
   const x=(i-5)*.409,y=(j-3)*.321;
   return [x,y,cloth.g(x,y)+.027+.064*mix(i+j*11)];
  };
  for(let i=0;i<10;i++)for(let j=0;j<6;j++)strip(cloth,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i===1||i===8?madder:'linen');
  for(let i=0;i<46;i++){
   const x=mix(i)*3.811-1.911,y=mix(i+47)*1.713-.857;
   cloth.ellipsoid(x,y,cloth.g(x,y)+.106,.063,.042,.046,i%3?myrtle:ink,5,3,i*.78);
  }
 }
 // Stepped drystone boundary on the high side of the grove.
 for(let i=0;i<5;i++){
  const f=at(k,15.623+.15*sin(i),-6.421+2.913*i,right-.065*cos(i));
  f.block(0,0,2.914,.673);
  f.box(0,0,-.237,2.941,.492,.718,'basalt');
  if(f.detail===2){
   for(let row=0;row<3;row++){
    const n=4+row%2;
    for(let j=0;j<n;j++){
     const x=(j+.5-n*.5)*2.915/n;
     f.box(x,0,row*.184-.063,2.915/n-.02,.553+.056*mix(i+j),.179,(j+i+row)%3?'sandstone':'basalt',.025*sin(i+j));
    }
   }
   for(let j=-1;j<=1;j++)f.box(j*.968,0,.47,.958,.645,.134,'limestone');
  }
 }
 flowerpot(k,-5.955,2.838,.476,4);
 flowerpot(k,-5.852,6.431,.491,5);
}
east.push({
 id:'olive',name:'オリーブ畑の搾油小屋',x:753,y:2430,yaw:-1.60789,radius:19,
 view:[-.651,-13.003,-.66,.164],note:'正面に石臼と木ねじの搾り機。道の右手には銀色の葉をつけたオリーブの木と、収穫籠が並ぶ。',build:olive
});
