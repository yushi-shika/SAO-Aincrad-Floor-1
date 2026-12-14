// Grounded wheel-track mud, wood-integrated wheel weathering, and apron spills
// for the seven wains. Uses only existing village materials (no new samplers)
// and builds 3D feathered micro-relief seated flush on the surveyed apron.
import {sides,tau,dimmed,shaded,hemp} from './wain-fittings.js';

const {sin,cos,PI,hypot,min,max,abs,sqrt,floor,round}=Math;

const BASE_HEX={
 wood:0x997052,oak:0x855639,walnut:0x603d2b,cedar:0xa16846,timber:0x865335,
 iron:0x474749,linen:0xdccba8,lime:0xdbcca7,loam:0x5d4633,stone:0xb29e88
};

function parseRGB(mat){
 const hex=Array.isArray(mat)?mat[1]:typeof mat==='string'&&mat[0]==='#'?mat:null;
 if(hex){
  const v=parseInt(hex.length===4?hex.slice(1).split('').map(c=>c+c).join(''):hex.slice(1),16);
  return [(v>>16)&255,(v>>8)&255,v&255];
 }
 const v=BASE_HEX[mat]??0x997052;
 return [(v>>16)&255,(v>>8)&255,v&255];
}

// Blend two sRGB triples in linear light (villages-material squares paper.rgb).
function mixRGB(a,b,t){
 const w=min(1,max(0,t)),u=1-w;
 return [
  round(sqrt(u*a[0]*a[0]+w*b[0]*b[0])),
  round(sqrt(u*a[1]*a[1]+w*b[1]*b[1])),
  round(sqrt(u*a[2]*a[2]+w*b[2]*b[2]))
 ];
}

function lerpRGB(a,b,t){
 const w=min(1,max(0,t)),u=1-w;
 return [
  round(u*a[0]+w*b[0]),
  round(u*a[1]+w*b[1]),
  round(u*a[2]+w*b[2])
 ];
}

function tintRGB(rgb,scale){
 return [
  min(255,max(0,round(rgb[0]*scale))),
  min(255,max(0,round(rgb[1]*scale))),
  min(255,max(0,round(rgb[2]*scale)))
 ];
}

function rgbHex(rgb){
 return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
}

function smoothstep(e0,e1,x){
 const t=min(1,max(0,(x-e0)/(e1-e0||1)));
 return t*t*(3-2*t);
}

// Deterministic hash in [-1, 1] for organic contour and mottling variation.
function noise1(x){
 const v=sin(x*12.9898+4.1414)*43758.5453;
 return (v-floor(v))*2-1;
}

function lobeWave(a,seed,amp=1){
 return 1+amp*(
  .12*sin(2*a+seed*1.73)+
  .065*cos(3*a-seed*2.41)+
  .022*sin(5*a+seed*3.17)
 );
}

// --- Wheel weathering profiles (road mud + cargo-specific stains in wood) ---
// Each profile blends directly into the ash/oak felloe wood grain (0 mm float).
const ROAD_MUD={
 0:parseRGB('#5a4836'), // boards: Horunka damp forest track
 1:parseRGB('#483829'), // timber: Horunka heavy forest loam
 2:parseRGB('#4b483f'), // fish: Medai wet lake silt
 3:parseRGB('#3f372f'), // cordage: Medai harbour grit + pitch
 4:parseRGB('#6b6052'), // flour: Tolbana damp cobble-flour slurry
 5:parseRGB('#544c43'), // clock: Tolbana restrained damp cobble silt
 6:parseRGB('#4e4740')  // dyer: Tolbana wet cobble silt
};

const FLOUR_DUST=parseRGB('#cfc5ae');
const SAW_DUST=parseRGB('#be9f70');
// Muted wood-soaked dye pigments (liquid dye absorbed into oiled ash grain).
const DYE_SOAKS=[
 parseRGB('#2c4770'), // woad soaked into ash
 parseRGB('#7d392b'), // madder soaked into ash
 parseRGB('#ab8138')  // weld soaked into ash
];

