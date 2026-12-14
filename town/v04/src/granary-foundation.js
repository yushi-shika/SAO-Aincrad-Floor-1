// Heavy staddle-stone & timber foundations for the harvest granary, twin round
// silos, and windmill flour shed. Keeps the ventilated staddle undercroft and
// all existing upper heights, doorways, windows, carts, people and collisions
// intact while establishing a continuous ground-to-floor load path.
import {
 STONE_BED,STONE_SHAFT,STONE_CAP,STONE_NECK,
 TIMBER_SILL,TIMBER_DARK,TIMBER_JOIST,TIMBER_BOLSTER,
 groundSpan,chamferPad,packingCobbles,ironStrap,staddleStone,pick
} from './granary-foundation-kit.js';

const {PI,sin,cos,min,max,abs}=Math;
const TAU=PI*2,Q=PI/2,sides=[-1,1];

// ---------------------------------------------------------------------------
// 1. Harvest main granary (7.677 x 9.337 m walls, 8.060 x 9.769 m floor slab
//    whose underside sits at local z = 1.073 m, existing collision |x|<=3.986
//    |y|<=4.825). Replaces 12 perimeter pegs with a 4x5 staddle-stone grid,
//    longitudinal sill girders (大引き), transverse tie beams (繋ぎ梁),
//    cross floor joists (根太), perimeter fascia skirt and timber corbels.
// ---------------------------------------------------------------------------
export function granaryFoundation(f,w=7.677,d=9.337){
 const xs=[-3.46,-1.153,1.153,3.46];
 const ys=[-4.28,-2.14,0,2.14,4.28];
 const capTop=.745;

 // 20 sculpted staddle stones in a regular 4x5 grid (bay span 2.31 x 2.14 m).
 for(let ix=0;ix<xs.length;ix++){
  for(let iy=0;iy<ys.length;iy++){
   const x=xs[ix],y=ys[iy];
   const perimeter=ix===0||ix===xs.length-1||iy===0||iy===ys.length-1;
   staddleStone(f,x,y,capTop,{
    baseR:.385,neckR:.255,capR:.475,capTopR:.365,capH:.255,
    padR:.48,padRise:.095,
    bolsterW:.42,bolsterD:.42,bolsterH:.052,
    perimeter,salt:ix*13+iy*29
   });
  }
 }

 // 4 longitudinal main sill girders (大引き) running almost full floor length.
 // At LOD0 (no separate joists), deepen girders to meet floor underside 1.073.
 const girderLen=d+.26;
 const girderH=f.detail?.23:.332;
 for(let ix=0;ix<xs.length;ix++){
  const x=xs[ix],outer=ix===0||ix===xs.length-1;
  f.box(x,0,.755,.27,girderLen,girderH,outer?TIMBER_SILL:TIMBER_DARK);
  if(f.detail>1){
   for(const s of sides){
    // Projecting stepped tenon tails tucked just inside the floor drip edge.
    f.box(x,s*(girderLen*.5+.025),.805,.21,.08,.16,TIMBER_BOLSTER);
   }
  }
 }

 // 5 transverse tie beams (横大引き) binding all 4 pier columns together.
 const tieLen=w+.24;
 const tieH=f.detail?.19:.302;
 for(let iy=0;iy<ys.length;iy++){
  const y=ys[iy],outer=iy===0||iy===ys.length-1;
  if(!f.detail&&!outer)continue;
  f.box(0,y,.785,tieLen,.22,tieH,outer?TIMBER_SILL:TIMBER_DARK);
 }

 if(f.detail){
  // 9 cross floor joists (根太) supporting the floor overhang to its lip.
  const joistLen=w+.33;
  for(let j=-4;j<=4;j++){
   const y=j*1.07;
   f.box(0,y,.965,joistLen,.145,.125,TIMBER_JOIST);
  }

  // Recessed perimeter rim ledgers tucked under the walnut floor overhang.
  for(const s of sides){
   f.box(s*3.89,0,.975,.14,d+.23,.112,'walnut');
   f.box(0,s*4.74,.975,w+.11,.14,.112,'walnut');
  }

  // Short diagonal timber corbel knee braces (strictly above capTop so the
  // rodent-baffle gap remains unobstructed).
  for(const s of sides){
   for(let iy=0;iy<ys.length;iy++){
    const y=ys[iy];
    f.beam([s*3.46,y,.80],[s*3.90,y,1.035],.105,.115,TIMBER_SILL);
    if(iy===0||iy===ys.length-1){
     const sy=iy===0?-1:1;
     f.beam([s*3.46,y,.80],[s*3.46,y+sy*.42,1.035],.105,.115,TIMBER_SILL);
    }
   }
  }
  for(const x of [-1.153,1.153]){
   for(const sy of sides){
    f.beam([x,sy*4.28,.80],[x,sy*4.70,1.035],.105,.115,TIMBER_SILL);
   }
  }
 }

 // LOD2: forged-iron tie straps at perimeter girder-to-tie junctions.
 if(f.detail>1){
  for(let ix=0;ix<xs.length;ix++){
   for(let iy=0;iy<ys.length;iy++){
    if(ix>0&&ix<xs.length-1&&iy>0&&iy<ys.length-1)continue;
    const x=xs[ix],y=ys[iy];
    ironStrap(f,x,y,.765,.30,.26,.065);
    ironStrap(f,x,y,.925,.30,.26,.055);
   }
  }
 }
}

