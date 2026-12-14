// The old city kiln sends clay and roof tiles along this service lane.
// The blue and cream glaze on the jars reappears on the wall outlet.
import {lathe,c,tau,sides,seat,bed,foot,cobbles,cover,lantern,wedge,vine,drum,hoop,line,random} from './rimwork-kit.js';
import {hamper,bench} from './watermarks-kit.js';
import {kilnSpout} from './open-nozzles.js';
const {sin,cos,max,PI,floor}=Math;
const tile=['roof','#9a432e'],sawn=['wood','#d2a36a'],blue=['jewel','#235969'];
const earth=['brick','#9c5941'],stone=['limestone','#af9b7d'];
const tints=[c.burnt,c.clay,earth,['clay','#b87550'],['clay','#b05a3b']];

// Split lengths, bark on the outside and a lighter cut heart.
function billet(k,x,y,z,nx,nz,seed,d=.914){
 const gap=.23;
 k.box(x,y+.07,z+.092,nx*gap-.129,d-.331,.192*nz-.068,c.tar);
 const high=k.detail===2;
 if(!k.detail)return;
 if(!high){
  k.box(x,y,z+.082,nx*gap-.023,d,nz*.192-.068,c.old);
  for(let j=0;j<nz;j++)for(let i=0;i<nx-j%2;i++){
   const a=x+(i+.5*(1+j%2-nx))*gap,h=z+.122+j*.192;
   k.face(Array.from({length:6},(_,p)=>[a+.098*cos(p*PI/3),y-d*.5-.008,h+.098*sin(p*PI/3)]),i%3?c.pine:sawn);
  }
  return;
 }
 for(let j=0;j<nz;j++){
  const odd=j%2;
  for(let i=0;i<nx-odd;i++){
   const a=x+(i+.5*(1+odd-nx))*gap,h=z+.122+j*.192;
   const r=.114+.008*random(i+j+seed),v=seed+127*i+j*79;
   const front=y-d*.5-.119*random(v);
   const p=[a,front,h],q=[a+.01,y+d*.5,h];
   const col=[c.bark,c.old,c.oak,c.barkCord][floor(random(v+54)*4)];
   k.rod(p,q,r,col,7,r*.956);
   k.rod([a,front-.003,h],[a,front-.017,h],r*.826,i%5?c.pine:sawn,7);
   if((i+j)%3===2){
    k.rod([a-.009,front-.014,h+.006],[a-.009,front-.02,h+.006],r*.51,c.oak,6);
    k.rod([a-.007,front-.018,h+.002],[a-.007,front-.022,h+.002],r*.371,sawn,6);
   }
  }
 }
}
function fuel(k){
 const u=seat(k,-.454,1.352,0,8.23,3.683);
 for(const x of [-3.94,-1.32,1.32,3.94]){
  for(const s of sides){
   const y=1.526*s;
   foot(u,x,y,3.083,.216);
   if(u.detail){
    u.beam([x,y,2.19],[x,y*.43,2.936],.144,.141,c.bark);
    const a=x>0?-1:1;
    u.beam([x,y,2.26],[x+a*.584,y,2.94],.139,.122,c.oak);
    if(u.detail===2)u.rod([x,y,2.476],[x,y+s*.138,2.476],.032,c.brass,7);
   }
  }
  u.box(x,0,2.886,.188,3.909,.172,c.bark);
 }
 for(const s of sides)u.box(0,s*1.526,2.961,8.561,.198,.196,c.bark);
 cover(u,9.126,4.574,3.011,1.234,tile);
 u.block(0,.954,7.914,1.095);
 bed(u,0,.97,7.923,1.108,.226,c.darkStone,false);
 if(u.detail){
  for(let j=0;j<10;j++)u.box(0,1.555,.297+j*.269,7.936,.096,.209,j%5?c.old:c.bark);
  for(const x of [-3.94,0,3.94])u.beam([x,0,2.971],[x,0,4.172],.139,.118,c.bark);
  for(const s of sides)for(const t of sides)u.beam([s*3.94,0,4.06],[s*3.94,1.817*t,3.042],.14,.119,c.bark);
 }
 // Lane-facing bays are loaded at different times. Leave the centre bay
 // open, including the route to the back stack.
 for(const [i,n] of [9,5,7].entries()){
  const x=(i-1)*2.631;
  billet(u,x,.993,.233,10,n,i*161);
  if(i===1)continue;
  u.block(x,-.823,2.32,1.19);
  bed(u,x,-.827,2.316,1.057,.172,c.darkStone,false);
  billet(u,x,-.816,.181,10,i?5:8,47+i*97);
 }
 if(u.detail){
  lantern(u,0,-1.538,2.981,.962);
  for(const [x,n] of [[-3.763,1.493],[3.81,1.148],[1.191,.624]])vine(u,x,-1.645,3.018,n,7+x);
  for(const s of sides){
   u.box(s*2.63,-1.542,2.513,1.267,.093,.338,c.lake);
   for(const t of sides){
    u.rod([s*2.63+t*.497,-1.535,2.624],[s*2.63+t*.497,-1.53,3.012],.015,c.iron,5);
    u.box(s*2.63,-1.598,2.672+.305*(t-1)*.5,1.241,.023,.021,c.brass);
   }
   for(let i=0;i<(s<0?4:3);i++)u.box(s*2.63+(i-(s<0?1.5:1))*.167,-1.597,2.569,.042,.016,.217,c.rim);
  }
 }
 const a=seat(k,-2.915,-3.663,.19,3.651,1.27);
 if(a.detail===2){
  // A fresh, partly sawn kerf. Chips collect just below it, with a few
  // longer strips of bark at the dry side of the trestle.
  for(let j=0;j<64;j++){
   const angle=j*2.39996,t=.177+.914*random(j+10),x=.611+.79*cos(angle)*t,y=sin(angle)*t;
   const b=a.frame(x,y,a.g(x,y),angle+1.411*random(j));
   const l=.031+random(j+1)*.112,m=j%5?sawn:c.bark;
   b.face([[-l,.021,.012],[l*.083,.032,.027],[l,0,.008],[0,-.02,.023]],m);
   b.face([[-l,.021,.012],[0,-.02,.023],[0,-.036,.008]],c.pine);
  }
  for(let i=0;i<3;i++){
   const x=.622+i*.061;
   a.box(x,0,1.318,.013,.142,.026,c.tar);
  }
 }
 for(const s of sides){
  const x=1.057*s;
  a.block(x,0,.296,1.211);
  for(const t of sides)a.beam([x,.554*t,a.g(x,.554*t)-.087],[x,-.316*t,1.174],.143,.123,c.oak);
  if(k.detail)a.rod([x-.093,0,.741],[x+.085,0,.741],.046,c.iron,7);
 }
 a.box(0,0,.381,2.419,.14,.129,c.bark);
 a.block(0,0,3.93,.466);
 a.rod([-2,0,1.129],[1.934,0,1.129],.206,c.bark,10,.196);
 if(k.detail)for(const s of sides){
  a.rod([s*1.913,0,1.129],[s*2.005,0,1.129],.174,sawn,9);
  for(let i=0;i<3;i++)hoop(a,s*(1.061+i*.036),0,1.102,.244,.254,.017,c.hemp,'x',12);
 }
 const b=seat(k,3.624,-3.186,-.284,2.937,1.798);
 bed(b,0,0,2.937,1.798,.21,c.darkStone);
 billet(b,0,-.39,.213,12,5,204);
 billet(b,0,.462,.213,12,7,902);
 if(k.detail){
  b.box(0,.453,1.588,3.174,1.06,.071,c.oak);
  for(const s of sides)b.box(s*1.427,0,.21,.112,1.801,1.491,c.bark);
  b.box(0,-.349,1.212,3.125,.725,.056,c.pine);
  b.box(0,-.586,1.273,3.021,.356,.102,c.lake);
 }
 cobbles(k,-.412,-2.018,2.421,5.17,.063);
}

