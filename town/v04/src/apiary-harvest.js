import {tau,lod,hash,pick,turned,ring,stone,briar,finial,pot,slab,seal,paver,timber,cap,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
import {pollen} from './apiary-blooms.js';
const {PI,sin,cos,tan,abs,min,max,hypot,sqrt}=Math;
const sides=[-1,1],sun=['gilt','#e0ac44'],chestnut=['wood','#b57036'],cedar=['timber','#66341e'],
 iron=['iron','#46443c'],verdant=['cast','#487864'],boneWax=['lime','#ffeab2'],wax=['lime','#f2be58'],
 amber=['jewel','#ed9b3c'],wine=['linen','#a33326'],sand=['limestone','#e5c596'],pine=['wood','#d69948'];

const reed=['wood','#d5914e'],willow=['wood','#dbaa68'],willowWhite=['rope','#f7db9c'],rib=['oak','#915129'],
 bruise=['linen','#5c496f'],plum=['linen','#655076'],cream=['linen','#eddabc'],pink=['linen','#bb7d75'],
 awning=['linen','#384e6b'],twig=['wood','#55532b'],straw=['leaves','#959044'],sage=['leaves','#687648'];
const sprigs=[['leaves','#a28ac4'],['leaves','#795199'],['leaves','#633577'],['leaves','#af93b9'],['leaves','#8056a3']];

// The ash bail runs under the tray. The second lath crosses it there and
// returns up both ends. Each half lid can then be removed separately.
function market(k,x,y,z,angle,open){
 const t=k.frame(x,y,z,angle),H=.342;
 if(!k.detail){t.box(0,0,0,.762,.49,H,willow);return}
 t.box(0,0,.021,.665,.429,.041,rib);
 const p=(r,a,b)=>[a*(.314+.072*r),b*(.201+.052*r),.052+.269*r];
 for(const s of sides){
  t.beam([s*.3255,0,.029],[s*.397,0,H],.046,.024,willowWhite);
  t.beam([0,s*.214,.024],[0,s*.268,.383],.069,.026,willowWhite);
  t.face([p(0,-1,s),p(0,1,s),p(1,1,s),p(1,-1,s)],reed);
  t.face([p(0,s,-1),p(0,s,1),p(1,s,1),p(1,s,-1)],reed);
  for(const side of [0,1]){
   const at=(r,f)=>side?p(r,f,s):p(r,s,f);
   t.beam(at(1,-1.043),at(1,1.043),.037,.036,willow);
   if(k.detail<2)continue;
   const w=side?14:8;
   for(let i=0;i<=w;i++){
    const u=2*i/w-1;
    t.beam(at(0,u),at(1,u),.013,.018,i%3?willow:rib);
   }
   // Over and under, using an alternating relief ribbon on both faces.
   const N=11;
   for(let a=0;a<N;a++){
    const weft=(i,j)=>{
     const v=at((a+.18+.71*j)/N,(2*i-w)/w);
     v[side]+=s*((a+i)%2?.014:.001);return v;
    };
    for(let i=0;i<w;i++)t.face([weft(i,0),weft(i+1,0),weft(i+1,1),weft(i,1)],a===3||a===8?rib:a%3===0?willowWhite:willow);
   }
  }
  if(open&&s===1)continue;
  t.box(s*.211,0,H,.319,.503,.019,willow);
  if(k.detail===2){
   for(let i=0;i<9;i++)t.box(s*(.071+.035*i),0,H+.018,.024,.502,.004, i%2?reed:willowWhite);
   for(let j=-5;j<=5;j++)for(let i=0;i<9;i+=2)t.box(s*(.074+.035*i),j*.045,H+.021,.033,.016,.004,j%2?willow:reed);
  }
  for(const j of sides)t.box(s*.212,j*.244,H,.342,.028,.031,rib);
 }
 t.box(0,0,.001,.66,.044,.022,willowWhite);t.box(0,0,-.002,.061,.43,.029,willowWhite);
 t.box(0,0,H+.013,.111,.525,.022,willowWhite);
 for(let i=0;i<12;i++){
  const h=j=>[0,-.266*cos(PI*j/12),.378+.276*sin(PI*j/12)];
  t.beam(h(i),h(i+1),.063,.025,willowWhite);
 }
 if(!open)return;
 for(let n=0;n<9;n++){
  const a=tau*n/9;
  const u=.224+.091*cos(a),v=.139*sin(a),h=.117+.067*hash(n+.2);
  t.rod([u*.927,v*.86,.047],[u,v,.312],.025,straw,5,.051);
  t.ellipsoid(u,v,H*.85,.063,.057,h*.82,sprigs[n%5],6,3);
  if(k.detail===2){
   for(let j=0;j<7;j++){
    const b=hash(n+2*j)*tau,m=sin(b)*.044,r=cos(b)*.054;
    const P=[u+m*.508,v+r*.527,.308],Q=[u+m*2.51,v+r*2.306,.421+.143*hash(n*.8+j)];
     t.rod(P,Q,.009,sprigs[(n+j)%5],4,.004);
     tuft(t,P,Q,.022,pick(sprigs,n+j),n+j,6);
   }
  }
 }
}
// The wheel tyres follow the individual left and right tyre contacts, not
// the height at the middle of the cart.
function cartwheel(k,s){
 const x=.08,y=.895*s;
 const z=k.g(x,y)+.584;
 if(!k.detail){k.rod([x,y-.049,z],[x,y+.049,z],.563,heart,10);return z}
 const t=k.frame(x,y,z,s>0?PI:0),n=lod(k,10,14,28);
 ring(t,0,0,0,.517,.063,.104,heart,n);ring(t,0,0,0,.574,.019,.109,iron,n);
 t.rod([0,.094,0],[0,-.147,0],.142,stave,n,.108);
 for(let j=0;j<12;j++){
  const a=tau*j/12;
  t.beam([.102*cos(a),.008,.102*sin(a)],[.535*cos(a),0,.535*sin(a)],.042,.056,stave);
  if(k.detail===2){
   const b=a+PI/12;
   t.rod([.547*cos(b),-.045,.547*sin(b)],[.547*cos(b),-.065,.547*sin(b)],.012,iron,6);
  }
 }
 t.rod([0,-.142,0],[0,-.183,0],.106,bronze,n,.075);
 t.rod([0,-.165,0],[0,-.211,0],.058,iron,6);
 if(k.detail===2){
  t.rod([0,-.191,-.085],[0,-.191,.096],.014,gold,6);
  t.rod([0,-.087,0],[0,-.048,0],.138,iron,n);
 }
 return z;
}

function canvas(k){
 const rows=lod(k,3,7,14),strips=lod(k,3,7,9);
 const span=1.572,base=2.30,bow=.686;
 const arch=(u,j,h=0)=>{
  const a=PI*(j/rows-.5),fold=cos(a);
  return [u,.984*sin(a),base+bow*fold+h-.093*sin(PI*Math.abs(u)/span)**2];
 };
 for(const x of [-1.36,0,1.36]){
  if(k.detail){
   for(let j=0;j<rows;j++)k.beam(arch(x,j,-.039),arch(x,j+1,-.039),.062,.081,stave);
  }
  if(x!==0){
   for(const s of sides){
    k.box(x,s*.679,.843,.084,.084,1.788,heart);
    if(!k.detail)continue;
    k.beam([x,.675*s,2.181],[x,.977*s,2.322],.055,.063,stave);
    k.box(x,s*.681,1.841,.104,.104,.089,bronze);
    k.rod([x,s*.681,1.818],[x,s*.681,1.851],.062,reed,8);
    k.beam([x,.679*s,1.826],[.914*Math.sign(x),s*.679,2.244],.038,.045,heart);
   }
  }
 }
 for(const s of sides)k.box(0,.681*s,2.207,2.832,.088,.11,heart);
 for(let i=0;i<strips;i++){
  const x=-span+2*span*i/strips,b=x+2*span/strips;
  const m=i%2===0?awning:cream;
  for(let j=0;j<rows;j++)k.face([arch(x,j),arch(b,j),arch(b,j+1),arch(x,j+1)],m);
  for(const s of sides){
   const edge=s===1?rows:0;
   const count=k.detail?6:2;
   const opening=(j,film)=>{
    const q=j/count,u=x+(b-x)*q;
    const [a,y,z]=arch(u,edge);
    return [a,y+s*film*.014,z-(.048+.12*sin(PI*q)**.72)*film];
   };
   for(let j=0;j<count;j++){
    k.face([opening(j,0),opening(j+1,0),opening(j+1,1),opening(j,1)],m);
    if(k.detail===2)k.rod(opening(j,1),opening(j+1,1),.009,ochre,4);
   }
   if(k.detail===2&&s>0){
    for(let j=0;j<rows;j++){
     const a=x+.056;
     k.face([arch(a,j,.008),arch(a+.02,j,.008),arch(a+.02,j+1,.008),arch(a,j+1,.008)],i%2?claret:willowWhite);
    }
   }
  }
 }
 if(!k.detail)return;
 k.box(0,0,2.977,3.398,.064,.072,heart);
 for(const s of sides){
  k.box(s*1.36,0,2.475,.085,.082,.536,stave);
  k.box(s*1.36,0,2.487,.072,1.468,.076,stave);
  finial(k,s*1.644,0,3.034,.065);
  k.box(s*1.361,0,2.025,.08,1.479,.079,heart);
  seal(k.frame(1.359*s,0,2.417,-s*PI/2),0,-.054,0,.204,green);
 }
}
function barrow(k){
 k.block(0,0,2.83,1.499);
 for(const s of sides){
  k.block(.08,s*.918,1.229,.419);
  k.block(-2.301,s*.505,1.858,.118);
 }
 const a=cartwheel(k,-1),b=cartwheel(k,1);
 k.rod([.08,-.92,a],[.08,.92,b],.084,dark,8);
 k.box(0,0,.746,2.717,1.438,.113,heart);
 for(const s of sides){
  k.box(-.024,s*.51,.591,2.82,.113,.167,heart);
  k.box(0,s*.668,.841,2.717,.09,.24,cedar);
  k.box(s*1.31,0,.837,.097,1.453,.248,heart);
  k.beam([-1.232,s*.51,.704],[-3.154,s*.492,.884],.084,.103,stave);
  const z=k.g(-1.277,s*.514);
  k.box(-1.277,s*.514,z-.062,.11,.102,.728-z,heart);
  if(!k.detail)continue;
  k.box(-1.28,s*.508,z+.035,.128,.117,.091,bronze);
  k.rod([-2.842,s*.496,.856],[-3.205,s*.492,.887],.067,cedar,10);
  k.box(0,s*.669,1.079,2.817,.128,.049,stave);
  for(let i=-4;i<5;i++){
   k.box(.293*i,s*.719,.855,.106,.042,.234,stave);
   k.rod([.293*i,s*.726,.95],[.293*i,s*.755,.95],.014,bronze,6);
  }
  k.box(0,s*.734,.997,2.66,.016,.04,verdant);
  k.box(0,s*.734,.888,2.66,.019,.027,ochre);
  k.box(0,s*.277,.842,2.613,.55,.016,stave);
 }
 canvas(k);
 market(k,.235,.036,.858,-.069,false);
 k.box(-.791,.142,.858,.859,.74,.421,cedar);
 if(k.detail){
  for(const h of [.879,1.079,1.251])for(const s of sides){
   k.box(-.791,.142+s*.373,h,.907,.042,.046,stave);
   k.box(-.791+s*.437,.142,h,.048,.729,.046,stave);
  }
  for(const a of sides)for(const s of sides)k.box(-.791+.397*a,.142+s*.372,.851,.043,.056,.453,reed);
  // Rolls wrapped in rush matting, bound to the bed under the canvas.
  for(const [x,y,z,r] of [[.955,-.255,1.018,.163],[1.054,.119,1.068,.218],[.886,-.19,1.337,.19],[-.79,.176,1.426,.168]]){
   const start=[x,y-.242,z],end=[x,y+.23,z];
   k.rod(start,end,r,willow,10);
   for(let i of sides)k.rod([x,y+.104*i-.023,z],[x,y+.104*i+.016,z],r+.009,claret,10);
   if(k.detail===2){
    for(let i=1;i<5;i++)ring(k,x,y-.245,z,.165*r*i,.011,.017,rib,12);
   }
  }
 }
}

// Bundles on a field rack, the cut ends tied with red thread.
function bunch(k,x,y,z,seed,inverted=true){
 const H=inverted?-1:1;
 const p=k.frame(x,y,z,hash(seed)*tau);
 const l=.56+hash(seed+1)*.21;
 if(!k.detail){p.post(0,0,min(.015*H,l*H),l-.015,.08,bruise,5,.12);return}
 const n=k.detail===1?4:16;
 p.rod([0,0,.044*H],[0,0,l*H*.79],.024,sage,6,.05);
 p.rod([0,0,.111*H],[0,0,.161*H],.047,claret,8);
 if(k.detail===2){
  p.rod([0,0,.128*H],[0,0,.139*H],.049,willow,8);
  p.rod([0,0,.148*H],[.052,.033,.234*H],.007,claret,5,.012);
 }
 for(let j=0;j<n;j++){
  const a=seed+3.73*j,s=j*2.3999,r=(.023+.082*sqrt(j/n));
  const x=sin(s)*r,y=cos(s)*r,z=H*l*(.74+.247*hash(a+33));
  const b=[x*.79,y*.79,z*.711],t=[x*1.23,y*1.23,z];
  if(k.detail===2){
   const m=[-.021*sin(s),-.022*cos(s),.03*H+H*.084*hash(a)];
   p.rod(m,b,.0055,j%2?sage:straw,4,.009);
   p.face([b,[(x-y)*1.15,(y+x)*.97,z*.83],[x*.69+.011,y*.683-.01,z*.65]],sage);
  }
  p.rod(b,t,k.detail===2?.011:.044,pick(sprigs,a),5,k.detail===2?.004:.031);
  if(k.detail===2){
   tuft(p,b,t,.023,pick(sprigs,a+3),a+5,6);
  }
 }
}
function frame(k){
 for(const j of [-1,0,1]){
  const x=j*1.67,z=k.g(x,0);
  k.block(x,0,.159,1.108);
  k.box(x,0,z-.043,.116,.111,2.365-z,heart);
  k.box(x,0,z+.056,.153,1.119,.106,stave);
  if(k.detail)for(const s of sides){
   k.beam([x,.471*s,z+.135],[x,.014*s,1.033],.073,.067,heart);
   k.rod([x-.076,.012*s,2.128],[x+.071,.012*s,2.128],.027,bronze,6);
  }
 }
 k.box(0,0,2.081,3.84,.117,.117,stave);
 for(let j=0;j<10;j++){
  const x=(j>=5?.189:-1.457)+(j%5)*.308;
  k.block(x,0,j===3||j===7?.085:.325,j===3||j===7?.103:.264);
  if(k.detail){
   const o=j%2?.079:.103;
   const h=(j!==3&&j!==7)?1.972+o*.51:1.892;
   const rope=[[x-.014,-.033,h-.151],[x-.044,-.077,2.099],[x-.03,-.076,2.211],[x+.025,.063,2.201],[x+.035,.063,2.062],[x+.014,.027,h-.151]];
   timber(k,rope,.0095,claret,5);
   k.box(x-.036,0,2.196,.015,.121,.014,reed);
   if(j!==3&&j!==7){
    k.rod([x,0,h-.154],[x,0,h-.12],.048,claret,7);
    const start=k.detail===2?k.mark?.():undefined;
    bunch(k,x,0,h,5.39+j);
    if(start!==undefined)k.mark({kind:'bed',hinge:true,start,end:k.mark(),pivot:k.point(x,0,h-.157)});
   }else{
    k.rod([x-.014,-.033,h-.151],[x+.014,.027,h-.151],.024,claret,6);
   }
  }else if(j!==3&&j!==7)bunch(k,x,0,2.103,5.39+j);
 }
}
function stand(k){
 k.block(0,0,2.79,.917);
 for(const s of sides)for(const t of sides){
  const x=s*1.218,y=t*.353,z=k.g(x,y);
  k.box(x,y,z-.036,.098,.091,.95-z,stave);
  if(k.detail)k.beam([x,y,.268],[x*.64,y,.899],.063,.07,rib);
 }
 if(k.detail){
  k.box(0,0,.387,2.51,.077,.09,stave);
  for(const s of sides){
   k.box(s*1.21,0,.375,.103,.835,.104,cedar);
   k.box(0,s*.347,.793,2.57,.09,.113,dark);
  }
  for(let j=-1;j<=1;j++)k.box(0,j*.304,.907,2.773,.295,.055,j===1?reed:stave);
 }else k.box(0,0,.844,2.771,.9,.12,heart);
 market(k,-.66,-.036,.964,.116,true);
 k.box(.569,.012,.961,1.181,.764,.019,willowWhite);
 if(k.detail){
  for(const s of sides)k.box(.574,s*.373,.972,1.201,.032,.041,reed);
  for(const s of sides)k.box(.573+s*.584,.001,.972,.031,.752,.04,reed);
  if(k.detail===2){
   for(let i=0;i<32;i++)k.box(.011+.036*i,.005,.977,.008,.72,.009,reed);
   for(let i=-2;i<=2;i++){
    const y=i*.115,z=1.01+.006*sin(i);
    k.rod([.146,y-.022,z-.024],[.971,y+.018,z],.017,straw,7,.043);
    for(let j=0;j<9;j++){
     const a=12.89*i+j;
     const h=y+.088*hash(a)-.044,v=z+.083*hash(a+4);
     k.rod([.413,h-.004,.98],[.805,h+.026,v],.006,sage,4);
     const P=[.721,h+.021,v-.015],Q=[.855+.246*hash(a+11),h+.018+.093*(hash(a+3)-.5),v+.013];
     k.rod(P,Q,.009,pick(sprigs,a),4,.005);
     tuft(k,P,Q,.025,pick(sprigs,a),a+17,7);
    }
    k.rod([.329,y-.009,z],[.365,y-.007,z],.038,claret,7);
   }
  }else k.box(.84,0,.979,.345,.52,.067,plum);
 }
}
// Field to road. Leave the passage between the drying frame and the
// work surface open on both sides. All benches rest on the actual slope.
export function flowerShift(k){
 field(k);
 barrow(k.frame(.39,1.155,.0,-.094));
 const base=k.g(3.55,1.48);
 frame(k.frame(3.55,1.48,base,-1.209));
 stand(k.frame(-2.09,-1.528,k.g(-2.09,-1.528),-.247));
}

// Six- to nine-centimetre spires break into small whorls. The dark and
// pale sides of each bract are visible against the sky and in the basket.
function tuft(k,a,b,r,dye,key,order=4){
 const [x,y,z]=a;
 const h=[b[0]-x,b[1]-y,b[2]-z];
 const L=hypot(...h),dx=h[0]/L,dy=h[1]/L,dz=h[2]/L;
 const w=hypot(dz,dx)||1,ux=dz/w,uy=0,uz=-dx/w;
 const vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux;
 function pt(q,theta,scale){
  const l=cos(theta)*scale*r,c=sin(theta)*scale*r;
  return [x+h[0]*q+l*ux+c*vx,y+h[1]*q+l*uy+c*vy,z+h[2]*q+l*uz+c*vz];
 }
 for(let j=0;j<order;j++){
  const angle=hash(key)*tau+j*2.393,ct=j/order,v=.65+.54*sin(PI*(ct+.21));
  const p=pt(ct,angle,.0),t=pt(ct+.87/order,angle,v);
  k.face([p,pt(ct+.92/order,angle-.94,v*.83),t,pt(ct+.75/order,angle+.38,v*.67)],dye);
  k.face([p,pt(ct+.96/order,angle+1.6,v*.87),pt(ct+.84/order,angle+3.44,v)],sprigs[(j+2)%5]);
 }
}
// Leaf fans are individually rooted and follow the bed rather than
// sitting on an artificial flat platform. The low plants near the scythe
// line still carry a few flowers. No fence or invisible marker is used.
function plot(k,nu,length,seed,cut){
 const n=lod(k,1,2,7);
 const base=pick([['leaves','#4e6354'],['leaves','#5f7244'],['leaves','#617450'],['leaves','#798655']],seed);
 for(let j=0;j<length;j++){
  const r=j*2.117+seed;
  const x=nu+.08*sin(j*.58)+.113*(hash(r)-.5),y=.512*j+.134*hash(r+6);
  // The northern dray track is 1.70 m between wheel grooves. Leave
  // room for the hubs and a hand on each side of the moving load.
  const [u,v]=k.point(x,y,0);
  if(v>3.67&&abs(u-.607)<(k.detail?1.371+.094*hash(seed):1.921))continue;
  const high=!(j>=cut[0]&&j<=cut[1])&&(v<3.67||abs(u-.607)>1.594);
  const z=k.g(x,y)-.018;
  const height=(high?.67:.18)*(.68+hash(r)*.42);
  if(!k.detail){
   if(j%3!==1)continue;
   k.ellipsoid(x,y,z+.086,.396,.915,.164,base,4,2);
   if(high)k.ellipsoid(x,y-.021,z+height*.51,.377,.914,height*.443,sprigs[2],4,2);
   continue;
  }
  const start=k.detail===2?k.mark?.():undefined;
  const shoots=high?n*2:n;
  const bright=hash(r+41)>.72;
  for(let l=0;l<shoots;l++){
   const a=l*2.396+seed,key=23.037*r+19.236*l;
   const u=.35*sqrt(l/shoots),c=cos(a),s=sin(a);
   const d=u*c,e=u*s;
   const stem=[x+d*.086,y+e*.086,z];
   const r0=height*(.913+hash(key)*.423-u*.79);
   const lean=c*.08+.081;
   const p=[x+d+lean*.36,y+e,z+r0];
   const tip=[x+d*1.09+lean*.53,y+e*1.073,z+r0+.038];
   const lgt=k.detail===2?.024:.041;
   const main=[x+d*.78+lean*.31,y+e*.76,z+r0*.68];
   const uv=pick([sage,straw,base],key+82);
   const point=(u,height,l)=>[x+u*d+lean*.37*u-l*s,y+e*u+l*c,z+height];
   const h=min(r0*.84,.14+.178*hash(key+.82));
   k.face([stem,point(.48,h*.75,-.052),point(1.22,h,.002),point(.41,h*.423,.033)],uv);
   k.face([stem,point(.91,.081,-.042),point(1.13,.217,-.027),point(.72,.148,.058)],base);
   if(!high&&hash(key)<.85)continue;
   k.face([stem,point(.099,-.031,lgt*.39),main,point(.71,r0*.62,-lgt*.31)],uv);
   const tint=sprigs[Math.floor(hash(key+.49)*4)+(bright?1:0)];
   k.face([main,point(.888,r0*.8,lgt),tip,point(.89,r0*.719,-lgt)],tint);
   if(k.detail===2){
    k.face([main,point(.94,r0*.83,-.012),p,point(.84,r0*.88,.021)],tint);
    tuft(k,main,tip,.026,tint,key,3);
   }
  }
  if(start!==undefined)k.mark({kind:'bed',start,end:k.mark(),pivot:k.point(x,y,z)});
 }
}
function field(k){
 for(let j=0;j<5;j++){
  const m=k.frame(-5.278-1.18*j,.94+j*.074,0,.221);
  plot(m,.137*sin(j*2),16+Math.floor(4*hash(j)),1.227+j,[[0,10],[0,5],[5,7],[-9,-1],[12,17]][j]);
 }
 for(let j=0;j<4;j++){
  const m=k.frame(6.318+j*1.082,-5.287-.431*j,0,.051);
  plot(m,.164*j,18+Math.floor(5*hash(j)),63+j*2.66,[[10,15],[0,6],[-1,-1],[17,23]][j]);
 }
 if(k.detail===2)for(let i=0;i<219;i++){
  const a=i*34.456;
  const u=hash(a+4),v=hash(a+27),off=.61*(hash(a+40)+hash(a+9)-.9);
  const x=i<71?-.759-2.83*u:i<117?2.96+off:1.81-5.35*u;
  const y=i<71?-2.091+off:i<117?-.56+3.517*v:-.36+.53*sin(u*6.4)+off;
  const q=k.frame(x,y,0,hash(a)*tau);
  const p=(j,w,h)=>[j,w,q.g(j,w)+h];
  const len=.013+.062*hash(a+21);
  q.face([p(-.027,0,.004),p(.003,-.013,.006),p(len,0,.016),p(.021,.013,.002)],pick(sprigs,a));
  q.face([p(-.027,0,.004),p(.003,0,-.009),p(len,0,.016)],i%3?sage:plum);
 }
}

