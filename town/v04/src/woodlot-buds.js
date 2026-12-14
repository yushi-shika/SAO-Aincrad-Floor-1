// Leaves share a midrib but diverge in both inclination and twist.
// A gall has a small dark exit hole. The same dry husks turn up at the dye bath.
import {wood,full,seed,pick,mix,leafColors,rind,crease} from './woodlot-grain.js';
const {sin,cos,PI}=Math;
const twig='#655036',shoot='#74763b',stem=['leaves','#a0a54c'];
export function gall(k,x,y,z,r,i){
 const a=i*.92,rx=r*.98;
 k.ellipsoid(x,y,z,rx,r,.97*r,['wood',pick(['#977144','#a98048','#b98d54','#ad7741'],i)],8,5,a);
 const h=k.frame(x,y,z,a);
 if(i%3===0)h.ellipsoid(.04*r,-.83*r,.47*r,.122*r,.116*r,.107*r,crease,7,3);
 else h.rod([0,0,.82*r],[.09*r,.012*r,1.16*r],.13*r,twig,5,.03*r);
}
export function leaf(k,o,a,l,slope,i,lobed=true){
 const q=k.frame(...o,-a),mat=pick(leafColors,i);
 const w=.21*l*(1+.22*sin(42*i));
 const p=(t,y)=>[l*t,y*w,l*(t*slope+.095*sin(PI*t)+.036*y*sin(i+t*2)-.078*y*y)];
 if(k.detail!==2||!lobed){
  const end=p(1,0),mid=p(.52,0);
  for(const sign of [-1,1])q.face([p(0,0),p(.53,sign),end,mid],mat);
  return;
 }
 const outline=[0,.53,.66,.49,.84,.96,.68,1.01,.92,.58,.81,.73,.35,.42,0];
 for(const sign of [-1,1]){
  let last=p(0,0),mid=last;
  for(let j=1;j<outline.length;j++){
   const t=j/(outline.length-1),m=p(t,0),b=p(t,sign*outline[j]);
   q.face(j===1?[last,b,m]:j===outline.length-1?[last,b,mid]:[last,b,m,mid],mat);
   last=b;mid=m;
  }
 }
 for(let j=0;j<3;j++){
  const a=p(j*.28,0),b=p(j*.28+.28,0),d=.006*l;
  q.face([[a[0],-d,a[2]+.003],[a[0],d,a[2]+.003],[b[0],d,b[2]+.003],[b[0],-d,b[2]+.003]],stem);
 }
}
function fruit(k,x,y,z,r,a){
 const o=k.frame(x,y,z,a);
 o.rod([0,0,0],[0,-r*.21,-1.1*r],r*.127,twig,5,r*.089);
 o.ellipsoid(0,-.21*r,-2.2*r,.88*r,.9*r,r*1.42,['wood','#9e6a37'],9,5);
 o.ellipsoid(0,-.21*r,-1.44*r,r,r,.73*r,rind[1],10,4);
 for(let j=0;j<13;j++){
  const b=j*.5;
  o.ellipsoid(.935*r*cos(b),-.21*r+.935*r*sin(b),-1.5*r,.124*r,.124*r,.24*r,['wood','#b28a51'],4,2);
 }
}
export function spray(k,a,b,key,fruiting=false,rich=false){
 const n=k.detail===2?5:3;
 k.rod(a,b,.009,shoot,k.detail===2?5:3,.004);
 const dir=Math.atan2(b[1]-a[1],b[0]-a[0]);
 for(let i=0;i<n;i++){
  const t=(i+1)/n,o=mix(a,b,t);
  const bearing=dir+(i===n-1?0:(i%2?1:-1)*(1.14+.6*seed(key+i)));
  leaf(k,o,bearing,(.143+.094*seed(key*13+i))*(k.detail===1?1.42:1),-.43+.95*seed(i-key),key+i,rich||i===n-1);
 }
 if(k.detail===2&&fruiting){
  const [x,y,z]=mix(a,b,.78);
  if(key%2)fruit(k,x,y,z,.023,key);
  else gall(k,x,y,z-.022,.034,key);
 }
}
// A short fan of shoots from a live stool, with smaller branches skewed
// away from the crown. Old leaders are pollarded back to a pale slant.
export function shoots(k,x,y,z,key,h,num,sweep=.33){
 for(let j=0;j<num;j++){
  const i=key+j*17,a=i*2.39,lean=sweep*(.66+.47*seed(i)),top=h*(.61+.53*seed(i+1)),r=.026+seed(i+2)*.026;
  const p=t=>[x+(.115+lean*t)*cos(a+.38*t)+.055*sin(t*3),y+(.115+lean*t)*sin(a+.38*t),z+t*top];
  const old=j===2;
  if(!k.detail){if(j<4)k.rod(p(0),p(old?.24:1),r,twig,4,.015);continue}
  const n=k.detail===2?7:4;
  if(old){
   wood(k,[[...p(0),r*1.46],[...p(.24),r*1.14]],n,key,{end:3});
   continue;
  }
  wood(k,[[...p(0),r*1.33],[...p(.32),r*.86],[...p(.62),r*.48],[...p(1),.006]],n,i,{bark:[twig,shoot,rind[1]]});
  const branches=k.detail===2?6:3;
  for(let j=0;j<branches;j++){
   const t=.4+.59*(j+1)/branches,base=p(t),b=a+j*2.397;
   const end=[base[0]+.27*cos(b),base[1]+.27*sin(b),base[2]+.13+.15*seed(i-j)];
   spray(k,base,end,i+j,j%4===2,j===3);
  }
 }
}
// Toothed, bracket-like shelves. The bright growing margins and the pores
// below are visible when the player walks around to the low side.
export function conk(k,x,y,z,turn,r,key){
 if(k.detail!==2)return;
 const q=k.frame(x,y,z,turn),n=14;
 const tier=(radius,h)=>Array.from({length:n+1},(_,j)=>{
  const a=(j/n-.5)*PI*1.09,m=radius*r*(1+.04*sin(7*a+key)+.059*cos(a*4+key));
  return [m*sin(a),-.81*m*cos(a),h*r+sin(5*a+key)*.032*r*radius-.05*m*cos(a)];
 });
 const lip=tier(1,0);
 const top=[lip,tier(.97,.11),tier(.78,.17),tier(.69,.2),tier(.53,.25),tier(.28,.32)];
 for(let i=1;i<top.length;i++){
  for(let j=0;j<n;j++)q.face([top[i-1][j],top[i-1][j+1],top[i][j+1],top[i][j]],['','#eac37e','#bd6a33','#905133','#bc703b','#73432d'][i]);
 }
 for(let j=0;j<n;j++){
  q.face([[0,0,-.2*r],lip[j],lip[j+1]],j%2?'#ebd6ae':'#debf92');
  q.face([[0,0,.34*r],top[top.length-1][j],top[top.length-1][j+1]],'#6a3f2b');
 }
}
export function roots(k,r,num,key){
 if(!k.detail)return;
 for(let i=0;i<num;i++){
  const a=full*(i+.31*seed(key+i))/num;
  const length=(1.27+.69*seed(key-i))*r,w=r*(.132+.137*seed(i+key*3));
  const limb=(t,h,d)=>{
   const u=a+.216*t*sin(i*3+key),b=r*.65+(length-r*.65)*t,x=b*cos(u),y=b*sin(u);
   return [x,y,k.g(x,y)+h*w,w*d];
  };
  const pts=[limb(0,2.57,1.14),limb(.37,1.26,.99),limb(.71,.37,.58),limb(1,-.24,.28)];
  wood(k,pts,k.detail===2?9:5,key+i,{furrows:7});
  if(k.detail===2){
   const [x,y,z]=pts[2],xx=x+.35*r*cos(a+.83),yy=y+.35*r*sin(a+.83);
   k.rod([x,y,z],[xx,yy,k.g(xx,yy)-.034],.46*w,rind[1],7,.13*w);
  }
 }
}
