// The lookout copies a sounding line onto the dry rule beside the pull.
// Its datum is independent of the actual lake elevation far below.
import {colors as C,quarter,tau,sides,seat,grade,lod,lathe,line,hoop,strip,sunset,rule,jug} from './watermarks-kit.js';

const {sin,cos,PI,abs,min}=Math;
const umbra=['cast','#543a2d'],sea=['verdigris','#43806d'],mortar=['slate','#796d5a'];
const limestone=['limestone','#d3b991'];

function soundingBell(k){
 const fine=k.detail===2,n=lod(k,9,20,48);
 // Inside lip, sound bow, waist, shoulder and crown in one continuous casting.
 const section=fine?[
  [1.92,0],[1.92,.28,umbra],[1.884,.553,umbra],[1.775,.62,umbra],
  [1.198,.698,umbra],[.9,.769,umbra],[.689,.868,C.brown],[.398,.953,umbra],[.201,1.067,C.brown],
  [.08,1.196,C.bronze],[.09,1.267,C.rim],[.144,1.292,C.brass],[.193,1.282,sea],
  [.262,1.203,C.bronze],[.298,1.172,C.bronze],[.311,1.192,C.brass],[.344,1.174,C.brass],
  [.347,1.146,C.bronze],[.441,1.057,C.bronze],[.478,1.069,umbra],[.507,1.065,C.brass],
  [.514,1.029,C.bronze],[.693,.959,sea],[.72,.97,C.brass],[.746,.957,C.brass],
  [.76,.933,C.bronze],[.96,.875,C.bronze],[1.19,.819,C.bronze],[1.43,.781,C.bronze],
  [1.6,.767,C.bronze],[1.618,.789,C.brass],[1.661,.792,C.brass],[1.68,.759,umbra],
  [1.787,.756,sea],[1.802,.78,C.brass],[1.836,.785,C.rim],[1.856,.759,C.bronze],
  [1.94,.729,C.bronze],[2.015,.614,C.bronze],[2.068,.382,sea],[2.103,.33,C.brass],[2.112,0,C.brown]
 ]:k.detail?[
  [.73,0],[.74,.8,umbra],[.09,1.17,umbra],[.105,1.293,C.brass],[.226,1.242,C.brass],
  [.462,1.058,C.bronze],[.736,.949,sea],[1.17,.82,C.bronze],[1.603,.77,C.bronze],
  [1.69,.78,C.brass],[1.866,.75,sea],[2.06,.45,C.bronze],[2.1,0,C.bronze]
 ]:[[.108,0],[.108,1.295,C.brown],[.403,1.08,C.brass],[1.08,.845,C.bronze],[1.95,.757,sea],[2.12,0,C.bronze]];
 lathe(k,0,0,0,section,n,'z',PI/n);
 if(!k.detail){
  k.post(0,0,2.097,.396,.209,C.brown,5);
  k.post(0,0,-.274,.436,.153,C.iron,6);
 }
 if(k.detail){
  k.post(0,0,-.187,2.126,.066,umbra,10);
  k.ellipsoid(0,0,.014,.218,.218,.258,C.iron,fine?16:8,fine?9:4);
  k.post(0,0,-.373,.196,.073,C.brass,9,.049);
  for(const s of sides){
   const a=k.frame(0,0,0,s*quarter);
   hoop(a,0,0,2.236,.239,.224,.066,C.bronze,'y',fine?18:8);
  }
 }
 if(!fine)return;
 // Two continuous, slightly staggered raised waves. The motifs follow the
 // sloping foundry profile instead of being projected on a flat plaque.
 for(let row=0;row<2;row++){
  const wave=[];
  for(let i=0;i<144;i++){
   const a=tau*i/144,h=.559+.086*row+.036*sin(12*a+.5*row),r=1.033-(h-.514)*.39;
   wave.push([r*sin(a),-r*cos(a),h]);
  }
  line(k,wave,.012,row?C.rim:C.brass,5,true);
 }
 for(let i=0;i<24;i++){
  const a=i*tau/24;
  k.ellipsoid(.76*cos(a),.76*sin(a),1.729,.027,.027,.032,C.rim,6,3);
  const u=k.frame(0,0,0,a);
  // Chased flutes, slender toward the middle of the inscription band.
  if(i%6>1&&i%6<5){
   for(const side of sides){
    const p=[0,-.812,1.467],q=[side*.081,-.798,1.367],r=[0,-.879,1.104],t=[0,-.854,1.324];
    u.face([p,q,t],side>0?C.brass:C.brown);u.face([q,r,t],side>0?C.rim:sea);
   }
  }
 }
 for(let i=0;i<4;i++){
  const f=k.frame(0,0,0,i*quarter);
  lathe(f,0,-.876,1.187,[[-.015,0],[-.017,.27,C.deep],[-.028,.298,C.brass],[-.004,.333,C.brass],[.11,.312,sea],[.12,0,C.bronze]],24,'y');
  sunset(f,0,-.91,1.174,.236,C.rim,C.brass);
 }
}

