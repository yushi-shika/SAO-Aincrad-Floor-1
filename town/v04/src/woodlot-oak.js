import {wood,cord,seed,mix,mark,seat,crease,split,pale,rind,hemp,madder,chips,full,green} from './woodlot-grain.js';
import {shoots,roots,conk} from './woodlot-buds.js';
const {cos,sin}=Math;

function heart(k){
 const d=k.detail,n=[11,17,50][d],h=.812;
 k.circle(-.01,.01,.874);
 // The feet that stand proud of the grass have a separate contact radius.
 for(let i=0;i<9;i++){
  const a=full*(i+.31*seed(83+i))/9;
  k.circle(.928*cos(a),.928*sin(a),.185);
 }
 k.circle(-.57,.713,.377);k.circle(.391,.78,.287);
 wood(k,[[.025,-.018,-.244,1.04],[.006,.011,.172,.912],[-.02,.02,.51,.782],[0,0,h,.749]],n,8.2,
  {end:64,flute:1.21,furrows:84});
 if(!d)return;
 roots(k,.79,9,83);
 // The sap is still rising beyond the scar on the far side.
 shoots(k,-.59,.721,-.088,53,2.09,6,.25);
 const rear=k.frame(.377,.857,-.088);
 shoots(rear,0,0,0,47,1.284,4,.168);
 for(const [x,y,z,a,r] of [[-.48,-.63,.47,.61,.22],[-.35,-.72,.385,.45,.131],[-.59,-.62,.27,.76,.19],[.74,.24,.534,-1.9,.204],[.729,.175,.448,-1.69,.117]]){
  conk(k,x,y,z,a,r,x);
 }
 if(d===2){
  // The sawn face is on a slight slant. Locate the stamp in its own plane.
  mark(k,(u,v)=>{
   const x=.315+u,y=-.344+v;
   return [x,y,h+.004-(.02*x-.02*y)/(h-.51)];
  },.145,crease);
  for(let j=0;j<64;j++){
   const a=j*2.329,r=.827+.052*seed(j),x=r*cos(a),y=r*sin(a);
   const z=k.g(x,y)+.073+.046*sin(7*a);
   k.ellipsoid(x,y,z,.062+.07*seed(j+11),.083,.067,j%3?green:['leaves','#8e9639'],5,3,a);
  }
 }
}
function bolt(k){
 const n=[6,10,21][k.detail];
 const p=(t,r)=>[.027*sin(t*2),t,k.g(0,t)+.235,r];
 const a=p(-1.84,.28),b=p(-.7,.265),c=p(.77,.23),e=p(1.84,.191);
 k.block(0,0,.535,3.67);
 k.circle(-.226,-.54,.234);
 wood(k,[a,b,c,e],n,1.51,{start:17,end:10,furrows:28});
 if(!k.detail)return;
 const g=mix(b,c,.14);
 wood(k,[[...g,.143],[-.208,-.482,g[2]+.175,.11],[-.359,-.441,g[2]+.333,.088]],n,3.4,{end:9});
 if(k.detail!==2)return;
 // A fresh notch and a pale skinned seam run along the bark.
 for(let i=0;i<24;i++){
  const t=(i+.5)/24,y=-1.69+t*1.067;
  const v=(y+1.84)/1.14,s=.249+.018*(1-v),z=mix(a,b,v)[2];
  const x=.06+.021*sin(i*.32);
  k.face([[x-.023,y-.023,z+s],[x+.039,y-.023,z+s-.003],[x+.045,y+.023,z+s-.004],[x-.032,y+.023,z+s]],i%3?split:pale);
 }
 for(let j=0;j<3;j++)conk(k,.206,.36+j*.185,k.g(0,.36+j*.185)+.26+.073*sin(j*4),-1.38,.115+.017*j,j*9);
}
// A second stool behind the cut. One season's growth is already long enough
// to split into withies. A bundle from the last cutting leans into the fork.
function stool(k){
 const n=[5,9,19][k.detail];
 k.circle(0,0,.564);k.block(.54,-.11,.39,.44);
 wood(k,[[0,0,-.122,.583],[.031,.014,.264,.413],[.026,.028,.43,.358]],n,31,{end:11,furrows:14});
 if(k.detail)roots(k,.43,6,91);
 shoots(k,-.038,.01,.19,27,2.42,7,.488);
 const base=k.g(.56,-.08);
 const f=t=>[.546-.298*t,-.076-.167*t,base+1.655*t];
 if(!k.detail){k.rod(f(0),f(1),.166,rind[2],5,.113);return}
 for(let j=0;j<9;j++){
  const a=j*2.4,r=.03+.091*(j/9)**.5;
  const p=t=>{const [x,y,z]=f(t);return [x+r*cos(a),y+r*sin(a),z]};
  const start=p(0);
  start[2]=k.g(start[0],start[1])-.021;
  const tip=p(1+.154*seed(j));
  k.rod(start,tip,.03+.01*seed(j*2),rind[j%5],6,.027);
  if(k.detail===2)k.ellipsoid(...tip,.026,.026,.006,pale,6,2);
 }
 for(const t of [.29,.74]){
  const p=f(t);if(k.detail===1)continue;
  const path=Array.from({length:41},(_,i)=>{
   const a=i*full/13;
   return [p[0]+.155*cos(a),p[1]+.156*sin(a),p[2]+.032*cos(a)+.015*i/13];
  });
  cord(k,path,.011,t<.5?hemp:madder,5);
 }
}
export function oak(k){
 heart(seat(k,-.788,-.21));
 bolt(seat(k,2.348,.68,.376));
 stool(seat(k,-4.23,2.64,-.52));
 chips(k,-.49,-1.02,77,1.56,37);
 chips(k,1.81,-.906,53,.83,78);
}
