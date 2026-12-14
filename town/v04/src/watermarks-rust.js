// The disused haul-out: a split pair of sheers, a stopped ratchet and
// the bare ribs of a boat still attached to a short, corrosion-bound chain.
import {colors as C,sides,seat,lod,grade,tau,line,hoop,lathe,point,strip,sag} from './watermarks-kit.js';
const {PI,max,min,sin,cos}=Math;
const wornRed=['wood','#8e5140'],wornBlue=['wood','#417074'];
const dry=['cedar','#927860'],wet=['wood','#61574b'],bare=['cedar','#bd9664'],corrosion=['iron','#a74f2c'];
const ox=['iron','#6b3726'],red=['iron','#b7663b'],coal=['iron','#352d27'],grey=['wood','#747366'];

// Worn ribs stop at different heights. The planks that survive lie outside
// the ribs; the last few end abruptly, leaving light through the shell.
function skeleton(k){
 const fine=k.detail===2,d=6.823;
 const keel=t=>.427*(2*t-1)**4-.057*t;
 const half=t=>.201+.984*sin(PI*t)**.767+.147*t;
 const hull=(t,s,g,offset=0)=>[d*t+.178*g*(2*t-1)**5,s*(half(t)*(.234+.766*sin(1.447*g))+offset),keel(t)+g*(1.121+.232*(2*t-1)**2)];
 let base=-Infinity;
 for(let i=0;i<=14;i++){
  const t=i/14;
  for(const s of [-1,0,1])base=max(base,k.g(d*t,s*.693*half(t))-keel(t));
 }
 const z=base+.193;
 const f=k.frame(0,0,z);
 const rows=lod(k,6,10,13);
 for(let i=0;i<7;i++){
  const t=(i+.5)/7;
  f.block(d*t,0,d/7+(i===0?.581:i===6?.462:.041),2*half(t)+.253);
 }
 for(let i=0;i<rows;i++){
  const a=i/rows,b=(i+1)/rows;
  if(k.detail)f.beam([d*a,0,keel(a)],[d*b,0,keel(b)],.225,.218,i<1?dry:wet);
  for(const s of sides){
   const n=lod(k,1,2,4);
   for(let j=0;j<n;j++){
    const l=j/n*.61,h=(j+.986)/n*.61;
    if(j>0&&i>n+1&&(s===-1||i>rows-4))continue;
    if(j===2&&s===1&&i===3)continue;
    const p=(t,u)=>hull(t,s,u,.055);
    strip(f,p(a,l),p(a,h),p(b,h),p(b,l),j===3?wornRed:j===1?wet:dry);
    if(fine){
     f.beam(p(a,h),p(b,h),.034,.035,j===3?wornRed:wet);
     const v=p(a,l+.061);
     f.rod([v[0],v[1]-.016*s,v[2]],[v[0],v[1]+.027*s,v[2]],.019,ox,6);
    }
   }
  }
 }
 for(let i=0;i<=rows;i++){
  const t=i/rows;
  for(const s of sides){
   const g=i===0?1:i===2&&s<0?.986:min(1,.782+.244*cos(i*1.877+s)+.156*sin(3*i*s));
   const p=u=>hull(t,s,g*u);
   const n=lod(k,1,4,8);
   if(!k.detail){
    const [x,y,z]=p(1);
    f.face([p(0),[x-.07,y,z],[x+.07,y,z]],grey);continue;
   }
   f.beam([d*t,0,keel(t)],p(0),.136,.122,wet);
   for(let j=0;j<n;j++)f.beam(p(j/n),p((j+1)/n),.112,.122,i%4===0?dry:grey);
   if(fine){
    const top=p(1);
    for(const sign of sides){
     const [x,y,h]=top;
     const l=.056+.082*sin(38*t+sign*1.22)**2;
     f.face([[x+sign*.053,y-.052,h],[x+sign*.053,y+.05,h],[x+sign*.044,y+.031*s,h+l]],bare);
     f.face([[x+sign*.053,y+.05,h],[x-sign*.053,y+.05,h],[x+sign*.044,y+.031*s,h+l]],C.old);
    }
   }
  }
 }
 f.beam([0,0,keel(0)-.115],[-.192,0,1.839],.199,.214,dry);
 if(k.detail){
  f.beam([-.18,0,1.685],[.698,0,.376],.153,.144,wet);
  f.beam([-.178,0,1.615],[-.203,0,1.936],.221,.232,ox);
  f.rod([-.181,-.139,1.803],[-.181,.146,1.803],.049,corrosion,8);
  f.beam([d,0,keel(1)-.027],[d+.053,0,1.054],.123,.162,wet);
  f.beam([d*.069,0,keel(.069)+.162],[d*.901,0,keel(.901)+.162],.164,.094,grey);
  hoop(f,-.252,0,1.891,.126,.144,.036,ox,'y',fine?18:8);
  if(fine){
   // Broken sea-green rubbing strip hanging from the far side.
   for(let i=0;i<6;i++)f.beam(hull(i/rows,1,.576,.095),hull((i+1)/rows,1,.576,.095),.052,.098,i===3?bare:wornBlue);
   f.beam(hull(6/rows,1,.576,.095),[4.554,1.395,.146],.052,.098,wornBlue);
   for(let i=0;i<4;i++){
    const t=.33+.0611*i,g=keel(t);
    f.box(t*d,-.088,g+.131,1.145-.081*i,.143,.061,i%2?dry:grey,.691-.325*i);
   }
  }
 }
 for(const t of [.236,.741]){
  const x=t*d,g=keel(t);
  f.block(x,0,.33,3.062);
  f.rod([x,-1.505,g-.208],[x,1.505,g-.208],.134,wet,lod(k,4,6,10));
  if(k.detail)for(const s of sides){
   const y=1.253*s,a=grade(f,x,y,.466,.393)[0];
   f.box(x,y,a-.17,.453,.369,max(.092,g-.113-a),C.darkStone);
   f.beam([x,y,g-.214],hull(t,s,.354,.031),.142,.16,dry);
   if(fine)f.rod([x,1.354*s,g-.208],[x,1.425*s,g-.208],.149,corrosion,10);
  }
 }
 return z+1.977;
}
function ratchet(k){
 const fine=k.detail===2,n=lod(k,8,16,32);
 if(!k.detail){
  lathe(k,0,0,0,[[-.072,.59],[-.072,.931,corrosion],[.072,.931,ox],[.072,.59,corrosion]],8,'x');
  k.rod([-.175,0,0],[.168,0,0],.261,ox,5);
  for(let j=0;j<6;j++){
   const q=t=>[0,.732*cos(t),.732*sin(t)];
   k.face([[0,0,0],q(j*tau/6-.136),q(j*tau/6+.136)],ox);
  }
  return;
 }
 lathe(k,0,0,0,[[-.077,.641],[-.087,.713,red],[-.077,.862,ox],[.069,.862,coal],[.079,.789,corrosion],[.08,.663,ox],[-.077,.641,corrosion]],n,'x');
 lathe(k,0,0,0,[[-.15,.092],[-.137,.237,corrosion],[.118,.237,coal],[.13,.094,ox]],n/2,'x');
 const p=(a,r,x)=>[x,r*cos(a),r*sin(a)];
 for(let i=0;i<8;i++){
  const a=i*tau/8+.191;
  k.beam(p(a,.178,0),p(a+.139,.703,0),.106,.121,i===5?corrosion:ox);
  if(fine)k.rod(p(a+.14,.719,-.105),p(a+.14,.719,.102),.038,i%2?red:coal,6);
 }
 for(let i=0;i<24;i++){
  const a=i*tau/24,b=a+.224,r=i===4||i===16?.883:.993;
  const tooth=s=>[p(a,.837,.062*s),p(a+.029,r,.062*s),p(a+.11,r,.062*s),p(b,.839,.062*s)];
  const l=tooth(-1),u=tooth(1);
  k.face(l,i%5?corrosion:red);k.face(u,i%3?ox:corrosion);
  for(let j=0;j<3;j++)k.face([l[j],l[j+1],u[j+1],u[j]],j===1?coal:ox);
 }
 if(fine){
  const a=2.321;
  k.rod(p(a,.581,.021),p(a,.581,.442),.051,corrosion,8);
  k.rod(p(a,.581,.174),p(a,.581,.477),.072,dry,10);
  k.rod(p(a,.581,.463),p(a,.581,.488),.078,coal,9);
 }
}

