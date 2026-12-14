// Grounded oak-and-walnut paddock horse manger with mortised corner-post
// joinery, sled-runner ground sills, forged iron corner straps, and layered
// meadow hay ('swath' k=54) tailored to the bay horse's feeding muzzle.
// All coordinates are in the horse's local frame (centred on the bay horse,
// facing -Y). Footprint fits strictly inside the existing collision block
// f.block(0, -1.804, 1.193, .778) -> x in [-0.5965, +0.5965], y in [-2.193, -1.415].
import {mangerHay, MANGER_CENTER, CAVITY} from './manger-hay.js';

const {min} = Math;
const SIDES = [-1, 1];

// Palette: weathered paddock timber and hand-forged iron. Uses existing craft.js
// material IDs only (walnut=14, oak=1, cedar=24, iron=18, swath=54).
const SILL     = ['walnut', '#523626'];
const BEARER   = ['walnut', '#5a3c2a'];
const FLOOR    = ['walnut', '#4a3122'];
const SPLINE   = ['walnut', '#3b2518'];
const POST     = ['oak',    '#6d472e'];
const PLANK_LO = ['oak',    '#7f5337'];
const PLANK_HI = ['cedar',  '#966242'];
const END_LO   = ['cedar',  '#8a593b'];
const END_HI   = ['oak',    '#845639'];
const RIM_LONG = ['oak',    '#946847'];
const RIM_END  = ['oak',    '#8b6040'];
const CLEAT    = ['oak',    '#6a452d'];
const IRON     = ['iron',   '#3b3a38'];

export const MANGER_DIMS = {
 cx: MANGER_CENTER[0],
 cy: MANGER_CENTER[1],
 runnerX: 0.505,
 runnerW: 0.096,
 runnerHalfY: 0.310,
 noseLen: 0.045,
 zRunnerTop: 0.080,
 postX: 0.505,
 postOffY: 0.290,
 postSize: 0.082,
 zFloorBot: 0.144,
 zFloorTop: 0.176,
 zWallTop: CAVITY.zWallTop,
 zRimTop: CAVITY.zRimTop
};

// Sled runner tip prism extending outward from yBase by dir * len, with a
// chamfered top slope and bottom kept embedded below turf.
function runnerTip(f, x, w, yBase, dir, len, zBot, zTop, zTipTop, mat) {
 const hw = w * 0.5;
 const y1 = yBase + dir * len;
 const a0 = [x - hw, yBase, zBot], a1 = [x + hw, yBase, zBot];
 const b0 = [x - hw, y1, zBot],    b1 = [x + hw, y1, zBot];
 const c0 = [x - hw, yBase, zTop], c1 = [x + hw, yBase, zTop];
 const d0 = [x - hw, y1, zTipTop], d1 = [x + hw, y1, zTipTop];
 // Top bevel, outer nose, bottom, and two triangular-trapezoid cheeks
 f.face([c0, c1, d1, d0], mat);
 f.face([b0, b1, d1, d0], mat);
 f.face([a0, b0, b1, a1], mat);
 f.face([a0, b0, d0, c0], mat);
 f.face([a1, c1, d1, b1], mat);
}

// Forged iron corner L-strap hugging one corner post and stepping cleanly onto
// the adjoining recessed long and end planks without overlapping or gaps.
function ironCornerStrap(f, sx, sy, cy, z0, h) {
 const t = 0.005;
 const pxOut = 0.546, pxIn = 0.464; // post outer/inner X
 const pyOut = 0.331, pyIn = 0.249; // post outer/inner |y - cy|
 const longPlankY = 0.323;          // recessed 8 mm from post outer Y
 const endPlankX = 0.538;           // recessed 8 mm from post outer X
 const zMid = z0 + h * 0.5;

 // 1) Wrap along the corner post's Y-facing outer cheek (x from pxIn to pxOut + t)
 const xLenPost = (pxOut + t) - pxIn;
 const xMidPost = sx * (pxIn + xLenPost * 0.5);
 f.box(xMidPost, cy + sy * (pyOut + t * 0.5), z0, xLenPost, t, h, IRON);

 // 2) Wrap along the corner post's X-facing outer cheek (y from pyIn to pyOut)
 const yLenPost = pyOut - pyIn;
 const yMidPost = cy + sy * (pyIn + yLenPost * 0.5);
 f.box(sx * (pxOut + t * 0.5), yMidPost, z0, t, yLenPost, h, IRON);

 // 3) Forged extension tab stepping onto the long plank (x from pxIn - 0.068 to pxIn)
 const extLong = 0.068;
 // Step-in shoulder bridging the 8 mm recess between post face and plank face
 const stepD = (pyOut + t) - longPlankY;
 f.box(sx * (pxIn - t * 0.5), cy + sy * (longPlankY + stepD * 0.5), z0, t, stepD, h, IRON);
 // Flat strap plate flush on the long plank outer face (butts cleanly at pxIn - t)
 const plateLong = extLong - t;
 f.box(sx * (pxIn - t - plateLong * 0.5), cy + sy * (longPlankY + t * 0.5), z0, plateLong, t, h, IRON);

 // 4) Forged extension tab stepping onto the end plank (|y - cy| from pyIn - 0.056 to pyIn)
 const extEnd = 0.056;
 const stepW = (pxOut + t) - endPlankX;
 f.box(sx * (endPlankX + stepW * 0.5), cy + sy * (pyIn - t * 0.5), z0, stepW, t, h, IRON);
 const plateEnd = extEnd - t;
 f.box(sx * (endPlankX + t * 0.5), cy + sy * (pyIn - t - plateEnd * 0.5), z0, t, plateEnd, h, IRON);

 // Square forged bolt heads on the long-plank and end-plank strap tabs
 f.box(sx * (pxIn - 0.040), cy + sy * (longPlankY + t + 0.002), zMid - 0.0055, 0.011, 0.004, 0.011, IRON);
 f.box(sx * (endPlankX + t + 0.002), cy + sy * (pyIn - 0.032), zMid - 0.0055, 0.004, 0.011, 0.011, IRON);
}

