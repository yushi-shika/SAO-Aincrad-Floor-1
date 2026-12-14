// Handcrafted shallow octagonal market trays for counter fruit and honey jars.
// Replaces the plain cream cloth-shaded rim and flat diagonal strips on the 80
// counter dishes of market-loft-goods.js while preserving the octagonal vessel
// footprint, old wooden tray floor (z ~ 1.090 m), fruit heaps and jar spacing.
//
// l === 1 (0..54 m, fades 34..54 m):
//   Grounded dark-walnut foot (clearing the 7-sided clay foot in villages.bin),
//   vertical-grain cedar stave walls with subtle per-stave tone variation, and
//   a warm seasoned oak/wood rim cap. Zero 'rope' (kind 22 -> linen 9) faces.
// l === 2 (close-up only, < 25 m, fades 15.75..25 m):
//   Upper and lower watertight 3-bevel cinched bentwood hoops (sunlit top
//   shoulder, exact-rectangle horizontal-grain band, 45-deg dark shadow
//   undercut), overlapping scarf-lap joints locked by dark bark cinch ties,
//   8 chamfered vertical stave-join ribs tucked under both hoops, and 16 fine
//   diagonally wrapped dark-bark rim whip-lashings (including a tight 3-stitch
//   cluster locking the rim scarf joint).
//
// Zero extra texture units, zero k.rng() consumption, zero extra 32-bit rows.

const {sin,cos,PI}=Math;
const tau=PI*2;
const OCT=8;
const COS8=cos(PI/OCT);
const SIN8=sin(PI/OCT);

// Seasoned wood, cedar stave, bent-hoop and dark bark/osier lashing palettes.
// Every material uses kind 1 (wood/oak), 14 (walnut) or 24 (cedar) so faces
// receive true timber/bark grain and roundEdge bevels — never flat cream linen.
const FOOT=['walnut','#4b3323'];
const STAVES=[
 ['cedar','#976841'],
 ['cedar','#8b5e39'],
 ['cedar','#a17148'],
 ['cedar','#825634'],
 ['cedar','#9c6c43']
];
const RIM_CHEEK=[
 ['oak','#94663e'],
 ['oak','#8b5e38'],
 ['oak','#9b6c43']
];
const RIM_TOP=[
 ['wood','#ab7d4f'],
 ['oak','#9f7145'],
 ['wood','#a5774b'],
 ['oak','#96683f']
];
const RIM_INNER=['oak','#734c30'];
const HOOP_TOP_UP=[['wood','#b58656'],['oak','#a87a4d']];
const HOOP_UP=[['oak','#805331'],['wood','#8c5d38'],['oak','#764b2c']];
const HOOP_TOP_LO=[['oak','#9a6d43'],['oak','#8e633c']];
const HOOP_LO=[['oak','#6e472b'],['walnut','#644028']];
const HOOP_UNDER=['walnut','#442b1c'];
const LAP_UP=['wood','#865836'];
const LAP_LO=['oak','#694328'];
const RIB_LIGHT=[['cedar','#a6774d'],['oak','#9b6d44']];
const RIB_SHADE=[['oak','#764d2e'],['walnut','#6a4429']];
const LASH=[['walnut','#4c301e'],['walnut','#5a3924'],['walnut','#432a1a']];

// Vertical profile of the grounded octagonal wooden shell (metres above stall floor).
export const TRAY_SPEC={
 sides:OCT,
 footZ0:.909,
 footZ1:.934,
 footR0:.301,
 footR1:.304,
 wallZ1:1.073,
 wallR1:.337,
 rimOutZ:1.093,
 rimOutR:.335,
 rimCrownZ:1.096,
 rimCrownR:.317,
 rimInZ:1.086,
 rimInR:.302,
 upperHoop:{z0:1.046,z1:1.070,proud:.0046,lapProud:.0032,underDrop:.0034},
 lowerHoop:{z0:.946,z1:.966,proud:.0044,lapProud:.0030,underDrop:.0032},
 maxOuterR:.3422
};