function foot(k,x,datum){
 const w=1.41,d=1.54;
 const [low,high]=grade(k,x,0,w,d);
 const top=datum+.779,base=min(high+.069,datum-.406);
 k.block(x,0,w+.164,d+.154);
 if(!k.detail){
  k.box(x,0,low-.118,w,d,top-low+.118,C.sand);
  return;
 }
 k.box(x,0,low-.172,w-.071,d-.072,top-low+.115,mortar);
 k.box(x,0,low-.174,w+.141,d+.137,base-low+.29,C.darkStone);
 const rows=k.detail===2?5:2;
 for(let j=0;j<rows;j++){
  const z=base+(datum+.497-base)*j/rows,h=(datum+.497-base)/rows-.016;
  const join=.23*sin(x*2.876+j*1.421);
  for(const s of sides){
   const length=w*.5+s*join;
   k.box(x+s*(w-length)*.5,0,z,length-.016,d+.011*sin(j),h,j===0?C.darkStone:(j+s+1)%3?C.sand:limestone);
  }
 }
 k.box(x,0,datum+.497,w+.092,d+.074,.109,C.darkStone);
 k.box(x,0,datum+.606,w+.161,d+.14,.173,limestone);
 k.box(x,0,top,w-.246,d-.25,.085,C.deep);
 if(x>0)rule(k,x+.091,-d*.5-.017,datum-.043,true);
 else if(k.detail===2){
  // Worn corner cramps, one a later replacement.
  for(const s of sides){
   const z=datum+(s>0?.239:-.203);
   k.box(x+s*.54,-d/2-.015,z,.391,.039,.078,C.brown);
   k.box(x+s*.714,-d/2+.157,z,.052,.359,.078,C.iron);
   for(const a of [.412,.661])k.rod([x+s*a,-d/2-.008,z+.039],[x+s*a,-d/2-.049,z+.039],.027,C.brass,6);
  }
 }
}

// A small ship's glass set in gimbals on the old coping, trained downhill.
function glass(k){
 const n=lod(k,5,9,18);
 const [low,high]=grade(k,0,0,1.144,1.012);
 const b=high+.797;
 k.block(0,0,1.19,1.115);
 k.block(0,.711,.333,.381);
 k.box(0,0,low-.186,1.072,.961,b-low+.186,C.sand);
 k.box(0,0,b,1.189,1.115,.149,limestone);
 k.post(0,0,b+.149,.444,.122,C.bronze,n,.079);
 const h=b+.617;
 if(k.detail){
  lathe(k,0,0,b+.151,[[0,.342],[.047,.338,C.deep],[.079,.282,C.brass],[.128,.227,C.brown],[.158,.108,C.brass]],n);
  for(const s of sides){
   k.beam([0,0,h-.252],[s*.166,0,h-.169],.076,.076,C.brass);
   k.rod([s*.168,0,h-.183],[s*.168,0,h+.028],.037,C.brown,8);
  }
  k.rod([-.215,0,h],[.215,0,h],.053,C.brass,8);
 }
 const p=y=>[0,y,h-.188*y];
 const lengths=[[-.552,-.296,.053,C.brown],[-.296,-.127,.072,C.brass],[-.128,.37,.111,C.deep],[.367,.693,.126,C.bronze],[.689,.866,.157,C.brass]];
 if(!k.detail)k.rod(p(-.551),p(.842),.068,C.brown,5,.159);
 else for(const [a,b,r,m] of lengths)k.rod(p(a),p(b),r,m,n);
 if(k.detail===2){
  for(const [v,r] of [[-.557,.085],[-.521,.066],[-.307,.079],[-.146,.116],[.198,.116],[.352,.132],[.65,.135],[.81,.172]])k.rod(p(v),p(v+.027),r,C.brass,16);
  k.rod(p(.864),p(.87),.129,C.green,18);
  k.rod(p(-.555),p(-.568),.055,C.green,14);
  for(let j=0;j<48;j++){
   const a=tau*j/48,r=j%4===0?.367:.393;
   k.beam([r*sin(a),r*cos(a),b+.154],[.434*sin(a),.434*cos(a),b+.154],.013,.009,j%4?C.brown:C.deep);
  }
 }
}