export function paddockManger(f) {
 const detail = f.detail;
 const D = MANGER_DIMS;
 const cy = D.cy;

 // -------------------------------------------------------------------------
 // 1. Grounded sled runners (left & right timber ground sills)
 //    Sample terrain along each runner and embed bottom 5.5 cm below lowest
 //    local ground so there is ZERO floating gap on the sloped paddock turf.
 // -------------------------------------------------------------------------
 for (const sx of SIDES) {
  const rx = sx * D.runnerX;
  const gMin = min(
   f.g(rx - 0.045, cy - 0.35),
   f.g(rx + 0.045, cy - 0.35),
   f.g(rx, cy),
   f.g(rx - 0.045, cy + 0.35),
   f.g(rx + 0.045, cy + 0.35)
  );
  const zBot = gMin - 0.055;
  const runD = D.runnerHalfY * 2;
  f.box(rx, cy, zBot, D.runnerW, runD, D.zRunnerTop - zBot, SILL);
  if (detail >= 2) {
   for (const sy of SIDES) {
    runnerTip(f, rx, D.runnerW, cy + sy * D.runnerHalfY, sy, D.noseLen, zBot, D.zRunnerTop, 0.046, SILL);
   }
  }
 }

 // -------------------------------------------------------------------------
 // 2. Under-trough bearers, end cross-sills, lower stretcher & sealed floor
 // -------------------------------------------------------------------------
 if (detail === 0) {
  // Compact silhouette at far LOD (>140 m): grounded base + box + hay cap.
  f.box(0, cy, D.zRunnerTop, 0.914, 0.440, D.zFloorBot - D.zRunnerTop, BEARER);
  for (const sx of SIDES) {
   for (const sy of SIDES) {
    f.box(sx * D.postX, cy + sy * D.postOffY, D.zRunnerTop, D.postSize, D.postSize, D.zRimTop - D.zRunnerTop, POST);
   }
   f.box(sx * 0.514, cy, D.zFloorBot, 0.048, 0.498, D.zRimTop - D.zFloorBot, END_HI);
  }
  for (const sy of SIDES) {
   f.box(0, cy + sy * 0.299, D.zFloorBot, 0.928, 0.048, D.zRimTop - D.zFloorBot, PLANK_LO);
  }
  f.box(0, cy, D.zFloorBot, 0.980, 0.550, D.zFloorTop - D.zFloorBot, FLOOR);
  mangerHay(f);
  return;
 }

 // End cross-sills sitting directly on top of the runners between corner posts
 for (const sx of SIDES) {
  f.box(sx * D.postX, cy, D.zRunnerTop, D.postSize, 0.498, D.zFloorBot - D.zRunnerTop, BEARER);
 }
 // Twin longitudinal floor bearers spanning cleanly between the two runners
 for (const sy of SIDES) {
  f.box(0, cy + sy * 0.185, D.zRunnerTop, 0.914, 0.066, D.zFloorBot - D.zRunnerTop, BEARER);
 }
 // Low central longitudinal stretcher tying the two ground runners together
 f.box(0, cy, 0.036, 0.914, 0.064, D.zRunnerTop - 0.036, SILL);

 // Short angled knee braces from runner/stretcher up to floor bearers (LOD 2)
 if (detail >= 2) {
  for (const sx of SIDES) {
   for (const sy of SIDES) {
    f.beam(
     [sx * 0.457, cy + sy * 0.185, 0.044],
     [sx * 0.305, cy + sy * 0.185, D.zFloorBot - 0.010],
     0.044, 0.044, BEARER
    );
   }
  }
 }

 // Sealed dark walnut trough floor resting flush on the bearers (notched around corner posts)
 f.box(0, cy, D.zFloorBot, 0.980, 0.498, D.zFloorTop - D.zFloorBot, FLOOR);
 for (const sy of SIDES) {
  f.box(0, cy + sy * 0.262, D.zFloorBot, 0.928, 0.026, D.zFloorTop - D.zFloorBot, FLOOR);
 }

 // -------------------------------------------------------------------------
 // 3. Four proud corner posts (resting on runners, meeting top coping rim)
 // -------------------------------------------------------------------------
 for (const sx of SIDES) {
  for (const sy of SIDES) {
   f.box(sx * D.postX, cy + sy * D.postOffY, D.zRunnerTop, D.postSize, D.postSize, D.zWallTop - D.zRunnerTop, POST);
  }
 }

 // -------------------------------------------------------------------------
 // 4. Side walls & end walls — cleanly mortised between the corner posts
 //    (zero plank-on-plank overlap, recessed 8 mm inside outer post faces)
 // -------------------------------------------------------------------------
 if (detail === 1) {
  for (const sy of SIDES) {
   f.box(0, cy + sy * 0.299, D.zFloorBot, 0.928, 0.048, D.zWallTop - D.zFloorBot, PLANK_LO);
  }
  for (const sx of SIDES) {
   f.box(sx * 0.514, cy, D.zFloorBot, 0.048, 0.498, D.zWallTop - D.zFloorBot, END_LO);
  }
 } else {
  // LOD 2: two horizontal planks per wall with recessed 4 mm dark shadow spline
  const zSeam0 = 0.273, zSeam1 = 0.277;
  for (const sy of SIDES) {
   f.box(0, cy + sy * 0.299, D.zFloorBot, 0.928, 0.048, zSeam0 - D.zFloorBot, PLANK_LO);
   f.box(0, cy + sy * 0.299, zSeam0,      0.928, 0.036, zSeam1 - zSeam0,      SPLINE);
   f.box(0, cy + sy * 0.299, zSeam1,      0.928, 0.048, D.zWallTop - zSeam1,  PLANK_HI);
   // Central vertical outer reinforcing cleat + 2 forged iron carriage bolts
   f.box(0, cy + sy * 0.333, D.zFloorBot, 0.068, 0.020, D.zWallTop - D.zFloorBot, CLEAT);
   for (const zb of [0.205, 0.340]) {
    f.box(0, cy + sy * 0.3455, zb, 0.012, 0.005, 0.012, IRON);
   }
  }
  for (const sx of SIDES) {
   f.box(sx * 0.514, cy, D.zFloorBot, 0.048, 0.498, zSeam0 - D.zFloorBot, END_LO);
   f.box(sx * 0.514, cy, zSeam0,      0.036, 0.498, zSeam1 - zSeam0,      SPLINE);
   f.box(sx * 0.514, cy, zSeam1,      0.048, 0.498, D.zWallTop - zSeam1,  END_HI);
  }
 }

 // -------------------------------------------------------------------------
 // 5. Flush rectangular butt-joined oak top coping rails (chew rim)
 //    Long rails span full width [-0.558, +0.558] with inner Y at [-2.062, -1.518]
 //    (flush with inner wall for generous chin clearance); short end rails fit
 //    precisely between their inner Y faces — zero overlap, clean wood grain.
 // -------------------------------------------------------------------------
 const rimH = D.zRimTop - D.zWallTop; // 0.026 m
 for (const sy of SIDES) {
  f.box(0, cy + sy * 0.308, D.zWallTop, 1.116, 0.072, rimH, RIM_LONG);
 }
 for (const sx of SIDES) {
  f.box(sx * 0.518, cy, D.zWallTop, 0.080, 0.544, rimH, RIM_END);
 }

 // -------------------------------------------------------------------------
 // 6. Corner dowels & forged wrought-iron corner L-straps (LOD 2)
 // -------------------------------------------------------------------------
 if (detail >= 2) {
  for (const sx of SIDES) {
   for (const sy of SIDES) {
    // Timber peg pinning top coping rail into corner post
    f.post(sx * D.postX, cy + sy * D.postOffY, D.zRimTop, 0.0035, 0.011, SILL, 6);
    // Lower and upper forged iron corner straps
    ironCornerStrap(f, sx, sy, cy, 0.168, 0.030);
    ironCornerStrap(f, sx, sy, cy, 0.362, 0.030);
   }
  }
 }

 // -------------------------------------------------------------------------
 // 7. Layered meadow hay ('swath' k=54) tailored to the feeding horse
 // -------------------------------------------------------------------------
 mangerHay(f);
}