// Compute organic road-mud & cargo-weathering tint on a wheel felloe cell.
// a = angle around wheel (0 = 6 o'clock ground contact), uRad in [0,1] (0 = inner rim, 1 = iron tire seam).
function felloeCellColor(baseRgb,variant,s,t,a,uRad,outerSide){
 const seed=variant*7.3+s*2.9+t*5.1+(outerSide?0:11.7);
 // Distance from 6 o'clock ground contact: cos(a)=1 at bottom, -1 at top.
 const bot=smoothstep(-.25,.92,cos(a));
 const low=smoothstep(.15,.98,cos(a));
 const ripple=.5+.5*(.55*sin(3*a+seed)+.3*cos(5*a-seed*1.4)+.15*sin(8*a+seed*2.1));
 // Road mud creeps inward from the iron tire seam (uRad -> 1), thickest near 6 o'clock.
 const mudReach=smoothstep(.12,1.0,uRad+.22*bot+.16*(ripple-.5));
 const mudStrength=(variant===1?.64:variant===5?.24:variant===0||variant===2||variant===3?.44:.38)
  *mudReach*(.36+.64*bot)*(outerSide?1:.85);
 let col=mixRGB(baseRgb,ROAD_MUD[variant]??ROAD_MUD[5],mudStrength);

 if(variant===0){
  // Sawyers' wagon: faint settled pine sawdust in the lower felloe grain.
  const dust=low*(1-.55*uRad)*(.35+.65*ripple)*(outerSide?.28:.14);
  col=mixRGB(col,SAW_DUST,dust);
 }else if(variant===3){
  // Cordage wagon: subtle tarry smudge along one lower rear sector near the tar pail.
  const tarAng=abs(Math.atan2(sin(a-.35*s),cos(a-.35*s)));
  const tar=smoothstep(.52,.08,tarAng)*smoothstep(.15,.85,uRad)*(t<0?.36:.14);
  col=mixRGB(col,parseRGB('#2d2520'),tar);
 }else if(variant===4){
  // Flour wagon: soft milled-flour dusting across the lower felloes, darkest wet slurry at the tire seam.
  const flourArc=smoothstep(1.28,.18,abs(Math.atan2(sin(a-.08*s),cos(a-.08*s))));
  const lobe=.58+.42*(.6*sin(4*a+seed)+.4*cos(7*a-seed*.8));
  const rimDry=1-.52*smoothstep(.58,1.0,uRad);
  const flourW=flourArc*lobe*rimDry*(outerSide?.56:.28);
  col=mixRGB(col,FLOUR_DUST,flourW);
  // Damp flour-cobble paste right along the iron tire edge at 6 o'clock.
  const pasteW=low*smoothstep(.64,1.0,uRad)*(.32+.25*ripple);
  col=mixRGB(col,parseRGB('#8c7f6c'),pasteW);
 }else if(variant===6){
  // Dyer's wagon: three wood-soaked vat splashes (woad, madder, weld) embedded in the ash grain.
  const centers=[-.92+.24*s,-.08+.22*s,.76+.24*s];
  for(let j=0;j<3;j++){
   const da=abs(Math.atan2(sin(a-centers[j]),cos(a-centers[j])));
   const span=.24+.06*sin(j*2.3+seed);
   const angW=smoothstep(span,.04,da);
   if(angW<=.001)continue;
   const radCenter=.38+.18*(j%2);
   const radW=smoothstep(.56,.08,abs(uRad-radCenter));
   const splash=angW*radW*(.72+.28*ripple)*(outerSide?.72:.28);
   const dye=DYE_SOAKS[(j+(s>0?1:0)+(t>0?1:0))%3];
   // Dye stains wood subtractively (attenuating opposing channels rather than adding emission).
   col=lerpRGB(col,dye,splash);
  }
 }
 // Subtle per-cell organic variation so adjacent cells feel hand-weathered.
 return tintRGB(col,.965+.07*(.5+.5*noise1(a*11.3+uRad*17.1+seed)));
}

