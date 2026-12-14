// Small trial lengths left beside the bath. The folded resist reads as a
// lozenge on the longer piece. Loose ends are visible only from its back.
import {full,seed,pick,line,fan,wood,cord,mix,seat,mark,gravel,hemp,madder,flax,pale,rind,crease,bronze,char,split} from './woodlot-grain.js';
import {basket,knot} from './woodlot-loads.js';
import {gall,spray} from './woodlot-buds.js';
import {profile} from './woodlot-vessels.js';
import {bathSurface} from './dye-bath.js';
const {sin,cos,PI,abs,max,min}=Math;
const iron=['iron','#393838'],bath=['vat','#3b2331'],steeped=['iron','#2f262b'],alum=['plaster','#c1894e'],coal=['slate','#39302e'];
const pair=[-1,1];
const washes=[
 ['#edd4a8','#c18c5c','#955734','#6b3c2a','#603329'],
 ['#e1ba75','#a66737','#883f2d','#63352b','#43262b'],
 ['#d7bb92','#87675a','#634854','#3d323e','#262536']
].map(row=>row.map(s=>['linen',s]));

function swatch(k,x,top,w,length,index){
 if(!k.detail){
  k.face([[x-w/2,0,top],[x+w/2,0,top],[x+w/2,.071,top-length],[x-w/2,.08,top-length]],washes[index][3]);
  return;
 }
 const detailed=k.detail===2;
 const uCount=detailed?20:5;
 const colors=washes[index],phase=index*3;
 const p=(u,t,side)=>{
  t+=.021*sin(t*PI)*sin(u*4.71+t+.4*index)+.007*sin(u*13)*sin(t*PI*3);
  const f=.73*t+.07*sin(1.7*u+phase)*t,a=u+phase;
  const dx=.062*t*sin(3*t+.4*index)-.066*t*t;
  const ripple=(.026+.035*t)*sin(6.7*u+f+phase)+.022*cos(4.7*u-3*t+.7);
  const drop=t*(side>0?length*.35:length);
  const y=side*(.063+.042*f)+.097*t*t+ripple*min(1,t*6);
  return [x+.5*w*u+dx,y,top-drop+.025*t*cos(a*5)-.022*t*sin(a*2)];
 };
 const fold=(u,v)=>[x+.5*w*u,.063*sin(v),top+.063*cos(v)];
 for(let i=0;i<uCount;i++){
  const u=i*2/uCount-1,v=u+2/uCount;
  const count=detailed?9:3;
  for(let j=0;j<count;j++){
   const a=PI*(j/count-.5),b=PI*((j+1)/count-.5);
   k.face([fold(u,a),fold(v,a),fold(v,b),fold(u,b)],colors[0]);
  }
  for(const side of pair){
   // Put vertices on the contour of each dye line instead of assigning
   // colours to a rectangular grid. Collapse the pointed ends to triangles.
   const strip=s=>{
    const a=.233*max(0,.8-abs(s)),b=.233*max(0,.6-abs(s)),c=.213*max(0,.2-abs(s));
    return [0,.071,.157,.208,.257,.314,.385,.433,.63-a,.63-b,.63-c,.63+c,.63+b,.63+a,.858,.904,.932,.947,1];
   };
   const front=side<0;
   const a=front?strip(u):[0,.2,.4,.6,.8,1],b=front?strip(v):[0,.2,.4,.6,.8,1];
   for(let j=1;j<a.length;j++){
    const ca=a[j]-a[j-1]<.00001,cb=b[j]-b[j-1]<.00001;
    if(ca&&cb)continue;
    const stripe=front&&(j===16||index!==0&&(j===9||j===13)||index===2&&j===11);
    const dye=front?colors[j<=2?0:j<=4?1:j<=6?2:j<=7?3:4]:colors[0];
    const trim=abs((u+v)*.5)>.92&&index===1;
    const points=[p(u,a[j-1],side),p(v,b[j-1],side)];
    if(!cb)points.push(p(v,b[j],side));
    if(!ca)points.push(p(u,a[j],side));
    k.face(points,stripe?flax:trim?madder:dye);
   }
   if(!detailed)continue;
   // Warp ends in little pairs. A bound knot resists the dark liquid.
   const o=p((u+v)*.5,1,side),len=.036+.057*seed(i+phase);
   const tip=[o[0]+.011*sin(i+phase),o[1]+.018*side,o[2]-len];
   k.rod(o,tip,.0034,side>0?flax:colors[3],4,.002);
   if(side===1&&i%3===1)k.ellipsoid(...mix(o,tip,.43),.007,.007,.011,madder,5,3);
  }
 }
 if(detailed)for(const sign of pair){
  const u=.651*sign;
  k.beam([x+.5*w*u,-.072,top-.057],[x+.5*w*u,-.033,top+.121],.031,.026,split);
  k.beam([x+.5*w*u,.069,top-.04],[x+.5*w*u,-.017,top+.121],.03,.026,pale);
  k.rod([x+.5*w*u-.024,-.024,top+.079],[x+.5*w*u+.024,-.024,top+.079],.011,bronze,6);
 }
}
function rack(k){
 const d=k.detail,n=[4,7,12][d],h=1.847;
 k.block(0,0,2.756,.174);
 for(const s of pair){
  const x=s*1.218;
  k.circle(x,0,.135);
  wood(k,[[x+s*.045,.084,k.g(x+s*.045,.084)-.11,.094],[x-.042*s,.036,.834,.072],[x,.011,h-.176,.066],[x+s*.028,.067,h+.188,.049]],n,12+s,{end:3,furrows:10});
  if(d)wood(k,[[x,0,h-.193,.049],[x,-.096,h-.019,.043],[x,-.097,h+.095,.034]],n,8+s,{end:2});
  if(d===2){
   for(let m=0;m<3;m++){
    const ring=line(17,a=>[x+.071*cos(a),.018+.088*sin(a),h-.221-m*.022-.009*sin(a)]);
    cord(k,ring,.012,hemp,5,true);
   }
   knot(k,x,-.08,h-.236,.51,madder);
  }
 }
 wood(k,[[-1.393,0,h,.052],[.21,0,h,.059],[1.376,0,h,.047]],n,19,{start:5,end:4,bark:[rind[1],split,pale]});
 swatch(k,-.771,h,.503,.825,0);swatch(k,-.074,h,.666,1.356,1);swatch(k,.705,h,.538,1.083,2);
}
function cauldron(k){
 const d=k.detail;
 k.circle(0,0,.573);
 const stones=7;
 for(let i=0;i<stones;i++){
  const a=full*i/stones,x=.398*cos(a),y=.398*sin(a);
  if(d)gravel(k,x,y,.201,.217-k.g(x,y),['plaster',pick(['#61534b','#716359','#504a44','#574b42'],i)],i+.7);
 }
 // Gall liquor left to steep, 0.129 m below the lip. Even the farthest
 // kettle stands open, with the liquor inside it.
 const liquor={board:.129,agit:1,froth:2};
 if(!d){
  const [,mouth]=profile(k,7,[[-.047,.361],[.819,.44,iron],[.825,.412,iron],[.696,.402,iron]]);
  bathSurface(k,[0,0,.696],mouth,bath,liquor);
  return;
 }
 if(d===2){
  for(let j=0;j<17;j++){
   const r=.19*seed(j*2),x=r*cos(j*2.39),y=r*sin(j*2.39);
   k.ellipsoid(x,y,k.g(x,y)+.033,.069,.1,.07,coal,6,3,j);
  }
 }
 const n=d===2?32:13;
 const [base,top]=profile(k,n,[[.126,.217],[.173,.311,iron],[.283,.426,char],[.463,.482,iron],[.634,.455,char],[.743,.399,iron],
  [.771,.412,iron],[.782,.44,bronze],[.819,.44,iron],[.825,.412,bronze],[.803,.396,iron],[.781,.386,iron],[.696,.402,steeped]]);
 fan(k,base,[0,0,.099],iron);
 bathSurface(k,[0,0,.696],top,bath,liquor);
 for(const s of pair){
  const arc=Array.from({length:15},(_,i)=>{
   const a=i*PI/14;
   return [s*(.428+.146*sin(a)),.173*cos(a),.573+.057*sin(a)];
  });
  cord(k,arc,.031,iron,d===2?9:4);
  if(d===2){
   for(const y of [-.173,.173]){
    k.rod([.412*s,y,.578],[.466*s,y,.578],.036,bronze,9);
    k.rod([.466*s,y,.578],[.477*s,y,.578],.016,iron,7);
   }
  }
 }
 if(d!==2)return;
 for(let j=0;j<18;j++){
  const a=j*full/18;
  k.ellipsoid(.455*cos(a),.455*sin(a),.627,.013,.013,.014,bronze,8,3);
 }
 // The stirring stick stands in the liquor and rests on the lip. Its
 // stained half is the thicker, so that is what bears on the iron.
 const p=[.08,.11,.416];
 let tilt=1;
 for(let i=0;i<5;i++)tilt=Math.atan2(.409+.026/cos(tilt),.2806);
 const q=[p[0]+.794*cos(tilt),p[1]+.571*cos(tilt),p[2]+.978*sin(tilt)];
 k.beam(p,q,.051,.046,pale);
 k.beam(p,mix(p,q,.511),.074,.052,['wood','#462831']);
 k.rod(q,mix(p,q,.847),.034,split,11,.031);
 // A dipped test strip clings to the lip. The wet end goes into the bath.
 const row=[[.68,-.314],[.807,-.372],[.826,-.395],[.834,-.446],[.778,-.459],[.643,-.483],[.489,-.51],[.362,-.481]];
 const pos=(i,u)=>[-.094+.148*u+.009*sin(i),row[i][1]+.009*sin(10*u),row[i][0]+.029*u];
 for(let j=1;j<row.length;j++)for(let i=0;i<8;i++){
  const a=i/8,b=a+.125;
  k.face([pos(j-1,a),pos(j-1,b),pos(j,b),pos(j,a)],washes[2][j<3?4:j<5?3:j<7?2:0]);
 }
}

