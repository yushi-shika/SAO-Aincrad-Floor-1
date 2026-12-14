import {tau,lod,hash,pick,turned,ring,stone,briar,finial,pot,slab,seal,paver,timber,cap,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
import {pollen} from './apiary-blooms.js';
const {PI,sin,cos,tan,abs,min,max,hypot,sqrt}=Math;
const sides=[-1,1],sun=['gilt','#e0ac44'],chestnut=['wood','#b57036'],cedar=['timber','#66341e'],
 iron=['iron','#46443c'],verdant=['cast','#487864'],boneWax=['lime','#ffeab2'],wax=['lime','#f2be58'],
 amber=['jewel','#ed9b3c'],wine=['linen','#a33326'],sand=['limestone','#e5c596'],pine=['wood','#d69948'];

// A floor open to the prevailing wind. Two matching halves of one oak
// face each other at the inner ties. Follow the threshold line across
// the grain floor and the sun appears through the far ventilator.
const root=['oak','#62321e'],wood=['timber','#a45b32'],husk=['wood','#e0ae61'],rye=['rope','#ac8248'],
 ocher=['plaster','#e8c98f'],plaster=['plaster','#f8e5b7'],oxide=['cast','#6f4836'],deep=['shingle','#453638'],
 dusk=['walnut','#47291c'],sunken=['oak','#4f2818'],sprout=['jewel','#276560'],sienna=['oak','#784123'];
const pale=[['timber','#bc7746'],['wood','#ab6639'],['wood','#b5723d'],['oak','#945833'],['timber','#b3693e']];
const chaff=['#a87946','#bd8a4b','#b17b40','#977344','#a17c47','#bd9354','#b48d52','#a08051'].map(x=>['rope',x]);
const barnwood=['#4e281e','#773a1d','#824426','#572d20','#6a3319'].map(x=>['oak',x]);
const B=2.44,W=6.88,D=3.67,eave=4.045,T=4.801,V=5.907;
function peg(k,x,y,z,r=.03,mat=bone){
 const n=k.detail===2?8:5;
 k.rod([x,y+.025,z],[x,y-.044,z],r,mat,n,r*.91);
}
function foundation(k,x,y,z,r=.321){
 const q=k.g(x,y)-.149;
 stone(k,x,y,q,r*2,r*2,z-q-.164,pick(wall,x*4+y*.73),.036);
 stone(k,x,y,z-.196,r*2+.064,r*2+.065,.196,sand,.045);
}
function bent(k,x,cross){
 // Each of the oak bents stands on a stone shoe above the wet ground.
 const head=cross?T-.042:4.015;
 for(const s of sides){
  const y=s*D;
  k.block(x,y,.725,.731);foundation(k,x,y,.653);
  k.box(x,y,.645,.343,.352,head-.382,root);
  if(k.detail){
   k.box(x,y,.65,.382,.391,.193,dark);
   k.box(x,y,head-.295,.401,.435,.368,wood);
   k.box(x,y,head+.036,.448,.446,.082,stave);
   k.box(x,y,.803,.397,.441,.074,stave);
   k.box(x,y,1.165,.358,.371,.090,oxide);
   if(k.detail===2){
    for(const z of [1.102,1.247,head-.389]){
     k.box(x,y,z,.364,.38,.035,gold);
     for(const hand of sides)peg(k,x+hand*.102,y-.179,z-.084,.018,bronze);
    }
    for(const hand of sides){
     k.box(x+.167*hand,y,.869,.025,.143,head-1.21,sienna);
     k.box(x,y+.172*hand,.9,.12,.025,head-1.4,sienna);
    }
   }
  }
 }
 // Beam ends extend into the free air under the raking eaves.
 if(!k.detail)return;
 const H=cross?5.208:4.178;
 k.box(x,0,H-.201,.307,7.849,.355,root);
 for(const s of sides){
  k.beam([x,.013,8.21],[x,s*4.217,4.381],.253,.237,heart);
  if(!k.detail)continue;
  k.beam([x,s*D,H-1.576],[x,s*2.27,H-.129],.227,.195,stave);
  k.beam([x,s*2.909,H-.041],[x,s*1.354,6.914],.124,.175,sienna);
  if(k.detail===2){
   const z=H-.717;
   k.beam([x,s*D,z-.299],[x,s*3.515,z-.386],.14,.119,wood);
   k.box(x,s*3.49,z-.478,.249,.102,.166,stave);
   k.box(x,s*2.612,H-.256,.244,.474,.12,wood);
   for(const e of [1,-1]){
    const bridge=k.frame(x+e*.157,s*1.76,H,-e*PI*.5);
    for(const t of [-1,1])peg(bridge,.894*t,0,-.04,.041,reedTone);
   }
  }
 }
 k.box(x,0,H-.15,.264,.227,8.425-H,wood);
 if(!k.detail)return;
 k.box(x,0,H-.413,.38,.39,.36,heart);
 k.box(x,0,H-.432,.403,.434,.093,bronze);
 k.post(x,0,H-.694,.272,.029,stave,6,.19);
 if(!cross)return;
 // A longitudinal winding check in the matching faces of the two ties.
 const q=k.frame(x,0,H,x>0?PI/2:-PI/2);
 if(k.detail===2){
  for(const m of [-1,1]){
   const line=[];for(let n=0;n<19;n++){
    const u=.302+.161*n;
    line.push([u*m,-.156,.046*sin(1.472*u)+.014*sin(6.341*u)+.008*cos(19.7*u)-.032]);
   }
   timber(q,line,.008,dark,3);
   q.box(m*1.95,-.16,-.165,3.06,.02,.027,stave);
  }
 }
}
const reedTone=['timber','#d09b55'];
function yardWall(k,x,y,width,a,h=4.197,light=false){
 const t=k.frame(x,y,0,a),u=width/2,n=lod(k,1,3,6);
 t.block(0,0,width,.388);
 const z=.669;
 if(!k.detail){
  t.box(0,0,-.31,width,.398,z+.31,stoneTrim);
  t.box(0,0,z,width,.245,h-z,light?plaster:ocher);
  t.box(0,0,1.748,width*.417,.266,1.45,dusk);
  t.box(0,0,h-.222,width,.337,.243,heart);
  return;
 }
 for(let i=0;i<n;i++){
  const X=(i+.5)*width/n-u,w=width/n,b=t.g(X,0)-.254;
  stone(t,X,0,b,w+.009,.398,z-.091-b,pick(wall,11*i+x),.024);
 }
 t.box(0,0,z-.101,width,.415,.121,stoneTrim);
 t.box(0,0,z,width,.29,.144,heart);
 t.box(0,0,h-.222,width,.221,.243,heart);
 const pane=(x,w,b,e)=>t.box(x,0,b,w,.136,e-b,light?plaster:ocher);
 const sill=1.748,top=3.247,gap=width*.216;
 pane(0,width,.796,sill+.14);pane(0,width,top,h-.134);
 for(const s of sides)pane(s*(u+gap)*.5,u-gap,sill,top+.07);
 for(const Y of [-.098,.098]){
  t.box(0,Y,sill-.057,width,.081,.148,root);
  t.box(0,Y,top-.032,width,.078,.145,root);
 }
 for(const s of sides){
  t.box(s*gap,0,.768,.146,.259,h-.822,heart);
  for(const w of [1,-1])t.beam([s*(gap+.06),w*.081,sill+.035],[s*(u-.021),w*.081,top],.104,.133,heart);
 }
 t.box(0,0,sill+.026,2*gap+.273,.368,.077,stave);
 t.box(0,0,top-.08,2*gap+.185,.283,.116,heart);
 t.box(0,0,sill+.057,.078,.148,top-sill,heart);
 if(!k.detail)return;
 // Slatted upper vents tilt down, admitting light through the gaps.
 const nL=lod(k,2,4,8);
 for(let i=0;i<nL;i++){
  const m=sill+.178+(top-sill-.293)*i/nL;
  t.beam([0,-.088,m-.035],[0,.098,m+.043],2*gap,.031,stave);
 }
 for(const s of sides){
  const pos=s*(u+gap)/2;
  t.box(pos,0,top+.023,.127,.197,h-top-.161,root);
  if(k.detail!==2)continue;
  for(const z of [.974,1.52,sill+.007,top+.017,h-.166]){
   peg(t,s*gap,-.117,z,.029,bronze);
  }
  t.box(pos,0,.788,.107,.18,sill-.81,sienna);
  if(s>0)for(let j=0;j<3;j++){
   t.box(0,-.074,.811+.141*j,width,.047,.118,pick(pale,j+x));
  }
  for(const e of [s*1.235,s*.701])peg(t,e,-.192,.69,.016,bronze);
 }
}
const stoneTrim=['stone','#d1be98'];

// Sun hood. The two openwork discs have an empty centre. The outer
// spoke ends carry a second ring of wheat ears beaten out of copper.
function oculus(t){
 const S=lod(t,10,14,48);
 if(!t.detail){
  for(let i=0;i<S;i++){
   const p=(r,j)=>[r*cos(j*tau/S),0,V+r*sin(j*tau/S)];
   t.face([p(.305,i),p(1.016,i),p(1.016,i+1),p(.305,i+1)],bronze);
  }
  return;
 }
 ring(t,0,-.008,V,.814,.201,.226,heart,S);
 ring(t,0,-.052,V,.294,.078,.142,verdant,S);
 for(let i=0;i<12;i++){
  const a=tau*i/12;
  const coord=(r,y=0,h=0)=>[r*cos(a)-h*sin(a),y,V+r*sin(a)+h*cos(a)];
  t.beam(coord(.334,-.046),coord(.867,-.046),.052,.067,stave);
  if(t.detail!==2)continue;
  t.rod(coord(.343,-.085),coord(.813,-.085),.013,gold,6);
  if(t.detail===2){
   for(let j=0;j<3;j++)for(const v of sides){
    const z=.429+.093*j;
    const l=coord(z,-.083,.008*v),r=coord(z+.147,-.086,(.115+j*.011)*v);
    const m=coord(z+.091,-.125,.056*v);
    t.face([l,m,r,coord(z+.062,-.088,.034*v)],husk);
    t.face([l,coord(z+.056,-.077,.074*v),r,m],gold);
    t.rod(r,coord(z+.202,-.079,(.135+j*.018)*v),.008,bronze,4,.004);
   }
   const x=.902*cos(a),h=V+.902*sin(a);
   peg(t,x,-.138,h,.045,gold);
   peg(t,x,-.173,h,.025,sprout);
  }
 }
 if(t.detail!==2)return;
 ring(t,0,-.131,V,.815,.06,.078,bronze,S);
 ring(t,0,-.127,V,.961,.088,.052,reedTone,S);
 ring(t,0,-.113,V,.294,.028,.051,gold,S);
 ring(t,0,.102,V,.816,.048,.059,stave,S);
 if(t.detail===2)ring(t,0,-.14,V,.994,.033,.044,gold,S);
}
function faceGate(k,front){
 const t=k.frame(0,front?-D:D,0,front?0:PI);
 // Tension beam above the doors carries a curved oak opening.
 t.box(0,0,4.499,2*B+.571,.385,.32,root);
 for(const s of sides){
  t.box(s*B,0,4.505,.303,.354,.882,heart);
  t.beam([.015*s,0,7.676],[s*2.811,0,4.855],.189,.288,heart);
  if(!t.detail){
   slab(t,[[s*.612,4.775],[s*2.512,4.775],[s*2.512,5.043],[s*.612,6.967]],.01,.164,plaster);
   t.box(.612*s,0,4.796,1.302,.17,.527,wood);
   t.box(.547*s,0,6.485,1.14,.17,.47,wood);
   continue;
  }
  const circle=a=>[s*(2.36-1.12*(1-cos(a))),4.471-.966*(1-sin(a))];
  for(let i=0,n=lod(t,2,4,9);i<n;i++){
   const q=PI*.5/n,r=circle(q*i),u=circle(q*(i+1));
   slab(t,[r,u,[u[0],4.642],[r[0],4.642]],0,.258,heart);
   if(!t.detail)continue;
   for(const e of sides)t.beam([r[0],.107*e,r[1]+.014],[u[0],.107*e,u[1]+.014],.111,.071,stave);
  }
  t.beam([s*2.401,0,3.291],[s*1.123,0,4.581],.241,.146,sienna);
  // Close the triangular webs without blanking the circular opening.
  const r=1.005;
  slab(t,[[s*r,4.751],[s*2.541,4.751],[s*2.508,5.202],[s*r,6.717]],.024,.124,plaster);
  const S=lod(t,8,12,24);
  for(let j=0;j<S;j++){
   const h=Math.PI/S,a=j*h,b=a+h;
   const inner=x=>[s*r*sin(x),V-r*cos(x)];
    const A=inner(a),C=inner(b);
   for(const y of [-.067,.093]){
    const corner=[s*r,y,j<S/2?V-r:V+r];
    t.face([[A[0],y,A[1]],[C[0],y,C[1]],corner],ocher);
   }
  }
  t.box(s*1.026,0,4.704,.117,.224,2.062,stave);
  t.beam([s*1.038,-.083,4.884],[s*1.928,-.083,5.697],.098,.111,heart);
  if(t.detail===2){
   t.box(s*2.429,-.011,3.209,.411,.398,.17,reedTone);
   for(const v of [-1,1])peg(t,s*(B+v*.074),-.187,4.682,.035,bronze);
   for(const i of [0,1,2])t.box(s*(1.198+i*.359),-.116,4.812,.048,.083,.448-.062*i,stave);
  }
 }
 slab(t,[[-1.109,6.895],[1.109,6.895],[0,7.695]],.025,.129,heart);
 t.box(0,0,4.78,4.35,.216,.167,stave);
 t.box(0,0,6.857,1.648,.204,.085,stave);
 t.box(0,0,6.939,.135,.233,.775,stave);
 oculus(t);
 // Dried elm boards reinforced with diagonal rails, fully folded clear.
 for(const s of sides){
  const leaf=t.frame(s*2.583,-.312,0,front?s*.2:-s*.082);
  const u=s*.936;
  leaf.block(u,-.052,1.914,.309);
  if(!t.detail){leaf.box(u,0,leaf.g(u,0)-.045,1.864,.137,3.54,heart);continue}
  const n=t.detail===1?4:11;
  for(let i=0;i<n;i++){
   const X=s*(i+.5)*1.875/n,H=leaf.g(X,0)-.023;
   leaf.box(X,0,H,1.875/n-.004,.077,3.45-H,pick(pale,43.36*i+s));
   if(t.detail===2)leaf.box(X+.058,0,H+.018,.023,.098,3.437-H,stave);
  }
  for(const r of [.688,1.864,3.244]){
   leaf.box(u,-.07,r,1.869,.11,.167,dark);
   if(t.detail===2)for(const j of [.118,.381,1.521,1.743]){
    peg(leaf,j*s,-.134,r+.079,.023,bronze);
   }
  }
  for(const z of [.794,1.999])leaf.beam([.048*s,-.076,z],[1.807*s,-.076,z+1.14],.077,.129,root);
  if(t.detail===2){
   leaf.rod([0,-.062,.63],[0,-.062,1.091],.064,oxide,8);
   leaf.rod([0,-.065,2.93],[0,-.065,3.428],.064,oxide,8);
   leaf.box(s*1.688,-.082,1.126,.139,.115,.246,oxide);
   leaf.rod([s*1.706,-.045,1.297],[s*1.706,-.216,1.297],.039,bronze,7);
   ring(leaf,1.702*s,-.183,1.219,.084,.019,.023,bronze,14);
   for(const e of [.664,3.239])leaf.box(s*.496,-.128,e+.033,1.04,.018,.067,oxide);
   for(let i=0;i<4;i++)leaf.box(s*(.236+i*.42),-.073,.183,.055,.087,.155,pick(barnwood,i-s));
  }
 }
}

// The main roof and the steeper cross gables share one real valley.
// The rounded lower edge follows the thickness of the laid straw. At
// touching distance individual bundles and a willow retainer cast shadows.
function hood(k){
 const H=8.523,hood=7.965,width=7.57,back=4.526,end=4.794,L=.933,K=1.044;
 const ridgeTone=['rope','#987348'];
 const valley=x=>(H-hood+K*x)/L;
 const xCap=2.866;
 for(const j of sides)for(const l of sides){
  const gable=(x,u,dz=0)=>[j*x,l*(valley(x)*(1-u)+end*u),hood-K*x+dz];
  const wing=(x,u,dz=0)=>[j*x,l*min(back,valley(min(x,xCap))+(x>xCap?min(1,(x-xCap)/.362)*1.21:0))*u,0];
  const main=(x,u,dz=0)=>{
   const p=wing(x,u);
   return [p[0],p[1],H-L*abs(p[1])+dz];
  };
  const heave=(x,is)=>(is?.028:.054)*sin(1.74*x+.87*l)+.1*sin(4.552*x+j*12)*.292;
  function sheet(fn,a,b,count,is,flag=0){
   const n=lod(k,1,2,6);
   const scallop=i=>i===0||i===count?0:hash(i*7.16+j+.349*l);
   const q=(i,r,dz=0)=>{
    const x=a+(b-a)*i/count,t=r/n;
    const v=scallop(i);
    const lift=t**3*(is?.058:.124);
    const p=fn(x,t,dz+(is?-.117*x*(1-x/xCap):0)+heave(x,is)*t*.85+lift-v*.034);
    if(!is&&flag===2)p[1]+=l*(v*.054*t*t);
    return p;
   };
   for(let i=0;i<count;i++){
    const seed=i*.7412+12.28*l+18.21*j;
    const side=pick(chaff,seed);
    for(let r=0;r<n;r++){
     const c=pick(chaff,seed+.014*r);
     k.face([q(i,r),q(i+1,r),q(i+1,r+1),q(i,r+1)],k.detail?c:rye);
     if(!k.detail)continue;
     k.face([q(i,r,-.369),q(i+1,r,-.369),q(i+1,r+1,-.369),q(i,r+1,-.369)],r%2?oakLath:soot);
     if(k.detail===2&&r>=1&&i%2===0){
      // One split sedge follows the two ends of a course. Use its
      // actual corner samples so both ends bind into the roof.
      const w=(x,y,dz)=>{
       const A=q(i,y),B=q(i+1,y);
       return [A[0]+(B[0]-A[0])*x,A[1]+(B[1]-A[1])*x,A[2]+(B[2]-A[2])*x+dz];
      };
      k.face([w(.075,r,-.007),w(.156,r,.009),w(.216,r+1,.008),w(.123,r+1,-.009)],hash(seed+r)>.77?husk:ridgeTone);
     }
    }
    for(const e of [0,n]){
     k.face([q(i,e),q(i+1,e),q(i+1,e,-.371),q(i,e,-.371)],e===0?soot:side);
    }
    if(k.detail===2&&(flag===2||is)){
     for(let u=0;u<5;u++){
      const t=i+(u+.3)/5;
      const low=q(t,n,-.314-hash(t+1)*.127);
      const top=q(t,n-.435,.016);
      low[1]+=l*.066;
      k.beam(top,low,.016,.018,pick([husk,rye,ridgeTone,reedTone],t+76*l));
     }
    }
   }
   for(const edge of [0,count])for(let i=0;i<n;i++){
    k.face([q(edge,i),q(edge,i+1),q(edge,i+1,-.37),q(edge,i,-.37)],ridgeTone);
   }
   if(k.detail===2){
    for(let h=0;h<2;h++){
     const r=n*(h?.933:.893);
     for(let i=0;i<count;i+=2)k.beam(q(i,r,.046),q(min(i+2,count),r,.046),.023,.027,bronze);
    }
   }
  }
  sheet(main,0,xCap,lod(k,1,3,21),false);
  sheet(main,xCap,xCap+.362,lod(k,1,1,3),false,1);
  sheet(main,xCap+.362,width,lod(k,1,5,31),false,2);
  sheet(gable,0,xCap,lod(k,1,4,21),true);
  // Woven valley roll, hiding the cut ends of the adjoining rows.
  if(!k.detail)continue;
  k.rod(main(0,1,-.201),main(xCap,1,-.112),.208,ridgeTone,lod(k,5,7,10));
  k.beam([j*xCap,l*valley(xCap),4.82],[j*xCap,l*end,4.828],.192,.201,heart);
  k.beam(gable(.019,.927,-.324),gable(xCap,.926,-.326),.151,.184,dark);
  const a=[0,l*4.428,7.667],b=[j*2.987,l*4.428,4.557];
  k.beam(a,b,.141,.183,stave);
  k.beam([0,l*4.428,7.528],[j*2.987,l*4.428,4.42],.124,.035,gold);
  k.beam([j*2.221,l*D,5.187],[j*2.373,l*4.731,5.15],.109,.121,stave);
  for(const v of [3.46,4.95,6.51]){
   k.beam([j*v,.006*l,H-.438],[j*v,l*4.5,4.057],.142,.174,heart);
  }
  for(const z of [1.74,3.556]){
   k.box(j*4.53,l*z,H-L*z-.568,5.384,.138,.203,pale[3]);
  }
  for(const x of [1.2,2.011]){
   k.beam(gable(x,0,-.467),gable(x,.963,-.479),.119,.16,heart);
  }
 }
 // Main ridge, ridge braid and the pair of projecting door hoods.
 k.rod([-7.69,0,H-.124],[7.69,0,H-.124],.258,rye,lod(k,6,8,12));
 k.box(0,0,H-.357,14.75,.261,.209,dark);
 for(const s of sides){
  k.rod([0,s*.382,7.775],[0,s*4.923,7.927],.218,rye,lod(k,6,8,12));
  k.beam([0,s*.115,7.693],[0,s*4.953,7.71],.163,.194,root);
  finial(k,0,s*4.615,8.029,.116);
  if(!k.detail)continue;
  k.box(0,s*D,4.838,5.212,.297,.167,dusk);
  for(const xx of [B,W])for(const v of sides)k.box(xx*v,s*D,3.973,.439,.409,.195,stave);
  for(const y of [0,1.48,2.97])for(const x of sides){
   const u=y+.017;
   k.beam([2.659*x,u*s,7.968-.92*u],[7.414*x,u*s,7.968-.92*u],.108,.144,stave);
  }
  if(k.detail===2){
   for(let i=0;i<27;i++){
    const x=-7.314+i*.555;
    for(let j=0;j<2;j++){
     const t=j?.225:-.208;
     k.rod([x,s*.431,8.181],[x+.261+t,s*.077,8.67],.019,chestnut,5);
    }
    k.beam([x,s*.363,8.248],[x+.577,s*.363,8.248],.029,.024,dark);
   }
   for(let i=0;i<6;i++)for(const a of sides){
    const v=s*(.702+.653*i);
    k.rod([a*.428,v,7.648],[a*.044,v+.274*s,8.04],.017,ribTone,5);
   }
  }
 }
}
const oakLath=['rope','#84613e'],soot=['wood','#725033'],ribTone=['oak','#80512b'];
function endwalls(k){
 for(const s of sides){
  const g=k.frame(s*W,0,0,-s*PI/2);
  yardWall(k,s*W,0,D*2,-s*PI/2,4.197,true);
  for(const a of sides){
   slab(g,[[0,4.06],[a*D,4.06],[a*D,4.873],[0,8.273]],0,.142,plaster);
   g.beam([a*D,-.106,4.093],[0,-.106,7.701],.109,.147,heart);
   g.beam([a*D,.09,4.567],[0,.09,8.154],.117,.222,heart);
   if(!k.detail)continue;
   for(const m of [1.16,2.471]){
    const h=4.173-.93*m;
    g.box(m*a,-.081,4.12,.191,.154,h,stave);
    g.box(m*a,.069,4.123,.191,.121,h,heart);
   }
  }
  g.box(0,-.134,4.903,6.951,.148,.195,root);
  g.box(0,-.093,4.111,.204,.145,3.931,heart);
  if(!k.detail)continue;
  g.box(0,-.106,6.418,4.018,.173,.142,stave);
  for(const v of sides){
   g.box(.541*v,-.153,5.431,.687,.137,.786,dusk);
   for(let j=0;j<5;j++){
    g.beam([.541*v,-.203,5.463+.141*j],[.541*v,-.243,5.401+.141*j],.755,.056,pale[j]);
   }
  }
  g.box(0,-.227,5.253,2.238,.249,.117,root);
  g.box(0,-.192,6.209,2.222,.221,.1,heart);
 }
}

// Built in local metres, with the X axis across the high openings.
export function crosswind(k){
 for(const s of sides){
  bent(k,B*s,true);bent(k,W*s,false);
  for(const y of sides)yardWall(k,s*(B+W)*.5,y*D,W-B,y<0?0:PI);
 }
 endwalls(k);faceGate(k,true);faceGate(k,false);hood(k);harvestStone(k);barley(k);winnow(k);stores(k);
}

// The reaper's measure. An old flush flagstone with an ear of brass.
// Its bearing is that of the low sun and the far end of the threshing bay.
export const threshMark=-9.3881906;
function harvestStone(k){
 if(!k.detail)return;
 const t=k.frame(0,threshMark,0);
 const flat=(x,y,r=.039)=>[x,y,t.g(x,y)+r];
 const mark=(rad,a,z)=>flat(rad*sin(a),rad*cos(a),z);
 const count=lod(k,8,16,40);
 const stone=['limestone','#d7bb86'];
 const base=flat(0,0,.033);
 for(let i=0;i<count;i++){
  const a=tau*i/count,b=tau*(i+1)/count;
  const s=mark(.719,a,.033),r=mark(.719,b,.033);
  t.face([base,s,r],stone);
  t.face([s,r,mark(.768,b,-.039),mark(.768,a,-.039)],wall[i%6]);
  const band=(A,B,z,mat)=>{
   t.face([mark(A,a,z),mark(B,a,z),mark(B,b,z),mark(A,b,z)],mat);
   t.face([mark(A,a,z),mark(A,b,z),mark(A,b,z-.019),mark(A,a,z-.019)],mat);
  };
  band(.513,.587,.037,green);
  if(k.detail===2){
   band(.599,.642,.037,bronze);
   band(.492,.509,.037,gold);
   if(i%5===0)t.face([mark(.458,a,.04),mark(.549,a+.092,.04),mark(.684,a,.04),mark(.549,a-.092,.04)],sun);
  }
 }
 // Seat the inlay with rims down into the stone. Follow its slight slope.
 function boss(p){
  t.face(p,gold);
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   t.face([a,b,[b[0],b[1],b[2]-.024],[a[0],a[1],a[2]-.024]],bronze);
  }
 }
 boss([flat(-.017,-.416,.042),flat(-.012,.284,.042),flat(.012,.284,.042),flat(.017,-.416,.042)]);
 for(const d of sides){
  boss([flat(.01*d,-.261),flat(.194*d,-.2,.042),flat(.352*d,-.021,.044),flat(.19*d,-.126,.042)]);
  for(let j=0;j<4;j++){
   const v=-.155+j*.096;
   boss([flat(0,v,.043),flat(.069*d,.104+v,.045),flat(.167*d,v+.14,.045),flat(.135*d,v+.042,.045)]);
  }
 }
 boss([flat(0,.199,.043),flat(.053,.312,.043),flat(0,.447,.043),flat(-.053,.312,.043)]);
 if(k.detail===2){
  for(let i=0;i<count;i++){
   const a=tau*i/count;
   const lo=mark(.535,a,.031),hi=mark(.535,a,.038);
   t.rod(lo,hi,.008,bronze,4,.009);
   if(i%5===0)t.rod(mark(.632,a,.032),mark(.632,a,.041),.012,bronze,4,.015);
  }
 }
 for(let i=0;i<6;i++){
  const j=hash(712+i);
  paver(k,i%2?.21:-.18,threshMark+.996+.584*i,.611+j*.174,.37+j*.075,.31*j-.145,pick(wall,i),.021);
 }
}