// Build a continuous-grain wood felloe face (outer or inner) with organic multi-ring
// dirt/flour/dye feathering directly on the wheel wood surface (0.0 mm float).
export function buildFelloeFace(k,P,s,t,R,d,n,variant,finish,outerSide){
 const felloeMats=outerSide
  ?[finish.wood,finish.rail,finish.wood,'oak','wood','cedar'].map(parseRGB)
  :Array(6).fill(parseRGB(finish.rail));
 const baseRadii=outerSide
  ?[R-.106,R-.077,R-.047,R-.019]
  :[R-.106,R-.055,R-.019];
 const ringCount=baseRadii.length,bands=ringCount-1;
 const seed=variant*5.7+s*3.1+t*2.3+(outerSide?0:9.1);
 const pts=[],uvs=[],tones=[],tris=[];
 const idx=(r,i)=>r*n+i;
 // Vertices: ringCount rings * n angular stations.
 for(let r=0;r<ringCount;r++){
  const rBase=baseRadii[r];
  const interior=r>0&&r<ringCount-1;
  for(let i=0;i<n;i++){
   const a=tau*i/n;
   // Organic contour wave on interior boundaries; keep inner & outer circles exact!
   const rOff=interior?.0045*(.65*sin(3*a+seed+r*1.9)+.35*cos(6*a-seed*1.3)):0;
   const pt=P(a,rBase+rOff,d);
   pts.push(pt);
   // Continuous planar wood-grain UV (length 2 -> skips alignJoinery checkerboard!).
   uvs.push([pt[1],pt[2]]);
   tones.push(0,0,0);
  }
 }
 // Faces: bijective provoking vertex v11 = (r+1, j) gives every cell its exact blended wood tint.
 const flip=(s<0)===outerSide;
 for(let r=0;r<bands;r++){
  const uRad=(r+.5)/bands;
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   const aMid=tau*(i+.5)/n;
   const seg=min(5,floor(i*6/n));
   const col=felloeCellColor(felloeMats[seg],variant,s,t,aMid,uRad,outerSide);
   const v00=idx(r,i),v01=idx(r,j),v10=idx(r+1,i),v11=idx(r+1,j);
   tones[v11*3]=col[0];tones[v11*3+1]=col[1];tones[v11*3+2]=col[2];
   if(r===0){tones[v00*3]=col[0];tones[v00*3+1]=col[1];tones[v00*3+2]=col[2]}
   if(flip)tris.push(v10,v00,v11, v00,v01,v11);
   else tris.push(v00,v10,v11, v01,v00,v11);
  }
 }
 k.indexed(pts,'wood',uvs,tris,tones);
}