function wash(k){
 const u=seat(k,0,0,0,5.91,3.813),m=c.sand;
 // The back of the arch fits into the 470 m radius wall. A clay pipe
 // under the scalloped cap leads across the cistern to the wash trough.
 bed(u,0,4.736,4.866,1.127,.52,c.darkStone);
 const y=3.935;
 for(const sign of sides){
  const x=sign*1.563;
  u.block(x,4.229,.861,1.171);
  u.box(x,4.337,.507,.862,1.041,2.174,m);
  u.box(x,4.313,.48,1.032,1.174,.269,c.dust);
  u.box(x,4.313,2.574,1.021,1.174,.244,c.lime);
  if(u.detail){
   for(const h of [1.065,1.708,2.448])u.box(x,4.294,h,.9,1.055,.062,c.dust);
   vine(u,x+.172,3.734,2.808,1.248+sign*.441,5+sign);
   u.box(x,3.791,1.223,.522,.098,.859,c.jar);
   for(let j=0;j<3;j++)u.box(x,3.735,1.352+.241*j,.348,.022,.066,c.lime);
  }
 }
 u.box(0,4.807,.487,2.356,.861,2.326,c.darkStone);
 wedge(u,0,3.751,2.731,1.146,.514,1.466,m,u.detail?15:7);
 u.rod([0,4.62,2.74],[0,4.712,2.74],1.202,c.darkStone,u.detail?24:9);
 // A covered feed to keep grit out of the clean basin.
 bed(u,0,1.516,.858,5.243,1.217,c.dust);
 u.rod([0,4.472,1.484],[0,-1.429,1.238],.231,c.burnt,u.detail?14:7);
 if(u.detail){
  for(let i=0;i<9;i++){
   const Y=-1.18+i*.647,Z=1.248+i*.0269;
   u.rod([0,Y,Z],[0,Y+.081,Z+.003],.276,i%3?c.clay:c.jar,14);
   u.box(0,Y,1.198,.78,.284,.14,c.sand);
  }
  for(let j=0;j<9;j++)u.box((j-4)*.211,4.214,.517,.071,.123,2.118+(4-Math.abs(j-4))*.137,c.iron);
  u.box(0,4.179,2.486,2.139,.145,.112,c.bronze);
  u.rod([0,4.141,2.764],[0,4.044,2.764],.521,c.jar,18);
  hoop(u,0,4.049,2.764,.522,.522,.05,c.brass);
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   u.face([[0,4.016,2.764],[.171*sin(a-.59),4.011,2.764+.171*cos(a-.59)],
    [.44*sin(a),4.011,2.764+.44*cos(a)],[.171*sin(a+.59),4.011,2.764+.171*cos(a+.59)]],c.lime);
  }
 }
 bed(u,0,-2.161,3.842,1.773,.397,c.darkStone);
 const basin=u.frame(0,-2.161);
 basin.course?.('kiln');
 for(const v of sides){
  basin.box(0,v*.796,.397,3.832,.201,.519,m);
  basin.box(v*1.827,0,.397,.197,1.414,.519,m);
  if(k.detail){
   basin.box(0,v*.796,.886,3.913,.243,.088,c.lime);
   basin.box(v*1.827,0,.886,.246,1.376,.088,c.lime);
  }
 }
 basin.box(0,0,.765,3.499,1.399,.063,['water','#398584']);
 kilnSpout(basin);
 if(k.detail){
  for(let j=-3;j<=3;j++){
   const x=j*.512;
   basin.box(x,-.904,.56,.482,.028,.137,j%2?c.jar:c.green);
   if(k.detail===2){
    for(const p of [-.168,.168])basin.box(x+p,-.921,.615,.117,.012,.019,c.lime);
    basin.face([[x-.061,-.924,.627],[x,-.924,.689],[x+.061,-.924,.627],[x,-.924,.57]],c.lime);
   }
  }
 }
 const v=seat(k,3.169,-.758,.139,1.45,3.11);
 const top=bench(v.frame(0,0,0,PI/2),3.39,1.061,.879);
 if(k.detail)for(const [x,r,m] of [[-1.063,.401,c.jar],[-.231,.323,c.burnt],[.464,.289,c.jar],[1.125,.274,c.clay]])drum(top,x,0,0,r,r*2.21,m);
 const w=seat(k,-3.087,-.401,-.327,1.98,3.14);
 bed(w,0,0,1.88,3.102,.278,c.darkStone);
 if(k.detail){
  for(const s of sides)for(const t of sides)drum(w,.42*s,.707*t,.276,s<0?.336:.367,.907+s*.077,t<0?c.burnt:c.clay);
  vine(u,-.824,3.557,4.014,1.71,8);
 }
 cobbles(k,.13,-3.896,3.961,1.399,.042);
}
// Curved barrel tiles laid over a convex wooden former. Leave the cut
// ends exposed on the drying rack so the different batches are visible.
function tileRow(k,n,w,d,seed,raw=false){
 const pitch=w/n,R=.458*pitch,H=R*.67;
 if(k.detail!==2){k.box(0,0,0,w,d,H,raw?c.clay:c.burnt);return}
 for(let j=0;j<n;j++){
  const x=(j+.5)*pitch-.5*w,seeded=random(j*6107+seed),m=raw?['clay',seeded<.42?'#bc8460':'#c8916f']:tints[floor(seeded*5)];
  const at=(i,t,f)=>[x+R*f*cos(i*PI/7),t*d*.5+.043*seeded,.009+H*f*sin(i*PI/7)];
  for(let i=0;i<7;i++){
   k.face([at(i,-1,1),at(i+1,-1,1),at(i+1,1,1),at(i,1,1)],m);
   k.face([at(i,1,.77),at(i+1,1,.77),at(i+1,-1,.77),at(i,-1,.77)],c.burnt);
   for(const s of sides)k.face([at(i,s,1),at(i+1,s,1),at(i+1,s,.77),at(i,s,.77)],m);
  }
 }
}
function dry(k){
 const u=seat(k,-1.633,1.163,.062,7.53,3.19);
 for(const x of [-3.538,.036,3.538]){
  for(const s of sides){
   const y=1.351*s;
   foot(u,x,y,2.784,.184);
   if(u.detail)u.beam([x,y,2.117],[x*.82,y,2.681],.101,.116,c.bark);
  }
  u.box(x,0,2.603,.154,3.221,.157,c.pine);
 }
 cover(u,8.13,3.998,2.742,.826,c.slate,c.bark,false);
 for(const t of sides)u.box(0,t*1.351,2.677,7.51,.175,.169,c.bark);
 for(let j=0;j<2;j++){
  const f=u.frame(1.762*(j?1:-1),-.386);
  f.block(0,0,3.294,1.27);
  for(const s of sides)for(const t of sides)foot(f,1.535*s,.51*t,2.105,.112,c.oak,false);
  for(let i=0;i<5;i++){
   const z=.37+i*.397;
   f.box(0,0,z,3.294,1.173,.073,i%3?c.pine:c.oak);
   if(!u.detail)continue;
   if(i===4&&j)continue;
   for(const t of sides)tileRow(f.frame(0,t*.281,z+.072),9,3.061,.511,17*i+6*t+j*343,j===0);
  }
  if(u.detail)f.beam([-1.528,.575,.392],[1.581,.575,2.014],.107,.122,c.bark);
 }
 // The loose lengths of fabric under the ridge mark a working drying shed.
 if(k.detail){
  for(let i=0;i<9;i++){
   const x=(i-4)*.774,z=2.639,knot=2.209+.081*random(i+9);
   const m=i%3?c.cloud:c.red;
   u.box(x,-1.547,knot,.749,.042,z-knot,m);
   u.face([[x-.374,-1.562,knot],[x-.133,-1.624,knot-.131],[x+.203,-1.596,knot-.109],[x+.374,-1.562,knot]],m);
   if(k.detail===2)u.box(x,-1.579,knot+.059,.74,.034,.021,i%3?c.red:c.cloud);
  }
  u.box(0,-1.538,2.638,7.25,.095,.098,c.oak);
  for(const s of sides)vine(u,3.611*s,-1.446,2.695,.816+(s+1)*.239,s*7);
 }
 const p=seat(k,3.847,-1.19,-.274,2.157,4.112);
 for(let i=0;i<3;i++){
  const b=seat(p,.059*i,1.282*(i-1),.018*i,2.401,1.119);
  const t=bench(b,2.466,1.108,.519+(i%2)*.064);
  tileRow(t.frame(0,.197),7,2.372,.541,21+i,true);
  tileRow(t.frame(-.294,-.336),5,1.713,.42,52+i,true);
 }
 const f=seat(k,-2.622,-3.588,-.13,3.381,1.405);
 const work=bench(f,3.376,1.319,.977);
 if(k.detail){
  work.box(-.721,0,0,1.711,1.159,.057,c.old);
  for(let j=0;j<3;j++){
   const x=-1.235+j*.507;
   work.rod([x,-.411,.067],[x,.426,.067],.201,c.pine,10,.171);
  }
  work.rod([.591,-.471,.101],[.591,.421,.101],.104,c.bark,9);
  work.rod([.591,-.598,.101],[.591,.569,.101],.041,c.pine,9);
  drum(work,1.203,.176,0,.28,.591,c.jar);
  const jar=seat(k,1.271,-3.765,.281,.84,.85);
  bed(jar,0,0,.851,.855,.127,c.darkStone,false);
  drum(jar,0,0,.127,.38,.943,c.burnt);
 }
 k.block(1.271,-3.765,.851,.855,.281);
 cobbles(k,0,-3.599,1.537,4.65,.067,13);
}
function wheel(k,s,r,h){
 const y=.958*s,w=.157;
 const at=(a,r,v)=>[r*cos(a),y+v,h+r*sin(a)];
 const n=k.detail===2?32:k.detail?16:9;
 for(let i=0;i<n;i++){
  const a=tau*i/n,b=tau*(i+1)/n;
  const face=(R,Y)=>at(a,R,Y),end=(R,Y)=>at(b,R,Y);
  k.face([face(r,-w*.5),end(r,-w*.5),end(r,w*.5),face(r,w*.5)],c.iron);
  k.face([face(r-.111,-w*.5),end(r-.111,-w*.5),end(r-.111,w*.5),face(r-.111,w*.5)],c.bark);
  for(const t of sides){
   const v=t*w*.5;
   k.face([face(r,v),end(r,v),end(r-.111,v),face(r-.111,v)],c.oak);
   if(k.detail===2)k.face([face(r,t*.082),end(r,t*.082),end(r-.024,t*.082),face(r-.024,t*.082)],c.iron);
  }
 }
 for(let i=0;i<10;i++)k.beam([0,y,h],at(i*tau/10,r-.078,0),.065,.081,i%3?c.pine:c.oak);
 k.rod([0,y-.214,h],[0,y+.214,h],.153,c.oak,9);
 if(k.detail){
  k.rod([0,y+s*.128,h],[0,y+s*.181,h],.166,c.iron,12);
  k.rod([0,y+s*.21,h],[0,y+s*.241,h],.103,c.brass,9);
  k.box(0,y+s*.251,h-.117,.037,.03,.234,c.iron,.028);
 }
}
function cart(k){
 const a=seat(k,-.576,-.725,.083,2,1.755);
 const low=a.g(0,-.958),high=a.g(0,.958),h=max(low,high)+.702;
 // The roadside camber changes by nearly 40 cm between wheels. A level
 // loading dock with two timber stops takes the weight of the fragile jars.
 const ground=h-.685;
 bed(a,0,0,3.117,2.237,ground-.094,c.dust);
 if(a.detail===2){
  for(let j=-4;j<=4;j++){
   const x=j*.353;
   a.box(x,0,ground-.098,.346,2.289,.098,j%3?c.old:c.oak);
   for(const s of sides)a.post(x,1.079*s,ground-.006,.014,.017,c.iron,6);
  }
 }else a.box(0,0,ground-.098,3.172,2.289,.098,c.old);
 a.box(0,0,h+.089,3.103,1.65,.132,c.old);
 a.rod([0,-1.119,h],[0,1.119,h],.096,c.tar,8);
 for(const s of sides){
  wheel(a,s,.692,h);
  a.block(0,s*.958,1.348,.413);
  for(const t of sides){
   a.beam([.172*t,.958*s,ground-.019],[.494*t,.958*s,ground+.118],.254,.087,c.bark);
   if(a.detail)a.box(.477*t,.958*s,ground,.084,.258,.112,c.bronze);
  }
  const y=.735*s;
  for(const x of [-1.472,-.132,1.473]){
   a.box(x,y,h+.076,.097,.121,.767,c.bark);
   if(a.detail)a.box(x,y,h+.745,.114,.14,.103,c.redIron);
  }
  for(let i=0;i<3;i++)a.box(0,.787*s,h+.266+i*.177,3.091,.071,.128,i===1?c.lake:c.oak);
  a.box(s*1.503,0,h+.241,.078,1.472,.377,c.pine);
  a.beam([1.167,y,h+.159],[3.982,y*.761,h-.137],.11,.116,c.oak);
  a.block(2.803,y*.882,2.418,.242);
  a.box(2.361,y*.87,a.g(2.361,y*.87)-.132,.127,.147,h-a.g(2.361,y*.87)+.221,c.old);
  if(a.detail)a.rod([3.617,y*.791,h-.094],[4.041,y*.756,h-.143],.081,c.iron,9);
 }
 if(k.detail){
  for(const s of sides){
   for(const x of [-1.063,-.305,.462,1.147]){
    const r=x>0?.295:.336;
    drum(a,x,s*.35,h+.213,r,r*3.134,s*x>0?c.jar:c.clay,true);
   }
  }
  for(const x of [-1.063,.462]){
   // A doubled lashing bears on the two lids, rather than hanging in
   // midair over an empty bay. The hemp turns under the sideboards.
   const cap=h+.264+3.134*(x>0?.295:.336);
   for(const v of [-.074,.074]){
    const rope=[[-.826,.544+h],[-.846,h+.802],[-.575,cap-.097],[-.471,cap],[-.203,cap],
     [.203,cap],[.471,cap],[.575,cap-.097],[.846,h+.802],[.826,.544+h]];
    line(a,rope.map(([y,z])=>[x+v,y,z]),.017,c.cord,5);
   }
   for(const sign of sides)a.rod([x-.131,sign*.837,h+.578],[x+.131,sign*.837,h+.578],.031,c.hemp,7);
  }
  const b=seat(k,-3.294,.051,-.242,.8,.86);
  bed(b,0,0,.802,.842,.072,c.darkStone,false);
  hamper(b,0,0,.074,.39,.558);
  for(const s of sides)drum(b,s*.159,.048,.471,.132,.302,s<0?blue:c.clay);
  const top=bench(seat(k,-.704,1.797,-.099,2.41,1.13),2.637,1.115,.769);
  drum(top,-.859,0,0,.293,.721,c.clay);
  drum(top,-.122,.119,0,.335,.832,c.jar);
  hamper(top,.724,.036,0,.357,.39);
 }else k.block(-.704,1.797,2.637,1.115,-.099);
 k.block(-3.294,.051,.802,.842,-.242);
}
function emblem(k,x,y,z,type){
 const t=k.frame(x,y,z);
 const m=c.cloud;
 if(type===0){
  for(let j=0;j<3;j++){
   const arc=i=>[-.231+.057*i,0,.08-.074*j+.022*sin(i*PI*.5)];
   for(let i=0;i<8;i++)t.beam(arc(i),arc(i+1),.022,.017,m);
  }
 }else if(type===1){
  t.face([[-.223,0,.024],[0,0,.167],[.223,0,.024]],m);
  for(const s of [-1,0,1])t.box(.145*s,0,-.129,.03,.024,.167,m);
  t.box(0,0,-.146,.429,.026,.031,m);
 }else{
  for(const s of sides){
   t.box(.169*s,0,-.124,.096,.018,.26,m);
   t.box(.169*s,0,.114,.127,.018,.052,m);
  }
  t.box(0,0,.04,.266,.018,.057,m);
  for(let j=-1;j<=1;j++)t.box(.089*j,0,.085,.054,.018,.047,m);
 }
}
function sign(k){
 const u=seat(k,0,0,0,.582,.584);
 bed(u,0,0,.571,.572,.426,c.darkStone);
 u.box(0,0,.397,.602,.603,.106,c.lime);
 u.box(0,0,.503,.223,.227,2.536,c.bark);
 u.box(0,0,2.938,.28,.28,.112,c.iron);
 u.post(0,0,3.032,.235,.202,c.bronze,8,.042);
 // View from the southbound kiln road. East is to the walker's left.
 u.block(0,-.158,1.733,.154);
 const panels=[[2.486,-1,c.lake],[1.931,0,c.redwood],[1.376,1,c.deep]];
 for(const [j,[z,s,m]] of panels.entries()){
  const x=s*.161;
  u.box(x,-.158,z-.249,1.419,.117,.498,c.bark);
  if(!u.detail)continue;
  for(const back of sides){
   const b=u.frame(x,back<0?-.229:-.088,z,back<0?0:PI);
   b.box(0,0,-.211,1.321,.026,.422,m);
   for(const a of sides)b.box(0,-.014,.202*a-.009,1.313,.014,.018,c.brass);
   const arrow=back<0?s:-s;
   if(k.detail===2)emblem(b,arrow?.203*-arrow:-.256,-.021,0,j);
   const pt=(q,v)=>arrow?[arrow*(q+.393),-.032,v]:[.319+v,-.032,q*(back<0?1:-1)];
   b.face([pt(-.167,-.031),pt(.012,-.031),pt(.012,.031),pt(-.167,.031)],c.rim);
   b.face([pt(.012,-.098),pt(.174,0),pt(.012,.098)],c.rim);
  }
 }
 u.box(0,0,.679,.276,.267,.123,c.redIron);
 if(k.detail){
  u.box(0,0,.897,.323,.303,.091,c.bronze);
  vine(u,.082,-.129,1.006,.65,4);
 }
}