// Left bay. Sheaves still have their ears, laid-up straw has been threshed.
// Cut stalks brace each other above the band. No uniform cylinders of hay.
const ears=[['rope','#f0bd59'],['rope','#d48c39'],['rope','#e4a13b'],['rope','#fac565'],['rope','#c6873e']];
const hemp=['rope','#c9925e'],russet=['linen','#a04425'],linen=['linen','#ecd1a3'],cord=['rope','#995834'];
function sheaf(k,x,y,h,w,turn,tag,whole=true){
 const z=k.g(x,y)-.049,t=k.frame(x,y,z,turn);
 const sign=sin(tag*.97)*.812,dx=w*sign*.473,dy=w*cos(tag)*.464;
 t.circle(dx*.5,dy*.5,w*1.314);
 if(k.detail===0)return;
 const detail=k.detail===2;
 const n=detail?9:5;
 const at=(a,r,u,waver=0)=>[u*dx+w*r*cos(a),u*dy+w*r*sin(a),h*u+waver];
 for(let i=0;i<n;i++){
  const a=tau*i/n,b=tau*(i+1)/n;
  const col=pick(whole?ears:chaff,i*21+tag);
  const head=(ang,off)=>at(ang,.738,.798,.036*sin(ang*3+tag));
  const l=head(a),r=head(b);
  t.face([at(a,1,0),at(b,1,0),at(b,.49,.466),at(a,.49,.466)],col);
  t.face([at(a,.49,.466),at(b,.49,.466),r,l],col);
  t.face([l,r,at(a,.011,.866)],pick(whole?ears:chaff,tag+42*i));
 }
 for(let i=0;i<(detail?3:1);i++){
  const u=.461+.019*(i-1);
  t.post(dx*u,dy*u,h*u-.004,.037,w*.556+.007,i===0?cord:whole?russet:linen,n);
 }
 if(!detail)return;
 // Thin slivers catch the light on the stalks. The ear folds
 // outwards above the dense part of the bundle.
 const simple=tag>10||tag===3.27||tag===5.27;
 const stalks=simple?31:53;
 for(let i=0;i<stalks;i++){
  const a=tau*i/stalks,d=hash(7*i+tag),r=.765+.291*hash(i+tag);
  const b=a+.113*sin(i*4.3+tag),u=.855+d*.176;
  const m=pick(whole?ears:chaff,i*.163+tag),v=(.012+hash(i*1.073+tag)*.011)/w;
  const blade=(r0,t0,r1,t1,bias=0,tilt=0)=>{
   const lo=at(b+bias,r0,t0),hi=at(b+bias+tilt,r1,t1);
   t.face([lo,at(b+v+bias,r0+.01,t0),at(b+v+bias+tilt,r1+.009,t1),hi],m);
  };
  blade(.474,.487,r,u);
  if(whole&&i%2===0){
   const lo=at(b,.477,.493);
   const hi=at(b+.08,r+.084,u-.055);
   t.face([lo,at(b+.029,.681,.672),hi,at(b+.181,.637,.678)],pick(ears,tag+i+76.51));
  }
  if(whole&&i%3===0){
   const a0=at(b,.49,.454),q0=at(b+.073,.643,.982+.155*d);
   t.face([a0,at(b+.071,.621,.82),q0,at(b-.053,.62,.818)],m);
   t.face([q0,at(b-.049,.64,.944+.148*d),at(b+.022,.74,.887+.154*d)],pick(ears,i+tag));
  }
  blade(1.07,.008,.449,.467,-.072,.081);
  if(i%2===0)blade(.481,.489,1.099,.832+.111*d,-.094,-.084);
  if(!whole||r<.807)continue;
  const tip=at(b+.017,r+.103,u+.075);
  const p=at(b,r,u),e=at(b,r+.108,u+.039);
  const col=pick(ears,i+tag+.384);
  t.face([p,at(b-.039,r+.042,u+.039),tip,at(b+.045,r+.042,u+.046)],col);
  t.face([p,at(b,r+.061,u+.027),tip,at(b,r-.036,u+.011)],m);
  t.face([p,at(b+.051,r+.085,u+.02),at(b+.079,r+.185,u+.135)],husk);
  if(!simple){
   for(const v of sides){
    t.face([p,at(b+.068*v,r+.048,u+.02),e],col);
    t.face([p,at(b+.047*v,r+.09,u+.01),at(b+.072*v,r+.113,u+.089)],m);
   }
   if(i%3===1)blade(.479,.481,.376,1.166,.474,.161);
  }
 }
 // A tightened knot, with the short end hanging clear of the stalks.
 t.ellipsoid(.47*dx,.48*dy-w*.544,.478*h,.045,.031,.047,whole?russet:linen,6,3);
 for(const v of sides)t.beam(at(-PI*.5,.553,.47),at(-PI*.5+.24*v,.657,.37),.024,.017,whole?russet:linen);
}
function barley(k){
 const loads=[
  [-5.895,2.489,1.69,.514,.487],[-4.948,2.346,1.711,.496,1.412],[-4.067,2.526,1.505,.502,2.578],
  [-5.842,1.511,1.648,.575,.931],[-4.828,1.45,1.41,.553,2.831],[-5.402,.416,1.361,.486,1.488],
  [-4.108,.679,1.273,.407,1.363],[-3.316,.251,1.103,.371,1.457],[-5.671,-2.397,1.341,.456,.622],
  [-5.82,-1.588,1.11,.491,.411],[-4.927,-2.17,1.584,.48,1.729]
 ];
 loads.forEach(([x,y,h,w,a],i)=>sheaf(k,x,y,h,w,a,i+3.27,i<8));
 if(!k.detail){
  for(const [x,y,h,w] of loads)k.post(x,y,k.g(x,y)-.082,h,w,rye,4,w*.787);
  return;
 }
 if(k.detail===2){
  for(let i=0;i<92;i++){
   const x=-4.69+2.73*hash(i+.775),y=-1.373+1.342*hash(i+.823);
   const a=hash(i*3.1)*2.71,r=.077+.326*hash(i*.272);
   const edge=(u,v,w)=>{
    const xx=x+sin(a)*u+cos(a)*v,yy=y+cos(a)*u-sin(a)*v;
    return [xx,yy,k.g(xx,yy)+w];
   };
   const m=pick(ears,i);
   k.face([edge(0,-.004,-.003),edge(0,.004,.008),edge(r,.005,.011),edge(r,-.004,.004)],m);
   if(i%4===0)k.face([edge(r,0,.001),edge(r-.059,-.019,.017),edge(r-.106,0,.002),edge(r-.049,.017,.015)],husk);
  }
 }
 // A slatted drying screen against the gable. Upper truss supports the
 // bound straw waiting for use on the eaves. The wider rack is below.
 for(const high of [false,true]){
  const z=high?2.79:2.587;
  const t=k.frame(-6.263,high?1.217:-1.519,z,PI*.5);
  const len=high?3.599:2.371;
  for(const s of sides){
   t.beam([s*(len/2-.104),-.644,-.013],[s*(len/2-.104),.642,-.013],.124,.123,root);
   t.beam([s*(len/2-.104),-.498,-.611],[s*(len/2-.104),.409,-.061],.11,.102,stave);
  }
  for(let i=0;i<4;i++)t.box(0,-.515+.306*i,.03,len,.231,.057,pale[i]);
  if(k.detail!==2)continue;
  for(let i=0;i<(high?2:1);i++){
   const x=high?.676*(i?1:-1):-.051;
   for(let j=0;j<3;j++){
    const y=[-.375,.023,-.18][j],b=j===2?.519:.25;
    t.rod([x-.68,y,b],[x+.672,y,b],.194,pick(chaff,i*1.387+j),9,.187);
    for(const w of [-.281,.213])t.rod([x+w,y,b],[x+w+.043,y,b],.209,cord,9);
    for(let a=0;a<14;a++){
     const h=a*tau/14,u=y+.189*cos(h),v=b+.188*sin(h);
     t.beam([x-.74+hash(a)*.09,u,v],[x+.675+hash(a+1)*.061,u,v],.011,.027,pick(chaff,a+j*31));
    }
   }
  }
 }
}