// Lower-spoke weathering: split downward-pointing spokes seamlessly in one continuous-UV
// indexed sweep so road mud / flour / dye softens the spoke heel entering the lower felloe.
export function buildSpoke(k,lo,hi,baseMat,variant,s,t,alpha,isNewAsh){
 const base=parseRGB(baseMat);
 const bot=smoothstep(.25,.92,cos(alpha));
 if(bot<.05){
  // Upper/horizontal spokes stay clean; emit standard 4-sided sweep.
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   k.face([lo[i],lo[j],hi[j],hi[i]],baseMat);
  }
  return;
 }
 const target=variant===4?mixRGB(FLOUR_DUST,ROAD_MUD[4],.42)
  :variant===6?mixRGB(DYE_SOAKS[(floor((alpha+PI)*2)+ (s>0?1:0))%3],ROAD_MUD[6],.55)
  :ROAD_MUD[variant]??ROAD_MUD[5];
 const wTip=bot*(isNewAsh?.16:variant===1?.48:variant===4?.42:variant===5?.18:.34);
 const tipCol=mixRGB(base,target,wTip);
 const midCol=mixRGB(base,target,wTip*.35);
 // 3 stations along the spoke: 0 (nave), 0.72 (upper heel), 1.0 (felloe socket).
 const lerp3=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
 const mid=lo.map((p,i)=>lerp3(p,hi[i],.72));
 const rings=[lo,mid,hi];
 const ringCols=[base,midCol,tipCol];
 const pts=[],uvs=[],tones=[],tris=[];
 const ax=[hi[0][0]-lo[0][0],hi[0][1]-lo[0][1],hi[0][2]-lo[0][2]];
 const len=hypot(...ax)||1;
 const dir=[ax[0]/len,ax[1]/len,ax[2]/len];
 // Emit each of the 4 spoke faces as 2 continuous-UV longitudinal segments.
 for(let f=0;f<4;f++){
  const g=(f+1)%4;
  const baseV=pts.length;
  for(let r=0;r<3;r++){
   const pA=rings[r][f],pB=rings[r][g],c=ringCols[r];
   const uA=pA[0]*dir[0]+pA[1]*dir[1]+pA[2]*dir[2];
   const uB=pB[0]*dir[0]+pB[1]*dir[1]+pB[2]*dir[2];
   const wSpan=hypot(pB[0]-pA[0],pB[1]-pA[1],pB[2]-pA[2]);
   pts.push(pA,pB);
   uvs.push([uA,0],[uB,wSpan]);
   tones.push(c[0],c[1],c[2],c[0],c[1],c[2]);
  }
  for(let r=0;r<2;r++){
   const a=baseV+r*2,b=a+1,c=a+2,d=a+3;
   // Provoking vertex is d (ring r+1 -> midCol then tipCol).
   tris.push(a,b,d, c,a,d);
  }
 }
 k.indexed(pts,'wood',uvs,tris,tones);
}

// Subtle mud/dust dulling on the lower arc of the hammered iron tire bevels.
export function tireEdgeMat(variant,a,n){
 const ang=tau*(a+.5)/n;
 const bot=smoothstep(.35,.96,cos(ang));
 if(bot<.05)return ['iron','#8e8c7d'];
 const base=parseRGB('#8e8c7d');
 const mud=variant===4?parseRGB('#968b78'):variant===1?parseRGB('#55483a'):parseRGB('#635a4e');
 return ['iron',rgbHex(mixRGB(base,mud,bot*(variant===5?.28:.52)))];
}