function gather(k){
 const d=k.detail,n=[5,8,18][d],h=.821;
 k.block(0,0,1.145,.606);
 for(const side of pair){
  for(const sign of pair){
   const x=.465*side,y=.234*sign;
   k.beam([x,y,k.g(x,y)-.061],[x*.807,y*.723,h-.028],.092,.087,rind[2]);
  }
  k.box(.382*side,0,h-.163,.079,.604,.084,rind[3]);
 }
 for(let j=0;j<3;j++)k.box(0,.21*(j-1),h-.092,1.188,.202,.091,j===1?pale:split);
 if(d===2){
  for(const s of pair)for(const y of [-.219,0,.219])k.post(s*.388,y,h-.011,.014,.013,char,7);
  mark(k,(x,z)=>[x,-.313,h-.045+z],.067,crease);
 }
 const f=k.frame(-.215,-.031,h,-.151);
 basket(f,.295,.261,.213,18,12,1);
 if(!d)return;
 f.ellipsoid(0,0,.139,.218,.178,.122,['wood','#72442b'],n,5);
 if(d===2){
  for(let j=0;j<71;j++){
   const a=j*2.399,r=.228*Math.sqrt((j+.5)/71);
   const x=r*cos(a),y=r*sin(a)*.841,z=.173+.091*(1-(r/.25)**2);
   gall(f,x,y,z,.025+.012*seed(j),j);
  }
  const branch=[[.153,.158,.047,.021],[.236,.149,.229,.018],[.313,.161,.408,.011],[.344,.201,.576,.008]];
  wood(f,branch,n,21);
  for(let i=0;i<4;i++){
   const q=[.308,.16,.386+.039*i],p=[.284+.16*cos(2.4*i),.211+.142*sin(2.4*i),.547+.068*sin(i*1.744)];
   spray(f,q,p,31+i,i%2===0,true);
   gall(f,...mix(q,p,.51),.033,42+i);
  }
 }
 const g=k.frame(.317,-.067,h,.121);
 const [bot,top]=profile(g,n,[[0,.112],[.024,.123,alum],[.068,.119,alum],[.182,.164,alum],[.204,.174,pale],[.22,.155,alum],[.213,.132,crease],[.101,.111,crease]]);
 fan(g,top,[0,0,.086],crease);fan(g,bot,[0,0,0],alum);
 const a=[-.044,.012,.109],b=[.372,.108,.406];
 g.rod(a,b,.038,pale,11,.031);
 if(d===2){
  g.ellipsoid(...a,.055,.057,.054,crease,12,5);
  g.ellipsoid(...b,.045,.045,.064,pale,10,5);
  for(let i=0;i<46;i++){
   const a=2.4*i,r=seed(i)*.105;
   g.ellipsoid(r*cos(a),r*sin(a),.102,.017,.019,.011,pick([alum,crease,split],i),5,3);
  }
  for(let i=0;i<4;i++)gall(k,.074+.078*sin(i),-.246+.022*i,h+.026,.029,13+i);
 }
}
export function mould(k){
 rack(seat(k,-1.681,1.28,.146));
 cauldron(seat(k,-.91,-.443,-.049));
 gather(seat(k,1.382,.246,-.229));
}
