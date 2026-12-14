// Trained timber rose walk at the saddle above the dairy. The arch is
// aligned with the opening of the distant horse paddock. The canes turn
// horizontally along the ribs and hang from loose figure-of-eight ties.
import {tau,lod,hash,pick,turned,ring,stone,briar,finial,pot,slab,seal,paver,timber,cap,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
import {pollen} from './apiary-blooms.js';
const {PI,sin,cos,tan,abs,min,max,hypot,sqrt,ceil}=Math;
const sides=[-1,1],sun=['gilt','#e0ac44'],chestnut=['wood','#b57036'],cedar=['timber','#66341e'],
 iron=['iron','#46443c'],verdant=['cast','#487864'],boneWax=['lime','#ffeab2'],wax=['lime','#f2be58'],
 amber=['jewel','#ed9b3c'],wine=['linen','#a33326'],sand=['limestone','#e5c596'],pine=['wood','#d69948'];

const sap=['timber','#75462a'],bark=['walnut','#603c27'],hew=['wood','#9e6c43'],end=['wood','#c78850'];
const greens=['#304728','#425329','#596728','#6a7a35','#5a7633','#567334','#78954c'].map(h=>['leaves',h]);
const stem=['leaves','#524729'];
const shells=[['#a43135','#d6473e','#f6694c','#f08c70'],['#953646','#ce3c5b','#f27289','#ffadac'],['#c36b5c','#e89072','#f7bab0','#ffefe0'],['#ca831f','#eea959','#ffcf7a','#ffedad']].map(s=>s.map(h=>['linen',h]));
const w=1.764;
const ribs=[-2.866,.024,2.815];
const arch=t=>[w*sin(t),2.247+1.307*cos(t)];
function gate(k,id){
 const y=ribs[id],a=k.frame(0,y);
 const n=lod(k,6,9,16);
 for(const s of sides){
  const v=s*w,z=a.g(v,0)-.199;
  a.block(v,0,.545,.519);
  a.box(v,0,z,.533,.511,.301-z,mortar);
  a.box(v,0,.286,.543,.514,.136,sand);
  a.post(v,0,.396,2.398,.187,sap,n,.117);
  if(k.detail){
   const l=a.frame(v,0);
   l.post(0,0,.406,.152,.199,iron,8,.183);
   l.post(0,0,2.016,.114,.163,iron,n);
   l.post(0,0,2.786,.013,.115,end,n);
   l.beam([0,0,1.837],[-s*.638,0,3.219],.112,.098,hew);
   if(k.detail===2){
    for(let i=0;i<5;i++){
     const t=2.34*i+s*.899;
     l.rod([.169*cos(t),.169*sin(t),.579],[.124*cos(t+.125),.124*sin(t+.125),2.269],.019,i%2?bark:hew,4,.01);
    }
    for(const c of sides)for(const h of [.489,2.073]){
     const r=h>1?.16:.188;
     l.rod([0,c*(r-.034),h],[0,c*(r+.032),h],.035,bronze,7,.026);
    }
    l.rod([.095*s,0,2.278],[.197*s,0,2.501],.049,sap,6,.041);
   }
  }
 }
 for(let i=0;i<n;i++){
  const t=(i/n-.5)*PI,u=((i+1)/n-.5)*PI;
  const A=arch(t),B=arch(u);
  const p=(a,h=0,v=0)=>[a[0],v,a[1]+h];
  a.beam(p(A),p(B),.164,.153,hew);
  if(k.detail){
   a.beam(p(A,.137),p(B,.137),.126,.087,sap);
   if(k.detail===2){
    for(const s of sides)a.rod(p(A,0,.067*s),p(B,0,.067*s),.024,end,5);
   }
  }
 }
 if(k.detail){
  for(const s of sides){
   for(let j=0;j<6;j++){
    const t=.295*j;
    const [x,z]=arch(s*t);
    a.rod([x,-.122,z],[x,.122,z+.031],.039,bronze,6);
   }
   a.rod([1.142*s,-.083,3.194],[1.142*s,.09,3.253],.034,bronze,7);
  }
 }
}
function tie(k,p,q){
 // Two crossed loops separate the green cane from its rough support.
 if(k.detail<2)return;
 const [x,y,z]=p,[a,b,c]=q;
 const A=[x-.091,y,z],B=[a+.052,b,c],D=[x+.091,y,z],C=[a-.052,b,c];
 timber(k,[A,[x,y,z+.084],D,C,[a,b,c-.052],B,A],.013,'rope',5);
 timber(k,[C,[a-.093,b+.074,c-.113],[a-.051,b+.047,c-.195]],.012,'rope',4);
}
function frame(k){
 for(let i=0;i<3;i++)gate(k,i);
 for(const s of sides)for(let n=0;n<2;n++){
  const v=ribs[n],l=ribs[n+1],j=(v+l)/2;
  k.block(w*s,j,.324,l-v);
  k.rod([w*s,v-.237,.697],[w*s,l+.218,.77],.071,bark,6);
  k.rod([w*s,v-.144,1.696],[w*s,l+.18,1.661],.052,hew,6);
  if(!k.detail)continue;
  for(let i=1;i<=7;i++){
   const h=v+(l-v)*i/8;
   const z=k.g(w*s,h);
   k.post(w*s,h,z-.081,1.291-z+.16*hash(313*i+141*s),i%2?.043:.036,i%2?sap:hew,5,.024);
   if(k.detail===2&&i%2===1)k.rod([w*s-.081,h,.675],[w*s+.081,h,.697],.018,bronze,5);
  }
  if(k.detail===2)for(let i=0;i<7;i++){
   const p=j=>[w*s+.076*cos(PI*(i+j)),v+(l-v)*j/8,.247+i*.058+.029*sin(j*1.2+i)];
   for(let t=0;t<8;t++)k.rod(p(t),p(t+1),.026,i%2?hew:sap,5,.023);
  }
 }
 for(const t of [-1.38,-.893,-.419,0,.419,.893,1.38]){
  const [x,h]=arch(t),z=h+.087;
  if(k.detail===0&&t!==0&&abs(t)<1.3)continue;
  k.rod([x,-3.225,z],[x,3.144,z],.081,sap,7,.073);
  if(k.detail===2){
   k.rod([x,-3.237,z],[x,-3.222,z],.079,end,7);
   k.rod([x,3.141,z],[x,3.159,z],.07,end,7);
  }
 }
}
function bract(k,p,dx,dy,dz,w,m,tilt){
 const v=[cos(tilt)*w,sin(tilt)*w,.27*w],r=Math.hypot(dx,dy);
 // A folded leaflet, with the lower face turned to the light.
 const at=(a,b,g=0)=>[p[0]+dx*a+v[0]*b,p[1]+dy*a+v[1]*b,p[2]+dz*a+v[2]*b+g];
 const tip=at(1,0),left=at(.5,-1,w*.31),right=at(.5,1,w*.31);
 if(k.detail<2){k.face([p,left,tip,right],m);return}
 const spine=at(.59,0,-.014-.081*r);
 for(const flag of sides){
  const A=at(.28,.76*flag,w*.09),B=flag===1?right:left,C=at(.736,.623*flag,w*.24);
  k.face([p,A,B,spine],m);k.face([spine,B,C,tip],m);
 }
}
function rose(k,p,a,r,j,seed){
 const colour=shells[j];
 const V=(b,u,h)=>[p[0]+r*(u*cos(b)*cos(a)+h*sin(a)),p[1]+r*(u*cos(b)*sin(a)-h*cos(a)),p[2]+r*(u*sin(b)+.32*h)];
 if(k.detail<2){
  for(let t=0;t<6;t++){
   const b=t*PI/3+seed;
   k.face([p,V(b-.55,.71,.37),V(b,1,.43),V(b+.55,.71,.39)],colour[t%2+1]);
  }
  return;
 }
 const center=V(0,0,.256);
 for(let n=0;n<3;n++)for(let m=0;m<(6-n);m++){
  const b=m*tau/(6-n)+n*1.22+seed,deep=.457+.258*n;
  const w=1.047-n*.281,arc=.85*PI/(6-n);
  const B=V(b-arc*1.36,w*.814,deep*.8),C=V(b+arc*1.48,w*.727,deep*.857);
  const P=V(b-arc*.82,w*(1-.026*m),deep),Q=V(b+arc*.68,w*.97,deep+.04);
  const m0=V(b+.236,.541*w,deep*.63);
  const light=colour[max(0,3-n-(m%2))];
  k.face([p,B,m0],colour[0]);k.face([p,m0,C],colour[max(0,1-n)]);
  k.face([B,P,Q,m0],light);k.face([m0,Q,C],light);
 }
 k.rod(p,V(0,0,1.049),.177*r,colour[0],5,.118*r);
}
function cane(k,nodes,seed,colour,hand,rich=false){
 const thin=k.detail===0,full=k.detail===2;
 function leafPair(p,size,i,direction,flower){
  for(let m=0;m<(full?3:2);m++){
   const a=direction+(m-1)*1.427+hash(i+m)*.58;
   const r=size*(.768+.51*hash(i+3*m));
   const dz=r*(hash(i+4*m+11)-.6)*1.67;
   bract(k,p,cos(a)*r,sin(a)*r,dz,.439*r,pick(greens,i+5*m),a+1.526);
  }
  if(!flower)return;
  const a=direction+PI/2+(hash(i+333)-.5)*1.228,r=size*.696;
  const q=[p[0]+sin(a)*r,p[1]-cos(a)*r,p[2]+r*(hash(i-17)-.25)];
  if(full)k.rod(p,q,.009,stem,4,.005);
  else k.face([p,q,[p[0]+.072,p[1]+.062,p[2]+.02]],greens[2]);
  rose(k,q,a,full?.084+.05*hash(i+69):.149,colour,i);
  if(full&&hash(i+234)>.63)rose(k,[(p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5],a+.99,.059,colour,i+11);
 }
 if(!thin)timber(k,nodes,.019,stem,k.detail===2?5:3);
 let n=0;
 for(let j=1;j<nodes.length;j++){
  const [x,y,z]=nodes[j-1],[a,b,c]=nodes[j],len=hypot(a-x,b-y,c-z);
  if(thin){
   const r=.238,Q=[x-.07,y-.06,z-r],R=[x+.12,y+.05,z+r],U=[a+.127,b+.07,c+r],V=[a-.082,b-.096,c-r];
   const m=pick(greens,j+seed);
   k.face([nodes[j-1],Q,V,nodes[j]],m);k.face([nodes[j-1],R,U,nodes[j]],m);
   if((j+seed)%3===0)k.face([[x,y,z],[x-.165,y-.21,z+.148],[x+.168,y-.178,z+.143]],shells[colour][2]);
   continue;
  }
  const m=ceil(len*(full?(rich?8:5.25):2.61));
  for(let t=0;t<m;t++){
   const i=seed+22.042*n++;
   const l=(t+.318+hash(i)*.466)/m;
   const p=[x+(a-x)*l,y+(b-y)*l,z+(c-z)*l];
   const angle=hand-.69+hash(i+1)*1.38+(hash(i+56)>.58?PI:0);
   const f=(hash(i-56)>(rich?.54:.737));
   const length=full?.147+hash(i+17)*.14:.286+hash(i+23)*.096;
   leafPair(p,length,i,angle,f);
  }
 }
}
function climbers(k){
 for(let j=0;j<3;j++)for(const s of sides){
  const y=ribs[j],x=s*w,h=(j===0?-.18:.17);
  const f=k.frame(x,y);
  const branch=[[x+s*.293,y+h,f.g(s*.293,h)-.021],[x+.14*s,y+h,.737],[x-.006*s,y-h,1.182],[x-.161*s,y+h*.85,1.774],
    [x+.115*s,y+h,2.17],[x+.104*s,y+.78*h,2.612]];
  const top=[branch[4],[s*1.74,y+1.06*h,2.88],[s*1.37,y+.992*h,3.309],[s*.976,y+h*1.395,3.57],[s*.573,y+h*.922,3.72],[s*.338,y-h*.353,3.766],[-s*.06,y-.187,3.708]];
  if(s===-1&&j===1)top.length=4;
  if(j===2&&s<0)top.length=5;
  if(j===0&&s>0)top.push([-.37,y+.103,3.744],[-.621,y+.137,3.62]);
  cane(k,branch,47+j*7+s,j===2?3:s===1?1:0,j===0?-PI*.5:j===1?.246:PI*.5,j<1);
  cane(k,top,131+j*31+s,j===2?2:s===1?1:0,j===0?-PI*.5:PI*.5,j<1);
  if(k.detail===2){
   tie(k,[x,y,1.179],branch[2]);
   tie(k,[x,y,2.189],branch[4]);
  }
 }
 for(const s of sides)for(let j=1;j<=2;j++){
  const a=ribs[j-1],b=ribs[j],v=(a+b)*.5,x=w*s;
  for(let m=0;m<2;m++){
   const lift=m===0?.557:1.708,lane=x+trainedSide(s,m)*.189;
   const nodes=[[x-.015,a,lift+.19],[lane,a+.37,lift+.283],[lane+s*.098,a+.846,lift+.149],[lane+s*.029,v,lift+.082],
     [lane-s*.044,v+.395,lift+.14],[lane+s*.043,b-.519,lift+.339],[x,b-.001,lift+.109]];
   cane(k,nodes,93*j+m*312+s,s===1?1:m===1?3:2,s>0?0:PI,j===1&&s<0);
  }
  if(s===-1||j===2){
   const u=arch(s*.893);
   cane(k,[[u[0],a,u[1]],[u[0]+.117,a+.792,u[1]+.127],[u[0]-.072,v,u[1]-.053],[u[0]+.12,b-.362,u[1]+.063],[u[0],b,u[1]]],
    68*j+s,s>0?2:1,s>0?0:PI);
  }
 }
}
function trainedSide(s,m){return m===0?s:-s}
function dryStone(k,hand){
 const a=k.frame(hand*1.92,-2.786,0,-hand*.276),count=hand<0?7:5;
 for(let i=0;i<count;i++){
  const len=.786,x=hand*(i+.5)*len;
  const b=a.g(x,0),high=.86+.109*sin(i*4.86)-.031*i;
  a.block(x,0,.826,.633);
  a.box(x,0,b-.42,.803,.489,high+.317,mortar);
  if(!k.detail)continue;
  for(let d=0;d<4;d++){
   const height=high/4,grade=b+d*height;
   const t=hash(i+73*d)*.33+.336;
   for(const side of sides){
    const w0=side<0?t:1-t,at=x+len*(side<0?t-1:t)*.5;
    stone(a,at,.028*(hash(i*3-d)-.5),grade-.057,len*w0-.003,.529+.036*hash(i*17+d),height+.051,pick(wall,i*3+d*37+side),.031);
   }
  }
  stone(a,x,0,b+high-.062,len-.009,.618,.091,pick(wall,i*17+hand),.024);
  if(k.detail===2&&i>0&&i%3===2){
   const f=a.frame(x,0);
   for(let j=0;j<5;j++)bract(f,[.047,-.189,b+high-.083],.176*(hash(i*3+j)-.5),-.331,.166*sin(j),.061,greens[5],.05);
  }
 }
}
function fall(k){
 if(!k.detail)return;
 for(let s of sides){
  for(let j=0;j<4;j++){
   pollen(k,s*(2.436+.965*j),-3.612-.31*j,71+43*j+s,.569,.44,1.128-.131*j,9,j%3);
  }
  pollen(k,s*2.08,2.807,939+s,.451,.838,1.228,8,s<0?2:0);
 }
 if(k.detail!==2)return;
 // Worn side of the threshold. Little curled petals follow the slope.
 for(let j=0;j<107;j++){
  const o=13.728*j+32.9,x=(j%2===0?1:-1)*(.319+1.204*sqrt(hash(o))),y=-3.19+8.155*hash(o+73);
  const z=k.g(x,y)+.009,q=k.frame(x,y,z,hash(o+1)*tau);
  const c=pick(shells[x>0?1:0],o+7);
  const len=.029+hash(o-23)*.026;
  const l=[-len*.49,0,q.g(-len*.49,0)-.006];
  const m=[len*.49,0,q.g(len*.49,0)+.002];
  const n=[0,-len*.72,q.g(0,-len*.72)-.006];
  q.face([n,l,[0,.415*len,q.g(0,.415*len)+.008],m],c);
  q.face([n,l,[0,0,q.g(0,0)-.006]],c);
 }
}
export function wildRose(k){
 frame(k);
 for(const s of sides)dryStone(k,s);
 climbers(k);fall(k);
}