// --- Grounded 3D micro-relief apron deposits (zero floating cut-paper plates) ---
// Seated flush at floor + 0.0008 m (0.8 mm), domed up to height (<= 14 mm),
// smooth multi-segment organic contour, multi-ring tonal feathering + contact AO.
function apronMound(k,x,y,floor,rx,ry,height,rot,mat,ringHexes,aoRings,opts={}){
 const seg=opts.seg??18;
 const seed=opts.seed??0;
 const amp=opts.amp??1;
 const smooth3D=!!opts.smooth3D;
 const baseLift=opts.baseLift??.0008;
 const radii=opts.radii??[.34,.68,1.0];
 const R=radii.length;
 const cR=cos(rot),sR=sin(rot);
 const colors=ringHexes.map(parseRGB);

 const pts=[],uvs=[],tones=[],aoVals=[],tris=[];
 // Index 0: apex center
 const zApex=floor+baseLift+height;
 pts.push([x,y,zApex]);
 uvs.push(smooth3D?[0,0,1]:[x,y]);
 tones.push(colors[0][0],colors[0][1],colors[0][2]);
 aoVals.push(aoRings[0]);

 // Concentric organic rings r = 1..R
 for(let r=0;r<R;r++){
  const u=radii[r];
  const hNorm=Math.pow(max(0,1-u*u),1.45);
  const z=floor+baseLift+height*hNorm;
  const colBase=colors[min(r+1,colors.length-1)];
  const ao=aoRings[min(r+1,aoRings.length-1)];
  // Radial slope dz/dr for smooth 3D dome normals (when smooth3D=true)
  const slope=smooth3D?2.9*height*u*Math.pow(max(0,1-u*u),.45):0;
  for(let i=0;i<seg;i++){
   const a=tau*i/seg;
   const wave=lobeWave(a,seed+r*.35,amp*(.55+.45*u));
   const lx=rx*u*wave*cos(a),ly=ry*u*wave*sin(a);
   const px=x+cR*lx-sR*ly,py=y+sR*lx+cR*ly;
   pts.push([px,py,z]);
   if(smooth3D){
    const drx=rx*wave||.01,dry=ry*wave||.01;
    const gx=slope*cos(a)/drx,gy=slope*sin(a)/dry;
    const nx=cR*gx-sR*gy,ny=sR*gx+cR*gy,inv=1/hypot(nx,ny,1);
    uvs.push([nx*inv,ny*inv,inv]);
   }else{
    uvs.push([px,py]);
   }
   const mottle=.955+.09*(.5+.5*noise1(i*3.7+r*11.3+seed));
   const mc=tintRGB(colBase,mottle);
   tones.push(mc[0],mc[1],mc[2]);
   aoVals.push(ao);
  }
 }

 const ringIdx=(r,i)=>1+r*seg+i;
 // Center cap fan: provoking vertex = 0 (apex color), +Z winding.
 for(let i=0;i<seg;i++){
  const j=(i+1)%seg;
  tris.push(ringIdx(0,i),ringIdx(0,j),0);
 }
 // Outer concentric bands: provoking vertex = p11 (outer ring color), +Z winding.
 for(let r=0;r<R-1;r++){
  for(let i=0;i<seg;i++){
   const j=(i+1)%seg;
   const p00=ringIdx(r,i),p01=ringIdx(r,j),p10=ringIdx(r+1,i),p11=ringIdx(r+1,j);
   tris.push(p00,p10,p11, p01,p00,p11);
  }
 }

 const from=k.mark();
 k.indexed(pts,mat,uvs,tris,tones);
 dimmed(k,from,aoVals);
}

// Small grounded 3D clod / pebble / droplet for close-range (b===2) detail.
function clod(k,x,y,floor,rx,ry,h,rot,mat,coreHex,rimHex,seed,smooth3D=false){
 apronMound(k,x,y,floor,rx,ry,h,rot,mat,[coreHex,coreHex,rimHex],[.76,.66,.46],{
  seg:10,seed,amp:.9,radii:[.52,1.0],smooth3D
 });
}

// Tiny fallen wood chip / bark flake / packing straw resting flush on the apron.
function chip(k,x,y,floor,l,w,h,rot,mat){
 shaded(k,.62,()=>k.box(x,y,floor+.0008,l,w,h,mat,rot));
}

