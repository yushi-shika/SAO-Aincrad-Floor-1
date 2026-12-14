import {line,wood,cord,join,fan,seed,seat,hemp,twine,madder,flax,bronze,crease,rind,split,pale} from './woodlot-grain.js';
import {pot,drop,gum,lightGum,darkGum,cone} from './woodlot-vessels.js';
import {roots,conk} from './woodlot-buds.js';
import {basket,knot,strap} from './woodlot-loads.js';
const {sin,cos,abs}=Math;
const hide=['walnut','#86412c'],scrap=['linen','#a74a32'];
const pair=[-1,1];
function burden(k,side){
 const d=k.detail;
 k.circle(0,0,.267);
 basket(k,.263,.257,.222,16,9);
 if(!d)return;
 pot(k.frame(0,0,.009,side*.13),side<0,side>0);
 for(const sign of pair){
  for(const other of pair){
   const a=[sign*.183,other*.183,.222],b=[sign*.16,other*.164,.344],c=[sign*.044,other*.066,.861];
   const path=[a,b,c,[sign*.041,other*.052,.99],[sign*.018,0,1.037]];
   if(d===1)k.rod(a,c,.015,twine,4);
   else{
    cord(k,path,.013,hemp,6);
    cord(k,[[a[0],a[1],a[2]+.044],[a[0]*1.13,a[1]*1.13,.198],[a[0]*1.06,a[1]*1.06,.167],[a[0]*.861,a[1]*.861,.194],[a[0]*.872,a[1]*.872,.247],a],.011,twine,5);
   }
  }
 }
 if(d===2){
  for(const s of pair){
   const loop=line(13,a=>[s*.024,.079*cos(a),.996+.067*sin(a)]);
   cord(k,loop,.011,twine,5,true);
  }
  knot(k,.0,-.073,.912,.61,hemp);
 }
}
function yoke(k){
 const d=k.detail,n=[5,8,14][d];
 const h=1.405;
 // The resting forks let one carrier shoulder the laden pole again.
 for(const side of pair){
  const x=.378*side,y=.018*side;
  k.circle(x,y,.144);
  const p=(u,v,w,r)=>[x+u,y+v,w,r];
  wood(k,[p(.026,.016,k.g(x,y)-.102,.087),p(-.03,.028,.58,.077),p(0,0,h-.27,.064),p(.018,.11,h+.162,.047)],n,side+1,{end:5,furrows:7});
  if(d){
   wood(k,[p(0,0,h-.29,.067),p(-.016,-.078,h-.074,.048),p(-.016,-.095,h+.105,.042)],n,23+side,{end:3});
   if(d===2)for(let i=0;i<4;i++)cord(k,line(14,a=>[x+.078*cos(a),y+.088*sin(a),h-.318+.022*i+.012*sin(a)]),.0137,hemp,5,true);
  }
 }
 k.block(0,0,2.313,.134);
 const bar=[[-1.153,0,1.33,.047],[-.946,.002,1.31,.058],[-.421,.004,h,.067],[0,0,1.474,.071],[.436,0,h,.065],[.946,0,1.31,.058],[1.147,0,1.328,.052]];
 wood(k,bar,n,34,{start:3,end:4,bark:[split,pale,['wood','#99613c']],furrows:4});
 for(const s of pair){
  const a=k.frame(.962*s,0,.318);
  burden(a,s);
  if(d===2){
   for(let j=0;j<3;j++)cord(k,line(14,t=>[s*(1.053+j*.019),.063*sin(t),1.32+.066*cos(t)]),.011,madder,6,true);
   k.rod([s*1.027,0,1.26],[s*1.027,0,1.412],.019,bronze,8);
  }
 }
 if(!d)return;
 // Shoulder pad, worn dark on the underside, sewn back along the edge.
 for(let j=0;j<8;j++){
  const u=j/8-.5,x=.542*u;
  const z=1.455-.17*abs(x);
  k.ellipsoid(x,0,z,.089,.108,.104,j===0||j===7?scrap:['linen','#be985e'],d===2?12:5,d===2?6:3);
  if(d===2){
   k.ellipsoid(x,-.098,z-.016,.012,.015,.011,flax,6,3);
   if(j%3===1)cord(k,line(18,a=>[x,.109*sin(a),z+.107*cos(a)]),.008,hide,5,true);
  }
 }
 if(d===2){
  for(let j=0;j<2;j++){
   const s=j?1:-1;
   strap(k,[[.22*s,-.039,1.43],[.17*s,-.078,1.343],[0,-.108,1.306],[-.22*s,-.08,1.335]], [0,0,1],.022,hide,twine);
  }
 }
}
function flakes(k,x,y,z,r,j){
 const n=8;
 const bottom=line(n,(a,i)=>[x+r*cos(a)*(.81+.23*seed(i+j)),y+.72*r*sin(a),z]);
 const rim=line(n,(a,i)=>[x+r*cos(a)*(.88+.15*seed(i+j)),y+.63*r*sin(a),z+.28*r+.5*r*seed(j+i)]);
 const top=line(n,(a,i)=>[x+.6*r*cos(a),y+.41*r*sin(a),z+r*(.78+.21*seed(i+j))]);
 join(k,bottom,rim,darkGum);join(k,rim,top,gum);fan(k,top,[x+.125*r,y,z+1.07*r],lightGum);
}
// A bark scoop on a low sawn round. The chip has cured around an old
// needle. From the back, the emptied cup still wears its matching seal.
function cache(k){
 const d=k.detail,n=[6,10,19][d];
 k.circle(0,0,.456);
 wood(k,[[0,0,-.144,.471],[.021,.018,.233,.423],[.021,.018,.645,.404]],n,37,{end:17,furrows:18});
 if(!d)return;
 const f=k.frame(.061,.036,.646,-.47);
 const loc=(u,v)=>[.292*u,.191*v,.011+.065*v*v+.024*u*u+.013*u*v];
 const segments=d===2?13:4;
 for(let i=0;i<segments;i++)for(let j=0;j<segments;j++){
  const u=2*i/segments-1,v=2*j/segments-1,t=2/segments;
  f.face([loc(u,v),loc(u+t,v),loc(u+t,v+t),loc(u,v+t)],j%3?rind[1]:rind[2]);
 }
 if(d!==2){f.ellipsoid(0,0,.063,.177,.146,.077,gum,8,3);return}
 for(let j=0;j<21;j++){
  const a=j*2.3999,r=.196*(j/21)**.5;
  const x=r*cos(a),y=r*.664*sin(a),h=loc(x/.292,y/.191)[2];
  flakes(f,x,y,h,.057+.036*seed(j*73),j);
 }
 flakes(f,-.021,.043,.105,.118,41);
 for(let j=0;j<11;j++){
  const a=j*.22;
  f.rod([-.075,-.096,.124],[.024+.091*sin(a),.061*cos(a),.163+.034*sin(a)],.0025,j%2?'#745532':'#70834a',4,.001);
 }
 f.rod([-.134,-.119,.114],[-.06,-.064,.141],.009,crease,7,.004);
 f.rod([-.094,-.096,.143],[-.057,-.061,.151],.015,lightGum,8,.012);
 const drip=loc(-.744,-1);
 cord(f,[[-.165,-.106,.13],[-.212,-.153,.117],drip,[-.249,-.204,.052],[-.297,-.232,.023]],.013,gum,6);
 drop(f,-.292,-.229,.018,.017,.033);
 for(const j of [.19,.37,2.61,2.84,3.48])cone(k,.342*cos(j),.31*sin(j),.662,.06,j);
 for(const [x,y,z,a,r] of [[.339,-.166,.44,-1.28,.12],[.346,-.201,.325,-1.37,.153],[-.222,.341,.266,2.43,.14]])conk(k,x,y,z,a,r,a);
 roots(k,.41,6,17);
}
export function amber(k){
 yoke(seat(k,-1.318,.074,.128));
 cache(seat(k,1.36,-.018,-.18));
}
