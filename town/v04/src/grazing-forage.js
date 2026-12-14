import {sides,tau,seat,random,cord,ring,join,surface,lash,tuft,peg,bark,cut,willow,hemp} from './grazing-work.js';
const {sin,cos,floor,abs,min,max,round}=Math;
const straw=['#aa7537','#b4853c','#c69948','#d3a851','#e0be68','#e6cb84','#ebd68e'].map(v=>['rope',v]);
const strawFlax=['#89683e','#966e3b','#af844f','#c0965b','#d1a76a','#d9b379','#ebcf99'].map(v=>['rope',v]);
const grasses=['#90803a','#927538','#ab8f44','#bf9a45','#cda655','#dac175','#e4c97e'].map(v=>['rope',v]);
const strawTip=['rope','#eed190'];
const spow=(v,a)=>Math.sign(v)*abs(v)**a;
// Sectioned stacks with a windward face and ragged eaves. A layer is
// [height, reach X, reach Y, shift X, shift Y]. Loose straw starts
// inside the previous layer and bends under its own weight at the edge.
export function mow(k,layers,seed,kind='hay',density=40){
 const d=k.detail,rand=random(seed);
 const palette=kind==='flax'?strawFlax:kind==='meadow'?grasses:straw;
 const n=d===2?42:d===1?14:7;
 const sample=(u,t,offset=0)=>{
  const j=min(layers.length-2,floor(u)),a=u-j;
  const p=layers[j],q=layers[j+1],v=i=>(p[i]||0)*(1-a)+(q[i]||0)*a;
  const drift=seed+u*1.191;
  const wobble=d===2?.046*sin(4*t+.37*drift)+.027*cos(7*t+u)-.033*cos(14*t+seed+u*.383):.018*sin(5*t+seed);
  const x=(v(1)*(1+wobble)+offset)*spow(cos(t),.756)+v(3);
  const y=(v(2)*(1+wobble)+offset)*spow(sin(t),.756)+v(4);
  const z=v(0)+.024*sin(6*t+u*1.413+seed)+.011*cos(t*15+u*.313);
  return [x,y,z];
 };
 const end=layers.length-1,stages=d?end:3;
 const rings=[];
 let prev;
 for(let i=0;i<=stages;i++){
  const u=i*end/stages,row=ring(n,t=>sample(u,t));
  if(prev)join(k,prev,row,j=>palette[min(6,1+floor(2*u/end)+floor(rand()*2))]);
  if(i===0||i===stages)k.face(row,i===0?palette[1]:palette[5]);
  prev=row;rings.push(row);
 }
 if(d<2)return;
 // Sample the actual two faces of a loft cell. Even loose stalks begin
 // on this uneven triangulation, including at the shoulders of the load.
 const root=(u,a)=>surface(rings,u,a);
 for(let j=1;j<=end;j++){
  const r=(layers[j][1]+layers[j][2])/2;
  const count=round(density*(.54+r*.72));
  for(let i=0;i<count;i++){
   const a=tau*(i+rand())/count,w=(.021+rand()*.042)/max(.47,r);
   const m=palette[min(6,1+floor(3.4*rand())+floor(2*j/end))];
   const t0=j-.18*rand(),bend=.019+rand()*.077,twist=(rand()-.37)*.15;
   const s=root(t0,a),u=sample(j-.56,a-w,.026),v=sample(j-.56,a+w,.031);
   const mid=sample(j-.61,a+.013,.046);
   const tip=sample(j-1,a+twist,bend);
   tip[2]-=.039+rand()*.137;tip[0]+=.035;
   k.face([s,u,mid],m);k.face([s,mid,v],m);
   k.face([mid,u,tip],m);k.face([mid,v,tip],m);
   for(let l=0;l<4;l++){
    const p=a+rand()*2*w-w;
    const start=root(t0-.11,p),elbow=sample(j-.64,p+.44*twist,.04+rand()*.019);
    const e=[elbow[0]+.009*sin(p),elbow[1]-.009*cos(p),elbow[2]+.003];
    const t=sample(j-1,p+twist+.024*rand(),.036+rand()*.067);
    t[2]-=rand()*.184;t[0]+=.068;
    const tone=l===1?strawTip:palette[1+floor(rand()*6)];
    k.face([start,elbow,e],tone);
    k.face([elbow,e,t],tone);
   }
  }
 }
}
export function sheaf(k,x,y,h=.968,w=.233,seed=18,flax=true){
 const f=seat(k,x,y),d=f.detail,rand=random(seed);
 f.circle(0,0,w*1.053);
 const n=d===2?17:d===1?9:5;
 const col=flax?strawFlax:straw;
 const tie=.609*h;
 const path=(a,r,dh)=>{
  const c=cos(a),s=sin(a),u=w*c*r,v=w*s*r;
  const stem=(q,t,dx)=>[u*q+dx,v*q,h*t];
  return [[u,v,f.g(u,v)-.019],stem(.53,.44,.009),stem(.405,.609,.016),
    stem(.45,.706,.019),stem(.714,dh,.048)];
 };
 const data=ring(n,(a,i)=>path(a,.874+rand()*.116,.93+rand()*.126));
 const section=i=>data.map(p=>p[i]);
 const steps=d?[0,1,2,3,4]:[0,2,4];
 for(let j=1;j<steps.length;j++)join(f,section(steps[j-1]),section(steps[j]),i=>col[1+(i*5)%4]);
 if(d<2)f.face(section(4),col[1]);
 else{
  // Break the cut end into small fans. Each begins below the open rim.
  f.face(section(3),col[1]);
  for(let i=0;i<47;i++){
   const a=i*2.39996,r=Math.sqrt((i+.5)/47)*w*.646;
   const u=r*cos(a),v=r*sin(a),top=h*(.985+.141*rand());
   const tip=[u+.047,v,top],rs=w*(.082+.049*rand());
   const fan=ring(5,(t,j)=>[tip[0]+rs*cos(t),tip[1]+rs*sin(t),top+.034*sin(j*1.93+i)*h]);
   const start=[u*.419+.021,v*.419,.69*h];
   for(let j=0;j<5;j++)f.face([start,fan[j],fan[(j+1)%5]],col[2+(j+i)%5]);
   for(let j=0;j<5;j++)f.face([fan[j],fan[(j+1)%5],[tip[0]+.013,tip[1],top+.053*h]],col[2+(i+j)%4]);
  }
 }
 if(d===1)f.post(.016,0,tie-.032,.064,w*.44,hemp,8);
 if(d!==2)return;
 lash(f,.016,0,tie,w*.452,3,seed);
 for(let j=0;j<56;j++){
  const a=j*tau/56+.092*rand(),r=rand()*.276+.79;
  const p=path(a,r,.957+.198*rand());
  const m=col[floor(2+rand()*5)];
  for(let i=1;i<p.length;i++){
   const [u,v,z]=p[i-1],b=p[i],w=.008;
   f.face([[u-w*cos(a),v-w*sin(a),z],[u+w*cos(a),v+w*sin(a),z],[b[0]+w*cos(a),b[1]+w*sin(a),b[2]],[b[0]-w*cos(a),b[1]-w*sin(a),b[2]]],m);
  }
  const tip=p[4],dx=.035*cos(a),dy=.035*sin(a);
  if(flax){
   if(j%2===0){
    f.rod(tip,[tip[0]+dx,tip[1]+dy,tip[2]+.048],.0032,m,3);
    f.ellipsoid(tip[0]+dx,tip[1]+dy,tip[2]+.048,.013,.014,.019,col[1+j%4],5,3);
   }
  }else if(j%3===1){
   f.rod(tip,[tip[0]+dx,tip[1]+dy,tip[2]+.077],.011,col[3+j%3],5,.004);
   for(let i=0;i<4;i++){
    const t=i/4,u=tip[0]+dx*t,v=tip[1]+dy*t,z=tip[2]+.077*t;
    const s=i%2?1:-1;
    f.rod([u,v,z],[u+dx*.49+.011*s,v+dy*.49-.008*s,z+.036],.007,col[4+j%3],4,.001);
   }
  }
 }
}
function rake(k,x,y,dx,dy,h=1.794){
 const g=k.g(x,y)-.018,u=x+dx,v=y+dy;
 const length=Math.hypot(dx,dy);
 k.block(x+dx*.5,y+dy*.5,.101,length+.095,Math.atan2(dx,dy));
 k.rod([x,y,g],[u,v,g+h],.023,willow,k.detail===2?9:5,.021);
 const f=k.frame(u,v,g+h,Math.atan2(dx,dy));
 f.block(0,-.04,.841,.151);
 f.box(0,0,-.029,.836,.059,.064,'wood');
 if(k.detail){
  for(const s of sides)f.beam([0,-length*.184,-h*.184],[s*.236,0,0],.023,.029,bark);
  for(let i=-6;i<=6;i++)f.rod([i*.063,.014,0],[i*.063,-.147,.043],.013,cut,k.detail===2?6:3,.008);
  peg(f,0,-.029,0,.016);
 }
}