// ---------------------------------------------------------------------------
// 2. Harvest circular grain silos x2 (R = 2.684 m and R = 3.166 m, floor
//    underside at local z = 0.818 m, existing collision circle R + 0.233 m).
//    Upgrades 8 perimeter pegs to 8 sculpted outer staddle stones + 1 heavy
//    central hub staddle stone + octagonal ring girder + 8 radial bearers +
//    8 intermediate radial joist tails.
// ---------------------------------------------------------------------------
export function siloFoundation(f,r){
 const sc=max(.88,min(1.06,r/3.0));
 const ringR=.835*r;
 const capTop=.605;

 // Central hub staddle stone (eliminates hollow core & supports radial hub).
 staddleStone(f,0,0,capTop,{
  baseR:.40*sc,neckR:.265*sc,capR:.48*sc,capTopR:.375*sc,capH:.23,
  padR:.49*sc,padRise:.09,
  bolsterW:.46*sc,bolsterD:.46*sc,bolsterH:.048,
  perimeter:false,salt:91
 });

 // 8 perimeter staddle stones + octagonal ring sill girder + radial bearers.
 const pts=[];
 for(let i=0;i<8;i++){
  const a=i*Q/2,px=sin(a)*ringR,py=cos(a)*ringR;
  pts.push([px,py,a]);
  staddleStone(f,px,py,capTop,{
   baseR:.345*sc,neckR:.228*sc,capR:.435*sc,capTopR:.335*sc,capH:.23,
   padR:.435*sc,padRise:.09,
   bolsterW:.38*sc,bolsterD:.38*sc,bolsterH:.046,
   perimeter:true,salt:101+i*19
  });
 }

 // Octagonal ring sill girder connecting all 8 outer staddle stones.
 for(let i=0;i<8;i++){
  const [x0,y0]=pts[i],[x1,y1]=pts[(i+1)%8];
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1;
  const ex=dx/len*.11,ey=dy/len*.11;
  f.beam([x0-ex,y0-ey,.705],[x1+ex,y1+ey,.705],.20,.175,TIMBER_SILL);
 }

 // 4 diametral (8 radial) heavy bearers spanning across center out to floor lip.
 const rimReach=f.detail?r+.025:r*.925;
 for(let i=0;i<4;i++){
  const a=i*Q/2,ux=sin(a),uy=cos(a);
  f.beam([-ux*rimReach,-uy*rimReach,.742],[ux*rimReach,uy*rimReach,.742],.175,.178,i%2?TIMBER_DARK:TIMBER_SILL);
 }

 if(f.detail){
  // 8 intermediate radial joist tails resting on the ring girder to the lip.
  for(let i=0;i<8;i++){
   const a=(i+.5)*Q/2,ux=sin(a),uy=cos(a);
   f.beam([ux*.60*r,uy*.60*r,.778],[ux*(r+.02),uy*(r+.02),.778],.12,.11,TIMBER_JOIST);
  }
  // Recessed outer timber rim apron segments under the circular overhang.
  const segs=f.detail>1?16:8;
  const apronR=r-.02;
  for(let i=0;i<segs;i++){
   const a0=TAU*i/segs,a1=TAU*(i+1)/segs;
   f.beam([sin(a0)*apronR,cos(a0)*apronR,.795],[sin(a1)*apronR,cos(a1)*apronR,.795],.11,.082,'walnut');
  }
 }

 // LOD2: outer cantilever corbels & forged-iron tie straps at pier junctions.
 if(f.detail>1){
  for(let i=0;i<8;i++){
   const [px,py,a]=pts[i],ux=sin(a),uy=cos(a);
   f.beam([px,py,.64],[ux*(r-.005),uy*(r-.005),.775],.095,.095,TIMBER_SILL);
   ironStrap(f,px,py,.62,.26,.26,.055,-a);
  }
  ironStrap(f,0,0,.63,.36,.36,.06);
 }
}

