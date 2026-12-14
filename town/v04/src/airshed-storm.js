// Old cloud-watch above the southeast road. The bell is too far away
// here. The road can read a reversible cone from either side of the hill.
import {m,lathe,line,hoop,sides,tau,lod,grade,strip,rivet,worn,bind,grit} from './airshed-kit.js';
import {sag} from './watermarks-kit.js';
const {cos,sin,PI}=Math;
export const cloudYaw=-2.297;
const dark=['glass','#122734'],silver=['iron','#c8c7ac'],hide=['walnut','#6b3e28'];
const black=['linen','#354457'],madder=['linen','#a93825'];
// Three spread legs with independently driven iron feet. The round table
// lies level over a 6% slope. For the near view, add screw feet and braces.
function tripod(k){
 const h=.942,n=lod(k,6,9,15);
 const legs=[];
 for(let j=0;j<3;j++){
  const a=tau*j/3+.173,f=k.frame(0,0,0,a);
  const dz=f.g(0,.558),p=[0,.558,dz-.083],q=[0,.239,h-.062];
  f.beam(p,q,.083,.074,m.oak);
  if(k.detail){
   const at=t=>[0,.558-.319*t,p[2]+(q[2]-p[2])*t];
   f.beam(p,at(.193),.099,.09,m.iron);
   f.beam(at(.71),at(.806),.092,.091,m.hammer);
   f.beam(at(.872),at(1.008),.105,.097,m.marine);
   f.rod([-.064,.251,h-.098],[.064,.251,h-.098],.019,m.brass,8);
   const [u,v,w]=at(.342);
   legs.push([sin(a)*v,cos(a)*v,w]);
   if(k.detail===2){
    f.beam(at(.303),at(.37),.101,.094,hide);
    f.box(0,.235,h-.013,.084,.074,.066,m.hammer);
    f.post(0,.235,h+.041,.074,.029,m.brass,10);
    for(let i=0;i<5;i++)f.post(0,.235,h+.052+i*.009,.003,.032,m.brown,10);
    worn(f,0,.558,.165,.131,.315,77+j,m.grey,.048);
   }
  }
 }
 k.circle(0,0,.563);
 k.post(0,0,h-.086,.082,.319,m.heart,n,.35);
 if(!k.detail)return;
 for(let i=0;i<3;i++){
  k.beam(legs[i],[0,0,.367],.031,.044,m.bark);
  if(k.detail===2)sag(k,legs[i],legs[(i+1)%3],.008,.071,m.barkCord,9);
 }
 k.post(0,0,.305,.089,.055,m.hammer,8,.071);
 if(k.detail===1)k.post(0,0,h-.023,.133,.198,m.brown,7);
 else{
  k.post(0,0,h-.023,.133,.097,m.marine,16,.067);
  k.post(0,0,h-.021,.029,.353,m.dry,24);
  k.post(0,0,h+.004,.021,.317,m.oak,24);
  for(let i=0;i<6;i++){
   const a=i*tau/6;
   rivet(k,.292*sin(a),.292*cos(a),h+.024,.014,'z');
  }
 }
}
const polar=(r,a,z)=>[r*sin(a),r*cos(a),z];
function etch(k,r,w,h,col){
 for(let i=0;i<64;i++){
  const A=i*tau/64,B=(i+1)*tau/64;
  k.face([polar(r,A,h),polar(r+w,A,h),polar(r+w,B,h),polar(r,B,h)],col);
 }
}
// A dark reflecting plate, read against three rings and eight bearings.
// Only the existing sky shader supplies the image. Nothing is drawn on
// the mirror to imitate a cloud. The caliper tip can be seen against it.
function mirror(k){
 const f=k.frame(0,0,1.044);
 if(!k.detail){f.post(0,0,-.112,.12,.451,m.marine,9);return}
 const n=k.detail===2?64:20;
 lathe(f,0,0,0,[[-.028,0],[-.028,.316,m.brown],[-.012,.42,m.hammer],[.014,.45,m.marine],
   [.047,.451,m.marine],[.069,.442,m.brass],[.07,.409,m.oxide],[.062,.405,m.brown],
   [.064,.38,m.chalk],[.054,.375,m.enamel],[.054,0,dark]],n);
 for(const s of sides){
  f.rod([s*.425,0,.034],[s*.481,0,.034],.023,m.hammer,8);
  f.rod([s*.484,-.093,.035],[s*.484,.093,.035],.021,m.dry,7);
 }
 const a=f.frame(0,0,.054);
 a.box(.389,-.064,.008,.071,.091,.049,m.hammer);
 a.post(.39,-.066,.048,.209,.018,m.brown,8);
 a.rod([.395,-.063,.197],[.137,-.203,.167],.012,m.brass,7,.008);
 a.ellipsoid(.137,-.203,.167,.021,.021,.023,m.brass,8,5);
 if(k.detail<2)return;
 for(const [r,w] of [[.089,.0023],[.192,.003],[.293,.0037],[.364,.0028]])etch(a,r,w,.002,silver);
 etch(a,.408,.006,.017,m.sun);
 // The red point is true north. It is not aligned with the cabinet.
 for(let j=0;j<64;j++){
  const t=-cloudYaw+j*tau/64,big=j%8===0;
  const r=big?.359:j%2?.386:.378;
  const p=(w,l,h)=>polar(l,t+w,h);
  const c=!j?madder:big?m.marine:m.brown;
  a.face([p(-.008,.404,.012),p(.008,.404,.012),p(.007,r,.012),p(-.007,r,.012)],c);
  if(big){
   a.face([p(-.005,.358,.003),p(.005,.358,.003),p(.019,.018,.003),p(-.019,.018,.003)],silver);
   a.face([p(0,.314,.004),p(-.042,.354,.005),p(.042,.354,.005)],j?m.sun:m.red);
   rivet(a,...p(0,.426,.016),.009,'z');
  }
 }
 a.post(0,0,.001,.005,.016,m.bone,10);
 for(let i=0;i<13;i++)a.post(.39,-.066,.071+.009*i,.003,.021,i%4===0?m.brass:m.iron,9);
 a.post(.39,-.066,.182,.044,.03,m.oxide,10);
 a.post(.39,-.066,.232,.03,.036,m.hammer,10,.028);
 a.rod([.39,-.089,.204],[.39,-.121,.204],.014,m.brass,8);
 for(const s of sides)a.ellipsoid(.39+.018*s,-.121,.204,.017,.008,.011,m.brass,7,4);
 // Removable spring clips. One has been replaced with bright new brass.
 for(let j=0;j<3;j++){
  const b=a.frame(0,0,0,.47+j*tau/3);
  b.box(0,.41,.018,.052,.071,.009,j?m.hammer:m.sun);
  rivet(b,0,.424,.028,.008,'z');
 }
}
// The signal has the same eye at each end. Inverting the canvas shape
// changes what a walker sees, even against the bright bank of cloud.
function signal(k){
 const n=lod(k,7,14,32),rows=k.detail===2?12:k.detail?5:3;
 const at=(u,t,d=0)=>{
  const a=u*tau,r=.023+.319*t+d+.016*sin(a*8+t)*sin(t*PI);
  return [r*sin(a),r*cos(a),1.939-.734*t+.017*sin(5*a)*t*(1.-t)];
 };
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
  const u=i/n,v=(i+1)/n,t=j/rows,s=(j+1)/rows;
  const c=t<.21?black:t>.794?black:t>.619?m.cloud:madder;
  strip(k,at(u,t),at(v,t),at(v,s),at(u,s),c);
 }
 const tip=1.205;
 if(k.detail){
  hoop(k,0,0,tip,.343,.343,.016,m.bark,'z',n);
  hoop(k,0,0,1.975,.049,.057,.012,m.hammer);
  hoop(k,0,0,.948,.049,.057,.012,m.hammer);
  k.post(0,0,1.917,.039,.039,m.brass,9,.037);
 }
 for(let i=0;i<3;i++)k.rod(at(.16+i/3,1),[0,0,.968],.012,m.hemp,k.detail?5:3);
 k.rod([0,0,.923],[.036,0,k.g(.036,0)+.249],.012,m.cord,k.detail?6:3);
 const z=k.g(.036,0);
 k.post(.036,0,z-.094,.384,.058,m.dry,7);
 k.circle(0,0,.355);
 if(k.detail===2){
  for(let j=0;j<8;j++){
   const a=j/8;
   const p=Array.from({length:13},(_,i)=>at(a,i/12,.004));
   line(k,p,.0044,j%2?m.barkCord:m.ochre,4);
   const b=at(a,1);
   k.ellipsoid(...b,.021,.021,.02,m.hammer,6,4);
  }
  // Wear on the side facing the wind, with three short repairs in sail thread.
  for(const t of [.264,.295,.326]){
   const p=[];
   for(let j=0;j<11;j++)p.push(at(.33+.009*j,t+.019*sin(j*1.64),.007));
   line(k,p,.0042,m.cord,4);
  }
  bind(k,.036,0,z+.155,.061,.094,4);
  worn(k,.08,-.07,.207,.169,.134,61,m.grey,.043);
 }
}
function yard(k){
 // Remnant of the former signal arm. The old upper mortise has a
 // weather plug, while the halyard is fastened down at hand height.
 const x=.811,[lo,hi]=grade(k,x,0,.506,.473),h=2.33;
 k.circle(x,0,.262);
 k.post(x,0,lo-.132,hi-lo+.305,.253,m.darkStone,7,.204);
 k.post(x,0,hi+.155,h+.117-hi,.091,m.dry,lod(k,6,8,13),.063);
 k.beam([-.131,0,h],[x+.146,0,h+.043],.088,.106,m.heart);
 k.beam([.355,0,h-.002],[x,0,1.841],.071,.074,m.oak);
 k.rod([0,0,h],[0,0,1.995],.016,m.cord,6);
 if(!k.detail)return;
 for(const z of [hi+.23,.914,2.224,2.434])k.post(x,0,z,.054,z<1?.103:.085,m.hammer,9);
 k.post(x,0,h+.151,.076,.082,m.marine,8,.033);
 k.box(x,-.087,1.348,.061,.044,.138,m.heart);
 k.box(x,-.093,1.369,.038,.046,.103,m.pine);
 k.rod([x-.166,-.089,1.048],[x+.166,-.089,1.048],.023,m.hammer,7,.027);
 // Continuous run from the upper eye over the block and down to the cleat.
 line(k,[[0,0,2.018],[-.014,-.063,2.269],[.011,-.072,2.316],[.052,-.067,2.336],
   [.662,-.104,2.374],[.726,-.114,2.351],[.724,-.122,1.048]],.012,m.hemp,5);
 k.rod([.046,-.075,2.285],[.046,.078,2.285],.056,m.brown,10);
 if(k.detail===2){
  for(const [u,v] of [[.046,2.285],[.355,h],[.811,h+.05],[x,1.83]])rivet(k,u,-.061,v,.022);
  for(let j=0;j<3;j++)hoop(k,x,-.112-j*.016,.873-j*.019,.112,.19,.011,j===1?m.barkCord:m.hemp,'y',18);
  bind(k,x,0,.542,.092,.119,5,m.barkCord);
  for(let j=0;j<5;j++){
   const a=j*tau/5;
   worn(k,x+.258*sin(a),.243*cos(a),.148,.112,a,j+2,m.sand,.042);
  }
  grit(k,x+.085,0,.357,.418,55);
 }
}
export function cloudWatch(k){
 const glass=k.frame(-.923,-.08,k.g(-.923,-.08));
 tripod(glass);mirror(glass);
 const day=k.frame(1.012,.684,k.g(1.012,.684),-.146);
 yard(day);signal(day);
}
