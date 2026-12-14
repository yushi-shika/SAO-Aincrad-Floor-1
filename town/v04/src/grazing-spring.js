// A hillside spring and an interrupted cress harvest. The level water
// surface is local to a carved basin. The foot follows the actual slope.
import {ring,join,random,seat,tuft,tau} from './grazing-work.js';
import {sprig} from './cress-leaves.js';
import {cressBasin} from './cress-basin.js';
import {drainingRack} from './cress-rack.js';
import {springWall} from './cress-stone.js';
import {cressHead} from './cress-head.js';
import {basket} from './grazing-fibre.js';
const {PI,sin,cos,abs,round,min}=Math;
const basalt=['basalt','#706655'],lime=['limestone','#b6aa90'],worn=['limestone','#948569'],wet=['basalt','#637059'];
const spring=['water','#497970'];
function basin(k){
 const d=k.detail,n=d===2?44:d===1?20:9;
 const C=(v)=>Math.sign(v)*abs(v)**.529;
 const curve=(t,w,h)=>[w*C(cos(t)),h*C(sin(t))];
 const R=(x,y,z)=>ring(n,(t,j)=>{
  const [u,v]=curve(t,x,y);
  return [u,v,typeof z==='number'?z:z(u,v,t)];
 });
 k.block(0,0,2.997,1.413);
 const sole=R(1.446,.697,(x,y)=>k.g(x,y)-.108),body=R(1.446,.678,.513);
 if(!d){
  const rim=R(1.506,.727,.688),inside=R(1.307,.547,.683),wetEdge=R(1.247,.512,.58);
  join(k,sole,body,worn);join(k,body,rim,worn);join(k,rim,inside,lime);
  join(k,inside,wetEdge,wet);k.face(wetEdge,spring);return;
 }
 // A damp foot, stepped setbacks and an uneven pick-dressed waist.
 // The lip is level, so the little draining rack rests on both edges.
 let last=sole;
 for(const [x,y,z,m] of [[1.447,.7,.096,basalt],[1.421,.676,.137,worn],[1.358,.609,.168,wet],
   [1.396,.632,.412,worn],[1.411,.658,.466,worn],[1.446,.678,.513,basalt]]){
  const p=R(x,y,(u,v,t)=>z+.009*sin(7*t+.59)+.004*cos(17*t+z*13));
  if(d===2)for(let i=0;i<n;i++){
   p[i][0]+=.005*cos(i*2.807+6*z);
   p[i][1]+=.004*sin(i*7.738-3*z);
  }
  join(k,last,p,m);last=p;
 }
 for(const [x,y,z,m] of [[1.524,.734,.574,basalt],[1.536,.747,.657,worn],[1.487,.71,.691,lime],[1.315,.553,.684,lime],[1.286,.519,.642,worn],[1.211,.458,.422,wet]]){
  const p=R(x,y,z);
  join(k,last,p,m);
  last=p;
 }
 const level=.58;
 cressBasin(k,R(1.274,.519,level),level);
 if(d===2){
  const rand=random(183);
  // Small cushions grow together where the lip stays damp. Their
  // roots sit below the stone instead of lying coplanar on the rim.
  for(const t of [.11,.64,1.18,1.804,2.468,2.79,3.37,3.953,4.297,4.976,5.933]){
   const k0=rand();
   for(let j=0;j<6;j++){
    const a=t+(rand()-.5)*.128,b=.248+rand()*.463;
    const [x,y]=curve(a,1.487-.172*b,.71-.157*b);
    const r=.016+rand()*.023,shade=rand()+k0*.25;
    k.ellipsoid(x,y,.685-.006*b,r*1.28,r*.811,.009+.224*r,
     ['moss',shade>.922?'#8d8e4f':shade>.555?'#777a43':'#657039'],7,3,a*1.07);
   }
  }
 }
 const rand=random(966);
 const count=d===2?74:33;
 for(let i=0;i<count;i++){
  const t=tau*i/count;
  const [x,y]=curve(t,.943+.22*rand(),.268+.171*rand());
  // A clear, shallow pool is kept under the spout.
  if(x>-.997&&x<.149&&y>-.319)continue;
  if(x>.427&&x<1.089||x>.157&&x<.546&&y>.135)continue;
  const h=.192+.216*rand();
  sprig(k,x,y,level-.052,h,t+(rand()-.55)*1.812,i,i%5===1);
 }
}

export function cress(k){
 const f=seat(k,-.135,.14,.06,3.113,1.394);
 basin(f);cressHead(f);
 springWall(f,[[-.936,1.164],[-2.432,1.197],[-3.758,.677],[-4.3,-.274]],.821,744);
 springWall(f,[[-.114,1.209],[1.714,1.396],[3.593,2.189]],.706,953);
 const b=seat(k,1.908,-.587,.529);
 basket(b,0,0,null,.413,.351,.767,true);
 if(b.detail){
  const rand=random(354);
  // Dark liner and visible cut ends inside the woven basket.
  b.ellipsoid(0,0,.225,.362,.272,.072,['leaves','#38502b'],b.detail===2?18:9,4);
  for(let i=0;i<(b.detail===2?28:9);i++){
   const t=i*2.4,r=.074+.174*rand();
   sprig(b,r*cos(t),r*.73*sin(t),.225+rand()*.024,.217+.142*rand(),t*.924,i+11,i%11===0);
  }
 }
 drainingRack(f);
 for(const [x,y] of [[-.876,-.681],[.315,-.718],[-1.438,-.407],[-1.719,.691],[-1.927,.7],[-3.599,.19],[1.882,1.087]])tuft(f,x,y,.263,round(y*1223),true);
}
