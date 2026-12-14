// The high opposite tympana shade two work benches. A thin slot between
// the roof and the upper collar lets warm air leave through either end.
import {tau,lod,hash,pick,turned,ring,stone,briar,finial,pot,slab,seal,paver,timber,cap,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
import {pollen} from './apiary-blooms.js';
const {PI,sin,cos,tan,abs,min,max,hypot,sqrt}=Math;
const sides=[-1,1],sun=['gilt','#e0ac44'],chestnut=['wood','#b57036'],cedar=['timber','#66341e'],
 iron=['iron','#46443c'],verdant=['cast','#487864'],boneWax=['lime','#ffeab2'],wax=['lime','#f2be58'],
 amber=['jewel','#ed9b3c'],wine=['linen','#a33326'],sand=['limestone','#e5c596'],pine=['wood','#d69948'];
const reds=[['roof','#b04825'],['roof','#ba4527'],['roof','#a14124'],['roof','#ab3b1e'],['tile','#c46235'],['roof','#c65420']];
const eave=4.38,half=4.016,span=3.143,g=3.33;
const zAt=t=>3.206+.218*t+3.797*t*t;
const curve=t=>eave*(1.-t);
function covering(k){
 const fine=k.detail>1;
 const n=lod(k,3,7,14),width=.413,tiles=20;
 for(const s of sides){
  // Closed deck on the underside. The dip at the bottom of the roof
  // is carried through to the bargeboards and the cut ends.
  const q=(t,v,d=0)=>[s*curve(t),v,zAt(t)+d];
  for(let i=0;i<n;i++){
   const t=i/n,u=(i+1)/n;
   const a=q(t,-half),b=q(t,half),c=q(u,half),d=q(u,-half);
   k.face([a,b,c,d],k.detail?dark:reds[3]);
   if(k.detail)k.face([q(t,-half,.086),q(t,half,.086),q(u,half,.086),q(u,-half,.086)],reds[3]);
   for(const side of sides){
    const v=side*half;
    k.beam(q(t,v,.005),q(u,v,.005),.222,.213,cedar);
    if(k.detail){
     k.beam(q(t,v+side*.104,.041),q(u,v+side*.104,.041),.043,.056,sun);
     if(fine)k.beam(q(t,v+side*.12,-.037),q(u,v+side*.12,-.037),.032,.051,green);
    }
   }
   if(!fine)continue;
   const end=u+.002;
   // Each shingle overhangs the course below. Its low exposed end is rounded.
   for(let j=0;j<tiles;j++){
    const v=(j-9.5)*width+(i%2?.084:-.084),h=width*.497;
    const tone=pick(reds,j*271+i*23+34*s);
    const bottom=t-.015-hash(i+j*17)*.003;
    const rnd=.022;
    const l=q(bottom,v-h*.55,.193),r=q(bottom,v+h*.55,.193);
    const left=q(bottom+rnd,v-h,.168),right=q(bottom+rnd,v+h,.168);
    const tl=q(end,v-h,.104),tr=q(end,v+h,.104);
    const below=p=>[p[0],p[1],p[2]-.099];
    k.face([tl,left,l,r],tone);k.face([tl,r,right,tr],tone);
    for(const h of [[left,l],[l,r],[r,right],[right,tr],[tl,left]])k.face([h[0],h[1],below(h[1]),below(h[0])],i%5===0?reds[2]:cedar);
   }
  }
  k.box(s*eave,0,3.049,.203,8.41,.294,heart);
  if(k.detail){
   k.box(s*(eave+.083),0,3.159,.067,8.434,.111,salt);
   k.box(s*(eave+.106),0,3.132,.044,8.465,.038,sun);
   for(let j=0;j<(fine?15:7);j++){
    const v=(j/(fine?14:6)-.5)*7.72;
    for(let h=0;h<4;h++){
     const t=h*.25,u=t+.25;
     k.beam(q(t,v,-.096),q(u,v,-.096),.148,.169,j%2?stave:heart);
    }
    if(fine){
     k.box(s*(eave+.042),v,3.012,.375,.191,.182,dark);
     k.rod([s*(eave+.189),v,3.109],[s*(eave+.262),v,3.109],.046,gold,7);
    }
   }
  }
 }
 const h=zAt(1);
 if(!fine)k.rod([0,-4.34,h+.082],[0,4.34,h+.082],.19,dark,7);
 else for(let j=0;j<22;j++){
  const y=(j-11)*.39;
  k.rod([0,y,h+.075],[0,y+.405,h+.075],.222,reds[0],10,.17);
  k.rod([0,y,h+.075],[0,y+.052,h+.075],.234,j%5?reds[3]:bronze,10);
 }
 for(const s of sides){
  k.post(0,3.984*s,h-.34,.612,.14,heart,6);
  finial(k,0,3.984*s,h+.244,.143);
 }
}
function carve(k){
 // A central rosette and two narrow openings, all visible from inside.
 const y=0,z=4.734,n=lod(k,6,12,24);
 k.box(0,0,3.5,6.642,.318,.24,dark);
 if(!k.detail){
  slab(k,[[-2.838,3.62],[0,7.293],[2.838,3.62]],0,.186,ochre);
  k.rod([0,.176,z],[0,-.166,z],.782,green,8);return;
 }
 k.box(0,-.143,3.544,6.574,.077,.055,sun);
 k.box(0,-.083,3.737,5.314,.155,.162,heart);
 k.box(0,0,5.525,2.061,.232,.199,heart);
 k.box(0,0,5.666,.19,.197,1.593,cedar);
 for(const s of sides){
  k.box(s*.85,0,3.794,.162,.22,1.886,chestnut);
  k.box(s*1.664,0,3.732,.16,.237,.936,cedar);
  k.beam([s*2.805,0,3.712],[s*1.501,0,4.491],.217,.204,heart);
  k.beam([s*1.51,0,4.475],[s*.721,0,5.713],.217,.213,heart);
  k.beam([s*.89,0,5.602],[s*.064,0,7.26],.24,.194,heart);
  if(k.detail===2){
   for(let j=1;j<4;j++)k.box(s*.526,0,5.668+j*.213,.968,.128,.136,chestnut);
   for(const l of [-1,1]){
    const f=k.frame(0,l*.083,0,l===1?PI:0);
    f.rod([s*.844,0,3.826],[s*.844,-.093,3.826],.058,bronze,8);
    f.rod([s*.844,0,5.607],[s*.844,-.093,5.607],.058,bronze,8);
    f.beam([s*.843,-.009,3.913],[s*1.499,-.009,4.381],.047,.087,stave);
   }
   k.rod([s*2.567,-.091,3.667],[s*2.567,-.091,3.181],.058,bronze,6);
   k.ellipsoid(s*2.567,-.092,3.124,.092,.078,.142,gold,8,5);
  }
 }
 ring(k,0,0,z,.731,.145,.277,dark,n);
 for(const s of sides){
  const f=k.frame(0,.105*s,0,s>0?PI:0);
  seal(f,0,-.059,z,.803,green);
  if(k.detail===2){
   ring(f,0,-.044,z,.83,.025,.071,sugar,32);
   for(let h=0;h<6;h++)f.rod([.414*cos(h*PI/3),-.046,z+.414*sin(h*PI/3)],[.414*cos(h*PI/3),-.096,z+.414*sin(h*PI/3)],.132,h%2?amber:salt,6);
  }
 }
}
function porch(k){
 for(const s of sides){
  for(const y of [-g,0,g]){
   if(s>0&&y===0)continue;
   const x=s*span,b=k.g(x,y)-.163;
   k.block(x,y,.701,.688);
   k.box(x,y,b,.662,.65,.666-b,mortar);
   k.box(x,y,.636,.698,.684,.157,bone);
   k.box(x,y,.784,.298,.298,2.804,heart);
   if(!k.detail)continue;
   stone(k,x,y,.819,.413,.393,.141,bronze,.019);
   k.box(x,y,3.216,.628,.529,.276,chestnut);
   k.box(x,y,3.142,.475,.472,.102,sugar);
   if(k.detail===2){
    for(const t of sides){
     k.box(x+t*.149,y,.901,.029,.164,2.257,cedar);
     k.box(x,y+t*.149,.901,.164,.029,2.257,cedar);
     for(const f of [-1,1]){
      k.post(x+t*.139,y+f*.139,.974,2.228,.048,stave,7);
      k.post(x+t*.139,y+f*.139,1.005,.105,.064,gold,7);
     }
    }
    stone(k,x,y,.538,.694,.655,.073,ochre,.016);
   }
   for(const t of sides){
    if(y*t<1)k.beam([x,y,2.241],[x,y+t*1.115,3.453],.167,.195,heart);
    if(y===0&&t===-1&&k.detail===1)continue;
    k.beam([x,y,2.413],[x+t*1.097,y,3.412],.214,.181,heart);
   }
   if(k.detail===2)for(const t of sides){
    const f=k.frame(x,y+t*.16,0,t>0?PI:0);
    seal(f,0,-.027,2.802,.154,verdant);
   }
  }
  k.box(s*span,0,3.368,.332,8.378,.273,cedar);
  carve(k.frame(0,3.81*s,0,s===1?PI:0));
 }
 k.box(0,0,3.491,6.668,.306,.262,heart);
 k.box(0,0,7.048,.241,8.356,.201,heart);
 if(k.detail)for(const y of [-g,0,g]){
  k.box(0,y,3.598,.182,.184,3.719,dark);
  for(const s of sides){
   k.beam([0,y,3.752],[s*2.071,y,4.246],.142,.147,heart);
   k.beam([s*span,y,3.506],[s*1.733,y,4.213],.152,.185,cedar);
   k.beam([s*1.733,y,4.213],[s*.054,y,6.997],.152,.185,cedar);
  }
 }
}

// The boiling pots live on a brick bench directly in front of the flue.
// Their rims sit just inside the shoulder of the copper hood.
const firebrick=[['brick','#b9693e'],['brick','#94482c'],['brick','#a75832'],['brick','#b55b36'],['brick','#b36949']];
function boiler(k,x,y,r,full){
 const n=lod(k,6,10,20);
 if(!k.detail){k.post(x,y,.729,.484,r,'copper',n);return}
 const bowl=[[0,.531],[.038,.761,iron],[.209,.926,'copper'],[.258,.944,bronze],[.281,.932,bronze],[.501,.938,'copper'],
 [.543,1,bronze],[.603,1,bronze],[.611,.824,sun],[.495,.826,dark],[.138,.697,iron],[.138,0,iron]];
 turned(k,x,y,.744,bowl.map(([h,w,m])=>[h,w*r,m]),n);
 k.post(x,y,1.118,.023,r*.824,full?amber:slate,n);
 if(k.detail>1){
  for(const s of sides){
   const f=k.frame(x+s*r*.911,y,1.148,s<0?0:PI);
   f.beam([0,0,0],[-.084,0,.065],.071,.068,bronze);
   ring(f,-.107,0,.035,.061,.027,.066,bronze,10);
  }
  for(let i=0;i<11;i++){
   const a=i*2.339,d=r*.54*hash(i+11);
   k.ellipsoid(x+d*sin(a),y+d*cos(a),1.141,.033,.024,.009,full?boneWax:sky,6,3);
  }
  if(full)k.rod([x,y,1.08],[x+.23,y+.172,1.662],.028,chestnut,7,.021);
 }
}
function hearth(k){
 const f=k.frame(2.79,1.847);
 f.block(0,.187,2.419,1.373);
 f.block(.052,-.774,2.707,1.424);
 f.box(0,.148,-.385,2.367,1.231,3.674,lime);
 if(k.detail){
  f.box(0,.144,3.141,2.437,1.254,.122,ochre);
  f.box(0,.144,3.253,2.48,1.282,.095,cedar);
  f.box(0,.144,3.341,2.495,1.313,.044,bronze);
 }
 f.box(.054,-.752,-.336,2.622,1.279,1.005,dark);
 f.box(.054,-.749,.662,2.665,1.32,.129,mortar);
 f.box(.42,.117,2.808,1.174,1.158,4.994,ochre);
 f.box(.42,.117,7.751,1.381,1.364,.28,sand);
 f.box(.42,.117,8.007,1.194,1.174,.497,cedar);
 f.box(.42,.117,8.453,1.687,1.679,.177,green);
 f.post(.42,.117,8.63,.677,1.346,'copper',4,.09);
 if(k.detail){
  finial(f,.42,.117,9.196,.091);
  for(let i=0;i<15;i++){
   const x=.42+sin(i*PI*.5)*.024;
   f.box(x,.117,3.189+i*.311,1.224,1.217,.305,pick(firebrick,i));
   if(i%4===0)stone(f,.42,.117,3.11+i*.311,1.294,1.279,.109,pick(wall,i*3),.023);
  }
  for(const s of sides){
   for(const t of sides){
    f.box(.42+s*.559,.117+t*.552,7.944,.174,.163,.594,sand);
    f.beam([.42+s*.88,.117+t*.868,8.62],[.42,.117,9.303],.085,.087,gold);
   }
   f.box(s*1.096,-.494,.725,.211,.221,1.726,cedar);
   f.box(s*1.087,-.482,.842,.24,.314,.24,bone);
   f.box(s*1.223,-.773,.19,.196,1.283,.207,ochre);
  }
  f.box(0,-.484,.787,1.956,.063,1.673,'basalt');
  f.box(.052,-.753,.572,2.671,1.311,.103,sand);
  for(const side of sides){
   const b=f.frame(.054+side*.657,-1.411);
   b.box(0,.026,.091,.709,.081,.273,'iron');
   ring(b,0,0,.258,.272,.094,.089,'brick',9,0,PI);
   for(const x of sides)b.box(x*.319,0,-.038,.097,.089,.309,'brick');
   if(k.detail>1){
    for(let i=-3;i<=3;i++)b.box(i*.067,-.014,.141,.025,.026,.19+cos(i*.42)*.13,bronze);
    b.post(.1,-.034,.226,.066,.038,iron,6);
   }
  }
  const hood=f.frame(0,-.86,2.194);
  hood.box(0,0,0,2.801,1.229,.197,bronze);
  for(const side of sides){
   const front=(u,v,w)=>[u,v*side,w];
   hood.face([front(-1.385,.571,.166),front(1.385,.571,.166),front(.946,.268,1.24),front(-.103,.268,1.24)],'copper');
   const sideQ=(v,w,h)=>[v*side+(w>1?.421:0),h,w];
   hood.face([sideQ(1.385,.166,-.571),sideQ(1.385,.166,.571),sideQ(.524,1.24,.268),sideQ(.524,1.24,-.268)],'copper');
   for(const l of sides)hood.rod(front(1.388*l,.571,.176),front(.421+.524*l,.268,1.248),.044,bronze,6);
  }
  hood.box(.42,.438,1.171,1.093,1.479,.177,iron);
  hood.box(0,-.601,.051,2.831,.061,.053,gold);
  seal(hood,.117,-.574,.29,.264,green);
  if(k.detail===2){
   for(let j=0;j<6;j++){
    for(let i=0;i<6;i++){
     const width=1.867/6;
     f.box((i-2.5)*width,-.511,.811+j*.222,width-.011,.055,.21,pick(firebrick,j*6+i));
    }
   }
   for(let j=0;j<9;j++)for(const s of sides){
    const b=f.frame(s*1.179,.15,.097+j*.263,-s*PI*.5);
    for(let i=0;i<3;i++)stone(b,(i-1)*.399,-.014,0,.391,.052,.259,pick(wall,i+j*3),.012);
   }
   for(let h=0;h<=14;h++)hood.rod([-1.299+h*.185,-.599,.13],[-1.299+h*.185,-.652,.13],.038,gold,6);
   // Cut limestone corner keys on the return of the flue, where
   // repaired joints remain visible from the uphill approach.
   for(const s of sides){
    for(let j=0;j<9;j++){
     stone(f,s*(j%2?.994:.889),.717,.094+j*.263,j%2?.369:.571,.128,.249,pick(wall,132+j+s),.015);
    }
   }
   f.box(0,.752,2.46,2.417,.152,.19,ochre);
   for(let i=0;i<5;i++)f.box(0,.527,2.71+i*.144,2.31-.196*i,.51-.044*i,.152,pick(wall,i+117));
   for(let i=-2;i<=2;i++)f.box(i*.196,.78,.958,.128,.125,.611,cedar);
   f.box(0,.771,1.595,1.16,.138,.147,heart);
   f.box(0,.779,.827,1.19,.154,.182,sand);
   // Copper ladle on its peg.
   f.rod([-.942,-.467,1.962],[-.942,-.779,1.962],.026,bronze,6);
   ring(f,-.942,-.697,1.937,.04,.022,.043,bronze,10);
   f.rod([-.942,-.698,1.901],[-.953,-.885,1.518],.021,'copper',7);
   f.ellipsoid(-.963,-.922,1.492,.107,.121,.072,'copper',11,5);
  }
 }
 boiler(f,-.49,-.949,.427,false);
 boiler(f,.649,-.945,.417,true);
}

// The small frame holds straight broches. The wheel has wet pairs
// spread round the rim, returning drips to a shallow collecting tray.
function pair(k,x,y,h,angle,r,len,seed){
 const f=k.frame(x,y,h,angle);
 const hue=seed%4===0?boneWax:seed%3===0?['lime','#f7cf81']:wax;
 const gap=r*1.42;
 if(k.detail===1){
  for(const s of sides)f.post(s*gap,0,-len-.068,len+.079,r,hue,5,r*.77);
  return;
 }
 const n=7;
 f.rod([-gap,0,.007],[gap,0,.007],.008,'rope',5);
 for(const s of sides){
  const u=s*gap,top=.063+hash(seed+4*s)*.037,l=len+hash(seed+s+67)*.026;
  f.rod([u,0,.012],[u,0,-top-.028],.0071,'rope',5);
  turned(f,u,0,-top-l,[[0,0],[0,r*.616,hue],[.013,r*.936,hue],[.055,r,hue],[l*.895,r*.881,hue],
    [l-.025,r*.697,hue],[l,r*.364,boneWax],[l,0,boneWax]],n);
  if(hash(seed+s*21)>.32){
   f.ellipsoid(u,-r*.903,-top-l*.271,.006,.006,.062,boneWax,5,4);
   f.ellipsoid(u,0,-top-l,.012,.013,.031,hue,6,3);
  }
 }
}
function wheel(k){
 const f=k.frame(-1.981,-.023),b=f.g(0,0);
 const n=lod(k,6,10,24);
 f.circle(0,0,.914);
 if(!k.detail){
  f.post(0,0,b-.16,.995-b,.489,heart,n,.747);
  f.post(0,0,.805,.133,.878,bronze,n);
  f.post(0,0,1.478,.575,.787,wax,n);
  f.post(0,0,2.038,1.59,.084,cedar,5);return;
 }
 f.post(0,0,b-.202,.567-b,.503,mortar,8,.412);
 f.post(0,0,.334,.519,.317,chestnut,n,.246);
 for(const t of [.38,.683])f.post(0,0,t,.075,.34,bronze,n);
 turned(f,0,0,.827,[[-.079,0],[-.077,.397,heart],[-.025,.828,chestnut],[.048,.892,bronze],[.089,.892,bronze],[.095,.852,gold],
  [.019,.793,'copper'],[.009,0,'copper']],n);
 f.post(0,0,2.119,1.432,.041,iron,n);
 f.post(0,0,3.39,.118,.16,bronze,8,.199);
 f.post(0,0,2.101,.215,.203,bronze,n,.118);
 f.ellipsoid(0,0,2.053,.105,.105,.137,gold,8,4);
 for(let i=0;i<12;i++){
  const a=tau*i/12+.18,q=f.frame(0,0,0,a);
  if(i%2===0){
   q.beam([0,0,2.173],[0,-.81,2.173],.058,.071,heart);
   q.rod([0,-.717,2.178],[0,-.02,2.848],.019,bronze,6);
  }
  const h=tau/12;
  q.beam([0,-.757,2.131],[-.757*sin(h),-.757*cos(h),2.131],.061,.066,bronze);
  q.rod([0,-.706,2.117],[0,-.867,2.117],.024,stave,6);
  if(k.detail===2){
   q.ellipsoid(0,-.866,2.117,.032,.03,.033,gold,6,4);
   for(let j=0;j<3;j++)q.ellipsoid(.09*j+hash(j+i)*.078,-.722+hash(i*7+j)*.2,.846,
     .027+hash(i-j)*.057,.029+hash(i+j)*.018,.016,wax,6,3);
  }
  if(i===2||i===8)continue;
  pair(q,0,-.774,2.141,0,i%3===0?.026:.043,.469+hash(i+8)*.172,17+i);
 }
}
function rack(k){
 const f=k.frame(-2.221,2.257,0,-.328);
 f.block(0,0,2.041,.912);
 const n=lod(k,5,7,8);
 for(const s of sides){
  const p=s*.875;
  const b=f.g(p,0);
  f.box(p,0,b-.108,.205,.884,.241,heart);
  f.box(p,0,b,.124,.124,2.317-b,stave);
  if(k.detail)for(const h of sides){
   f.beam([p,.333*h,b+.1],[p,0,.49],.058,.069,dark);
   f.beam([p,0,1.548],[p,-.326*h,1.901],.051,.051,chestnut);
   f.box(p,.374*h,1.871,.151,.089,.171,bronze);
  }
  f.box(p,0,1.904,.119,.782,.083,heart);
  f.post(p,0,2.259,.137,.093,bronze,n,.03);
 }
 for(const h of [.382,2.133])f.box(0,0,h,1.828,.113,.121,heart);
 if(!k.detail){
  f.box(0,0,1.304,1.717,.298,.634,boneWax);return;
 }
 for(const v of [-.303,.303]){
  f.rod([-1.006,v,2.007],[1.006,v,2.007],.03,stave,n);
  for(let j=-4;j<=4;j++){
   if(j>1&&v>0)continue;
   const l=.483+.037*sin(j+8*v);
   if(j>1&&k.detail>1){
    const arm=f.frame(j*.171,v);
    const y=.02*sin(7*j);
    timber(arm,[[-.041,y,1.366],[-.037,0,2.037],[.037,0,2.037],[.041,y,1.366]],.009,white,5);
   }else pair(f,j*.171,v,2.038,0,v<0?.029:.02,l,j+(v<0?49:11));
  }
 }
 for(const r of sides)f.box(0,r*.224,.751,1.637,.435,.085,r<0?chestnut:heart);
 f.box(0,0,.596,1.711,.216,.169,dark);
 for(let h=0;h<4;h++)f.post(-.327,.045,.835+h*.054,.055,.251,h%2?wax:boneWax,n);
 if(k.detail===2){
  f.rod([-1.013,0,2.173],[1.013,0,2.173],.046,bronze,8);
  for(let j=0;j<5;j++)f.rod([.109,-.283+.083*j,.875],[.653,-.283+.083*j,.875],.037,j%2?boneWax:wax,8,.024);
  f.box(-.45,.056,.794,.721,.731,.041,dark);
 }
}

// A bundle of pared wicks, cakes of wax, six-cell press and new tapers.
function cutting(k){
 const f=k.frame(-2.346,-2.238,0,-.302),n=lod(k,6,9,18);
 f.block(0,-.022,1.997,.96);
 for(const s of sides)for(const t of sides){
  const x=s*.795,y=t*.316,z=f.g(x,y)-.088;
  f.box(x,y,z,.134,.139,.914-z,heart);
  if(k.detail){
   f.box(x,y,z,.155,.156,.215,bronze);
   f.beam([x,y,.424],[x-s*.389,y,.86],.078,.085,cedar);
  }
 }
 f.box(0,0,.878,1.985,.906,.123,dark);
 if(!k.detail){
  f.post(-.388,0,1.0,.269,.312,wax,6);
  f.box(.339,.113,1.,.595,.349,.177,pine);return;
 }
 for(let j=-2;j<=2;j++)f.box(0,j*.173,1.,1.976,.168,.026,j%2?stave:chestnut);
 for(const s of sides){
  f.box(s*.784,0,.782,.15,.833,.099,heart);
  f.box(.015,s*.303,.325,1.658,.113,.112,cedar);
 }
 f.box(0,0,.413,1.693,.65,.053,chestnut);
 for(let i=0;i<4;i++){
  const x=-.51+.018*sin(29*i),y=.021*cos(23*i),z=1.025+i*.075;
  const m=i===1?boneWax:wax;
  if(k.detail!==2)f.post(x,y,z,.077,.298,m,n,.289);
  if(k.detail===2){
   turned(f,x,y,z,[[0,0],[0,.282,m],[.013,.298,m],[.024,.298,m],[.03,.298,amber],[.034,.294,amber],[.066,.294,m],[.076,.28,m],[.076,0,m]],n);
   if(i===3){
    const c=f.frame(x,y,z+.073);
    c.post(0,0,0,.012,.119,'copper',6,.127);
    for(let t=0;t<6;t++){
     const a=t*tau/6;c.post(.081*sin(a),.081*cos(a),.009,.011,.035,boneWax,6);
    }
   }
  }
 }
 f.box(.409,.037,1.025,.851,.563,.056,pine);
 for(let t of sides){
  f.box(.409,.037+t*.249,1.052,.853,.053,.149,heart);
  f.box(.409+.403*t,.037,1.048,.061,.531,.169,heart);
 }
 if(k.detail<2){
  f.box(.383,.044,1.079,.776,.387,.147,boneWax);return;
 }
 for(let i=0;i<3;i++)for(let j=0;j<5-i;j++){
  const y=-.106+.0715*j+i*.03575,z=1.113+i*.06;
  f.rod([.096,y,z],[.683,y,z],.036,i===1?wax:boneWax,10,.026);
  f.rod([.676,y,z],[.748,y,z+.022],.005,'rope',5);
 }
 const press=f.frame(.002,.311,1.026);
 press.post(0,0,0,.037,.11,bronze,6);
 press.post(0,0,.028,.046,.111,gold,6,.067);
 press.post(0,0,.054,.144,.039,cedar,9,.052);
 press.ellipsoid(0,0,.212,.087,.072,.086,heart,9,5);
 const spool=f.frame(-.106,-.272,1.025);
 const wound=[[0,0],[0,.116,heart],[.013,.122,heart],[.022,.122,stave],[.022,.091,heart]];
 for(let j=0;j<11;j++){
  const v=.022+j*.0155;
  wound.push([v+.0076,.095-.0026*cos(j),j%3===0?boneWax:white],[v+.0155,.09,white]);
 }
 wound.push([.193,.119,heart],[.208,.123,stave],[.216,.116,heart],[.216,.026,chestnut],[.178,.022,dark],[.178,0,darkest]);
 turned(spool,0,0,0,wound,18);
 timber(spool,[[0,-.08,.11],[.051,-.111,.021],[.218,-.144,.008],[.339,-.186,.004],[.362,-.191,-.135],[.308,-.221,-.225]],.0065,white,5);
 // Stored halves of a wax mould. The halves have the same recess.
 for(let i=0;i<3;i++){
  const t=f.frame(-.337+i*.26,.001,.456);
  t.box(0,0,0,.162,.43,.099,heart);
  t.post(0,0,.096,.024,.073,bronze,6);
  t.post(0,0,.113,.018,.061,cedar,6);
 }
}

function threshold(k){
 if(!k.detail)return;
 // Loose paving ends as level with the surrounding earth as possible.
 for(const s of sides)for(let j=0;j<(k.detail===2?4:1);j++){
  const v=s*(4.922+.517*j);
  for(let i=-1;i<=1;i++){
   if(j>1&&i===s||j===3&&i!==0)continue;
   paver(k,i*.563+.061*sin(2*j+i),v,.498,.41,.11*sin(i+5*j),pick(wall,51+j*3+i),.017);
  }
 }
 for(const s of sides){
  const a=k.frame(span*s,-g);
  const b=a.g(0,-.516);
  briar(a,[[0,-.494,b-.483],[.152*s,-.407,.701],[.126*s,-.188,1.328],[-.108*s,-.168,1.901],[-.147*s,-.06,2.356],
    [-.579*s,-.067,2.813],[-1.209*s,-.072,3.396],[-1.656*s,.014,3.518]],57+s);
  pollen(k,3.717*s,-3.966,129+s,.614,.424,.903,8,s>0?1:2);
  pollen(k,4.549*s,-2.847,67+s,.472,.977,1.159,7,s<0?0:1);
 }
 const x=-4.061,y=.163;
 pollen(k,x,y,323,.426,.596,1.781,6,2);
 if(k.detail===2){
  const a=k.frame(2.166,.145,0);
  for(let i=0;i<5;i++)paver(a,i*.539-.46,-.127,.523,.431,hash(i)*.03,pick(wall,114+i),.031);
 }
}

export function chandler(k){
 porch(k);covering(k);hearth(k);wheel(k);rack(k);cutting(k);threshold(k);
}