// Precomputed octagonal vertex and side frames.
const VERTS=Array.from({length:OCT},(_,q)=>{
 const a=q*tau/OCT;
 return [cos(a),sin(a)];
});
const SIDES=Array.from({length:OCT},(_,q)=>{
 const am=(q+.5)*tau/OCT;
 return {
  nx:cos(am),ny:sin(am),
  tx:-sin(am),ty:cos(am),
  v0:VERTS[q],v1:VERTS[(q+1)%OCT]
 };
});

// Deterministic integer hash in [0, 1) — never touches k.rng().
export function hash(a,b,c=0){
 let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

function wallR(z){
 const t=(z-TRAY_SPEC.footZ1)/(TRAY_SPEC.wallZ1-TRAY_SPEC.footZ1);
 return TRAY_SPEC.footR1+t*(TRAY_SPEC.wallR1-TRAY_SPEC.footR1);
}

// Point on side q at perpendicular distance d from dish centre and lateral offset s along CCW tangent.
function facePt(x,y,side,d,s,z){
 return [x+d*side.nx+s*side.tx,y+d*side.ny+s*side.ty,z];
}

// Point at octagon corner vertex v with vertex-radius R and height z.
function cornerPt(x,y,v,R,z){
 return [x+R*v[0],y+R*v[1],z];
}

// Deterministic per-dish craft plan (shared by geometry builder and numeric audit).
export function planTray(x,y,i,j){
 const seed=(i*11+(j+2)*7+13)&255;
 const upperLapSide=(i*3+(j+2)+5)%OCT;
 const lowerLapSide=(upperLapSide+3+(i&1))%OCT;
 const rimScarfSide=(upperLapSide+5+(j&1))%OCT;
 const rimSingleSide=(rimScarfSide+4)%OCT;
 const hoopUpMat=HOOP_UP[(i+j+4)%HOOP_UP.length];
 const hoopLoMat=HOOP_LO[(i+j+4)%HOOP_LO.length];
 const hoopTopUpMat=HOOP_TOP_UP[(i+j+4)&1];
 const hoopTopLoMat=HOOP_TOP_LO[(i+j+4)&1];

 // 8 chamfered vertical stave-seam ribs (1 per side, gently offset per side/dish).
 const ribs=[];
 for(let q=0;q<OCT;q++){
  const h=hash(seed,q,1);
  const sCenter=(h-.5)*.052;
  const halfW=.0078+.0014*hash(seed,q,2);
  ribs.push({q,sCenter,halfW});
 }

 // 16 fine diagonally wrapped dark-bark whip-lashings over the rim:
 // - 6 regular sides get 2 corner-flanking lashings each (breaking straight rim edges)
 // - rimScarfSide gets a tight 3-stitch cluster locking the bent rim closure
 // - opposite side gets 1 hand-placed binding (total = 16, asymmetric handcraft rhythm)
 const lashings=[];
 for(let q=0;q<OCT;q++){
  if(q===rimScarfSide){
   const base=(hash(seed,q,3)-.5)*.014;
   for(const off of [-.027,0,.027]){
    const w=.0064+.0008*hash(seed,q*7+Math.round(off*100),4);
    const skew=.0034+.0010*hash(seed,q*5+Math.round(off*100),5);
    lashings.push({q,sCenter:base+off,halfW:w,skew,scarf:true});
   }
  }else if(q===rimSingleSide){
   const sideSign=((q+i+j)&1)?1:-1;
   const sCenter=sideSign*(.028+.024*hash(seed,q,9));
   const w=.0068+.0009*hash(seed,q,10);
   const skew=sideSign*(.0040+.0012*hash(seed,q,11));
   lashings.push({q,sCenter,halfW:w,skew,scarf:false});
  }else{
   for(const sideSign of [-1,1]){
    const salt=sideSign<0?6:12;
    const sCenter=sideSign*(.056+.018*hash(seed,q,salt));
    const w=.0065+.0009*hash(seed,q,salt+1);
    const skew=sideSign*(.0038+.0012*hash(seed,q,salt+2));
    lashings.push({q,sCenter,halfW:w,skew,scarf:false});
   }
  }
 }

 return {
  x,y,i,j,seed,
  upperLapSide,lowerLapSide,rimScarfSide,rimSingleSide,
  hoopUpMat,hoopLoMat,hoopTopUpMat,hoopTopLoMat,
  ribs,lashings
 };
}

// Emit one watertight 3-bevel cinched bentwood hoop:
//   8 sunlit top bevels + 8 vertical exact-rectangle wood bands + 8 dark 45-deg
//   shadow undercuts + 1 raised overlapping scarf-lap + 1 beveled cut end +
//   1 tight dark-bark cinch tie.
// Total: 27 quads (108 vertices, 54 triangles).
function emitHoop(k,x,y,spec,lapSide,topMat,bandMat,lapMat,seed){
 const {z0,z1,proud,lapProud,underDrop}=spec;
 const zTopBevel=z1+.0026;
 const zBotBevel=z0-underDrop;
 const rWallTop=wallR(zTopBevel);
 const rWallHi=wallR(z1);
 const rWallBot=wallR(zBotBevel);
 // Vertex-radius of the vertical hoop prism so perpendicular clearance at z1 is >= proud.
 const dHoop=rWallHi*COS8+proud;
 const rHoop=dHoop/COS8;
 // Inner edges of top & bottom bevels tuck 1.0 mm inside the l=1 wall (zero grazing coplanarity).
 const rTuckTop=rWallTop-.001/COS8;
 const rTuckBot=rWallBot-.001/COS8;

 for(let q=0;q<OCT;q++){
  const {v0,v1}=SIDES[q];
  // Outer exact-rectangle wood band (alignJoinery -> panel=true horizontal grain + roundEdge).
  k.face([
   cornerPt(x,y,v0,rHoop,z0),
   cornerPt(x,y,v1,rHoop,z0),
   cornerPt(x,y,v1,rHoop,z1),
   cornerPt(x,y,v0,rHoop,z1)
  ],bandMat);
  // Top sunlit shoulder bevel sloping from wall down-outward to hoop top edge.
  k.face([
   cornerPt(x,y,v0,rHoop,z1),
   cornerPt(x,y,v1,rHoop,z1),
   cornerPt(x,y,v1,rTuckTop,zTopBevel),
   cornerPt(x,y,v0,rTuckTop,zTopBevel)
  ],topMat);
  // Bottom 45-deg shaded undercut bevel casting a crisp dark relief line beneath the hoop.
  k.face([
   cornerPt(x,y,v0,rTuckBot,zBotBevel),
   cornerPt(x,y,v1,rTuckBot,zBotBevel),
   cornerPt(x,y,v1,rHoop,z0),
   cornerPt(x,y,v0,rHoop,z0)
  ],HOOP_UNDER);
 }

 // Overlapping scarf-lap joint on lapSide: raised proud of the hoop with beveled cut end
 // and locked by a tight vertical dark-bark cinch tie.
 const s=SIDES[lapSide];
 const dir=(seed&1)?1:-1;
 const hw=rHoop*SIN8;
 const sA=-dir*(hw-.014);
 const sB=dir*.024;
 const sLo=Math.min(sA,sB),sHi=Math.max(sA,sB);
 const dLap=dHoop+lapProud;
 const dTuck=dHoop-.0006;
 // Raised overlapping wood strip (exact rectangle -> panel=true horizontal grain).
 k.face([
  facePt(x,y,s,dLap,sLo,z0-.0004),
  facePt(x,y,s,dLap,sHi,z0-.0004),
  facePt(x,y,s,dLap,sHi,z1+.0004),
  facePt(x,y,s,dLap,sLo,z1+.0004)
 ],lapMat);
 // Beveled cut end returning cleanly into the hoop body (zero floating gap).
 const cutS=dir>0?sHi:sLo;
 const taperS=cutS+dir*.007;
 if(dir>0){
  k.face([
   facePt(x,y,s,dLap,cutS,z0-.0004),
   facePt(x,y,s,dTuck,taperS,z0-.0004),
   facePt(x,y,s,dTuck,taperS,z1+.0004),
   facePt(x,y,s,dLap,cutS,z1+.0004)
  ],topMat);
 }else{
  k.face([
   facePt(x,y,s,dTuck,taperS,z0-.0004),
   facePt(x,y,s,dLap,cutS,z0-.0004),
   facePt(x,y,s,dLap,cutS,z1+.0004),
   facePt(x,y,s,dTuck,taperS,z1+.0004)
  ],topMat);
 }
 // Tight vertical dark-bark cinch tie crossing the scarf-lap near its cut end.
 const cMid=cutS-dir*.016;
 const cHw=.0064;
 const dTie=dLap+.0022;
 k.face([
  facePt(x,y,s,dTie,cMid-cHw,z0-.0018),
  facePt(x,y,s,dTie,cMid+cHw,z0-.0018),
  facePt(x,y,s,dTie,cMid+cHw,z1+.0022),
  facePt(x,y,s,dTie,cMid-cHw,z1+.0022)
 ],LASH[seed%LASH.length]);
}

// Emit 8 chamfered vertical stave-seam ribs tucked cleanly between the two hoops.
// Each rib has 2 exact-rectangle cheeks meeting at a +3.0 mm ridge and tucking
// -0.8 mm into the l=1 stave wall (zero coplanar overlap, 16 quads = 64 verts).
function emitStaveRibs(k,plan){
 const {x,y,seed,ribs}=plan;
 const z0=TRAY_SPEC.lowerHoop.z1-.0012;
 const z1=TRAY_SPEC.upperHoop.z0+.0012;
 const d0=wallR(z0)*COS8;
 const d1=wallR(z1)*COS8;
 const ridge=.0030,tuck=-.0008;

 for(let idx=0;idx<ribs.length;idx++){
  const {q,sCenter,halfW}=ribs[idx];
  const s=SIDES[q];
  const matL=RIB_LIGHT[(seed+q)%RIB_LIGHT.length];
  const matR=RIB_SHADE[(seed+q)%RIB_SHADE.length];
  // Left bevel cheek
  k.face([
   facePt(x,y,s,d0+tuck,sCenter-halfW,z0),
   facePt(x,y,s,d0+ridge,sCenter,z0),
   facePt(x,y,s,d1+ridge,sCenter,z1),
   facePt(x,y,s,d1+tuck,sCenter-halfW,z1)
  ],matL);
  // Right bevel cheek
  k.face([
   facePt(x,y,s,d0+ridge,sCenter,z0),
   facePt(x,y,s,d0+tuck,sCenter+halfW,z0),
   facePt(x,y,s,d1+tuck,sCenter+halfW,z1),
   facePt(x,y,s,d1+ridge,sCenter,z1)
  ],matR);
 }
}

// Emit 16 fine diagonally wrapped dark-bark whip-lashings over the rim.
// Each wrap spans outer cheek -> top crown -> inner rim tuck (3 quads = 12 verts).
// Total: 48 quads (192 vertices, 96 triangles).
function emitRimLashings(k,plan){
 const {x,y,seed,lashings}=plan;
 const dOuterFoot=TRAY_SPEC.wallR1*COS8+.0028;
 const dOuterLip=TRAY_SPEC.rimOutR*COS8+.0030;
 const dCrownIn=TRAY_SPEC.rimCrownR*COS8-.0010;
 const dInnerTuck=(TRAY_SPEC.rimInR+.0035)*COS8;

 const zOuterFoot=1.0705;
 const zOuterLip=1.0956;
 const zCrownIn=1.0986;
 const zInnerTuck=1.0882;

 for(let idx=0;idx<lashings.length;idx++){
  const {q,sCenter,halfW,skew}=lashings[idx];
  const s=SIDES[q];
  const mat=LASH[(seed+idx)%LASH.length];
  const s0=sCenter-skew;
  const s1=sCenter-skew*.25;
  const s2=sCenter+skew*.45;
  const s3=sCenter+skew;

  const p0L=facePt(x,y,s,dOuterFoot,s0-halfW,zOuterFoot);
  const p0R=facePt(x,y,s,dOuterFoot,s0+halfW,zOuterFoot);
  const p1L=facePt(x,y,s,dOuterLip,s1-halfW,zOuterLip);
  const p1R=facePt(x,y,s,dOuterLip,s1+halfW,zOuterLip);
  const p2L=facePt(x,y,s,dCrownIn,s2-halfW,zCrownIn);
  const p2R=facePt(x,y,s,dCrownIn,s2+halfW,zCrownIn);
  const p3L=facePt(x,y,s,dInnerTuck,s3-halfW,zInnerTuck);
  const p3R=facePt(x,y,s,dInnerTuck,s3+halfW,zInnerTuck);

  // Outer rim cheek wrap (length ~25.2 mm -> panel=true bark grain + roundEdge)
  k.face([p0L,p0R,p1R,p1L],mat);
  // Top rim crown wrap (+2.6..2.8 mm proud of rim top)
  k.face([p1L,p1R,p2R,p2L],mat);
  // Inner rim bevel tuck (cuts cleanly into inner rim at z=1.0882 m, clear of fruit/jars)
  k.face([p2L,p2R,p3R,p3L],mat);
 }
}

// Public entry point for market-loft-goods.js counter():
//   k: stall craft frame
//   l: market-loft band (1 = grounded wooden shell 0..54 m; 2 = close handcraft < 25 m)
//   x, y: dish centre in stall-local metres
//   i: stall index within district, j: dish index (-2..2)
export function marketTray(k,l,x,y,i,j){
 if(l===1){
  const seed=(i*11+(j+2)*7+13)&255;
  const S=TRAY_SPEC;
  for(let q=0;q<OCT;q++){
   const {v0,v1}=SIDES[q];
   const staveMat=STAVES[(seed+q*3)%STAVES.length];
   const cheekMat=RIM_CHEEK[(seed+q)%RIM_CHEEK.length];
   const topMat=RIM_TOP[(seed+q*5)%RIM_TOP.length];
   // 1. Grounded dark-walnut foot ring (sinks 2 mm into tabletop, clears 7-sided clay foot).
   k.face([
    cornerPt(x,y,v0,S.footR0,S.footZ0),
    cornerPt(x,y,v1,S.footR0,S.footZ0),
    cornerPt(x,y,v1,S.footR1,S.footZ1),
    cornerPt(x,y,v0,S.footR1,S.footZ1)
   ],FOOT);
   // 2. Vertical-grain cedar stave wall (kind=24 flip -> grain climbs the staves).
   k.face([
    cornerPt(x,y,v0,S.footR1,S.footZ1),
    cornerPt(x,y,v1,S.footR1,S.footZ1),
    cornerPt(x,y,v1,S.wallR1,S.wallZ1),
    cornerPt(x,y,v0,S.wallR1,S.wallZ1)
   ],staveMat);
   // 3. Seasoned oak outer rim cheek (panel=true horizontal grain + roundEdge).
   k.face([
    cornerPt(x,y,v0,S.wallR1,S.wallZ1),
    cornerPt(x,y,v1,S.wallR1,S.wallZ1),
    cornerPt(x,y,v1,S.rimOutR,S.rimOutZ),
    cornerPt(x,y,v0,S.rimOutR,S.rimOutZ)
   ],cheekMat);
   // 4. Gently crowned wooden rim top (warm seasoned timber, never plain cream linen).
   k.face([
    cornerPt(x,y,v0,S.rimOutR,S.rimOutZ),
    cornerPt(x,y,v1,S.rimOutR,S.rimOutZ),
    cornerPt(x,y,v1,S.rimCrownR,S.rimCrownZ),
    cornerPt(x,y,v0,S.rimCrownR,S.rimCrownZ)
   ],topMat);
   // 5. Shaded inner rim slope cutting cleanly through the old wooden dish floor at 31 deg.
   k.face([
    cornerPt(x,y,v0,S.rimCrownR,S.rimCrownZ),
    cornerPt(x,y,v1,S.rimCrownR,S.rimCrownZ),
    cornerPt(x,y,v1,S.rimInR,S.rimInZ),
    cornerPt(x,y,v0,S.rimInR,S.rimInZ)
   ],RIM_INNER);
  }
  return;
 }
 if(l!==2)return;
 const plan=planTray(x,y,i,j);
 const S=TRAY_SPEC;
 emitHoop(k,x,y,S.upperHoop,plan.upperLapSide,plan.hoopTopUpMat,plan.hoopUpMat,LAP_UP,plan.seed);
 emitHoop(k,x,y,S.lowerHoop,plan.lowerLapSide,plan.hoopTopLoMat,plan.hoopLoMat,LAP_LO,plan.seed^17);
 emitStaveRibs(k,plan);
 emitRimLashings(k,plan);
}
