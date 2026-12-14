import {colors as C,line,hoop,sunset} from './watermarks-kit.js';
import {pin,ring,sides,tau} from './upperwork-kit.js';
import {pendant,guard} from './market-loft-lamp.js';
import {hangingStock,sellersMark,counter} from './market-loft-goods.js';
import {valance as V} from './awning-weave.js';

const {cos,sin,PI}=Math;
const dyes=[['linen','#aa4022'],C.blue,['linen','#c78630'],['linen','#852b21'],C.night];
const trim=[C.night,C.deep,C.brick,C.tar,C.ochre];

// Five lapped gores. Follow the two slopes of each existing point instead
// of imposing one straight ornamental strip on all the canopies.
// The heights of the sewn bands are kept in awning-weave.js: the woven
// cloth behind them darkens in exactly these places when the sun is low.
function selvage(k,level,w,d,dye,lake,trade){
 const y=-d*.54,span=w*.2;
 function ribbon(x0,z0,x1,z1,v,width,mat){
  k.face([[x0,v,z0],[x1,v,z1],[x1,v,z1+width],[x0,v,z0+width]],mat);
 }
 for(let j=-2;j<=2;j++){
  const x=j*span,edge=j%2?dyes[dye]:C.cloud;
  for(const a of sides){
   const u=x+span*.5*a;
   if(level===0){
    for(const [z,width] of V.front)ribbon(x,z,u,z+V.rise,y-.006,width,edge);
   }else if(level===1){
    ribbon(x,V.rear[0],u,V.rear[0]+V.rise,-y+.006,V.rear[1],edge);
    if(j!==2&&a>0){
     ribbon(u-V.lap[0],V.lap[1],u+V.lap[0],V.lap[1],y-.009,V.lap[2]-V.lap[1],trim[dye]);
     for(const side of sides){
      const p=(l,v,h)=>[u+l,v*side,3.425-.859*v/(-y)+h];
      // A folded lap, visible edge-on and a few millimetres proud of the panel.
      const a=.046,b=-y-.012;
      for(const t of sides){
       k.face([p(.021*t,a,.006),p(.021*t,b,.006),p(0,b,.014),p(0,a,.014)],t<0?C.flax:trim[dye]);
      }
     }
    }
   }else if(level===2){
    // Embroidered running stitches go through the narrow linen binding.
    for(let i=0;i<7;i++){
     const p=(t)=>[x+span*.5*a*t,2.065+t*.148];
     ribbon(...p((i+.25)/7),...p((i+.73)/7),y-.009,.008,trim[dye]);
    }
   }
  }
  if(level===0){
   V.heads.forEach(([z,width],i)=>ribbon(x-span/2,z,x+span/2,z,y-.006,width,i?edge:trim[dye]));
  }else if(level===1){
   pin(k,x,y-.013,2.125,.026,C.brass,.021,8);
   if(j!==0){
    const r=j%2?.049:.066;
    k.face([[x-r,y-.007,2.336],[x,y-.007,2.336-r],[x+r,y-.007,2.336],[x,y-.007,2.336+r]],edge);
   }else if(lake){
    sunset(k,x,y-.006,2.313,.162,dye===2?C.brick:C.ochre,C.cloud);
   }else sellersMark(k,x,y-.006,2.321,.165,trade,C.cloud);
  }else if(level===2){
   for(const a of sides){
    const u=x+span*.5*a;
    k.face([[u-a*.028,y-.007,2.274],[u-a*.138,y-.007,2.246],[u-a*.028,y-.007,2.417]],edge);
   }
  }
 }
}