export const kilnYards=[
 {id:'field_fuel',name:'窯焚きの薪棚',x:376.641,y:161.953,yaw:0.8029,radius:8,view:[-2.294,-9.226,0.231,0.036],
  note:'窯を焚く順に薪の札が掛かっています。鋸台には、まだ切り終えていない丸太が残っています。',build:fuel},
 {id:'field_wash',name:'素焼きの洗い場',x:392.604,y:113.729,yaw:-2.169292,radius:6.2,view:[2.63,-6.77,-0.346,0.021],
  note:'城壁の吐水口から素焼きの管をたどると、洗い終えた甕が並ぶ石の水槽に着きます。',build:wash},
 {id:'field_cart',name:'青釉の甕を運ぶ荷車',x:424.461,y:92.349,yaw:0.84742,radius:5.3,view:[-2.311,-6.513,0.341,-0.095],
  note:'青い甕と素焼きの甕を縛った二輪車。籠には小さな見本がふたつ。',build:cart},
 {id:'field_dry',name:'丸瓦の乾し場',x:457.03,y:7.15,yaw:-1.993635,radius:8.4,view:[3.673,-9.93,-0.332,0.029],
  note:'丸い木型と、日陰で乾かす瓦。焼く前と後で色が変わります。',build:dry},
 {id:'field_sign',name:'三つの絵の木標',x:510.23,y:-100.12,yaw:2.911,radius:1.76,view:[-3.233,-7.241,0.388,-0.012],
  note:'雲の絵を左へ、赤い屋根をまっすぐ、城壁を右へ。',build:sign}
];
