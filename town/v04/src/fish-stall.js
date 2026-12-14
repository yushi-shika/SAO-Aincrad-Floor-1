// Boatwright's fresh fish stall assembly (quarter-east.js / net).
// Coordinates are in the `stall` frame of net(k).
// Cleanly separates:
//  - Permanent fixtures (sloped slats, teal fascia, overhead spar & netted floats,
//    under-trestle wash tub & spare rinsed crates) that stay when closed and never
//    intersect fresh-linen.js's paired closing shutters (fishScreens).
//  - Open-hours inventory (wrapped in inventory(stall, 0, ...) at all three distances)
//    so all fish, crates, ice, wet reeds, prep tools, salt crock, cloth & brine pail
//    are stowed cleanly at closing time.
import {counterAt, inventory} from './counter-stock.js';
import {fishLots,boardCatch} from './fish-landing.js';
import {stallFish} from './fish-stall-fish.js';
import {buildHangingFloats} from './fish-stall-floats.js';
import {
 onSlope, zSlatTop,
 fishCrate, willowTray, iceAndReedBed, rushMat, catchTag,
 choppingStation, saltCrock, wipingCloth, rinsePail, buildUnderTrestle
} from './fish-stall-props.js';

const yardPaint = ['wood', '#246465'];
const yardElm = ['wood', '#cc975e'];
const both = [-1, 1];

// Permanent counter carpentry: sloped drainage slats, splash-board, middle divider,
// teal-painted front fascia, brass bolts & iron corner straps.
// Preserves exact slat plane zSlatTop(y) so fresh-linen.js fishScreens seats flush.
function buildCounterStructure(stall) {
 const detail = stall.detail;
 counterAt(stall,'fish');
 if (!detail) {
  // LOD0 (140-184m+): keep sloped counter silhouette + iconic teal front fascia.
  stall.beam([0, -2.214, 1.035], [0, -1.191, 1.323], 4.46, 0.056, 'oak');
  stall.box(0, -1.218, 0.995, 4.34, 0.11, 0.36, 'walnut');
  stall.box(0, -2.407, 0.961, 4.64, 0.14, 0.15, yardPaint);
  return;
 }

 // Sub-deck and side perimeter framing rails.
 stall.box(0, -1.695, 0.933, 4.54, 1.134, 0.061, 'wood');
 for (const s of both) stall.box(0, -1.726 + s * 0.571, 0.964, 4.647, 0.101, 0.146, 'oak');

 // Sloped drainage slats: 10 individual oak/cedar boards at LOD2, 1 sloped deck at LOD1.
 if (detail === 2) {
  for (let i = 0; i < 10; i++) {
   const stock = (i - 4.5) * 0.427;
   stall.beam([stock, -2.214, 1.035], [stock, -1.191, 1.323], 0.413, 0.056, i % 4 ? 'oak' : 'cedar');
  }
 } else {
  stall.beam([0, -2.214, 1.035], [0, -1.191, 1.323], 4.28, 0.056, 'oak');
 }

 // Back splash-board, central trough divider, and teal front fascia with elm cap.
 stall.box(0, -1.218, 0.995, 4.312, 0.106, 0.318, 'walnut');
 stall.box(0, -1.218, 1.308, 4.375, 0.087, 0.078, yardElm);
 stall.box(0, -1.705, 1.003, 4.311, 0.073, 0.237, 'oak');
 stall.box(0, -1.705, 1.199, 4.395, 0.064, 0.073, 'walnut');
 stall.box(0, -2.407, 0.961, 4.643, 0.132, 0.131, yardPaint);
 stall.box(0, -2.424, 1.089, 4.693, 0.158, 0.029, yardElm);

 // Corner iron brackets & brass front fascia bolts.
 for (const s of both) {
  stall.box(2.146 * s, -2.421, 0.824, 0.154, 0.127, 0.309, 'iron');
  stall.box(2.146 * s, -2.425, 1.092, 0.177, 0.164, 0.041, 'brass');
 }
 if (detail === 2) {
  for (let i = -4; i <= 4; i++) {
   stall.rod([i * 0.533, -2.451, 1.036], [i * 0.533, -2.497, 1.036], 0.031, 'brass', 6);
  }
 }
}

