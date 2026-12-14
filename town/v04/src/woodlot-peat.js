// Hill fuel. A row open to the wind, loose peats turning on their edges,
// and a carrier's willow back-creel with one strap mended in another cloth.
import {line,join,seed,cord,pick,mix,seat,rind,hemp,twine,crease,flax,madder,bronze,split,mark} from './woodlot-grain.js';
import {basket,knot,strap} from './woodlot-loads.js';
const {sin,cos,PI,max}=Math;
const peatDye=['#52362b','#472f28','#6d4532','#67432e','#694633','#50352c','#4c362d'].map(c=>['plaster',c]);
const turf=['plaster','#745136'],fibre=['rope','#a97f4a'],belt=['walnut','#733928'],sedge=['leaves','#788844'];
const both=[-1,1];

// A block has a ragged face where the fibres tear. It need not be dressed
// on the bottom. The highest pieces retain a few roots and curls of grass.
function peatBlock(k,w,d,h,key,rough=false){
 const outline=[[-.5,-.29],[-.39,-.5],[.439,-.5],[.5,-.36],[.49,.371],[.398,.5],[-.417,.498],[-.493,.35]];
 const ring=(t,s)=>outline.map(([u,v],j)=>[w*(u*s+.039*seed(key+j+4*t)),d*(v*s+.088*seed(key-j-t)),h*(t+.078*seed(j*8+key+t)-.029)]);
 const a=ring(0,.993),b=ring(.849,1.018),c=ring(1,.86);
 join(k,a,b,pick(peatDye,key));join(k,b,c,rough?turf:pick(peatDye,key+.16));
 k.face(a,peatDye[1]);k.face(c,pick(peatDye,key+1));
 if(!rough)return;
 for(let j=0;j<17;j++){
  const f=j*.071+key,t=seed(f),p=mix(a[1],a[2],t),q=mix(b[1],b[2],t);
  const o=mix(p,q,seed(key+j*3)),u=mix(o,b[1],.139+.143*seed(f+.5)),v=mix(o,b[1],.23);
  o[1]-=.003;u[1]-=.005;v[1]-=.012;
  k.face([o,u,[v[0],v[1],v[2]+.008]],j%3?turf:fibre);
  if(j%2){
   const x=w*(seed(key+j)-.44)*.73,y=d*(seed(4+key+j)-.5)*.733;
   k.face([[x,y,h*.927],[x+.011,y+.003,h*1.035],[x+.039,y-.024,h+.011+.038*t]],pick([fibre,sedge,'#795937'],j));
  }
 }
}
function stack(k,rows,key){
 const d=k.detail,H=.141;
 k.block(0,0,1.171,1.077);
 if(!d){
  k.box(0,0,-.115,1.163,1.034,H*(rows-2)+.115,peatDye[0]);
  k.box(0,0,H*(rows-2),.821,.81,H*2,turf);
  return;
 }
 const ground=k.g(0,0);
 for(let j=0;j<rows;j++){
  const width=1.091-.029*j-.103*max(0,j-rows+3),r=j%2?PI/2:0;
  const f=k.frame(0,0,ground+j*H,r+.036*sin(j*2+key));
  const count=j>=rows-2?3:4;
  for(let u=0;u<count;u++){
   for(const side of both){
    const v=(u+.5)/count-.5,id=key+j*49+u*7+side;
    const x=side*width*.252,y=width*v+.025*seed(id);
    const lo=j?-.009:Math.min(-.022,f.g(x,y)-.084);
    if(d===1){f.box(x,y,lo,width*.492,width/count*.73,H-lo,pick(peatDye,id));continue}
    const block=f.frame(x,y,lo,.117*(seed(id)-.5));
    peatBlock(block,width*(.457+.047*seed(6+id)),width/count*(.623+.175*seed(id+1)),H-lo,id,j>rows-3||u===0&&j%2===0);
   }
  }
 }
}
function creel(k){
 const d=k.detail;
 k.block(0,-.041,.884,.841);
 const h=.461;
 if(!d){
  k.box(0,0,-.083,.731,.558,.542,rind[3]);
  k.post(0,0,h,.761,.269,twine,6,.43);
  return;
 }
 // The foot of the basket rests on a low hurdle of greenwood. Each leg
 // crosses the grass independently on the slope.
 for(const side of both){
  for(const sign of both){
   const x=side*.322,y=sign*.209;
   k.rod([x,y,k.g(x,y)-.067],[x*.85,y,.394],.051,rind[2],7,.046);
  }
  k.box(side*.267,0,.33,.091,.638,.072,split);
 }
 for(let j=0;j<4;j++)k.box(0,-.235+.157*j,.402,.854,.149,.059,rind[j]);
 const f=k.frame(0,0,h);
 basket(f,.419,.314,.704,24,19,1);
 if(d===2){
  f.ellipsoid(0,0,.332,.324,.222,.304,peatDye[1],12,5);
  for(let j=0;j<13;j++){
   const x=(j%3-1)*.138,y=(Math.floor(j/3)%4-1.5)*.108;
   const z=j<12?.482+.098*seed(j):.774;
   const b=f.frame(x*.94,y*.98,z,j===12?.517:.141*sin(j+9));
   if(j===12)peatBlock(b,.391,.132,.115,351,true);
   else peatBlock(b,.141,.122,.229+.061*seed(j+5),19+j,true);
  }
 }else f.post(0,0,.597,.177,.321,peatDye[1],8,.27);
 for(const sign of both){
  const x=.183*sign;
  const path=[[x,-.261,.683],[x,-.336,.742],[x*1.07,-.426,.656],[x*1.147,-.458,.382],[x,-.413,.112],[x,-.243,.044],[x,-.179,.112]];
  strap(f,path,[1,0,0],.093,belt,twine);
  if(d!==2)continue;
  const o=f.frame(x*1.147,-.459,.383);
  o.box(0,-.023,-.046,.128,.025,.014,bronze);
  o.box(0,-.023,.043,.128,.025,.014,bronze);
  for(const s of both)o.box(s*.055,-.023,-.046,.014,.025,.099,bronze);
  o.rod([.006,-.021,-.042],[0,-.025,.028],.007,bronze,6);
  for(let i=0;i<4;i++)o.rod([0,.025,-.076-.032*i],[0,-.006,-.076-.032*i],.008,crease,7);
  if(sign<0){
   strap(f,[[x*1.091,-.444,.612],[x*1.124,-.46,.528],[x*1.136,-.46,.476]],[1,0,0],.115,madder,flax);
   for(let i=0;i<7;i++)o.beam([-.047,-.002,.113+.014*i],[-.035,-.005,.124+.014*i],.003,.004,flax);
   knot(f,x,-.286,.671,.53,hemp);
  }
 }
 // A woollen shoulder pad hangs behind the two narrower leather straps.
 f.box(0,-.302,.241,.476,.046,.132,['linen','#ba9e70']);
 mark(f,(x,z)=>[x,-.327,.31+z],.087,crease);
}
function turfIron(k){
 const d=k.detail;
 k.block(0,0,.32,.194);
 const base=k.g(0,0),h=1.518;
 k.rod([0,0,base+.04],[.071,0,h],.033,split,d===2?12:6,.027);
 k.box(0,0,base-.05,.237,.047,.312,['iron','#493e35']);
 if(!d)return;
 k.box(.124,.043,base-.06,.022,.131,.287,['iron','#5b5147']);
 k.box(0,0,base+.242,.323,.084,.047,rind[1]);
 for(const s of both){
  k.beam([.067,0,h-.083],[.069+.153*s,0,h+.105],.039,.029,split);
  k.rod([.068,.012,h+.121],[.066+.18*s,.014,h+.121],.026,rind[3],9,.034);
 }
 if(d===2){
  for(let j=0;j<4;j++)cord(k,line(13,t=>[.066+.042*cos(t),.037*sin(t),h-.131+j*.021]),.011,hemp,5,true);
  for(const u of [-.079,.079])k.rod([u,0,base+.21],[u,-.04,base+.21],.011,bronze,6);
  k.box(.011,0,base+.289,.086,.096,.11,['iron','#544538']);
 }
}
function plumes(k,x,y,key){
 if(k.detail!==2)return;
 for(let j=0;j<12;j++){
  const i=j*7+key,a=i*2.399,x0=x+.31*cos(a)*seed(i),y0=y+.31*sin(a)*seed(i),z=k.g(x0,y0);
  const h=.284+.238*seed(i+1),top=[x0+.104*cos(a),y0+.084*sin(a),z+h];
  k.rod([x0,y0,z-.017],top,.0048,sedge,4,.003);
  for(let t=0;t<4;t++){
   const p=a+t*2.399,h=.121+.126*seed(i+3*t),s=.73+.34*seed(i-t);
   const mid=b=>[x0+s*.102*cos(p)-b*sin(p),y0+s*.112*sin(p)+b*cos(p),z+h];
   const left=mid(-.007),right=mid(.007);
   k.face([[x0,y0,z-.013],left,right],sedge);
   k.face([right,left,[x0+s*.237*cos(p),y0+s*.249*sin(p),z+h*.864]],sedge);
  }
  for(let v=0;v<5;v++){
   const t=v*2.4,r=.017*seed(i+v);
   k.ellipsoid(top[0]+r*cos(t),top[1]+r*sin(t),top[2]+.028,.015,.016,.034,['leaves',v%3?'#e9e2c5':'#d5ccaa'],5,3);
  }
 }
}
export function peat(k){
 stack(seat(k,-1.916,.738,.23),9,81);
 stack(seat(k,-2.599,2.662,-.09),5,22);
 creel(seat(k,1.101,-.029,-.281));
 turfIron(seat(k,1.79,.227,.227));
 for(let j=0;j<3;j++){
  const f=seat(k,-3.985-.439*j,-.181-.64*j,.136+.284*j);
  f.block(0,0,.386,.49);
  if(k.detail===2){
   for(let i=0;i<3;i++)peatBlock(f.frame(0,.149*(i-1),-.026,.073*i),.392,.134,.258,176+j*9+i,true);
  }else f.box(0,0,-.03,.394,.473,.267,peatDye[j]);
 }
 plumes(k,-1.85,-.311,11);plumes(k,-3.896,.949,17);
}