function winch(k){
 const fine=k.detail===2,[lo,hi]=grade(k,0,0,3.31,2.171);
 const h=hi+1.156;
 k.block(0,0,2.117,1.165);
 k.block(1.288,0,.579,2.031);k.block(-1.171,0,.274,1.421);
 for(const s of sides){
  const x=.916*s;
  k.block(x,0,.427,2.176);
  if(k.detail)k.box(x,0,lo-.147,.386,2.141,hi-lo+.367,C.darkStone);
  k.box(x,0,hi+.211,.296,.418,h-hi+.203,wet);
  if(k.detail){
   for(const t of sides){
    k.beam([x,t*.903,hi+.191],[x,t*.131,h+.04],.193,.183,dry);
    k.box(x,t*.941,hi+.203,.353,.161,.147,ox);
   }
   k.box(x,0,h-.128,.363,.588,.298,ox);
   k.box(x,0,h+.146,.381,.611,.092,corrosion);
   if(fine)for(const t of sides)k.post(x,.217*t,h+.23,.053,.041,coal,6);
  }
 }
 k.rod([-1.43,0,h],[1.457,0,h],.116,ox,lod(k,4,8,13));
 k.rod([-.761,0,h],[.761,0,h],.393,wet,lod(k,6,10,20));
 for(const s of sides)k.rod([s*.663,0,h],[s*.766,0,h],.584,ox,lod(k,7,12,24));
 ratchet(k.frame(1.162,0,h));
 if(k.detail){
  // A dropped pawl engages the intact tooth on the lower landward side.
  k.beam([1.139,-.954,hi+.262],[1.143,-.614,h-.621],.115,.135,coal);
  k.rod([.942,-.926,hi+.263],[1.224,-.926,hi+.263],.071,corrosion,8);
  k.beam([1.147,-.692,h-.719],[1.147,-.546,h-.647],.143,.109,corrosion);
  const r=.684;
  hoop(k,-1.183,0,h,r,r,.053,ox,'x',fine?24:10);
  for(let i=0;i<6;i++){
   const a=i*tau/6+.111,b=[-1.182,r*cos(a),h+r*sin(a)];
   k.rod([-1.182,0,h],b,.038,i===3?dry:corrosion,6);
  }
  const q=fine?22:9,p=[];
  for(let i=0;i<=16*q;i++){
   const a=i*tau/q;
   p.push([-.627+i*.074/q,.418*cos(a),h+.418*sin(a)]);
  }
  line(k,p,fine?.037:.047,C.barkCord,fine?6:4);
  if(fine){
   for(let i=0;i<10;i++){
    const a=tau*i/10;
    k.rod([.741,.501*cos(a),h+.501*sin(a)],[.784,.501*cos(a),h+.501*sin(a)],.031,red,7);
   }
   for(const t of sides)for(let i=0;i<4;i++){
    const y=.291*sin(i*2.712),x=t*.916+.056*cos(i*3.442);
    k.face([[x-.049,y+.21,h-.121],[x+.031,y+.21,h-.121],[x,y+.211,h-.429-.11*sin(i*4.21)]],corrosion);
   }
  }
 }
 return h;
}

