// The sailmaker's stretch. Triangular cloth is parameterised by distances
// from the luff and foot. The cut panels, patches, bolt rope and stitching
// all follow the same billow and bias folds, on both sides of the sail.
import {colors as C,sides,tau,seat,lod,line,lathe,hoop,sag,point,strip,bench,coil,hamper} from './watermarks-kit.js';
const {sin,cos,PI,min,max}=Math;
const white=['linen','#f0dcb5'],sun=['linen','#c45a38'],sea=['linen','#245567'];
const stripe=['linen','#94805d'],sienna=['linen','#a24933'],seam=['linen','#be9e77'];
const A=[-3.377,.238,6.636],B=[-3.205,-.071,1.261],D=[3.527,.158,1.966];
function panel(u,v,d=0){
 const w=1-u-v,centre=u*v*w;
 const fold=(u*w+u*v+v*w)*(.067*sin(45*u+2.721*v)+.054*cos(37*v-12.84*u));
 return [B[0]*w+A[0]*v+D[0]*u+.354*v*w,
  B[1]*w+A[1]*v+D[1]*u-13.882*centre-.572*w*u+.486*u*v+fold+d,
  B[2]*w+A[2]*v+D[2]*u-1.34*u*w-.737*v*u-.324*v*w-.932*centre];
}
function pattern(u,v,n){
 if(n===14){
  if(u<.071||u+v>.929)return sea;
  if(v<.071||v>.364&&((u-.304)/.142)**2+((v-.364)/.178)**2<1)return sun;
  if(v<.316&&v>.277&&u>.148&&u<.466)return C.blue;
  return C.cloud;
 }
 if(u<.034)return sea;
 if(u<.063)return C.ochre;
 if(u<.084)return sea;
 if(v<.031)return sienna;
 if(v<.051)return C.ochre;
 if(v<.106)return sun;
 if(u+v>.963)return sea;
 if(u+v>.939)return white;
 if(u+v>.91)return sea;
 if(v>.734)return C.ochre;
 if(u>.766)return C.flax;
 return Math.floor(u*8)%3===1?C.cloud:white;
}
function patch(k,u,v,w,h,slant,mat,s){
 const n=10;
 const at=(i,j,d)=>panel(u+i*w+j*h*slant,v+j*h-i*w*slant,.017*s+d*s);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n;
  strip(k,at(x,y,0),at(x+.1,y,0),at(x+.1,y+.1,0),at(x,y+.1,0),mat);
 }
 // Small crosses along the four turned edges catch raking sunlight.
 for(let j=0;j<4;j++)for(let i=0;i<9;i++){
  const a=(i+.684)/9.37;
  const p=(t,r)=>j%2?at(j===1?.968+r:.032+r,a+t,.004):at(a+t,j===0?.036+r:.964+r,.004);
  k.rod(p(-.016,-.029),p(.023,.025),.006,C.cloud,4);
  if(i%3===0)k.rod(p(.016,-.029),p(-.023,.025),.006,C.cloud,4);
 }
}
// The ferrymen's flag is pieced from the same cloth as the reef band.
function brand(k,s){
 const n=lod(k,5,14,30),p=(x,y)=>panel(.304+x*.142,.364+y*.178,s*lod(k,.013,.022,.013));
 for(let i=0;i<n;i++){
  const a=PI*i/n,b=PI*(i+1)/n;
  for(let row=0;row<6;row++){
   const r=row/6,t=(row+1)/6;
   const A=p(r*cos(a),r*sin(a)),B=p(t*cos(a),t*sin(a)),C=p(t*cos(b),t*sin(b));
   if(row===0)k.face([A,B,C],sun);
   else strip(k,A,B,C,p(r*cos(b),r*sin(b)),sun);
  }
 }
 for(let j=0;j<2;j++)for(let i=0;i<n;i++){
  const q=(v,d)=>p((v/n-.5)*(j?2.3:2.61),.081*sin(v/n*2*tau)-.203-.235*j+d*(.47+.53*sin(v/n*PI)**.6));
  strip(k,q(i,0),q(i+1,0),q(i+1,-.117),q(i,-.117),j===0?sea:C.blue);
 }
}
function linen(k){
 const fine=k.detail===2,n=lod(k,14,36,54);
 for(let i=0;i<n;i++)for(let j=0;j+i<n;j++){
  const u=i/n,v=j/n,t=1/n;
  const p=panel(u,v),q=panel(u+t,v),r=panel(u,v+t);
  k.face([p,q,r],pattern(u+t/3,v+t/3,n));
  if(i+j+1<n)k.face([r,q,panel(u+t,v+t)],pattern(u+2*t/3,v+2*t/3,n));
 }
 for(let i=0;i<7;i++){
  const a=panel(i/7,0),b=panel((i+1)/7,0);
  k.block((a[0]+b[0])/2,(a[1]+b[1])/2-.042,1.02,.473);
 }
 if(!k.detail)return;
 for(const s of sides){
  brand(k,s);
  if(!fine)continue;
  // Fell seams down individual cloths. The rope follows the same curves
  // as the triangulated edge; it never hangs across a flat backing card.
  for(let j=1;j<8;j++){
   const u=j/8;
   const v=i=>.014+(1-u-.025)*i/28;
   for(let i=0;i<28;i++){
    const m=i%2?seam:stripe;
    strip(k,panel(u,v(i),s*.006),panel(u+.0027,v(i),s*.006),panel(u+.0027,v(i+1),s*.006),panel(u,v(i+1),s*.006),m);
   }
  }
  if(s<0){
   patch(k,.491,.135,.107,.151,-.22,sienna,s);
   patch(k,.152,.596,.097,.091,.147,C.flax,s);
   patch(k,.752,.079,.086,.078,.06,sea,s);
  }else{
   patch(k,.446,.331,.078,.112,.152,C.ochre,s);
   patch(k,.086,.175,.14,.102,-.213,C.flax,s);
  }
 }
 for(let j=0;j<3;j++){
  const p=t=>j===0?panel(t,0):j===1?panel(0,t):panel(t,1-t);
  line(k,Array.from({length:n+1},(_,i)=>p(i/n)),.022,C.cord,fine?6:4);
 }
 if(!fine)return;
 for(let i=0;i<9;i++){
  const p=panel(.084+i*.088,.053);
  hoop(k,...p,.041,.043,.012,C.brass,'y',12);
  const [x,y,z]=p;
  line(k,[[x,y+.022,z],[x-.021,y-.04,z],[x+.026,y-.073,z-.182],[x-.013,y-.044,z-.292-.062*sin(i*.871)]],.013,C.cord);
 }
 // A row of ties runs between the luff and a separate stay.
 for(let i=0;i<=10;i++){
  const u=i/10,p=panel(.024,u*.946+.016),q=point(B,A,u);
  q[0]-=.117;
  const [x,y,z]=p;
  hoop(k,x,y-.014,z,.043,.041,.011,C.brass,'y',10);
  line(k,[p,[q[0],q[1]-.028,q[2]],q,[x,y+.028,z]],.016,C.hemp);
 }
}

