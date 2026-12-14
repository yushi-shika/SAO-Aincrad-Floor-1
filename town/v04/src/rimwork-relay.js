// The second post road fell out of use. Hoof irons still hang beside
// the tethering rails. Further on, timber and moss survive from the shed.
import {c,sides,seat,bed,foot,cobbles,hoop,random,vine} from './rimwork-kit.js';
import {sag} from './watermarks-kit.js';
const {cos,sin,hypot,floor}=Math;
const rot=['walnut','#514338'],iron=['iron','#59483a'],hemp=['rope','#ad8f65'];
const beams=[rot,c.weather,c.old,['oak','#755540'],['wood','#8e7355']];
const patina=[['moss','#536236'],['moss','#626e3c'],['moss','#7a843d'],['moss','#59754e']];
const roof=[['shingle','#54524a'],['shingle','#615b4d'],['shingle','#574e43'],['shingle','#6f6250']];
function shoe(k,x,y,z,s=1){
 const f=k.frame(x,y,z);
 const n=k.detail===2?19:8;
 const p=(i,r,v)=>[.843*r*cos(i*4.482/n+2.471),v,r*sin(i*4.482/n+2.471)];
 for(let i=0;i<n;i++){
  const r=.188*s,u=.135*s;
  const a=p(i,r,-.034),b=p(i+1,r,-.034),t=p(i+1,u,-.034),v=p(i,u,-.034);
  f.face([a,b,t,v],c.bronze);
  f.face([a,b,p(i+1,r,.013),p(i,r,.013)],iron);
  f.face([v,t,p(i+1,u,.013),p(i,u,.013)],iron);
  if(k.detail===2&&i%3===1){
   const pos=p(i+.5,.163*s,-.036);
   f.rod(pos,[pos[0],-.053,pos[2]],.012*s,c.iron,6);
  }
 }
 for(const i of [0,n]){
  const [u,v,w]=p(i,.164*s,-.041);
  f.box(u,v,w-.019,.064*s,.076,.047,iron);
 }
}
function sponge(k,x,y,z,seed,r=.23){
 if(!k.detail)return;
 for(let j=0;j<(k.detail===2?7:2);j++){
  const a=random(j+seed),b=random(1.21*j-seed),w=r*(.3+a*.63);
  k.ellipsoid(x+cos(j*2.49)*r*b,y+sin(j*2.49)*r*b,z,w,w*.84,w*.54,patina[j%4],6,3);
 }
}
function hitch(k,x,y,rise,turn=0){
 const f=seat(k,x,y,turn);
 // Rough hewn wood with a shallow windward bevel and a cast end cap.
 const b=f.g(0,0),w=.244;
 f.block(0,0,.387,.387);
 f.box(0,0,b-.116,.401,.401,.36,c.darkStone);
 f.box(0,0,b+.226,w,w,rise-.218,c.old);
 if(k.detail){
  f.box(0,0,b+.233,w+.049,w+.056,.129,iron);
  f.box(0,0,b+rise-.109,w+.057,w+.056,.108,c.old);
  f.post(0,0,b+rise,.128,.222,rot,4,.091);
  f.box(0,-.135,rise-.419,.126,.047,.232,iron);
  f.rod([0,-.142,rise-.338],[0,-.215,rise-.338],.027,c.bronze,7);
  hoop(f,0,-.201,rise-.446,.105,.117,.019,iron);
  sponge(f,.048,.039,b+.215,x+y,.142);
 }
 return rise+k.g(x,y);
}
function rail(k,length=5.16,fallen=false){
 const t=[];
 for(const s of [-1,0,1]){
  const x=s*length*.5,h=hitch(k,x,0,fallen&&s===1?.705:1.428+.069*sin(s*7),s*.075);
  t.push([x,-.059,h-.202]);
 }
 for(let i=0;i<2;i++){
  const a=t[i],b=t[i+1];
  k.beam(a,b,.163,.135,i?c.weather:c.old);
  const l=hypot(a[0]-b[0],a[2]-b[2]);
  const mid=[(a[0]+b[0])*.5,-.082];
  k.block(...mid,l,.217);
  if(k.detail){
   const p=t=>[a[0]*(1-t)+b[0]*t,-.081,a[2]*(1-t)+b[2]*t];
   for(const f of [.07,.89]){
    const [x,y,z]=p(f);
    k.box(x,y,z-.083,.064,.214,.181,iron);
    k.rod([x,-.19,z],[x,-.218,z],.027,c.bronze,7);
   }
   const [x,y,z]=p(.586);
   sponge(k,x,y,z+.067,41+i,.126);
  }
 }
 if(k.detail){
  const a=t[0],b=t[1];
  sag(k,[a[0],-.204,a[2]-.29],[b[0],-.206,b[2]-.299],.018,.42,hemp,16);
  const x=a[0]+.157,z=a[2];
  for(let i=0;i<4;i++)hoop(k,x+i*.043,-.122,z-.22,.182,.339,.021,hemp,'x',16);
 }
}
function trough(k,length,d,h,broken=false){
 const w=length*.5;
 k.block(0,0,length,d+.071);
 for(const s of sides){
  bed(k,s*(w-.351),0,.319,d+.169,.274,c.darkStone,false);
  k.box(s*(w-.069),0,.264,.141,d-.022,h-.26,c.old);
 }
 k.box(0,0,.217,length-.196,d-.106,.113,c.old);
 for(const s of sides){
  const y=(d*.5-.056)*s;
  k.box(0,y,.264,length-.071,.118,(h-.255)*.59,rot);
  if(!broken||s>0)k.box(0,y,h-(h-.255)*.389,length-.061,.113,(h-.255)*.391,c.weather);
  else{
   k.box(-.611,y,h-.202,length-1.282,.113,.19,c.weather);
   k.beam([w-1.192,y,h-.088],[w-.023,y-.094,.471],.12,.195,c.old);
  }
  if(k.detail)for(const t of sides)k.box((w-.201)*t,y,.241,.064,.159,h-.223,iron);
 }
 if(!k.detail)return;
 k.box(0,0,.337,length-.242,d-.22,.048,c.pitch);
 for(let j=0;j<11;j++){
  const x=(random(j+8.21)-.5)*(length-.681),y=(random(81*j+281)-.5)*(d-.494);
  k.ellipsoid(x,y,.464,.251,.173,.122,patina[j%4],7,3);
  if(k.detail===2)for(let u=0;u<8;u++){
   const a=2.37*u+j,v=.295*random(j*43+u),r=.109+.083*random(u-3*j);
   k.face([[x-.026,y,.459],[x+.026,y,.459],[x+r*cos(a),y+r*sin(a),.658+v]],patina[u%4]);
  }
 }
 for(const s of sides)vine(k,s*(w-.519),-d/2,h-.087,.467+.082*s,6+s);
}
function tie(k){
 rail(seat(k,-.982,.451,-.042),6.08,true);
 const p=seat(k,2.88,-1.446,-.369,2.963,.917);
 trough(p,2.973,.883,.817,true);
 const f=seat(k,-3.219,-2.537,.12);
 foot(f,0,0,2.425,.212,c.old);
 f.box(0,0,2.376,.315,.316,.117,rot);
 f.post(0,0,2.489,.171,.226,c.old,4,.062);
 f.box(0,-.139,1.571,.684,.088,.706,c.weather);
 if(k.detail){
  f.box(0,-.188,1.609,.591,.034,.628,['wood','#40524c']);
  shoe(f,0,-.213,1.965,1.401);
  for(const s of sides)f.rod([s*.211,-.21,1.691],[s*.211,-.239,1.691],.024,c.bronze,6);
  vine(f,-.299,-.182,2.249,.429,8);
 }
 cobbles(k,-1.003,-2.146,2.89,1.879,-.103,528);
}
// A missing roof bay exposes split purlins. Every surviving shake bears
// on real boards, with gaps where the low ridge has fallen away.
function brokenRoof(k){
 const h=3.302;
 for(const s of sides){
  const edge=s*2.079;
  for(const x of [-3.352,-2.485,-1.625,-.816,.009,1.158,2.611]){
   const broken=x>.1,q=broken&&x>2?.53:1;
   const H=broken?h-.349:h;
   k.beam([x,0,H],[x,edge*q,H-q*1.059-.064],.147,.164,rot);
  }
  const p=(x,t,v)=>[x,t*edge,h-t*1.059-.023*x+v];
  for(let j=0;j<5;j++){
   const t=(j+.261)/5;
   const lo=p(-3.488,t,0),hi=p(j===2?1.754:.225+.29*random(j),t,0);
   k.beam(lo,hi,.147,.124,c.old);
  }
  k.face([p(-3.402,0,.052),p(.105,0,.052),p(.105,1,.052),p(-3.402,1,.052)],rot);
  if(!k.detail)continue;
  for(let i=0;i<14;i++){
   for(let j=0;j<6;j++){
    const seed=i*18+j+49*s;
    if(i>10&&random(seed)>.77)continue;
    const x=-3.558+i*.297,t=j/6,q=t+.168+.027*random(seed);
    const a=p(x,t,.077),b=p(x+.284,t,.077),d=p(x,q,.114),v=p(x+.284,q,.114);
    const mat=roof[floor(4*random(seed+142))];
    k.face([a,b,v,d],mat);
    k.beam(d,v,.018,.038,rot);
    if(random(seed+44)>.888)sponge(k,d[0]+.114,d[1],d[2],seed,.127);
   }
  }
 }
 k.box(-1.303,0,3.322,4.805,.214,.143,rot);
 k.beam([.009,0,3.331],[2.882,0,2.913],.218,.206,c.old);
 k.beam([1.143,-1.752,1.977],[2.884,-1.752,1.871],.231,.208,rot);
}
function relay(k){
 const f=seat(k,-.573,1.348,-.117,6.446,3.627);
 for(const t of sides){
  const y=t*1.76;
  for(const x of [-3.216,0,2.794]){
   foot(f,x,y,x>0?1.95:2.489,.208,c.old);
   if(k.detail&&x<=0)f.beam([x,y,1.722],[x+(x<0?.617:-.617),y,2.331],.134,.141,c.bark);
  }
  f.box(-1.618,y,2.271,3.769,.233,.189,rot);
  f.beam([0,y,2.329],[2.96,y,1.893],.174,.229,c.weather);
 }
 for(const x of [-3.216,0,2.794]){
  f.box(x,0,x>0?1.838:2.266,.19,3.596,.171,c.bark);
  f.box(x,0,x>0?1.929:2.411,.196,.213,x>0?1.031:.962,rot);
 }
 brokenRoof(f);
 f.block(-.19,1.742,6.238,.217);
 f.block(-3.226,0,.241,3.623);
 // The collapsed roof bay remains fenced off, but visitors can stand
 // under the intact one, between the post and the manger.
 f.block(1.432,0,2.954,3.549);
 for(let j=0;j<5;j++){
  f.box(-1.61,1.772,.342+.298*j,3.139,.148,.264,beams[j]);
  f.box(-3.216,0,.379+.267*j,.136,3.51,.221,beams[4-j]);
  if(j<3)f.box(1.42,1.769,.347+.292*j,2.916,.154,.242,c.old);
 }
 f.beam([-3.213,1.641,.33],[-.015,1.641,1.778],.129,.142,rot);
 for(const y of [-1.726,1.347])f.box(1.393,y,.601,2.75,.169,.176,c.old);
 f.beam([.083,-1.759,1.749],[2.864,-1.759,.54],.139,.177,rot);
 f.beam([1.673,1.697,.887],[2.665,-1.706,.749],.169,.153,rot);
 for(let j=0;j<5;j++){
  const x=.177+.471*j;
  f.beam([x,-1.19,f.g(x,-1.19)-.037],[x+.47,1.645,1.442-j*.151],.356,.115,beams[j]);
 }
 if(f.detail){
  for(const [x,h] of [[-3.191,2.127],[-1.959,.677],[-.101,1.381],[2.792,1.658]])vine(f,x,-1.884,x<0?2.423:1.871,h,23+x);
  for(let j=0;j<5;j++)sponge(f,.278+.481*j,-1.728,.694,j,.139);
  f.box(-1.589,1.621,1.182,.716,.096,.7,c.old);
  shoe(f,-1.589,1.556,1.557,1.55);
  hoop(f,-.02,-1.947,1.351,.111,.144,.026,iron);
  f.rod([0,-1.821,1.483],[0,-1.976,1.483],.041,c.bronze,8);
 }
 trough(seat(f,-1.634,.966,-.032,2.558,.828),2.577,.818,.804);
 rail(seat(k,2.861,-3.933,.147),4.413);
 const r=seat(k,-4.941,-2.599,-.614,2.633,.857);
 trough(r,2.603,.87,.776,true);
 cobbles(k,-1.911,-2.249,1.913,4.052,-.148,61);
}

export const oldPost=[
 {id:'field_tie',name:'古い馬つなぎ',x:-1525.749,y:1384.526,yaw:-0.17183,radius:5.95,view:[-1.773,-7.699,0.203,-0.079],
  note:'古い街道に残った蹄鉄の看板。馬をつないだ杭には、すり減った麻縄が残っています。',build:tie},
 {id:'field_relay',name:'朽ちた馬継ぎ小屋',x:-1590.458,y:1362.112,yaw:-3.215559,radius:8,view:[2.8,-9.532,-0.291,0.034],
  note:'崩れた屋根に苔が広がっています。屋根の残る側に入ると、木の飼い葉桶が見えます。',build:relay}
];