function truss(k,l,w,d,dye,i,lake,trade,stock=fn=>fn()){
 const post=w*.5-.212,end=d*.5-.081;
 if(l===0){
  // The working batten lands on two projecting rafters 31 cm inside
  // the front columns. Both the goods rail and lamp hang from it.
  k.box(0,-d*.366,2.674,2*post+.1,.105,.098,C.oak);
  k.box(0,0,3.273,2*post+.24,.115,.116,C.bark);
  for(const a of sides){
   k.box(0,a*end,2.465,2*post+.2,.149,.137,C.oak);
   k.box(a*post,0,2.427,.127,2*end+.121,.106,C.bark);
   for(const v of sides){
    k.beam([a*post,v*(end+.1),2.499],[a*post,0,3.315],.122,.127,C.oak);
    k.beam([a*post,v*end,2.098],[a*post,v*(end-.44),2.477],.091,.094,C.pine);
   }
  }
 }else if(l===1){
  for(const a of sides){
   const x=a*post;
   k.box(x,0,2.505,.085,.093,.836,C.oak);
   for(const v of sides){
    const y=v*end;
    // The old square timber ends above the skin. Use a flat boot at
    // each end to cover the exposed grain and seal the pole penetration.
    k.box(x,y,2.546,.17,.17,.148,C.patina);
    k.box(x,y,2.687,.181,.181,.06,C.bronze);
    k.box(x,y,2.175,.173,.174,.073,C.brass);
    k.box(x,y,1.079,.184,.183,.123,C.bark);
    k.beam([x,y,2.023],[x-a*.526,y,2.503],.086,.084,C.oak);
    if(v<0)pin(k,x,y-.108,2.062,.032,C.rim,.064,6);
   }
  }
  // The rolled weather curtain only crosses the rear opening. No flat
  // backdrop between the vendor and the court visible through the stall.
  // Toggled with stall stock at closing time so the lowered rear curtain
  // replaces it without double display in colour or shadow passes.
  stock(()=>{
   const x0=post-.041,y=end-.049,h=i%3===0?2.264:2.343;
   k.rod([-x0,y,h],[x0,y,h],.094,dyes[dye],8);
   for(const x of [-x0*.73,0,x0*.73]){
    k.rod([x-.039,y,h],[x+.039,y,h],.108,C.flax,8);
    k.post(x,y-.076,h,2.506-h,.021,C.hemp,4);
   }
  });
 }else{
  for(const a of sides){
   const x=a*post,y=-end;
   for(const z of [1.131,2.212]){
    for(let b=-1;b<=1;b++)k.box(x,y,z+b*.021,.19,.193,.016,C.hemp);
    pin(k,x,y-.11,z,.027,C.brass,.033,7);
   }
   for(const v of sides){
    k.box(x,v*end,2.594,.176,.179,.062,C.brass);
    k.box(x,v*end,2.736,.155,.156,.027,C.rim);
   }
  }
 }
 const sign=i%2?1:-1;
 if(l===1){
  // A shield in one open gable. The sign stays behind the canvas and
  // between the two braces, visible on a walk along the line of shops.
  const face=k.frame(-sign*(w*.5-.079),0,0,sign*PI*.5);
  for(const a of sides)face.post(a*.32,.135,2.849,.305,.018,C.iron,5);
  face.box(0,.115,2.731,1.107,.065,.21,C.oak);
  const board=[[-.629,.091],[-.543,.203],[.543,.203],[.629,.091],[.629,-.091],[.514,-.205],[-.514,-.205],[-.629,-.091]];
  const poly=(s,y,m)=>face.face(board.map(([x,z])=>[x*s,y,2.803+z*s]),m);
  poly(1,.071,C.tar);poly(.946,.064,C.brass);poly(.878,.057,lake?C.lake:trim[dye]);
  sellersMark(face,0,.051,2.801,.216,trade,C.cloud);
  for(const a of sides){
   pin(face,.465*a,.031,2.799,.038,C.rim,.058,6);
   face.face([[.319*a,.042,2.81],[.367*a,.042,2.838],[.392*a,.042,2.81],[.367*a,.042,2.782]],C.flax);
  }
 }
}
export function marketTent(k,l,i,lake,dye,trade,glass,stock=fn=>fn()){
 const w=lake?5.04:5.28,d=lake?4.13:4.07,sign=i%2?1:-1;
 truss(k,l,w,d,dye,i,lake,trade,stock);
 selvage(k,l,w,d,dye,lake,trade);
 guard(k,l,-sign*(w*.5-.49),-.49*d);
 stock(()=>{
  pendant(k,l,sign*(w*.5-.94),-.366*d,1.887+(i%3)*.059,2.693,lake?1.05:.96,glass);
  hangingStock(k,l,trade,-sign,d,i);
 });
 counter(k,l,w,d,dye,i,trade,stock);
}