// ---------------------------------------------------------------------------
// 3. Windmill flourShed (7.082 x 4.262 m lean-to on sloped ground; back wall
//    at y = 2.086 m; lower flour-sack platform z = 0.131..0.465, y = 0.89..2.16;
//    upper cask/sack shelf z = 1.507..1.635, y = 1.07..2.11; existing collision
//    f.block(0, 1.476, 6.925, 1.362); Rilla stands at (0.347, -0.26)).
//    Adds grounded stone dwarf wall under the rear boarding, 5-bent stone-footed
//    trestle under the lower deck, and 4-bay stanchions + front bearer + knee
//    braces placed cleanly in the gaps between the 7 flour sacks (j*0.904).
// ---------------------------------------------------------------------------
export function flourShedFoundation(f){
 // 1. Grounded stone foundation plinth / dwarf wall beneath the rear wall.
 let gMin=Infinity;
 for(let x=-3.6;x<=3.61;x+=.9){
  for(const y of [1.94,2.086,2.24]){
   const g=f.g(x,y);
   if(g<gMin)gMin=g;
  }
 }
 const plinthBot=gMin-.24;
 f.box(0,2.086,plinthBot,7.26,.26,.06-plinthBot,STONE_SHAFT[0]);
 // Dressed limestone coping sill + dark timber sole plate under wall boarding.
 f.box(0,2.086,.03,7.34,.31,.085,STONE_CAP[0]);
 f.box(0,2.086,.095,7.22,.20,.08,TIMBER_DARK);

 // 4 stone quoin piers on the rear plinth + downhill cobble footing at LOD2.
 const bayXs=[-3.26,-1.356,1.356,3.26];
 if(f.detail){
  for(let i=0;i<bayXs.length;i++){
   const x=bayXs[i];
   const span=groundSpan(f,x,2.11,.19);
   const qb=span.lo-.24;
   f.box(x,2.11,qb,.36,.35,.11-qb,pick(STONE_BED,x,2.11,i));
   if(f.detail>1&&x<0)packingCobbles(f,x,2.19,.24,2,211+i*7);
  }
 }

 // 2. Five-bent stone-footed trestle supporting the 6.90 m lower sack deck.
 // Front pads/legs sit at y = 1.07 (directly under the upper stanchions at
 // y = 1.08 and tucked cleanly behind the lower oak deck front edge y = 0.89).
 const trestleXs=[-3.26,-1.356,0,1.356,3.26];
 for(let i=0;i<trestleXs.length;i++){
  const x=trestleXs[i];
  // Transverse oak cross-bearer directly beneath the lower deck (z = 0.131).
  f.box(x,1.52,.04,.16,1.10,.108,TIMBER_DARK);
  for(const y of [1.07,1.98]){
   const span=groundSpan(f,x,y,.18);
   const zBot=span.lo-.24;
   // Cap stone pad cleanly below the cross-bearer; taller downhill bays get a
   // visible oak trestle leg rising from the padstone to the cross-bearer.
   const zPad=min(.055,span.hi+.11);
   const bedMat=pick(STONE_BED,x,y,31+i*5);
   if(f.detail>1){
    chamferPad(f,x,y,zBot,zPad,.34,.34,.29,.29,.045,bedMat,STONE_NECK);
    if(y<1.2)f.box(x,y,zPad-.015,.27,.27,.04,STONE_CAP[1]);
   }else{
    f.box(x,y,zBot,.32,.32,zPad-zBot,bedMat);
   }
   const legBot=zPad-.02;
   if(legBot<.12){
    f.box(x,y,legBot,.17,.17,.145-legBot,TIMBER_SILL);
    if(f.detail>1&&y<1.2&&zPad<-.02){
     ironStrap(f,x,y,zPad+.025,.20,.20,.045);
    }
   }
  }
 }
 // Continuous front sill girder tying all 5 front trestle legs together.
 f.box(0,1.07,.035,6.78,.13,.112,TIMBER_SILL);

 // 3. Framed upper-shelf support (4 bays cleanly between the 7 flour sacks).
 // Longitudinal front bearer directly under upper shelf (z = 1.507).
 f.box(0,1.09,1.395,6.96,.115,.124,TIMBER_DARK);
 for(let i=0;i<bayXs.length;i++){
  const x=bayXs[i];
  // Front vertical stanchion from lower deck top (0.465) to upper shelf (1.507).
  f.box(x,1.08,.445,.115,.115,1.075,TIMBER_SILL);
  // Matching rear wall post at all LODs (aligned with stanchion, clear of studs).
  f.box(x,1.98,.445,.135,.145,3.12,TIMBER_DARK);
  // Transverse shelf cleat bridging front stanchion and rear post.
  f.box(x,1.53,1.385,.12,.96,.135,TIMBER_SILL);
  if(f.detail){
   // Diagonal wall knee brace (方杖) from rear post up to front shelf edge.
   f.beam([x,1.95,.90],[x,1.14,1.44],.095,.11,TIMBER_DARK);
  }
  if(f.detail>1){
   // Short side-way knee braces into the longitudinal front shelf bearer.
   const dirs=i===0?[1]:i===bayXs.length-1?[-1]:sides;
   for(const d of dirs){
    f.beam([x,1.08,1.20],[x+d*.31,1.08,1.44],.075,.085,TIMBER_SILL);
   }
   // Forged-iron base shoe and top bracket straps.
   ironStrap(f,x,1.08,.465,.145,.145,.065);
   ironStrap(f,x,1.08,1.415,.145,.145,.075);
  }
 }
}