// Right bay. The wide flat mouth lets the grain slide off the fan.
// At the opposite edge the tight weave rises against the incoming wind.
const willow=['wood','#d3924c'],ash=['wood','#d6a46d'],birch=['wood','#bc7633'],rush=['rope','#b07742'];
const grain=[['lime','#e79d38'],['wood','#f7c464'],['lime','#fac75e'],['wood','#bd7a26']];
const kernels=['rope','#de953c'];
function tray(t){
 const high=t.detail===2;
 const shell=(a,b,off=0)=>{
  const v=b*b,side=Math.abs(a),w=.462+.109*sin(3.9*b)-.178*v;
  const round=1-.208*a*a;
  return [a*(w+off),-.327+.762*round*b+.015*side*side,.026+.035*v+.254*(b**4)*round+.18*(side**5)*(.64+.36*b)+off*.7];
 };
 const n=high?19:8,m=high?13:4;
 // Interleaved, clipped wicker. Each rib and rim follows the shell.
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const p=(x,y,off=0)=>shell((i+x)*2/n-1,(j+y)/m,off);
  t.face([p(0,0),p(1,0),p(1,1),p(0,1)],(i+j)%2?ash:willow);
  if(!high)continue;
  const q=(x,y)=>p(x,y,.011),r=(x,y)=>p(x,y,.002);
  t.face([r(0,.14),q(.444,.089),q(.478,.448),r(0,.411)],birch);
  t.face([q(.444,.089),r(1,.14),r(1,.411),q(.478,.448)],birch);
  const over=(i+j)%2===0;
  t.face([p(.381,0),p(.648,0),p(.626,1,over?.018:.006),p(.368,1,over?.018:.006)],over?stave:ash);
 }
 for(const s of sides){
  for(let i=0;i<m;i++)t.beam(shell(s,i/m),shell(s,(i+1)/m),.025,.019,birch);
  const a=shell(s,.148),b=shell(s,.823);
  const handle=[a,[s*.568,-.181,.311],[s*.612,-.153,.369],[s*.639,-.106,.39],[s*.647,-.047,.394],[s*.644,.135,.401],[s*.628,.191,.392],[s*.586,.229,.351],b];
  timber(t,handle,.021,ash,high?7:3);
  if(high)for(const p of handle.slice(1,-1))t.ellipsoid(...p,.021,.021,.021,ash,6,3);
  if(high){
   for(let i=0;i<7;i++){
    const u=i*.0213;
    t.rod([s*.644,-.032+u,.397],[s*.644,-.018+u,.397],.027,i===2||i===5?russet:hemp,6);
   }
   for(const b of [.131,.159,.187,.804,.83])t.ellipsoid(...shell(s,b),.029,.025,.037,cord,6,3);
  }
 }
 for(const y of [0,1]){
  for(let i=0;i<n;i++){
   const a=shell(i*2/n-1,y),b=shell((i+1)*2/n-1,y);
   t.beam(a,b,y?.028:.041,.028,heart);
   if(y&&high){
    const pt=shell((i+.5)*2/n-1,1);
    t.ellipsoid(...pt,.011,.024,.026,i%4===0?russet:hemp,7,3);
   }
  }
 }
 // A last small pile toward the rounded back of the scoop.
 const pile=(x,y,h,r,m)=>{
  const o=t.frame(x,y,h);
  const top=[0,0,r*.395];
  const edge=(u,k)=>[r*k*cos(u)*1.23,r*k*sin(u)*.748,r*(.352-.432*k*k)];
  for(let i=0;i<14;i++){
   const a=tau*i/14,b=tau*(i+1)/14;
   o.face([top,edge(a,.6),edge(b,.6)],m);
   o.face([edge(a,.6),edge(a,1),edge(b,1),edge(b,.6)],m);
  }
  if(high)for(let j=0;j<84;j++){
   const a=tau*hash(j*2.393),d=.912*sqrt(hash(j+1.324));
   const p=edge(a,d);
   if(d<.6)p[2]=r*(.395-d*.331);
   o.ellipsoid(p[0],p[1],p[2]-.001,.0067,.0131,.007,pick(grain,j),4,2,hash(4*j)*tau);
  }
 };
 pile(.089,.101,.089,.194,kernels);
 if(high)for(let j=0;j<47;j++){
  const a=hash(73.872*j)-.608,b=.057+.413*hash(.773*j);
  t.ellipsoid(...shell(a,b),.006,.0134,.0067,pick(grain,j),4,2,hash(j)*PI);
 }
}
function winnow(k){
 const x=3.341,y=.356,z=.804;
 const t=k.frame(x,y,z,-1.152);
 t.block(0,0,1.623,1.035);
 if(!k.detail){
  t.box(0,0,-.795,1.494,.863,.956,stave);
  return;
 }
 for(const s of sides){
  t.box(0,.349*s,-.409,1.218,.068,.098,stave);
  for(const d of sides){
   const x=.59*s,y=.362*d,b=t.g(x,y)-.044;
   t.box(x,y,b,.106,.116,-b,root);
   t.beam([x,y,-.402],[s*.283,y,-.079],.061,.083,heart);
  }
  t.box(s*.591,0,-.167,.123,.914,.101,heart);
  t.box(s*.576,0,-.441,.098,.713,.087,wood);
 }
 for(let i=0;i<4;i++)t.box(0,(i-1.5)*.234,-.087,1.568,.231,.093,pale[i]);
 // Feet under the lip rest on the trestle.
 for(const s of sides)t.box(.297*s,0,.0,.045,.369,.039,rush);
 tray(t);
 if(k.detail!==2)return;
 for(let j=0;j<46;j++){
  const u=hash(3.7*j)-.651,v=-.452+.117*hash(4.17*j+3);
  t.ellipsoid(u,v,.009,.008,.014,.007,pick(grain,j),4,2,hash(j)*PI);
 }
}