// Pole drying keeps the hay clear of wet soil. The lower spars can still
// be seen through the skirt from a child's height or from the slope.
function pole(k,x,y,turn,scale,seed){
 const f=seat(k,x,y,turn,1.683,1.63),d=f.detail,q=scale;
 f.block(0,0,2.526*q,2.383*q);
 const g=f.g(0,0)-.084;
 f.post(0,0,g,3.47*q-g,.099,bark,d===2?9:4,.067);
 if(d===2){
  f.post(0,0,3.462*q,.029,.066,cut,9,.057);
  lash(f,0,0,3.184*q,.089,3,-1.97);
 }
 for(const s of sides){
  for(const j of sides){
   const u=.692*q*s,v=.683*q*j;
   const b=f.g(u,v)-.064;
   f.rod([u,v,b],[u*.78,v*.704,.827*q],.073,bark,d===2?7:4,.058);
   if(d===2)tuft(f,u*1.036,v*1.106,.284,seed+s*873+j*17,s===-1);
  }
  if(d){
   f.beam([-1.13*q,.51*q*s,.668*q],[1.13*q,.51*q*s,.668*q],.124,.103,bark);
   f.beam([.52*q*s,-1.059*q,.73*q],[.52*q*s,1.059*q,.73*q],.117,.093,'wood');
  }
 }
 if(d)for(let j=-4;j<=4;j++)f.rod([-1.124*q,j*.219*q,.803*q],[1.124*q,j*.219*q,.803*q],.042,willow,d===2?7:4);
 const layers=[[.563,.97,.949],[.818,1.167,1.106],[1.267,1.269,1.069,-.061],
   [1.483,1.089,.941,-.046],[1.822,1.181,1.017,.025],[2.109,.907,.832,.027],
   [2.369,.881,.741,.034],[2.571,.68,.62,.053],[2.892,.423,.376,.045],[3.067,.184,.188,.027]];
 mow(f,layers.map(p=>p.map(u=>q*u)),seed,'meadow',93);
 if(d===2){
  for(let i=0;i<5;i++){
   const t=i*tau/5-.58;
   const path=layers.map(([z,w,h,a=0],j)=>[q*(a+(w+.021)*cos(t)),q*(h+.021)*sin(t),q*z]);
   path.push([q*.037*cos(t),q*.037*sin(t),q*3.167]);
   cord(f,path,.013,hemp,5);
  }
 }
}
export function hayrack(k){
 pole(k,-1.329,.93,.217,1.056,357);
 pole(k,2.182,2.72,-.286,.884,946);
 rake(k,-1.675,-.971,.134,.607,1.684);
 sheaf(k,.918,-.743,1.018,.314,17,false);
 sheaf(k,1.55,-.649,.909,.318,169,false);
 sheaf(k,1.127,-.109,1.073,.337,66,false);
 // A single interrupted rail, still being filled.
 const f=seat(k,-4.481,2.916,-.807,3.713,.676);
 f.block(0,0,3.972,.381);
 for(const i of sides){
  const u=i*1.739,b=f.g(u,0)-.087;
  f.rod([u,0,b],[u+.067*i,.023,1.843],.094,bark,f.detail===2?9:5,.069);
  if(f.detail===2)lash(f,u+.062*i,.019,1.51,.132,3,.529);
 }
 for(const z of [.694,1.529])f.rod([-1.986,-.091,z],[1.986,-.091,z+.035],.067,'wood',f.detail===2?9:5,.05);
 const g=f.frame(-.587,-.087);
 g.block(0,0,2.23,1.043);
 mow(g,[[.517,.875,.361],[.767,1.013,.392],[1.35,.947,.308],[1.622,.891,.174],[1.711,.692,.106]],144,'hay',35);
}
