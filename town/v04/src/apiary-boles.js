// Three staggered bays of south-facing bee boles. One skep is being
// plaited outside and one recess has the board, but no skep this season.
import {pollen,beds,runs,sill} from './apiary-blooms.js';
import {tau,half,hash,pick,lod,stone,slab,turned,ring,seal,briar,finial,paver,pot,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
const {cos,sin,PI,sqrt,abs,max,min}=Math;
const straw=[['rope','#ca8e43'],['rope','#ebbc62'],['rope','#d4994a'],['rope','#dbab5d'],['rope','#d9a64e']];
const hazel=['rope','#854c26'],shaft=['timber','#562614'],hay=['rope','#f8d17f'];
// A continuous rising coil with broken shadows between adjacent turns.
export function skep(k,x,y,z,r,h,seed,open=false){
 const a=k.frame(x,y,z,.07*sin(seed*8)),n=lod(k,6,9,19);
 if(!k.detail){a.post(0,0,0,h,r,straw[1],6,r*.64);return}
 if(k.detail===1){
  turned(a,0,0,0,[[0,r],[h*.57,r*.94,straw[3]],[h*.88,r*.62,straw[1]],[h,.08*r,straw[3]],[h,0,straw[3]]],n);
  a.box(0,-r,.063,r*.36,.043,.087,darkest);
  return;
 }
 const count=open?6:13,dy=h/13;
 function point(t,angle,pad=0){
  const u=max(0,(t-.42)/.58);
  const rad=r*(1.-(.025+.208*hash(seed+.33))*t)*sqrt(max(.008,1-u*u))*(1.+.018*sin(5*angle+4*t)) + pad;
  return [rad*sin(angle),-rad*cos(angle),t*h];
 }
 const a0=1.9;
 const p=(index,side)=>{
  const angle=tau*index/n+a0,t=max(0,min(.999,index/n/13)),at=point(t,angle,dy*(.115+.386*cos(side)));
  at[2]=max(.001,at[2]+.562*dy*sin(side));return at;
 };
 // The rear face of the coil rests against the darker straw core.
 a.post(0,0,0,open?h*.442:h*.64,r*.96,straw[0],n,r*.83);
 if(!open)a.post(0,0,h*.62,h*.36,r*.82,straw[0],n,r*.22);
 for(let j=0;j<n*count;j++){
  const c=pick(straw,seed*19+Math.floor(j/n)+.18);
  for(let g=0;g<4;g++){
   const t=-1.57+g*.7854;
   a.face([p(j,t),p(j+1,t),p(j+1,t+.7854),p(j,t+.7854)],g?(g===2&&j>n*2&&j<n*3&&seed%2?hazel:c):straw[0]);
  }
 }
 // Overcasting in split briar, staggered to follow the helix.
 for(let g=0;g<count;g++){
  const bands=g<9?12:g<12?10:7;
  for(let b=0;b<bands;b++){
   const angle=tau*(b+.134*g)/bands+.17;
   if(cos(angle)<-.18)continue;
   const t=(g+.53)/13;
   const start=point(t-.045,angle-.07,.15*dy),end=point(min(.998,t+.045),angle+.067,.16*dy);
   const through=point(t,angle,.598*dy);
   a.rod(start,through,.007,b%4===1?hay:hazel,4);
   a.rod(through,end,.0072,b%4===1?hay:hazel,4);
  }
 }
 if(open){
  const A=[-.24,.7,-1.27,-1.61];
  for(let j=0;j<A.length;j++)a.rod(point(.442,A[j]),point(.8,A[j]-.24,.098),.009,hay,4);
  a.post(0,0,.437*h,.024,r*.904,dark,18);
  return;
 }
 a.ellipsoid(0,0,h*.966,r*.27,r*.259,.049,straw[1],12,4);
 for(const s of [-1,1])a.rod([s*.044,0,h],[0,0,h+.06],.012,hazel,6);
 a.ellipsoid(0,-r-.039,.086,.062,.023,.042,darkest,10,5);
 a.box(.004,-r-.092,.037,.196,.192,.018,heart);
 if(seed%3!==1){
  const c=seed%3?claret:green;
  a.box(.004,-r-.184,.036,.207,.018,.023,c);
  turned(a,0,0,0,[[.943*h,.366*r],[h+.013,.22*r,c],[h+.017,0,c]],14);
 }
}
// A gapped voussoir face and integral backing; the skep sits inside the wall.
function vault(k,x,h,id,empty){
 const a=k.frame(x,0,0),r=.523,z=h+.676,n=lod(k,4,8,12),w=.747;
 a.box(0,.327,h,1.484,.243,1.35,mortar);
 a.box(0,.196,h,1.064,.036,1.163,['slate','#534237']);
 a.box(0,-.056,h-.139,1.486,1.143,.14,bone);
 if(!k.detail){
  for(let s of [-1,1])a.box(s*(w+r)/2,-.129,h,w-r,.681,1.295,pick(wall,id));
  a.box(0,-.117,z+.2,r*2,.624,.445,bone);
 }else{
  for(let j=0;j<n;j++){
   const u=PI*j/n,v=PI*(j+1)/n;
   slab(a,[[r*cos(u),z+r*sin(u)],[r*cos(v),z+r*sin(v)],[r*cos(v),z+.68],[r*cos(u),z+.68]],-.116,.66,pick(wall,j+52*id));
  }
  for(const s of [-1,1]){
   const b=a.frame(s*(w+r)/2,-.125,0);
   b.box(0,0,h,w-r,.647,1.35,mortar);
   for(let j=0;j<5;j++){
    const v=j*.264;
    stone(b,0,-.346,h+.003+v,w-r-.004,.089,.257,pick(wall,id*5+j*s),.012);
   }
   stone(b,0,-.365,z-.073,.221,.231,.086,bone,.014);
  }
  ring(a,0,-.498,z,r,.135,.144,j=>pick(wall,j*2-id),n,0,PI,k.detail===2?.003:0);
  stone(a,0,-.659,h-.132,1.383,.105,.112,bone,.018);
  if(k.detail===2){
   ring(a,0,-.577,z,r+.008,.022,.024,sugar,18,0,PI);
   slab(a,[[-.079,z+.521],[.079,z+.521],[.108,z+.747],[-.108,z+.747]],-.559,.19,ochre);
   seal(a,0,-.664,z+.628,.076,green,false);
   for(let j=0;j<3;j++)a.box((j-1)*.327,-.475,h+.001,.319,.969,.044,stave);
   a.box(0,-.953,h-.017,1.048,.056,.064,dark);
   for(let s of [-1,1]){
    a.box(.368*s,-.58,h-.184,.069,.74,.082,heart);
    a.beam([.368*s,-.858,h-.163],[.368*s,-.478,h-.421],.06,.06,heart);
   }
   for(let t of [-.36,.36])a.rod([t,-.953,h],[t,-.984,h],.013,bronze,6);
  }
 }
 if(!empty)skep(a,0,-.228,h+(k.detail===2?.044:0),.323+hash(id)*.066,.628+hash(8*id)*.253,id);
 else if(k.detail===2){
  a.post(0,-.274,h+.049,.021,.293,dark,16);
  a.post(0,-.274,h+.07,.004,.234,bronze,16);
  for(let j=0;j<8;j++)a.rod([-.37+hash(j)*.161,-.71,h+.05],[.19+hash(2+j)*.13,-.59+.19*hash(j),h+.052],.007,straw[j%5],4);
 }
}

function wallRoof(k,w,z,seed){
 const span=.961,rise=.484;
 k.box(0,0,z,w+.22,1.32,.146,shaft);
 for(let s of [-1,1]){
  k.beam([-w*.5-.2,s*span,z+.116],[w*.5+.2,s*span,z+.116],.114,.123,dark);
  const c=(x,t,b=0)=>[x,s*span*t,z+.158+rise*(1-t)+b];
  const limit=w*.5+.24;
  k.face([c(-limit,0),c(limit,0),c(limit,1),c(-limit,1)],clay[2]);
  if(!k.detail)continue;
  k.box(0,s*.95,z+.043,w+.452,.138,.039,gold);
  for(let x=-.5*w+.045;x<.5*w;x+=.487){
   k.beam(c(x,.062,-.088),c(x,1.055,-.074),.088,.121,heart);
   if(k.detail===2){
    k.rod(c(x,1.059,-.059),c(x,1.07,-.059),.025,bronze,6);
    k.beam(c(x,.059,-.082),c(x,.67,-.237),.068,.114,dark);
   }
  }
  if(k.detail===2){
   const rows=4,cols=Math.ceil(w/.248),width=2*limit/cols;
   for(let j=0;j<rows;j++){
    const t0=max(.003,j/rows-.018),t1=(j+1)/rows+.063;
    const y0=s*span*t0,y1=s*span*t1;
    for(let i=0;i<cols;i++){
     const x=-limit+(i+.5)*width,h=.034+.009*hash(i*12+j+seed);
     const a=c(x,t0,h),b=c(x,t1,h+.021);
     k.beam(a,b,width-.004,.038,pick(clay,i+3*j+seed));
     if(i+1<cols)k.rod(c(x+.5*width,t0,h+.012),c(x+.5*width,t1,h+.027),.034,pick(clay,seed*2+i+j),6,.048);
    }
   }
  }
 }
 for(let s of [-1,1]){
  const x=s*(w*.5+.045);k.face([[x,-span,z+.14],[x,span,z+.14],[x,0,z+.158+rise]],stave);
 }
 k.rod([-w*.5-.347,0,z+.16+rise],[w*.5+.347,0,z+.16+rise],.092,clay[3],lod(k,4,7,11));
}
function combPediment(k,z){
 for(let face of [-1,1]){
  const f=k.frame(0,face*.58,z,face<0?0:PI);
  const half=1.15,high=1.23;
  f.face([[-half,0,0],[half,0,0],[0,0,high]],lime);
  for(let t of [-1,1]){
   f.beam([t*(half+.06),-.087,-.04],[0,-.087,high+.046],.153,.151,heart);
   if(k.detail){
    f.beam([t*(half+.09),-.174,-.021],[0,-.174,high+.066],.038,.046,sugar);
    f.beam([t*(half+.096),-.2,-.004],[0,-.2,high+.116],.046,.041,salt);
   }
  }
  f.box(0,-.101,-.082,2.45,.198,.12,heart);
  if(k.detail){
   f.box(0,-.223,-.069,2.4,.049,.047,gold);
   seal(f,0,-.045,.459,.37);
  }
 }
 for(let t of [-1,1]){
  const p=(s,v)=>[s*t*1.372,v,z+1.305-1.38*s];
  k.face([p(0,-.86),p(0,.86),p(1,.86),p(1,-.86)],green);
  if(k.detail)for(let j=0;j<=8;j++)k.beam(p(0,-.846+j*.211),p(1,-.846+j*.211),.032,.065,salt);
 }
 k.rod([0,-.925,z+1.308],[0,.925,z+1.308],.057,bronze,7);
 finial(k,0,0,z+1.31,.097);
}
function ledge(k,x,y,yaw,count,seed,crest=false){
 const a=k.frame(x,y,0,yaw),w=count*1.498+.076,h=sill(seed,crest),z=h+1.366;
 a.block(0,-.1995,w+.239,1.591);
 a.box(0,0,-.335,w,.961,h+.17,mortar);
 for(let i=0;i<count;i++){
  const p=(i-(count-1)*.5)*1.498;
  vault(a,p,h,i+seed,seed===40&&i===0);
  if(k.detail){
   for(let b=0;b<3;b++){
    const at=b*.264+h-.91,l=b%2===0?.56:.93;
    for(let t of [-1,1]){
     const ww=(t<0?l:1.498-l),u=(t<0?-1.498+ww:1.498-ww)*.5;
     stone(a,p+u,-.526,at,ww-.014,.149,.255,pick(wall,seed+t+i*13+b*29),.016);
    }
   }
   for(let b=0;b<7;b++)stone(a,p,.492,h-.91+b*.309,1.482,.143,.302,pick(wall,seed+i*31+b*24),.014);
  }
 }
 for(let t of [-1,1]){
  const p=t*w/2;
  a.box(p,0,-.245,.195,1.09,z+.257,lime);
  if(k.detail)for(let j=0;j<7;j++){
   const dz=z/7; stone(a,p,0,dz*j,.238,1.177,dz-.009,pick(wall,j*5+seed+t),.019);
  }
 }
 stone(a,0,0,z-.044,w+.321,1.254,.11,sugar,.018);
 wallRoof(a,w+.276,z+.068,seed);
 if(crest)combPediment(a,z+.514);
 if(k.detail===2)for(let i=0;i<count;i++){
  const u=(i-(count-1)*.5)*1.498;
  paver(k.frame(x,y,0,yaw),u+.062,-1.18,.743,.44,.065*sin(i+seed),wall[(i+seed)%6],.025);
 }
}
function bench(k,x,y,yaw){
 const f=k.frame(x,y,k.g(x,y),yaw),h=.789;
 f.block(0,.034,2.112,.941);
 for(let i of [-1,1]){
  for(let j of [-1,1]){
   const u=i*.817,v=j*.273,b=f.g(u,v);
   f.box(u,v,b-.087,.103,.119,h-b+.09,heart);
   if(k.detail){
    f.box(u,v,b-.057,.118,.13,.197,dark);
    f.beam([u,v,.388],[u*.53,v,.71],.069,.087,stave);
   }
  }
  if(k.detail)f.box(0,i*.29,.659,1.891,.074,.128,dark);
 }
 if(!k.detail)f.box(0,0,h,2,.89,.065,stave);
 else for(let i=-2;i<=2;i++)f.box(0,.174*i,h,2.072,.167,.064,i%2===0?heart:stave);
 skep(f,.359,.029,h+.066,.35,.775,5,true);
 if(!k.detail)return;
 pot(f,-.663,.13,h+.065,.122,.259,sky);
 f.post(-.239,-.064,h+.065,.096,.17,hazel,12);
 if(k.detail===2){
  const c=f.frame(-.26,-.048,h+.158);
  for(let i=0;i<9;i++){
   const t=i*tau/9,x=.116*cos(t),y=.116*sin(t);
   c.post(x,y,0,.034+.005*hash(i),.062,i%2?honey:straw[1],6);
   c.post(x,y,.039,.017,.05,i%3?gold:bronze,6);
  }
  for(let j=0;j<28;j++){
   const v=-.347+hash(j+16)*.16;
   f.rod([-.9+hash(j*3)*.14,v,h+.068+.03*hash(j)],[-.185+hash(j)*.21,v-.02+.075*hash(j+2),h+.078],.009,pick(straw,j),4,.004);
  }
  for(let s of [-1,1])f.box(-.488+s*.196,-.272,h+.067,.041,.177,.051,hazel,.05*s);
 }
}

// The hooks remain at one end where a piece has just been taken down.
// The other still has a strip on it, tassels twisting in different directions.
function tenter(k,x,y,angle,w,first){
 const a=k.frame(x,y,0,angle),h=1.82;
 a.block(0,.061,w+.321,.396);
 for(let s of [-1,1]){
  const u=s*w/2,b=a.g(u,0)-.12;
  a.box(u,0,b,.126,.144,h-b+.307,heart);
  if(k.detail){
   a.box(u,0,b,.149,.15,.334,dark);
   stone(a,u,0,h+.206,.197,.18,.067,bronze,.007);
   a.post(u,0,h+.272,.099,.126,green,4,0);
   a.beam([u,0,h-.55],[u-.499*s,0,h],.057,.084,stave);
  }
 }
 for(const at of [.46,h])a.box(0,0,at-.042,w+.32,.127,.093,heart);
 if(k.detail)for(let i=0;i<=w*7;i++){
  const xx=i/7-w*.5;
  a.rod([xx,.053,h],[xx,.114,h+.044],.011,bronze,4,.008);
  if(k.detail===2)a.rod([xx,.063,.477],[xx,.116,.424],.011,bronze,4,.008);
 }
 const n=lod(k,5,11,32),limit=w*(first?.45:.235);
 const hue=first?[['linen','#ddc696'],['linen','#c4733c']]:[['linen','#577679'],['linen','#bfd4ad']];
 function point(i,v){
  const t=i/n;
  const u=w*.5-.07-t*2*limit,slack=sin(PI*t)*sin(PI*v);
  return [u,.047+slack*.184+.023*sin(t*53+v*2)*sin(PI*v),.46+v*1.36-.038*sin(t*PI)+.018*cos(t*31.)*sin(v*PI)];
 }
 const bands=!k.detail?[0,.145,.862,1]:[0,.04,.073,.119,.131,.154,.42,.69,.876,.905,.93,.967,1];
 for(let i=0;i<n;i++){
  for(let j=1;j<bands.length;j++){
   const v=bands[j-1],b=bands[j];
   a.face([point(i,v),point(i+1,v),point(i+1,b),point(i,b)],!k.detail?(j===2?hue[0]:hue[1]):j===2||j===4||j===9||j===11?hue[1]:hue[0]);
  }
  if(k.detail===2){
   const p=point(i,0),q=point(i,1);
   a.rod(p,[p[0]+.013*sin(i*2),.148,.321-.078*hash(i+6)],.008,white,4,.005);
   a.rod(q,[q[0],.088,h+.025],.008,white,4);
  }
 }
}

export function beeWall(k){
 for(const row of runs)ledge(k,...row);
 bench(k,3.13,-2.076,-.354);
 const basket=k.frame(-4.18,-1.55,k.g(-4.18,-1.55));
 tenter(k,.82,4.13,3.124,3.98,true);
 tenter(k,5.18,3.1,3.80,2.92,false);
 basket.circle(0,0,.43);
 pot(basket,0,0,0,.332,.516,green);
 if(!k.detail)return;
 for(const q of beds)pollen(k,...q);
 briar(k,[[-6.89,-.53,-.09],[-6.75,-.48,.62],[-6.57,-.5,1.53],[-6.45,-.35,2.46],[-6.14,.02,2.67],[-5.7,.27,2.51],[-5.36,.32,2.32]],17);
 briar(k,[[-1.46,2,-.12],[-1.52,2,.49],[-1.43,1.96,1.49],[-1.32,1.95,2.07],[-.98,1.89,2.38],[-.48,1.64,2.47],[.16,1.58,2.42],[.44,1.58,2.26]],12);
 briar(k,[[3.69,2.11,-.11],[3.76,1.99,.83],[3.66,1.88,1.79],[3.59,2.02,2.1],[3.63,2.22,2.56],[4.24,1.85,2.36]],38);
 briar(k,[[1.63,3.22,-.03],[1.52,3.22,.74],[.8,3.27,1.4],[.46,3.17,2.07],[.72,3.22,2.43],[1.77,3.27,2.56],[2.53,3.16,2.23],[2.74,3.1,1.89]],27);
 for(let j=0;j<6;j++){
  const x=.14*sin(j*54),y=.14*cos(j*54);
  basket.rod([x,y,.38],[.38*sin(j*5.94),.234*cos(j*3.09),.67+hash(j+78)*.41],.021,stave,5,.012);
 }
}