function sheers(k,hook,drum){
 const fine=k.detail===2,H=5.781;
 k.block(.165,-1.621,.176,1.438,.104);
 for(const s of sides){
  const a=[s*2.13,-.234,k.g(s*2.13,-.234)-.146],b=[-s*.137,2.637,H+.601];
  const p=t=>point(a,b,t);
  k.rod(a,b,.213,s>0?dry:grey,lod(k,5,9,13),.137);
  const t=p(.174);
  k.block(t[0],t[1],.469,1.678,-.667*s);
  if(k.detail)k.box(a[0],a[1],a[2]-.083,.598,.636,.39,C.darkStone);
  if(k.detail){
   for(const u of [.061,.144,.791,.875,.938])k.rod(p(u),p(u+.018),.235-.07*u,u===.791?C.barkCord:ox,10);
   if(fine)for(const u of [.071,.148,.789,.882,.94]){
    const c=p(u);
    k.rod([c[0]-.245,c[1],c[2]],[c[0]+.243,c[1],c[2]],.034,red,6);
   }
  }
 }
 if(k.detail)k.rod([-.591,2.243,H-.23],[.591,2.243,H-.23],.083,ox,lod(k,5,9,12));
 k.rod([-.132,2.187,H-.316],[.132,2.187,H-.316],.348,C.old,lod(k,6,11,18));
 const start=[.176,-2.56,drum+.389],end=[.028,1.893,H-.177];
 if(k.detail)sag(k,start,end,.043,.091,C.hemp,14);else k.rod(start,end,.052,C.hemp,3);
 if(!k.detail){k.rod([0,2.447,H-.246],[0,2.447,hook],.046,ox,4);return}
 for(const s of sides){
  k.rod([.112*s,2.187,H-.316],[.171*s,2.187,H-.316],.354,corrosion,fine?18:9);
  k.rod([.17*s,2.187,H-.316],[.211*s,2.187,H-.316],.136,C.iron,9);
 }
 const top=H-.414,dy=top-hook;
 if(fine){
  const n=max(5,Math.round(dy/.176));
  for(let i=0;i<n;i++){
   const u=(i+.5)/n;
   hoop(k,0,2.449,hook+u*dy,.074,dy/n*.643,.023,i%3?ox:corrosion,i%2?'y':'x',12);
  }
  for(let i=0;i<7;i++)hoop(k,0,2.309+i*.026,H-.081+i*.061,.346,.284,.033,i===3?C.cord:C.barkCord,'z',15);
 }else k.rod([0,2.447,top+.18],[0,2.447,hook],.04,corrosion,6);
}
export function rust(site){
 const k=seat(site,0,0,-.151);
 const a=k.frame(.17,2.606,0,-.741);
 const hook=skeleton(a),drum=winch(k.frame(-.31,-2.561));
 sheers(k,hook,drum);
}