function crown(k){
 const fine=k.detail===2,n=lod(k,2,6,16),m=lod(k,1,3,7);
 const roof=(u,v,z=0)=>[3.723*u,1.815*v,7.582-1.225*abs(v)+.302*v*v+.361*u**4+z];
 for(const s of sides){
  for(let i=0;i<n;i++){
   const u=i*2/n-1,v=(i+1)*2/n-1;
   for(let j=0;j<m;j++){
    const t=s*j/m,r=s*(j+1)/m;
    strip(k,roof(u,t),roof(v,t),roof(v,r),roof(u,r),i%5===3?C.patina:sea);
    strip(k,roof(u,t,-.121),roof(v,t,-.121),roof(v,r,-.121),roof(u,r,-.121),C.oak);
   }
   strip(k,roof(u,s),roof(v,s),roof(v,s,-.169),roof(u,s,-.169),C.deep);
   if(fine){
    const p=Array.from({length:m+1},(_,j)=>roof(u,s*j/m,.021));
    line(k,p,.024,C.deep,5);
    k.beam(roof(u,s,-.048),roof(v,s,-.048),.042,.034,C.brass);
    k.ellipsoid(...roof(u,s,-.13),.045,.056,.047,C.rim,7,4);
   }
  }
  for(const side of sides)for(let j=0;j<m;j++){
   const t=s*j/m,r=s*(j+1)/m;
   strip(k,roof(side,t),roof(side,r),roof(side,r,-.184),roof(side,t,-.184),C.brown);
  }
  if(!k.detail)continue;
  for(let i=-4;i<=4;i++){
   const u=i*.222;
   k.beam(roof(u,0,-.172),roof(u,s,-.172),.164,.188,C.bark);
   if(fine)k.beam(roof(u,s*.654,-.284),roof(u,s,-.214),.193,.195,C.pine);
  }
 }
 if(!k.detail){
  for(const s of sides)k.post(s*3.519,0,7.814,.761,.19,C.brown,4,.027);
  return;
 }
 line(k,Array.from({length:n+1},(_,i)=>roof(i*2/n-1,0,.064)),.095,C.brown,8);
 for(const side of sides){
  const [x,y,z]=roof(.961*side,0,.031);
  lathe(k,x,y,z,[[0,.182],[.111,.182,C.brass],[.183,.106,C.deep],[.406,.155,C.patina],[.673,0,C.brass]],fine?12:6);
  k.box(side*2.38,0,6.221,.216,3.241,.238,C.oak);
  for(const a of sides){
   k.beam([side*2.38,0,5.503],[side*2.38,a*1.17,6.278],.154,.191,C.pine);
   k.beam([side*2.38,a*1.23,6.32],[side*2.38,0,7.345],.147,.168,C.ash);
  }
 }
 k.box(0,0,7.135,6.843,.266,.24,C.oak);
 for(const side of sides)k.box(0,side*1.306,6.369,6.751,.164,.209,C.bark);
}

function pull(k){
 const x=1.673,h=5.362,r=1.076;
 const fine=k.detail===2;
 k.block(1.738,-1.201,.594,.528);
 if(!k.detail)lathe(k,x,0,h,[[0,.878],[0,1.076,C.oak]],9,'x');
 if(k.detail){
  lathe(k,x,0,h,[[-.11,r-.146],[-.113,r,C.oak],[-.054,r,C.brass],[-.034,r-.073,C.tar],
   [.035,r-.073,C.tar],[.061,r,C.brass],[.109,r,C.oak],[.109,r-.146,C.pine],[-.11,r-.146,C.oak]],fine?32:16,'x');
  for(let j=0;j<8;j++){
   const a=j*tau/8;
   k.beam([x,0,h],[x,cos(a)*r*.921,h+sin(a)*r*.921],.088,.119,C.pine);
   if(fine)k.rod([x-.139,.956*cos(a),h+.956*sin(a)],[x+.142,.956*cos(a),h+.956*sin(a)],.023,C.redIron,7);
  }
  k.rod([x-.17,0,h],[x+.171,0,h],.216,C.brown,fine?14:7);
  line(k,[[x,-1.015,h],[x,-1.025,3.13],[x,-1.101,2.089],[1.787,-1.111,1.804]],.031,C.cord,fine?8:4);
  k.box(1.892,-.914,1.697,.189,.464,.142,C.iron);
  k.rod([1.719,-1.119,1.761],[2.044,-1.119,1.761],.055,C.brass,7);
 }
 if(!fine)return;
 const rope=[];
 for(let j=0;j<=22;j++){
  const a=.622+(PI-.622)*j/22;
  rope.push([x,1.035*cos(a),h+1.035*sin(a)]);
 }
 line(k,rope,.032,C.hemp,6);
 for(let j=0;j<3;j++)hoop(k,1.801-.026*j,-1.18,1.332,.119+j*.016,.472-j*.038,.025,C.hemp,'y',18);
 for(let j=0;j<6;j++)k.post(1.681,-1.106,2.03+j*.047,.043,.047,j===1||j===4?C.red:C.barkCord,8);
 for(let i=0;i<4;i++){
  const path=[[1.68,-1.153,2.115],[1.52,-1.244,2.041],[1.402,-1.314,1.87],[1.281,-1.349,1.823],[1.238,-1.417,1.736]];
  const p=path.map(([a,b,c],j)=>[a+i*.049*j,b-i*.025*j,c-.18*sin(i*1.94)*j*.31]);
  for(let j=0;j<p.length-1;j++){
   const u=p[j],v=p[j+1];
   strip(k,u,v,[v[0]+.043,v[1]+.02,v[2]+.031],[u[0]+.043,u[1]+.02,u[2]+.031],i===2?C.cloud:C.red);
  }
 }
}