// Grounded wheel-contact mud & damp rut ridges tying the wet cobbles to the lower tire & felloes.
export function wheelRutMud(k,b,job,floor){
 const rear=-1.086,fore=1.086,wx=1.263;
 // Palette tuned per town/load so the edge melts into the wet cobbles beneath each wain.
 const pal={
  boards: {mat:'loam',core:'#67533d',mid:'#544434',rim:'#43382c',h:.0095},
  timber: {mat:'loam',core:'#55412f',mid:'#473728',rim:'#3b2f24',h:.0115},
  fish:   {mat:'stone',core:'#4b4d46',mid:'#424540',rim:'#393c38',h:.0065},
  cordage:{mat:'loam',core:'#483f36',mid:'#3f3730',rim:'#36302a',h:.0075},
  flour:  {mat:'loam',core:'#8b7f6c',mid:'#6c6254',rim:'#524b42',h:.0090},
  clock:  {mat:'loam',core:'#595047',mid:'#4d463e',rim:'#433d37',h:.0055},
  dyer:   {mat:'stone',core:'#524c45',mid:'#48433e',rim:'#3f3b37',h:.0065}
 }[job];
 if(!pal)return;

 if(b===1){
  // Low flattened rut smears flanking the rear wheel contact patches (clear of tall scotch heels).
  for(const s of sides){
   const seed=(s>0?11:23)+job.length*3.1;
   apronMound(k,s*(wx+.035),rear-.06,floor,.075,.19,pal.h,s*.08,pal.mat,
    [pal.core,pal.mid,pal.rim],[.72,.62,.46],{seg:16,seed,amp:.85,radii:[.46,1.0]});
   // Subtle damp tread trace behind the front wheels too (heavier on timber/flour/boards).
   if(job==='timber'||job==='boards'||job==='flour'||job==='dyer'){
    apronMound(k,s*(wx+.02),fore-.04,floor,.062,.14,pal.h*.72,-s*.06,pal.mat,
     [pal.mid,pal.mid,pal.rim],[.70,.58,.46],{seg:14,seed:seed+5.2,amp:.8,radii:[.48,1.0]});
   }
  }
 }else if(b===2){
  // Close-range clods squeezed beside the tire contact and tucked near the scotches (0..18 m).
  for(const s of sides){
   const baseSeed=(s>0?31:47)+job.length*4.3;
   clod(k,s*(wx+.075),rear-.14,floor,.038,.055,pal.h*1.15,.3*s,pal.mat,pal.core,pal.rim,baseSeed);
   clod(k,s*(wx-.068),rear+.12,floor,.032,.044,pal.h*.95,-.5*s,pal.mat,pal.mid,pal.rim,baseSeed+2.7);
   if(job==='timber'||job==='flour'){
    clod(k,s*(wx+.065),fore+.11,floor,.034,.048,pal.h*.85,.4*s,pal.mat,pal.core,pal.rim,baseSeed+6.1);
   }
  }
 }
}