// Open-hours perishable fish display, containers, wet ice/reed beds, brine sheen, and prep gear.
// Wrapped entirely inside inventory(stall, 0, ...) so closing hides all of it cleanly.
function buildOpenInventory(stall) {
 if(!stall.detail){
  // The pale beds and alternating backs remain visible as a single group
  // of two or three pixels, in the exact order of the five sloping trays.
  for(const {x,y,turn,w,d,z,ice,rows,n} of fishLots){
   const place=onSlope(x,y,turn),r=w*.5,b=d*.5,h=z+ice;
   const corners=[[-r,-b],[r,-b],[r,b],[-r,b]];
   const p=corners.map(([u,v])=>place(u,v,h));
   stall.face(p,['wood','#99a7a0']);
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    stall.face([place(...corners[j],0),place(...corners[k],0),p[k],p[j]],'cedar');
   }
   for(const a of rows.slice(0,n)){
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw),l=a.length;
    const pt=(u,v,w)=>place(a.x+l*(u*c-v*s),a.y+l*(u*s+v*c),h+w);
    const head=pt(.47,0,.001),tip=pt(-.45,0,.001),spine=pt(.095,0,.064);
    for(const sign of both){
     const side=pt(.074,.135*sign,.001);
     stall.face([head,spine,side],['wood','#6a8283']);
     stall.face([tip,side,spine],['wood','#496068']);
    }
   }
  }
  return;
 }
 const fine = stall.detail === 2;

 // 1. Wet brine surface & damp contact darkening on the slats + shimmering front gutter pool.
 {
  // Horizontal front drainage channel behind the teal fascia (y in [-2.33, -2.215], z = 0.998).
  const gZ = 0.999;
  stall.face([
   [-2.06, -2.332, gZ], [1.56, -2.332, gZ], [1.56, -2.218, gZ], [-2.06, -2.218, gZ]
  ], ['water', '#244145']);

  // Subtle damp wet timber stains under the display zones on the sloped slats (+1.6 mm).
  if (fine) {
   const damp = ['walnut', '#3a261a'];
   for (const [cx, cy, w, d] of [
    [-1.44, -1.98, 1.16, 0.44],
    [-0.08, -1.98, 1.24, 0.44],
    [-1.44, -1.47, 1.14, 0.36],
    [-0.08, -1.47, 1.18, 0.36],
    [1.34, -1.47, 1.20, 0.36],
    [1.04, -1.98, 0.72, 0.40]
   ]) {
    const m = onSlope(cx, cy, 0, 0.0016);
    const hw = w * 0.5, hd = d * 0.5;
    stall.face([m(-hw, -hd, 0), m(hw, -hd, 0), m(hw, hd, 0), m(-hw, hd, 0)], damp);
   }
  }
 }

 // Five trays, each with its own retaining wall, bed, and set of fish.
 for(const lot of fishLots){
  const {x,y,turn,w,d,h,fn,bw,bd,z,ice,options,tag,sink}=lot;
  const map=onSlope(x,y,turn);
  if(fn==='fishCrate')fishCrate(stall,map,w,d,h);
  else if(fn==='willowTray')willowTray(stall,map,w,d,h);
  else rushMat(stall,map,w,d);
  const rows=fine?lot.rows:lot.rows.slice(0,lot.n);
  const iceZ=iceAndReedBed(stall,map,bw,bd,z,ice,{...options,rows,tag});
  if(tag)catchTag(stall,map,...tag,iceZ(...tag),lot.id==='C'?-.18:.14);
  for(const f of rows)stallFish(stall,map,{...f,z:iceZ(f.x,f.y)-sink});
 }

 // 7. Zone F (Right-Front Work End): Chopping Board + Fish & Knife, Salt Crock, Wiping Cloth, Rinse Pail.
 {
  const boardMap = choppingStation(stall, 1.02, -1.98);
  stallFish(stall,boardMap,boardCatch(stall.detail));

  saltCrock(stall, 1.52, -1.93);
  wipingCloth(stall, 1.44, -2.502, 1.118);
  rinsePail(stall, 1.91, -1.96);
 }
}

/**
 * Master entry point called from net(k) in quarter-east.js for the fish stall counter
 * and overhead hanging floats (replaces lines 1619-1648 cleanly).
 */
export function buildFishStall(stall) {
 // 1. Permanent counter carpentry (LOD0, LOD1, LOD2) & closing counter registration.
 buildCounterStructure(stall);

 // 2. Permanent overhead spar + 5 smooth sea-glass & cork floats in diamond hemp netting (LOD0..2).
 buildHangingFloats(stall);

 // 3. Permanent under-trestle wash tub, stacked empty rinsed crates & drip trough (LOD1..2).
 buildUnderTrestle(stall);

 // 4. Open-hours perishable fish, crates, ice/reeds, brine sheen & prep tools (all stages).
 //    Wrapped in inventory(stall, 0, ...) so fresh-stalls.js stows them cleanly when closed.
 inventory(stall,0,()=>buildOpenInventory(stall));
}