// ---------------------------------------------------------------------------
// 4. Optional worksoil.js integration exports (parent Astra may wire these
//    into S/worksoil.js in 3 lines to darken earth and suppress bright grass
//    strictly beneath the granary, twin silos and flourShed footprints).
// ---------------------------------------------------------------------------
function toSiteLocal(ox,oy,rot,pts){
 const c=cos(rot),s=sin(rot),out=[];
 for(let i=0;i<pts.length;i+=2){
  const u=pts[i],v=pts[i+1];
  out.push(+(ox+c*u+s*v).toFixed(3),+(oy-s*u+c*v).toFixed(3));
 }
 return out;
}

export const granaryFoundationSoilSites=[
 {id:'field_harvest',x:-48,y:1299,yaw:-.28972},
 {id:'field_windmill',x:-9,y:1433,yaw:.76192}
];

export const granaryFoundationSoilRoutes={
 harvest:[
  // Shaded bare-earth strips strictly inside the granary 7.7 x 9.3 m footprint.
  [1.75,.86,.58,...toSiteLocal(12.91,3.024,1.085,[-1.85,-3.6,-1.85,-2.4,-1.85,2.4,-1.85,3.6])],
  [1.75,.86,.58,...toSiteLocal(12.91,3.024,1.085,[1.85,-3.6,1.85,-2.4,1.85,2.4,1.85,3.6])],
  [1.65,.90,.66,...toSiteLocal(12.91,3.024,1.085,[0,-3.5,0,-2.2,0,2.2,0,3.5])],
  // Shaded earth pads strictly beneath the two circular silos.
  [2.15,.85,.56,...toSiteLocal(-10.181,7.884,-.803,[-.45,0,-.15,0,.15,0,.45,0])],
  [2.55,.85,.56,...toSiteLocal(-12.546,-.034,-1.198,[-.55,0,-.18,0,.18,0,.55,0])]
 ],
 windmill:[
  // Shaded packed earth strictly beneath the flourShed lower rack & rear plinth.
  [.72,.82,.48,...toSiteLocal(13.621,-7.91,1.326,[-3.1,1.52,-2.2,1.52,2.2,1.52,3.1,1.52])]
 ]
};