// Cargo-specific grounded spills & traces beneath each wain's tailboard / axle pail.
export function cargoSpills(k,b,job,floor){
 const rear=-1.086;

 if(job==='boards'){
  // Sawyers' wagon: grounded 3D sawdust drift under the overhanging boards + fallen splinters.
  if(b===1){
   apronMound(k,.18,-1.88,floor,.21,.12,.013,.14,'loam',
    ['#b99b68','#9c8054','#786242','#594a36'],[.80,.72,.60,.46],{seg:24,seed:1.4,amp:.95});
   apronMound(k,-.08,-1.82,floor,.10,.075,.008,-.25,'loam',
    ['#a98c5c','#886f49','#5d4d38'],[.76,.62,.46],{seg:14,seed:4.2,amp:.85,radii:[.46,1.0]});
  }else if(b===2){
   clod(k,.36,-1.94,floor,.055,.04,.006,.4,'loam','#b39564','#63513a',7.1);
   clod(k,.06,-1.98,floor,.045,.032,.005,-.3,'loam','#a4885a','#5c4c37',9.3);
   chip(k,.26,-1.84,floor,.075,.018,.006,.62,['wood','#cca36b']);
   chip(k,.08,-1.93,floor,.058,.015,.005,-.48,['wood','#b98c56']);
   chip(k,-.14,-1.86,floor,.052,.014,.005,1.05,['wood','#d6b07a']);
  }
 }else if(job==='timber'){
  // Loggers' wagon: scattered dark bark flakes & damp forest loam under the overhanging log butts.
  if(b===1){
   apronMound(k,-.06,-1.84,floor,.16,.10,.009,.12,'loam',
    ['#594330','#4b3a2b','#3d3126'],[.74,.60,.46],{seg:16,seed:2.8,amp:.9,radii:[.48,1.0]});
  }else if(b===2){
   clod(k,.18,-1.87,floor,.048,.036,.008,-.2,'loam','#57422f','#3e3226',5.5);
   chip(k,-.12,-1.82,floor,.085,.032,.008,.35,['wood','#5a3f30']);
   chip(k,.06,-1.89,floor,.068,.026,.007,-.72,['wood','#4c3829']);
   chip(k,-.24,-1.86,floor,.055,.022,.006,1.18,['wood','#664835']);
  }
 }else if(job==='fish'){
  // Medai lake-catch wagon: subtle dark wet brine-silt dampness under the iced tailboard & hanging water pail
  // (using wet mineral 'stone' k=2 instead of shiny flat mirror 'jewel'), plus tiny salt/ice crumbs & fern wisps.
  if(b===1){
   apronMound(k,-.34,-1.82,floor,.18,.10,.0042,.18,'stone',
    ['#484f4c','#434946','#3c413e','#363a38'],[.70,.64,.56,.46],{seg:24,seed:2.1,amp:.85});
   apronMound(k,.34,rear-.03,floor,.12,.11,.0036,-.12,'stone',
    ['#454c4a','#3f4543','#383d3b'],[.68,.58,.46],{seg:16,seed:5.4,amp:.75,radii:[.5,1.0]});
  }else if(b===2){
   // Tiny melted crushed-ice / coarse-salt crumbs directly below the iced fish tray at x=-0.46.
   clod(k,-.40,-1.80,floor,.026,.022,.0055,.3,'lime','#a6aea8','#5a605c',8.2);
   clod(k,-.28,-1.84,floor,.020,.018,.0045,-.5,'lime','#9da59f','#555b57',10.4);
   clod(k,-.46,-1.86,floor,.018,.015,.004,.8,'lime','#98a09a','#525854',12.1);
   // A couple of damp lake-fern stalks dropped from the crates.
   chip(k,-.22,-1.79,floor,.072,.011,.003,.42,['linen','#4f6438']);
   chip(k,-.37,-1.88,floor,.058,.010,.003,-.65,['linen','#485c34']);
  }
 }else if(job==='cordage'){
  // Medai ship's stores: compact 3D glossy viscous Stockholm-tar drip directly under the hanging tar pail,
  // plus tiny satellite tar droplets and short frayed hemp clippings.
  if(b===1){
   // Outer dark tar-stained stone halo seated flush, then smooth 3D viscous tar dome crest.
   apronMound(k,-.30,rear+.02,floor,.11,.12,.0038,.22,'stone',
    ['#302925','#362f2a','#3c3530'],[.66,.56,.46],{seg:18,seed:3.1,amp:.75,radii:[.52,1.0]});
   apronMound(k,-.30,rear+.02,floor,.068,.074,.0072,.22,'walnut',
    ['#1d1714','#241d19','#2c241f'],[.72,.64,.52],{seg:16,seed:3.1,amp:.65,radii:[.48,1.0],baseLift:.0022,smooth3D:true});
  }else if(b===2){
   clod(k,-.21,rear+.09,floor,.022,.020,.0055,.4,'walnut','#1f1916','#2f2823',6.3,true);
   clod(k,-.38,rear-.06,floor,.018,.016,.0048,-.2,'walnut','#211a17','#312a25',9.7,true);
   clod(k,-.26,rear-.09,floor,.015,.014,.0042,.8,'walnut','#201a17','#302924',13.1,true);
   // Short clipped hemp cordage ends fallen near the tailboard.
   chip(k,.14,-1.82,floor,.082,.009,.006,.52,hemp);
   chip(k,.22,-1.87,floor,.064,.008,.005,-.38,['linen','#a88c5c']);
  }
 }else if(job==='flour'){
  // Tolbana miller's wagon (Problem 8 key fix):
  // Replace stark white floating paper cutouts with a compact, softly domed 3D flour drift
  // directly under the flour-dusted tailboard: wet cobble-mud skirt -> damp meal -> dry crest.
  if(b===1){
   // Outer damp flour-cobble paste skirt (loam k=60) tapering smoothly to 0.8 mm on the stone.
   apronMound(k,.06,-1.84,floor,.22,.115,.0065,.09,'loam',
    ['#8d826f','#776d5d','#61584c','#4d473f'],[.76,.68,.58,.46],{seg:24,seed:4.1,amp:.9});
   // Inner raised dry milled-flour crest (lime k=0, matte powdery scan, realistic warm luminance).
   // Skirt starts inside the outer damp loam mound so it emerges with zero floating seam.
   apronMound(k,.07,-1.83,floor,.125,.066,.0108,.09,'lime',
    ['#c9bfaa','#b8ae99','#9c927f'],[.82,.74,.64],{seg:20,seed:4.1,amp:.75,radii:[.46,1.0],baseLift:.0034});
   // Smaller secondary spilled-meal drift toward the near rear quarter.
   apronMound(k,-.34,-1.86,floor,.11,.068,.0075,-.22,'loam',
    ['#9c917d','#7c7261','#585046'],[.74,.62,.46],{seg:16,seed:6.3,amp:.85,radii:[.48,1.0]});
  }else if(b===2){
   clod(k,-.33,-1.85,floor,.056,.036,.0078,-.22,'lime','#bfb5a0','#6c6254',6.3);
   clod(k,-.14,-1.91,floor,.048,.032,.0058,.35,'loam','#9f9480','#5b5348',11.2);
   clod(k,.29,-1.88,floor,.044,.028,.0052,-.4,'loam','#968b77','#575046',14.8);
   clod(k,.14,-1.96,floor,.036,.024,.0045,.15,'loam','#8a806d','#534c43',17.5);
  }
 }else if(job==='clock'){
  // Tolbana clockmaker's wagon: neat & clean; only a few wisps of crate packing straw under the tailboard.
  if(b===2){
   for(let i=0;i<5;i++){
    const sx=-.38+.18*i+.04*noise1(i*4.1),sy=-1.82+.05*noise1(i*7.3),rot=1.9*noise1(i*9.7);
    chip(k,sx,sy,floor,.075+.02*abs(noise1(i*2.3)),.006,.004,rot,['linen','#c4a761']);
   }
  }
 }else if(job==='dyer'){
  // Tolbana dyer's wagon (Problem 8 key fix):
  // Replace bright saturated floating cloth polygons with compact, rain-diluted wet dye-silt traces
  // right beneath the dripping indigo cloth hem (x=0.50, y=-1.80), using wet mineral 'stone' (k=2)
  // with dark cobble-matched outer rims so they merge naturally into the wet plaza stone.
  if(b===1){
   // Primary damp woad-tinted drip trace directly under the hanging indigo cloth.
   apronMound(k,.48,-1.83,floor,.145,.088,.0046,.14,'stone',
    ['#39475b','#3f4a57','#44494f','#444543'],[.72,.64,.55,.46],{seg:24,seed:7.2,amp:.85});
   // Subtle muted madder-silt drip near the right corner.
   apronMound(k,.61,-1.90,floor,.068,.048,.0038,-.28,'stone',
    ['#593d37','#52403b','#46423f'],[.70,.58,.46],{seg:14,seed:8.4,amp:.75,radii:[.48,1.0]});
   // Subtle muted weld-ochre trace on the left tail side.
   apronMound(k,-.26,-1.84,floor,.066,.046,.0036,.31,'stone',
    ['#68593c','#59503d','#48453e'],[.70,.58,.46],{seg:14,seed:9.6,amp:.75,radii:[.48,1.0]});
  }else if(b===2){
   // Fine close-range damp drip beads & two snipped dyed-yarn threads under the tailboard.
   clod(k,.38,-1.89,floor,.028,.022,.0034,.2,'stone','#3d4a5c','#454645',15.1);
   clod(k,.55,-1.81,floor,.025,.020,.0032,-.4,'stone','#5c4039','#474340',16.8);
   clod(k,-.19,-1.88,floor,.024,.019,.0030,.6,'stone','#6b5c3e','#48453f',18.2);
   chip(k,.44,-1.86,floor,.056,.006,.003,.48,['linen','#354d70']);
   chip(k,.58,-1.84,floor,.044,.006,.003,-.62,['linen','#7d3a2e']);
  }
 }
}