export function bell(site){
 const k=seat(site,0,1.17,-.071);
 const mark=1.288;
 for(const s of sides){
  const x=s*2.381;
  foot(k,x,mark);
  k.box(x,0,mark+.769,.58,.64,6.38-mark-.769,C.bark);
  if(!k.detail)continue;
  for(const z of [2.196,3.567,5.114,5.521,6.032]){
   k.box(x,0,z,.633,.695,.095,z===3.567?C.deep:C.iron);
   if(k.detail===2)for(const t of sides){
    k.rod([x,.331*t,z+.048],[x,.379*t,z+.048],.032,C.brass,7);
    k.box(x+t*.219,0,z+.014,.086,.708,.068,C.brown);
   }
  }
  for(const t of sides){
   k.beam([x,t*.33,4.371],[x+s*.728,t*.33,6.23],.198,.184,C.oak);
   k.beam([x,t*.354,5.651],[x-s*1.102,t*.354,6.178],.177,.163,C.ash);
   if(k.detail===2){
    k.box(x+t*.193,-.322,2.323,.046,.045,2.779,C.pine);
    k.box(x+t*.193,.322,2.323,.046,.045,2.779,C.pine);
   }
  }
 }
 k.box(0,0,6.062,6.556,.615,.398,C.bark);
 k.box(0,0,5.157,3.06,.48,.409,C.oak);
 k.rod([-2.761,0,5.362],[2.761,0,5.362],.131,C.iron,lod(k,5,9,16));
 if(k.detail)for(const s of sides){
  k.box(s*.347,0,4.876,.106,.555,.735,C.brown);
  k.box(s*1.415,0,5.112,.129,.525,.514,C.iron);
  k.rod([s*2.631,0,5.362],[s*2.804,0,5.362],.227,C.brass,12);
  k.box(0,s*.317,6.091,6.528,.052,.094,C.paint);
  if(k.detail===2)for(let i=-8;i<=8;i++)k.rod([i*.373,s*.302,6.316],[i*.373,s*.359,6.316],.039,C.brass,7);
 }
 soundingBell(k.frame(0,0,2.813));pull(k);crown(k);
 glass(seat(k,5.572,3.647,.147));
 // A seat in the lee. The keeper left an oilskin, a stoppered jug and a cup.
 const a=seat(site,-5.71,-1.383,-.64);
 a.block(0,0,3.002,.81);
 const z=grade(a,0,0,2.482,.665)[1]+.415;
 for(const s of sides){
  const x=s*1.148,g=grade(a,x,0,.49,.724)[0];
  a.box(x,0,g-.098,.49,.724,z-g+.098,C.darkStone);
 }
 a.box(0,0,z,3.001,.786,.142,limestone);
 if(a.detail){
  jug(a,-.882,.072,z+.142,.177,.485,C.patina);
  a.post(-.882,.072,z+.621,.062,.056,C.bark,8);
  jug(a,-.449,-.186,z+.142,.097,.161,C.brass,false);
  a.box(.63,.006,z+.144,1.01,.593,.118,C.ochre,-.1);
  if(a.detail===2){
   for(let i=0;i<13;i++){
    const p=(j,b)=>{
     const x=.17+.069*j;
     return [x,-.321+b,.254+z+.022*sin(j*1.193)+.046*sin(j*2.678+b*3)**2];
    };
    strip(a,p(i,0),p(i+1,0),p(i+1,.642),p(i,.642),i===10?C.red:C.ochre);
    const tail=j=>[.17+.069*j,-.446-.02*cos(j*1.194),z+.009-.069*sin(j*.716)];
    strip(a,p(i,0),p(i+1,0),tail(i+1),tail(i),i===10?C.red:C.ochre);
   }
  }
 }
}
