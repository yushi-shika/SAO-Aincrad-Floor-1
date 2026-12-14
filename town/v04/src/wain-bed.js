import {sides,tau,pitch,iron,edge,black,brass,hemp,hide,stud,curve,circle} from './wain-fittings.js';
import {sunset} from './watermarks-kit.js';
import {farBed} from './wain-far.js';
import {sellersMark} from './market-loft-goods.js';
const {PI,cos,sin}=Math;

export function brand(k,job,x,y,z,r,pale,dark){
 if(job==='fish'||job==='cordage'){
  sunset(k,x,y,z,r,brass,pale);
 }else if(job==='dyer'||job==='flour')sellersMark(k,x,y,z,r,job==='dyer'?'flax':'wheat',pale);
 else if(job==='clock'){
  const p=(a,w)=>[x+sin(a)*w*r,y-.004,z+cos(a)*w*r];
  for(let j=0;j<8;j++){
   const a=tau*j/8;
   k.face([p(a-.54,.43),p(a,j%2?.77:1.06),p(a+.54,.43),[x,y-.004,z]],j%2?brass:pale);
  }
  k.rod([x,y-.005,z],[x,y-.011,z],r*.321,dark,8);
  k.rod([x,y-.012,z],[x,y-.016,z],r*.173,brass,8);
 }else{
  for(let i=-1;i<=1;i++){
   const h=z+r*.41*i;
   k.face([[x-r*(.95-.19*i),y,h-r*.33],[x,y,h+r*.3],[x+r*(.95-.19*i),y,h-r*.33]],pale);
  }
  k.face([[x-.1*r,y,z-.99*r],[x+.1*r,y,z-.99*r],[x+.1*r,y,z-.58*r],[x-.1*r,y,z-.58*r]],pale);
 }
}

export function bed(k,b,F,job){
 const logs=job==='boards'||job==='timber';
 if(b<0){farBed(k,b,F,logs);return}
 for(const s of sides){
  const x=s*.976;
  if(!b){
   k.box(x,0,.888,.125,3.537,.142,F.paint);
   for(let j=0;j<(logs?1:3);j++)k.box(x,0,1.036+j*.176,.076,3.484,.165,[F.wood,'wood',F.rail][j]);
   k.box(x,0,logs?1.202:1.554,.115,3.513,.082,F.paint);
   // The front is fixed. At the rear a lower drop board opens between
   // the two strap hinges. Both can be reached from the existing apron.
   if(!logs){
    for(let j=0;j<(s>0?3:2);j++)k.box(0,s*1.699,1.036+j*.168,1.884,.091,.16,j?F.wood:F.rail);
    k.box(0,s*1.699,s>0?1.538:1.369,1.881,.104,.077,F.paint);
   }
   for(const v of [-1.686,0,1.686]){
    k.box(1.035*s,v,.904,.073,.103,logs?.946:.767,F.rail);
   }
  }
  if(b===1){
   for(const v of [-1.686,0,1.686]){
    k.box(1.035*s,v,.893,.083,.123,.163,iron);
    k.box(1.035*s,v,logs?1.79:1.608,.079,.109,.067,edge);
    k.box(1.039*s,v,logs?1.204:1.559,.083,.117,.067,iron);
   }
   if(!logs){
    // Lower corners and a working hinge pin, independent of the tailboard.
    k.box(.638*s,-1.757,1.009,.076,.021,.332,iron);
    k.rod([.638*s-.087,-1.764,1.016],[.638*s+.087,-1.764,1.016],.033,black,8);
    k.box(.638*s,-1.754,.911,.162,.019,.096,iron);
    for(const d of sides){
     k.box(.922*s,d*1.749,1.029,.056,.022,.512,iron);
     k.box(.926*s,d*1.754,1.512,.161,.03,.052,iron);
    }
    if(s===1){
     k.box(0,-1.759,1.096,.533,.026,.249,F.paint);
     brand(k,job,0,-1.775,1.22,.11,['linen','#eed99d'],pitch);
    }
   }
   k.box(s*.977,0,logs?1.236:1.593,.118,3.518,.014,['wood','#d09c59']);
  }
  if(b===2){
   for(const v of [-1.686,0,1.686]){
    for(const z of [.959,logs?1.238:1.591])stud(k,1.081*s,v,z,s,brass,.016,1);
    if(!logs){
     // Hoop feet are let into sockets and retained with a through pin.
     k.box(1.042*s,v,1.638,.108,.117,.101,black);
     stud(k,1.096*s,v,1.674,s,edge,.019,1);
    }
   }
   for(const d of sides){
    if(!logs){
     if(d===1)for(const z of [1.081,1.316])stud(k,.638*s,-1.77,z,-1,brass,.016);
     for(const z of [1.096,1.45])stud(k,.925*s,1.765*d,z,d,edge,.015);
     k.box(.922*s,d*1.773,1.438,.077,.015,.108,hide);
     k.rod([s*.862,d*1.763,1.469],[s*.984,d*1.776,1.53],.014,brass,5);
    }
    const y=d*.398;
    k.box(s*1.023,y,1.111,.03,.091,.131,iron);
    curve(k,[[s*1.029,y-.028,1.196],[s*1.074,y-.037,1.179],[s*1.089,y-.022,1.132],[s*1.089,y+.023,1.132],[s*1.074,y+.037,1.179],[s*1.029,y+.028,1.196]],.01,edge,[1,0,0],5);
   }
   if(!logs){
    for(const z of [1.112,1.316])stud(k,s*.235,-1.774,z,-1,brass,.011);
   }
  }
  if(b===3&&!logs)for(const d of sides){
   circle(k,9,a=>[s*.921+.03*cos(a),1.779*d,1.433+.034*sin(a)],.008,black,[0,1,0],4);
  }
 }
}