// The cloth is rolled outward on the open sack. Elsewhere twine gathers
// it into alternating folds. Two woven lines identify the mill owner.
const canvasTan=['linen','#cbb084'],canvasRust=['linen','#cc7751'],cloth=['linen','#f1d9ab'];
function sack(k,x,y,w,h,rot,open=false){
 const t=k.frame(x,y,k.g(x,y)-.046,rot);
 const n=lod(t,5,8,16);
 t.circle(0,0,w*1.076);
 if(!k.detail){
  t.post(0,0,0,.84*h,.9*w,canvasTan,n,w*.74);
  return;
 }
 const crease=a=>.058*cos(5*a)+.043*sin(9*a);
 function pt(j,z,r,u=0){
  const a=tau*j/n,f=.023*sin(3*a)+.019*sin(5*a+1.77*z);
  const fold=1+(1.-.6*z)*f+z**3*crease(a)*(open?.72:1.416);
  return [w*(sin(a)*r*fold+.099*z*z),w*(-cos(a)*r*fold*.93+.043*sin(4*z)),h*(z+u+z*z*f)];
 }
 const rows=open?[[0,.857],[.104,.946],[.4,1],[.698,.973],[.841,.898],[.888,.929],[.945,.988],[.984,.931],[.971,.845],[.902,.868]]:
  [[0,.844],[.138,.961],[.437,1],[.581,.921],[.708,.694],[.814,.233],[.853,.273],[.953,.485],[.992,.443]];
 const tint=rot>1.64?canvasTan:cloth;
 for(let j=0;j<n;j++){
  const stripes=(j===0||j===n-1||j===n/2||j===n/2-1);
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i],b=rows[i+1];
   const col=stripes&&i<(open?5:4)?(open?russet:verdant):i===rows.length-2?canvasTan:tint;
   t.face([pt(j,...a),pt(j+1,...a),pt(j+1,...b),pt(j,...b)],col);
   if(k.detail===2&&i<4&&(j===2||j===n-2))t.beam(pt(j,...a),pt(j,...b),.011,.018,hemp);
  }
  const m=pt(j,...rows.at(-1)),r=pt(j+1,...rows.at(-1));
  t.face([m,r,[.031,.006,h*(open?.971:.924)]],open?kernels:canvasTan);
 }
 if(!open){
  for(let j=0;j<(k.detail===2?3:1);j++)t.post(w*.071,.008,h*(.789+.019*j),.031,.334*w,hemp,n,.316*w);
  if(k.detail===2){
   const ring=[w*.056,-w*.313,h*.836];
   t.ellipsoid(...ring,.039,.048,.051,cord,6,3);
   for(const s of sides)t.beam(ring,[s*.034,-w*.682,h*.702],.022,.018,hemp);
  }
 }else if(k.detail===2){
  for(let j=0;j<53;j++){
   const f=.898*sqrt(hash(3*j+1)),a=n*hash(15*j+3),b=Math.floor(a);
   const p=pt(b,...rows.at(-1)),q=pt(b+1,...rows.at(-1));
   const seed=[.031,.006,h*.971].map((x,i)=>x*(1-f)+f*(p[i]+(q[i]-p[i])*(a-b)));
   t.ellipsoid(...seed,.011,.019,.009,pick(grain,j+2),4,2,a);
  }
 }
}
// A line of hand sieves hanging under the high shutter. In each hoop the
// fine and coarse reed screens are woven at a different pitch.
function sieves(k){
 if(k.detail!==2)return;
 const t=k.frame(W-.216,-.193,0,PI*.5);
 t.box(0,0,3.314,5.87,.244,.148,wood);
 for(const [x,r,o] of [[-1.642,.405,0],[.028,.538,1],[1.68,.362,2]]){
  const a=t.frame(x,-.182,3.213-r,0);
  a.rod([0,-.146,r+.145],[0,.142,r+.145],.038,bronze,7);
  for(const v of sides)a.beam([.319*v*r,-.016,.929*r],[0,-.105,r+.157],.021,.018,hemp);
  ring(a,0,0,0,.953*r,.067*r,.116,willow,24);
  for(const y of sides)ring(a,0,.049*y,0,.911*r,.103*r,.026,heart,24);
  const n=[5,8,10][o];
  for(let i=-n;i<=n;i++){
   const v=.934*i*r/n,f=sqrt((.993*r)**2-v*v);
   a.face([[-f,0,v-.007],[f,0,v-.007],[f,0,v+.007],[-f,0,v+.007]],cord);
   a.face([[v-.007,.002,-f],[v+.007,.002,-f],[v+.007,.002,f],[v-.007,.002,f]],ash);
  }
 }
}
function stores(k){
 const loads=[[5.904,2.731,.442,1.35,1.858],[4.954,2.617,.469,1.229,1.092],[4.041,2.623,.415,1.024,.697],
  [5.675,1.896,.482,1.044,1.332],[4.724,1.742,.399,.993,.947,true],[3.482,2.133,.341,.771,1.225,true],
  [5.841,-2.576,.467,1.14,1.827],[4.989,-2.593,.438,1.133,2.163],[5.512,-1.81,.447,.897,1.71,true]];
 for(const l of loads)sack(k,...l);
 sieves(k);
}