// The wheelwright uses the inland face of the large mill. The partly
// dressed second wheel shows exactly how spokes fit into the elm hub.
export function mill(k,l,glass){
 for(const a of sides){
  const x=a*2.25,y=-3.78,h=3.011;
  if(l===0){
   k.beam([x,-4.65,5.214],[x,-.16,5.189],.148,.179,C.bark);
   k.beam([x-a*.641,-4.505,5.133],[x,-3.67,5.186],.126,.132,C.oak);
   k.box(x,-2.19,3.976,3.726,.149,.158,C.pine);
   k.box(x,-2.19,5.08,3.827,.166,.182,C.bark);
   for(const b of sides)k.post(x+b*1.682,-2.19,4.084,1.098,.039,C.iron,6);
  }
  pendant(k,l,x,y,h,5.138,1.828,glass);
  const u=x+a*.859,v=-2.35,z=2.943;
  if(l===0){
   if(a<0)ring(k,u,v,z,.839,.119,C.oak,24,0,tau,.134);
   else ring(k,u,v,z,.837,.118,C.pine,14,-.49,PI+.478,.139);
   pin(k,u,v-.116,z,.181,C.ash,.429,12);
   for(let j=0;j<12;j++){
    const t=tau*j/12,r=a>0&&j>=8&&j<=10?.337:.768;
    k.rod([u,v+.068,z],[u+cos(t)*r,v+.068,z+sin(t)*r],.047,C.ash,6,.036);
   }
   for(const b of sides)k.beam([u+b*.397,v+.08,z+.672],[u+b*.397,-2.191,4.073],.046,.04,C.hemp);
  }else if(l===1){
   ring(k,u,v-.022,z,.842,.035,a<0?C.iron:C.hemp,a<0?24:14,a<0?0:-.49,a<0?tau:PI+.478,.187);
   pin(k,u,v-.151,z,.135,C.bronze,.072,10);
   pin(k,u,v-.161,z,.072,C.pitch,.026,10);
   for(let j=0;j<12;j++){
    const t=tau*j/12;
    if(a>0&&j>=7)continue;
    pin(k,u+.77*cos(t),v-.026,z+.77*sin(t),.024,C.rim,.063,6);
   }
   // Pairs of dressed staves drying on the pegs at the ends of the rail.
   for(let b=0;b<3;b++){
    const xx=x-a*(.525+b*.174);
    k.beam([xx,-2.328,3.946],[xx+.076*a,-2.365,2.872+.118*b],.082,.12,C.ash);
    pin(k,xx,-2.45,3.895,.032,C.iron,.317,6);
   }
  }else{
   for(const b of sides){
    const xx=u+b*.397;
    k.box(xx,-2.19,4.023,.14,.181,.076,C.bark);
    pin(k,xx,-2.299,4.036,.026,C.rim,.055,6);
    k.post(x,-3.78,3.68+b*.095,.089,.052,C.brass,7);
   }
  }
 }
 if(l>0){
  // Ropes hang against the central post, leaving the front arches free.
  const x=0,y=-4.919,z=2.943;
  if(l===1){
   pin(k,x,y-.062,z+.38,.074,C.ash,.451,8);
   for(let j=0;j<3;j++)hoop(k,x,y+.04*j,z,.246+j*.012,.388,.029,C.hemp,'y',15);
   line(k,[[x+.11,y,z+.347],[x+.19,y,z+.22],[x+.177,y,z-.124],[x+.144,y,z-.43]],.022,C.cord,5);
  }else{
   for(const s of sides)k.box(x,y+.052,z+.253+s*.022,.404,.192,.026,C.barkCord);
   pin(k,x,y-.081,z+.38,.04,C.brass,.08,8);
  }
 }
}

