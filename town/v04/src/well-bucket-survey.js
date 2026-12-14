// Surveyed coordinates, axes, radii, water levels, pulley seats and retired
// triangle runs for the two village well buckets (horunka and medai).
// Every number is measured from villages.bin (worldgen/well-bucket/survey.mjs)
// and kept strictly aligned with trough-water-sites.js so the hanging bucket
// matches the analytic water reflection and drip origins to the millimetre.
import {wells,world,WELL_DROP,bucket as mirrorBucket} from './trough-water-sites.js';

// Exact contiguous triangle runs at the end of horunka and medai in villages.bin:
//   rope (12) + bucket body (24) + upper band (24) + bail arch (60) = 120 faces each.
// The overhead crossbeam (12) and pulley ring (72) immediately precede these runs
// and remain untouched as part of the well canopy frame.
export const retiredRuns={
 horunka:{faces:369799,start:369679,end:369799},
 medai:  {faces:462083,start:461963,end:462083}
};

export function retiredWellBucket(key,i,n){
 const run=retiredRuns[key];
 return !!run&&n===run.faces&&i>=run.start&&i<run.end;
}

// Shared bucket envelope aligned with trough-water-sites.js (metres relative to w.z):
//   waterline = -WELL_DROP (-0.015 m), foot = -0.0235 m (8.5 mm below water),
//   lip = +0.378 m, lower hoop centred at +0.053 m, upper hoop centred at +0.309 m.
export const dimensions={
 foot:-.0235,
 lip:.378,
 water:-WELL_DROP,
 rFoot:.248,
 rLip:.299,
 staveThickness:.024,
 staves:16,
 innerFloor:.024,
 innerWater:.048,
 lowerHoop:[.032,.074],
 upperHoop:[.286,.332],
 hoopProud:.0068,
 earTop:.432,
 earEyeZ:.408,
 earEyeR:.011,
 bailApex:.618,
 bailBarR:.0078,
 ringCenterZ:.642,
 ringMajorR:.036,
 ringTubeR:.0062,
 eyeBottomZ:.664,
 seizingZ:[.718,.778],
 ropeRadius:.0125,
 ropePitch:.068,
 mirror:mirrorBucket
};

// Per-well surveyed anchor points and pulley seating heights (metres relative to w.z).
const extras={
 horunka:{
  pulleyCenterZ:1.9209,
  pulleyEntryZ:1.7606,
  ropeTopZ:1.845,
  beamBottomZ:1.9140,
  lapStave:3,
  seed:0,
  woodTone:[.97,.94,.89],
  ropeTone:[.98,.94,.86]
 },
 medai:{
  pulleyCenterZ:2.2310,
  pulleyEntryZ:2.0660,
  ropeTopZ:2.150,
  beamBottomZ:2.2265,
  lapStave:11,
  seed:1,
  woodTone:[.91,.91,.90],
  ropeTone:[.95,.95,.91]
 }
};

export const wellBuckets=wells.map(w=>{
 const [cx,cy]=world(w.key,w.at);
 const ex=extras[w.key];
 return {
  key:w.key,
  wellCentre:[cx,cy],
  at:[cx+w.bucket[0],cy+w.bucket[1]],
  z:w.z,
  waterZ:w.z-WELL_DROP,
  // Angle in radians from world +X toward world +Y (matching beam & pulley plane).
  turn:w.turn*Math.PI/180,
  kerbRadius:w.radius,
  ...ex
 };
});