function spar(k,x,y,h,r){
 const g=k.g(x,y),fine=k.detail===2;
 k.circle(x,y,r+.168);
 k.post(x,y,g-.147,h-g+.147,r,C.bark,lod(k,5,9,14),.108);
 if(!k.detail)return;
 k.post(x,y,g-.096,.386,r+.152,C.darkStone,9,r+.093);
 k.post(x,y,g+.254,.149,r+.057,C.brown,10);
 k.post(x,y,h-.108,.131,.14,C.brown,10);
 k.post(x,y,h+.017,.208,.127,C.brass,10,.023);
 if(fine){
  for(const type of [0,1])for(let i=0;i<5;i++){
   const z=type?h-.517+i*.047:g+.611+i*.042;
   k.post(x,y,z,.041,type?.139:r+.017,i===1?C.red:C.hemp,10);
  }
  for(const s of sides)k.rod([x,y,g+.286],[x+.201*s,y,g+.286],.031,C.brass,6);
 }
}

function rigging(k){
 spar(k,-3.901,.201,7.019,.188);
 spar(k,4.008,.194,2.716,.166);
 const ties=[[-5.386,.517,0],[-3.661,2.749,0],[5.591,.597,1]];
 for(const [x,y,right] of ties){
  const a=right?4.008:-3.901,b=.195,h=right?2.195:6.489;
  const low=k.g(x,y),v=[x,y,low+.473],top=[a,b,h];
  k.circle(x,y,.209);
  k.post(x,y,low-.147,.784,.13,C.old,lod(k,4,6,10),.114);
  const p=point(v,top,min(1,1.75/max(.7,h-low-.473)));
  k.block((p[0]+x)/2,(p[1]+y)/2,.188,Math.hypot(p[0]-x,p[1]-y)+.124,Math.atan2(p[0]-x,p[1]-y));
  if(!k.detail)continue;
  sag(k,v,top,.032,right?.026:.078,C.hemp);
  if(k.detail===2)for(let j=0;j<3;j++)k.post(x,y,low+.381+j*.042,.041,.151,j?C.hemp:C.barkCord,9);
 }
 for(const [p,q] of [[A,[-3.898,.211,6.677]],[B,[-3.898,.211,1.248]],[D,[4.01,.169,2.199]]]){
  line(k,[p,q],.036,C.hemp,k.detail?6:3);
  if(k.detail===2){
   hoop(k,...p,.072,.063,.024,C.brown);
   k.rod([q[0],q[1]-.271,q[2]],[q[0],q[1]+.197,q[2]],.048,C.pine,8);
  }
 }
 if(!k.detail)return;
 k.rod([A[0]-.119,A[1],A[2]],[B[0]-.119,B[1],B[2]],.024,C.hemp,7);
 k.rod([-3.79,-.097,1.468],[-4.21,-.097,1.416],.047,C.brown,8);
 k.rod([-3.885,.156,1.412],[-3.957,-.138,1.443],.052,C.iron,7);
 if(k.detail===2){
  line(k,[A,[-3.97,-.061,6.73],[-4.006,-.132,1.432]],.022,C.cord,6);
  for(let j=0;j<4;j++)hoop(k,-3.999,-.137-j*.039,1.067,.169-.013*j,.413-j*.021,.021,C.hemp,'y',22);
 }
}
function spindle(k,x,y,z,h,r,mat){
 const p=(t,s,m)=>[t*h,s*r,m];
 lathe(k,x,y,z,[p(0,0),p(0,1,C.bark),p(.123,1,C.pine),p(.128,.836,C.ash),p(.863,.832,mat),
  p(.871,1,C.ash),p(.96,1,C.pine),p(.966,.182,C.ash),p(.77,.165,C.tar),p(.767,0,C.tar)],12);
 for(let j=0;j<8;j++)k.post(x,y,z+h*(.164+j*.084),.013,r*(.834+.04*sin(j)),mat,12);
}
function sewing(k){
 const a=bench(k,2.889,.919,.778,C.ash),fine=k.detail===2;
 k.circle(-1.804,.02,.349);
 if(!k.detail)return;
 // A partly unrolled bolt passes over the near edge, its free corner
 // almost touching the grass. A wooden seam rubber weighs it down.
 const fold=(i,j)=>{
  const u=i/14,v=j/10,d=max(v-.7,0);
  return [-.848+u*.837+.052*sin(v*6),.245-min(v,.7)*1.082-.235*d,
   .047-.664*(d/.3)**.809+.023*sin(i*1.628+v)-.139*d*cos(i*.566)];
 };
 for(let i=0;i<14;i++)for(let j=0;j<10;j++)strip(a,fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1),i===1||i===12?C.blue:C.cloud);
 a.rod([-.901,.289,.108],[.091,.289,.108],.119,C.flax,14);
 const h=k.g(-1.804,.02)-.035;
 hamper(k,-1.804,.02,h,.313,.416);
 if(!fine)return;
 for(let j=0;j<2;j++)a.rod([-.839+j*.739,.289,.108],[-.772+j*.739,.289,.108],.122,C.blue,14);
 a.rod([-.954,.289,.108],[-.901,.289,.108],.048,C.pine,9);
 spindle(a,.391,.172,0,.309,.121,C.red);
 spindle(a,.613,.301,0,.258,.099,C.hemp);
 spindle(a,.918,.117,0,.19,.079,C.blue);
 const thread=[];
 const stitches=[[.386,.067,.143],[.349,-.061,.017],[.236,-.21,.01],[.073,-.181,.017],[-.107,-.097,.079],[-.23,-.114,.087],[-.361,-.194,.127]];
 for(let i=1;i<stitches.length-1;i++){
  const prev=i===1?stitches[0]:point(stitches[i-1],stitches[i],.5);
  const next=i===stitches.length-2?stitches.at(-1):point(stitches[i],stitches[i+1],.5);
  for(let j=0;j<7;j++){
   const t=j/7;
   thread.push(point(point(prev,stitches[i],t),point(stitches[i],next,t),t));
  }
 }
 line(a,[...thread,stitches.at(-1)],.005,C.red,5);
 for(let j=0;j<6;j++)a.rod([-.573-j*.04,-.266-j*.01,.066],[-.591-j*.04,-.27-j*.01,.063],.006,C.red,4);
 lathe(a,1.091,-.3,.001,[[0,.049],[.024,.051,C.brass],[.034,.047,C.brown],[.103,.037,C.brass],[.115,.027,C.brass],[.117,0,C.rim]],12);
 a.rod([-.517,-.264,.078],[-.351,-.189,.126],.008,C.brass,6);
 a.rod([-1.324,-.296,.04],[-1.024,.136,.04],.041,C.bark,7,.071);
 a.ellipsoid(-1.013,.159,.057,.107,.059,.052,C.ash,9,5,-.916);
 for(let j=0;j<7;j++)hoop(a,.331+.061*j,-.271+.061*sin(j*2.143),.013+j%3*.009,.053,.053,.011,C.brass,'z',12);
 coil(a,1.207,-.026,0,.183,5,.014);
 // Brass palm guard, cuff and the thread eye on a leather pad.
 a.box(-.469,-.066,.071,.283,.206,.033,C.old,.314);
 a.post(-.459,-.066,.102,.039,.063,C.brass,12,.055);
 for(let i=0;i<8;i++)a.post(-.459+.033*cos(i*tau/8),-.066+.033*sin(i*tau/8),.14,.005,.006,C.brown,5);
}
export function tack(k){
 const a=seat(k,-.581,2.021,-.269);
 linen(a);rigging(a);
 sewing(seat(k,2.946,-1.626,.482));
}
