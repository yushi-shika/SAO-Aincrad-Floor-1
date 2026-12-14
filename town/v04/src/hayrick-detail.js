// Multi-layer shingled straw courses, bent/folded locks, golden wheat ears,
// plied hold-down ropes with weighted fieldstones, and ground skirt litter.
import {
 TAU, rngFor, sub, add, unit, clamp, sstep, wrapAngle, sampleSwath,
 STONES, strawQuad, pliedCord, fieldStone, foldedLock, bentStalk, wheatEar
} from './hayrick-kit.js';
import {ADAEL_ANGLE} from './hayrick-profile.js';

const {PI, sin, cos, hypot, min, max, abs, exp, floor} = Math;

// ============================================================
// 1. MULTI-LAYER SHINGLED FLUTED STRAW COURSES (LOD 2)
// ============================================================
// Gravity-draped frayed straw fringe rooted cleanly in the lip of each course.
// Blends course seams into soft hanging thatch everywhere — including the
// camera-facing flank of Rick 0 — while staying strictly flush/shortened only
// inside Adael's real hand/reach envelope (|da| < 12.6° on Course 2).
function frayedTips(plan, grid, c, M) {
 const {seed, s, f, strawTone, idx} = plan;
 const dice = rngFor(seed ^ 0x23a97c47 ^ (c * 8521));
 const rim = grid[c ? 0 : 1], inner = grid[c ? 1 : 2], base = grid[0];
 const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
 for (let j = 0; j < M; j++) {
  const k = (j + 1) % M;
  const ang = rim[j].a + .5 * wrapAngle(rim[k].a - rim[j].a);
  const daAdael = idx === 0 ? abs(wrapAngle(ang - ADAEL_ANGLE)) : 9;
  // On Rick 0, Course 2 hem (z ~ 1.41m) hangs right above Adael's upper reach
  // (z = 1.24..1.29m, |da| <= 7.5°); keep those few wisps short & tucked flush.
  const tightReach = idx === 0 && c === 2 && daAdael < .22;
  const flushSide = idx === 0 && (c === 1 || c === 2) && daAdael < .24;
  const side = [-sin(ang), cos(ang), 0], out = [cos(ang), sin(ang), 0];
  const centre = .18 + dice() * .64, lean = dice() - .5;
  const qty = tightReach ? 2 : (c === 4 ? 5 : 4) + floor(dice() * 2);
  for (let i = 0; i < qty; i++) {
   const q = i === 0 ? dice() : clamp(centre + .46 * (dice() - .5));
   const isSkirt = c === 0;
   const edge = isSkirt ? mix(mix(base[j].pt, rim[j].pt, .32), mix(base[k].pt, rim[k].pt, .32), q)
    : mix(rim[j].pt, rim[k].pt, q);
   const upper = mix(inner[j].pt, inner[k].pt, q);
   const root = add(mix(edge, upper, .22 + .30 * dice()), out, .0015 * s);
   const isLock = i < 2 && !tightReach;
   const baseLen = isLock ? (.062 + dice() * .068) : (.048 + dice() * .078);
   let tipLength = baseLen * s * (c === 4 ? 1.22 : isSkirt ? .92 : 1);
   if (tightReach) tipLength = min(tipLength, .036 * s);

   // Gentle natural drape downward along the lower course (never horizontal shelf!)
   const loftMid = (tightReach ? .002 : flushSide ? .004 : isLock ? (.005 + dice() * .006) : (.007 + dice() * .010)) * s;
   const loftTip = (tightReach ? .001 : flushSide ? .002 : isSkirt ? (.014 + dice() * .020) : isLock ? (.002 + dice() * .006) : (.006 + dice() * .014)) * s;
   const shear = tipLength * (.26 * lean + .30 * (dice() - .5));

   const mid = add(add(edge, side, shear * .28), out, loftMid);
   mid[2] = edge[2] - tipLength * .36;
   const tip = add(add(edge, side, shear), out, loftTip);
   const gz = f.g(tip[0], tip[1]);
   tip[2] = isSkirt ? gz + (.006 + dice() * .014) * s : max(edge[2] - tipLength, gz + .005 * s);
   if (mid[2] < tip[2] + .008 * s) mid[2] = .5 * (root[2] + tip[2]);

   const w = (isLock ? (.010 + dice() * .012) : (.0032 + dice() * .0042)) * s;
   const finish = strawTone(rim[j].u, ang, (dice() - .5) * .14, isSkirt ? .01 : .025);
   const U = dice() * 7;
   const d01 = hypot(mid[0] - root[0], mid[1] - root[1], mid[2] - root[2]);
   const d12 = hypot(tip[0] - mid[0], tip[1] - mid[1], tip[2] - mid[2]);
   const a = add(mid, side, -w), b = add(mid, side, w);
   f.face([root, a, b], finish, [[U, d01], [U - w, 0], [U + w, 0]]);
   f.face([a, tip, b], finish, [[U - w, 0], [U, -d12], [U + w, 0]]);
  }
 }
}
export function buildShingledCourses(plan) {
 const {f, s, H, R, st, seed, leanX, leanY, coursePlans, strawTone} = plan;
 const rand = rngFor(seed ^ 0x9e3779b9);

 // Internal dark ground plug under the skirt so terrain never peeks through.
 {
  const pn = 14;
  const darkBase = sampleSwath(st.ramp, .10);
  const botR = [], topR = [];
  for (let i = 0; i < pn; i++) {
   const a = TAU * i / pn;
   botR.push(plan.ptAtRadius(0, a, plan.baseCoreRadius(0, a) * .90, -.02 * s));
   topR.push(plan.ptAtRadius(.09, a, plan.baseCoreRadius(.09, a) * .88, 0));
  }
  for (let i = 0; i < pn; i++) {
   const t = (i + 1) % pn;
   strawQuad(f, botR[i], botR[t], topR[t], topR[i], darkBase, [0, 0], [.5, 0], [.5, .5], [0, .5]);
  }
 }

 const qRows = [0, .36, .72, 1];
 let apexRing = null;

 for (let c = 0; c < coursePlans.length; c++) {
  const cp = coursePlans[c];
  const {cd, M, NR, hue, evalCoursePt} = cp;
  const yPhase = (c * 1.73 + rand() * 1.2);
  const xPhase = c * .618;
  // Use physical length along the stack rather than a wood-like grain.
  const midU = .5 * (cd.uBot + cd.uTop);
  const circApprox = TAU * plan.baseCoreRadius(midU, 0);
  const uvStepX = circApprox / M;
  const warp=(j,q)=>xPhase+j*uvStepX+.021*(1-q)*sin(c+TAU*j/M*4);

  const grid = [];
  for (let r = 0; r < qRows.length; r++) {
   const row = [];
   for (let j = 0; j < M; j++) row.push(evalCoursePt(j, qRows[r], false));
   grid.push(row);
  }
  if (c === coursePlans.length - 1) apexRing = grid[grid.length - 1];

  // Outer fluted shingled bands
  for (let r = 0; r < qRows.length - 1; r++) {
   const lo = grid[r], hi = grid[r + 1];
   const qMid = .5 * (qRows[r] + qRows[r + 1]);
   for (let j = 0; j < M; j++) {
    const k = (j + 1) % M;
    const wisp = ((j + 1) >> 1) % NR;
    const isLeftSlope = (j & 1) === 1;
    const a0 = lo[j], a1 = lo[k], b1 = hi[k], b0 = hi[j];
    const um = .25 * (a0.u + a1.u + b0.u + b1.u);
    const am = .5 * (a0.a + a1.a);

    // Per-wisp organic shading: subtle groove modulation, gentle contact shadow
    // under the course above, and soft eave highlight (no dark floating bands).
    const grooveShadow = (isLeftSlope ? -.014 : .009) + (cp.amp[isLeftSlope ? j : k] < 0 ? -.020 : .008);
    const topOverhangShadow = (c < coursePlans.length - 1 && r === qRows.length - 2) ? (c === 3 ? .065 : .042) : 0;
    const eaveLift = (r === 0 && c > 0) ? .016 : 0;
    const capBright = c >= 4 ? .035 : 0;
    const col = strawTone(
     um, am,
     hue[wisp] * .55 + grooveShadow + .6 * eaveLift + capBright + (rand() - .5) * .02,
     topOverhangShadow
    );

    const u0 = [warp(j, qRows[r]), yPhase + a0.u * H];
    const u1 = [warp(j + 1, qRows[r]), yPhase + a1.u * H];
    const u2 = [warp(j + 1, qRows[r + 1]), yPhase + b1.u * H];
    const u3 = [warp(j, qRows[r + 1]), yPhase + b0.u * H];
    strawQuad(f, a0.pt, a1.pt, b1.pt, b0.pt, col, u0, u1, u2, u3);
   }
  }
  frayedTips(plan, grid, c, M);

  // Snug swath underside return beneath each overhanging course eave
  // (matches outer straw shader seamlessly with gentle contact shadow).
  if (cd.tuck) {
   const eave = grid[0];
   const tuckRow = [];
   for (let j = 0; j < M; j++) tuckRow.push(evalCoursePt(j, 0, true));
   const tuckShade = c === 4 ? .095 : .060;
   for (let j = 0; j < M; j++) {
    const k = (j + 1) % M;
    const wisp = ((j + 1) >> 1) % NR;
    const am = .5 * (eave[j].a + eave[k].a);
    const um = .5 * (eave[j].u + eave[k].u);
    const deepCol = strawTone(um, am, hue[wisp] * .45, tuckShade);
    const x0 = warp(j, 0), x1 = warp(j + 1, 0);
    const yE0 = yPhase + eave[j].u * H, yE1 = yPhase + eave[k].u * H;
    strawQuad(
     f,
     tuckRow[j].pt, tuckRow[k].pt, eave[k].pt, eave[j].pt,
     deepCol,
     [x0, yE0 - .04 * s], [x1, yE1 - .04 * s], [x1, yE1], [x0, yE0]
    );
   }
  }
 }

 // Close the pinched crown around the central pole.
 if (apexRing) {
  const apex = [leanX, leanY, H + .026 * s];
  const crownCol = sampleSwath(st.ramp, .82);
  for (let j = 0; j < apexRing.length; j++) {
   const k = (j + 1) % apexRing.length;
   f.face([apexRing[j].pt, apexRing[k].pt, apex], crownCol, [[0, 0], [.12, 0], [.06, .14]]);
  }
 }
}

// ============================================================
// 2. BENT / FOLDED HANGING LOCKS, STALKS & WHEAT EARS (LOD 2)
// ============================================================
export function buildTuftsAndEars(plan) {
 const {f, s, st, idx, seed, coursePlans, strawTone, adaelGuard, adaelWorkZone, applyAdaelCeiling, baseCoreRadius} = plan;
 const rand = rngFor(seed ^ 0x51ed270b);

 // Helper: pull a point strictly inside Adael's no-bulge ceiling on Rick 0.
 function safePt(pt, u, a, margin = .006) {
  if (idx !== 0) return pt;
  const g = adaelGuard(a);
  if (g <= 0) return pt;
  const bend = u * u * .85 + .15 * u;
  const dx = pt[0] - plan.leanX * bend;
  const dy = pt[1] - plan.leanY * bend;
  const r = hypot(dx, dy);
  const ceilR = applyAdaelCeiling(u, a, r, margin);
  if (r <= ceilR || r < 1e-5) return pt;
  const k = ceilR / r;
  return [plan.leanX * bend + dx * k, plan.leanY * bend + dy * k, pt[2]];
 }

 // Clustered multi-segment folded straw locks cascading softly across course eaves.
 // Uses true physical lock length (18–38 cm, no double-drop) and hugs the stack.
 const lockSpec = [
  // [courseIdx, count, halfW, reach, dropM, groundClamp, toneLift]
  [0, 20, .017, .014, .14, true, -.02],  // Skirt settled fringe (裾)
  [1, 18, .016, .012, .15, false, .01],  // Lower belly folded overhang
  [2, 18, .016, .013, .16, false, .01],  // Mid belly folded overhang
  [3, 18, .016, .014, .16, false, .02],  // Shoulder overhang
  [4, 34, .018, .022, .22, false, .03],  // Feathered rain-cap eaves (笠の軒)
  [5, 16, .015, .014, .15, false, .04]   // Upper crown combed locks
 ];

 for (let b = 0; b < lockSpec.length; b++) {
  const [ci, cnt, wBase, reachBase, dropBase, gClamp, tLift] = lockSpec[b];
  const cp = coursePlans[ci];
  for (let i = 0; i < cnt; i++) {
   const j = floor(((i + .35 + .55 * rand()) / cnt) * cp.M) % cp.M;
   const a = cp.ang[j] + (rand() - .5) * .09;
   const g = adaelGuard(a);
   const uStart = ci === 0 ? (.10 + .05 * rand()) : (cp.cd.uBot + .028 + .028 * rand());
   // Keep coarse protruding locks out of Adael's immediate work/hand/head envelope
   const daAdael = idx === 0 ? abs(wrapAngle(a - ADAEL_ANGLE)) : 9;
   if (idx === 0 && daAdael < .28 && uStart > .13 && uStart < .48) continue;

   const dropM = dropBase * s * (.72 + .56 * rand());
   const duTotal = dropM / plan.H;
   const uMid1 = max(.012, uStart - duTotal * .28);
   const uMid2 = max(.008, uStart - duTotal * .66);
   const uEnd = max(.004, uStart - duTotal);

   const da1 = (rand() - .5) * .038;
   const da2 = da1 * 1.35 + (rand() - .5) * .050;
   const reach = reachBase * s * (.68 + .64 * rand()) * (1 - .75 * g);
   const w1 = wBase * s * (.52 + .46 * rand());
   const w2 = w1 * (.58 + .20 * rand());

   // Anchor root flush into the upper shingled course; drape cleanly along the lower course
   const p0 = safePt(plan.shingledPt(uStart, a, -.004 * s, 0), uStart, a, .012);
   const p1 = safePt(plan.shingledPt(uMid1, a + da1 * .5, reach * .82, 0), uMid1, a + da1 * .5, .009);
   const p2 = safePt(plan.shingledPt(uMid2, a + da1, reach * .95, 0), uMid2, a + da1, .009);
   const p3 = safePt(plan.shingledPt(uEnd, a + da2, reach * .45, 0), uEnd, a + da2, .009);

   if (gClamp) {
    const gz2 = f.g(p2[0], p2[1]), gz3 = f.g(p3[0], p3[1]);
    p2[2] = max(gz2 + .012 * s, p2[2]);
    p3[2] = max(gz3 + .004 * s, min(p3[2], gz3 + .028 * s));
   }

   const side = [-sin(a + da1), cos(a + da1), (rand() - .5) * .18];
   const matTop = strawTone(uStart, a, tLift + .03 + (rand() - .5) * .08, 0);
   const matBot = strawTone(uEnd, a, tLift - .02 + (rand() - .5) * .08, .035);
   foldedLock(f, p0, p1, p2, p3, w1, w2, side, matTop, matBot, (i * .47 + b * 2.1) % 19, rand() * 4);
  }
 }

 // Individual snapped/bent stray straw stalks & golden wheat ears (折れ藁・穂).
 // Skipped only inside Adael's real body/work sector on Rick 0!
 const stalkCount = idx === 1 ? 48 : 44;
 for (let i = 0; i < stalkCount; i++) {
  const band = i % 5;
  const u = band === 0 ? (.07 + rand() * .14)
   : band === 1 ? (.22 + rand() * .16)
   : band === 2 ? (.40 + rand() * .16)
   : band === 3 ? (st.capStart - .08 + rand() * .12)
   : (st.capStart + .04 + rand() * .16);
  const a = TAU * (i * .61803399) + rand() * .28;

  // Keep stray protruding stalks out of Adael's real body/hand/head envelope
  if (idx === 0 && abs(wrapAngle(a - ADAEL_ANGLE)) < .30 && u < .50) continue;

  const g = adaelGuard(a);
  const trim = 1 - .65 * g;
  const root = plan.shingledPt(u, a, -.010 * s, 0);
  const reach = (.030 + .044 * rand()) * s * trim;
  const droop = (.055 + .078 * rand()) * s;
  const skew = (rand() - .5) * .32;
  const ca = cos(a + skew), sa = sin(a + skew);
  const side = [-sa, ca, (rand() - .5) * .20];

  // Natural snapped-straw elbow: kicks out gently, then bends downward
  const bendFrac = .42 + .20 * rand();
  const mid = safePt([
   root[0] + ca * reach * bendFrac,
   root[1] + sa * reach * bendFrac,
   root[2] - droop * .28 + .006 * s * (rand() - .35)
  ], u, a, .008);
  const tip = safePt([
   root[0] + ca * reach * (.82 + .24 * rand()),
   root[1] + sa * reach * (.82 + .24 * rand()),
   root[2] - droop
  ], max(.01, u - .03), a, .008);
  // Keep tips clear of sinking underground
  const gz = f.g(tip[0], tip[1]);
  if (tip[2] < gz + .006 * s) tip[2] = gz + .006 * s;

  const sw0 = .0042 * s, sw1 = .0024 * s;
  const matA = strawTone(u, a, .06 + (rand() - .5) * .09, 0);
  const matB = strawTone(u, a, .02 + (rand() - .5) * .09, .025);
  bentStalk(f, root, mid, tip, sw0, sw1, side, matA, matB, (i * .39) % 17, rand() * 3);

  if (i % 2 === 0 && trim > .55) {
   const dir = unit(sub(tip, mid));
   const earLen = (.052 + .030 * rand()) * s * trim;
   const earRad = (.0074 + .0032 * rand()) * s;
   wheatEar(f, tip, dir, earLen, earRad, .24 + .18 * rand(), st.ramp, .76 + .18 * rand(), rand);
  }
 }
}

// ============================================================
// 3. PLIED BINDING ROPES, STONES, CAP DETAILS, PROPS & SKIRT LITTER (LOD 2)
// ============================================================
export function buildBindingsAndGround(plan) {
 const {f, s, R, st, idx, seed, p2, p5, p7, ropeSpecs, neckU, cinchUAt} = plan;
 const rand = rngFor(seed ^ 0x3c6ef372);

 // 3a. Apex neck lashing (まとめ縄) + tucked knot & trailing tails
 {
  const turns = st.capStyle === 'hood' ? 3 : 2;
  const steps = turns * 10;
  const collar = [];
  for (let i = 0; i <= steps; i++) {
   const t = i / steps;
   const a = t * turns * TAU + p5;
   const u = neckU + (t - .5) * .026;
   collar.push(plan.shingledPt(u, a, .008 * s, 0, true));
  }
  pliedCord(f, collar, .0135 * s, st.hemp, 4, false, 17 + idx * 7);
  // Tucked knot loop & two tapering free tails
  const ta = p5 + .35;
  pliedCord(f, [
   plan.shingledPt(neckU + .005, ta - .05, .012 * s, 0, true),
   plan.shingledPt(neckU, ta + .02, .020 * s, 0, true),
   plan.shingledPt(neckU - .015, ta + .08, .013 * s, 0, true)
  ], [.012 * s, .015 * s, .011 * s], st.hempDark, 4, false, 23 + idx * 5);
  pliedCord(f, [
   plan.shingledPt(neckU - .012, ta + .06, .014 * s, 0, true),
   plan.shingledPt(neckU - .060, ta + .12, .016 * s, 0, true),
   plan.shingledPt(neckU - .115, ta + .15, .012 * s, 0, true)
  ], [.010 * s, .008 * s, .005 * s], st.hempDark, 3, false, 29 + idx * 3);
  pliedCord(f, [
   plan.shingledPt(neckU - .010, ta - .04, .013 * s, 0, true),
   plan.shingledPt(neckU - .050, ta - .10, .015 * s, 0, true),
   plan.shingledPt(neckU - .095, ta - .13, .011 * s, 0, true)
  ], [.0095 * s, .0075 * s, .0045 * s], st.hemp, 3, false, 31 + idx * 3);
 }

 // Style-specific rain-cap craft details
 if (st.capStyle === 'pinned') {
  for (let j = 0; j < 4; j++) {
   const a = j * PI * .5 + p2;
   const u0 = st.capStart + (1 - st.capStart) * .60;
   const u1 = st.capStart + (1 - st.capStart) * .26;
   f.rod(plan.shingledPt(u0, a, -.024 * s), plan.shingledPt(u1, a + .13, .024 * s), .011 * s, ['oak', '#6a4a2b'], 4, .007 * s);
  }
 } else if (st.capStyle === 'knot') {
  const kPts = [];
  for (let i = 0; i < 10; i++) {
   kPts.push(plan.shingledPt(.955, TAU * i / 10, .008 * s, 0, true));
  }
  pliedCord(f, kPts, .014 * s, st.hempDark, 4, true, 41);
 }

 // 3b. Contoured plied hold-down ropes seated cleanly inside their pressed
 // compression channels (重りの筋) + cradled fieldstones.
 for (let i = 0; i < ropeSpecs.length; i++) {
  const rp = ropeSpecs[i];
  const segs = rp.nearAdael ? 11 : 13;
  const pts = [];
  const rad = .0125 * s;
  for (let q = 0; q <= segs; q++) {
   const t = q / segs;
   const u = .93 * (1 - t) + rp.endU * t;
   const a = rp.a + rp.sway * sin(t * PI);
   // Seat rope snugly right against the real shingled channel surface!
   const off = (idx === 0 && plan.adaelGuard(a) > .2) ? .004 * s : .006 * s;
   pts.push(plan.shingledPt(u, a, off, 0, true));
  }
  pliedCord(f, pts, rad, rp.j % 2 ? st.hemp : st.hempDark, 4, false, rp.ply);

  // Cradled fieldstone at the bottom of the hold-down rope
  const endPt = pts[pts.length - 1];
  const {stoneW, stoneD, stoneH} = rp;
  const ca = cos(rp.a), sa = sin(rp.a), tx = -sa, ty = ca;
  const radialPush = rp.nearAdael ? stoneW * .12 : stoneW * .34;
  const sx = endPt[0] + ca * radialPush;
  const sy = endPt[1] + sa * radialPush;
  let sz = endPt[2] - stoneH * .76;
  const gz = f.g(sx, sy);
  // Seated cleanly on turf if low stone (or near ground) with zero floating gap
  if (rp.lowStone || sz - stoneH * .85 < gz) sz = gz + stoneH * .58;
  const sMat = STONES[(rp.j + idx * 2) % STONES.length];
  fieldStone(f, sx, sy, sz, stoneW, stoneD, stoneH, sMat, seed + rp.j * 313, 1);

  // Hitch neck & crossed hemp stone-cradle slings
  const topKnot = [sx, sy, sz + stoneH * .94];
  pliedCord(f, [endPt, topKnot], .0095 * s, st.hempDark, 3, false, rp.ply + 3);
  const slingA = [], slingB = [];
  for (let q = 0; q < 4; q++) {
   const qa = TAU * q / 4, cq = cos(qa), sq = sin(qa);
   slingA.push([sx + tx * stoneW * 1.03 * cq, sy + ty * stoneW * 1.03 * cq, sz + stoneH * 1.03 * sq]);
   slingB.push([sx + ca * stoneD * 1.03 * cq, sy + sa * stoneD * 1.03 * cq, sz + stoneH * 1.03 * sq]);
  }
  pliedCord(f, slingA, .0075 * s, st.hemp, 3, true, rp.ply + 5);
  pliedCord(f, slingB, .0070 * s, st.hempDark, 3, true, rp.ply + 7);
 }

 // 3c. Horizontal tension girdle or diamond cross-roping (まとめ縄) seated in its cinch groove
 if (st.ropeStyle === 'girdle' || st.ropeStyle === 'paired') {
  const gPts = [];
  const gn = 32;
  for (let i = 0; i < gn; i++) {
   const a = TAU * i / gn;
   const u = cinchUAt(a);
   const off = (idx === 0 && plan.adaelGuard(a) > .2) ? .004 * s : .006 * s;
   gPts.push(plan.shingledPt(u, a, off, 0, true));
  }
  pliedCord(f, gPts, .011 * s, st.hemp, 4, true, 63 + idx * 5);
 } else if (st.ropeStyle === 'diamond') {
  const ringPts = [];
  const segPerSpan = 3;
  for (let i = 0; i < ropeSpecs.length; i++) {
   const a0 = ropeSpecs[i].a, a1 = ropeSpecs[(i + 1) % ropeSpecs.length].a;
   const da = ((a1 - a0) % TAU + TAU) % TAU;
   for (let q = 0; q < segPerSpan; q++) {
    const t = q / segPerSpan;
    const a = a0 + da * t;
    const u = i % 2 ? .52 + .16 * t : .68 - .16 * t;
    ringPts.push(plan.shingledPt(u, a, .007 * s, 0, true));
   }
  }
  pliedCord(f, ringPts, .010 * s, st.hempDark, 3, true, 79);
 }

 // 3d. Rustic prop poles on weathered ricks 2 & 3 (grounded cleanly into turf)
 if (st.propPoles > 0) {
  const propAngles = idx === 2 ? [2.48, 3.52] : [1.12];
  for (let j = 0; j < min(st.propPoles, propAngles.length); j++) {
   const a = propAngles[j];
   const footR = 1.30 * R;
   const fx = footR * cos(a), fy = footR * sin(a);
   const fz = f.g(fx, fy) - .06 * s;
   const topPt = plan.shingledPt(.54 + j * .07, a + (j % 2 ? .10 : -.10), -.018 * s);
   const midPt = [
    .5 * (fx + topPt[0]) + .020 * s * cos(a + 1.2),
    .5 * (fy + topPt[1]) + .020 * s * sin(a + 1.2),
    .5 * (fz + topPt[2]) + .024 * s
   ];
   f.rod([fx, fy, fz], midPt, .025 * s, st.poleMat, 5, .021 * s);
   f.rod(midPt, topPt, .021 * s, st.poleMat, 5, .016 * s);
  }
 }

 // 3e. Ground contact: bent/tangled fallen skirt straw following real terrain + steadying base stones
 const scatterCount = 32;
 for (let i = 0; i < scatterCount; i++) {
  const a = TAU * (i + rand() * .85) / scatterCount;
  // Keep loose litter tidy near Adael's boots
  const nearAdael = idx === 0 && abs(wrapAngle(a - ADAEL_ANGLE)) < .52;
  const r0 = (nearAdael ? (1.03 + .06 * rand()) : (1.02 + .14 * rand())) * R;
  const tang = a + PI * .5 * (rand() < .5 ? 1 : -1) + (rand() - .5) * .85;
  const len = (.14 + .20 * rand()) * s;
  const x0 = r0 * cos(a), y0 = r0 * sin(a);
  const xm = x0 + len * .48 * cos(tang), ym = y0 + len * .48 * sin(tang);
  const bend = tang + (rand() - .5) * .55;
  const x1 = xm + len * .52 * cos(bend), y1 = ym + len * .52 * sin(bend);
  const g0 = f.g(x0, y0), gm = f.g(xm, ym), g1 = f.g(x1, y1);
  const w0 = (.005 + .005 * rand()) * s, w1 = (.004 + .004 * rand()) * s;
  const colA = sampleSwath(st.ramp, rand() < .65 ? .16 + rand() * .22 : .36 + rand() * .26);
  const colB = sampleSwath(st.ramp, rand() < .65 ? .20 + rand() * .24 : .40 + rand() * .24);
  bentStalk(
   f,
   [x0, y0, g0 + .007 * s],
   [xm, ym, gm + (.012 + .008 * rand()) * s],
   [x1, y1, g1 + .005 * s],
   w0, w1,
   [-sin(tang), cos(tang), .08],
   colA, colB,
   (i * .63) % 13, rand() * 3
  );
 }

 // 3 half-buried steadying fieldstones tucked at the damp base skirt (away from Adael)
 for (let j = 0; j < 3; j++) {
  const a = p7 + j * TAU / 3 + .5;
  if (idx === 0 && cos(a - ADAEL_ANGLE) > .55) continue;
  const rr = 1.07 * R;
  const gx = rr * cos(a), gy = rr * sin(a), gz = f.g(gx, gy);
  fieldStone(f, gx, gy, gz + .016 * s, .084 * s, .065 * s, .040 * s, STONES[(j + idx + 3) % STONES.length], seed + 901 + j * 41, 1);
 }
}

// ============================================================
// 4. SIMPLIFIED MATCHING LOD 0 & LOD 1 BODIES (SEAMLESS CROSSFADE)
// ============================================================
export function buildCoarseRick(plan, d) {
 const {f, s, H, st, idx, seed, leanX, leanY, ropeSpecs, strawTone} = plan;
 const rand = rngFor(seed ^ 0x243f6a88);

 if (d === 0) {
  // Far LOD 0 (~64 tris/rick): continuous settled profile with authored 2D UVs
  const N = 6;
  const uRows = [0, .18, .44, .72, 1];
  const rings = uRows.map(u => {
   const row = [];
   for (let i = 0; i < N; i++) row.push(plan.surfacePt(u, TAU * i / N));
   return row;
  });
  const circ = TAU * plan.R;
  for (let r = 0; r < uRows.length - 1; r++) {
   const um = .5 * (uRows[r] + uRows[r + 1]);
   const lo = rings[r], hi = rings[r + 1];
   for (let i = 0; i < N; i++) {
    const t = (i + 1) % N, a = TAU * (i + .5) / N;
    const x0 = (circ * i / N) * 1.9, x1 = (circ * (i + 1) / N) * 1.9;
    strawQuad(
     f, lo[i], lo[t], hi[t], hi[i],
     strawTone(um, a, (rand() - .5) * .05, .07),
     [x0, uRows[r] * H], [x1, uRows[r] * H], [x1, uRows[r + 1] * H], [x0, uRows[r + 1] * H]
    );
   }
  }
  const apex = [leanX, leanY, H + .026 * s], top = rings[rings.length - 1];
  const topCol = sampleSwath(st.ramp, .76);
  for (let i = 0; i < N; i++) {
   f.face([top[i], top[(i + 1) % N], apex], topCol, [[0, 0], [.2, 0], [.1, .2]]);
  }
  return;
 }

 // Mid LOD 1 (~316 tris/rick): 3 overlapping shingled tiers (lower body, upper
 // shoulder, overhanging rain-cap hood) + 4 plied hold-down ropes & stones so
 // the 46-72m crossfade into LOD 2 matches silhouette, swath shader & tone seamlessly.
 const tiers = [
  {uRows: [0, .16, .35], flare: .010, N: 9, phase: 0, tuck: false},
  {uRows: [.29, .50, .70], flare: .014, N: 9, phase: .35, tuck: true},
  {uRows: [.64, .82, .99], flare: .026, N: 9, phase: .70, tuck: true}
 ];
 const circ = TAU * plan.R;
 let topRing = null;
 for (let ti = 0; ti < tiers.length; ti++) {
  const tr = tiers[ti];
  const rings = tr.uRows.map((u, ri) => {
   const row = [];
   const fl = tr.flare * s * (ri === 0 ? 1 : ri === 1 ? .35 : -.010 / max(.01, tr.flare));
   for (let i = 0; i < tr.N; i++) {
    const a = tr.phase + TAU * i / tr.N;
    const hemWave = ri === 0 && ti > 0 ? .010 * sin(3 * a + ti * 1.7) : 0;
    const uEff = ri === 0 && ti === 0 ? 0 : clamp(u + hemWave, .02, .995);
    const flSafe = fl * (1 - .55 * plan.adaelGuard(a));
    row.push({pt: plan.surfacePt(uEff, a, flSafe, ri === 0 && ti === 2 ? -.012 * s : 0), u: uEff, a});
   }
   return row;
  });
  if (ti === tiers.length - 1) topRing = rings[rings.length - 1];
  for (let r = 0; r < rings.length - 1; r++) {
   const lo = rings[r], hi = rings[r + 1];
   for (let i = 0; i < tr.N; i++) {
    const t = (i + 1) % tr.N;
    const um = .5 * (lo[i].u + hi[i].u), am = .5 * (lo[i].a + lo[t].a);
    const sh = ti < 2 && r === rings.length - 2 ? .050 : 0;
    const x0 = (circ * i / tr.N) * 1.0 + ti * .7, x1 = (circ * (i + 1) / tr.N) * 1.0 + ti * .7;
    strawQuad(
     f, lo[i].pt, lo[t].pt, hi[t].pt, hi[i].pt,
     strawTone(um, am, (ti === 2 ? .04 : 0) + (rand() - .5) * .04, sh),
     [x0, lo[i].u * H], [x1, lo[t].u * H], [x1, hi[t].u * H], [x0, hi[i].u * H]
    );
   }
  }
  if (tr.tuck) {
   const rim = rings[0];
   const inner = rim.map(v => plan.surfacePt(v.u + .012, v.a, -.014 * s));
   const dark = sampleSwath(st.ramp, .28);
   for (let i = 0; i < tr.N; i++) {
    const t = (i + 1) % tr.N;
    strawQuad(f, inner[i], inner[t], rim[t].pt, rim[i].pt, dark, [0, 0], [.2, 0], [.2, .1], [0, .1]);
   }
  }
 }
 if (topRing) {
  const apex = [leanX, leanY, H + .026 * s], col = sampleSwath(st.ramp, .82);
  for (let i = 0; i < topRing.length; i++) {
   f.face([topRing[i].pt, topRing[(i + 1) % topRing.length].pt, apex], col, [[0, 0], [.15, 0], [.08, .15]]);
  }
 }

 // Silhouette hold-down ropes & stones at LOD 1 (matched to LOD 2 angles)
 const rCount = min(4, ropeSpecs.length);
 for (let j = 0; j < rCount; j++) {
  const rp = ropeSpecs[floor(j * ropeSpecs.length / rCount)];
  const rPts = [.92, .70, .48, max(.12, rp.endU)].map(u => plan.surfacePt(u, rp.a, .010 * s, 0, true));
  pliedCord(f, rPts, .014 * s, st.hemp, 3, false, rp.ply);
  const end = rPts[rPts.length - 1];
  const sx = end[0] + cos(rp.a) * .030 * s, sy = end[1] + sin(rp.a) * .030 * s;
  const gz = f.g(sx, sy);
  const sz = max(gz + .035 * s, end[2] - .030 * s);
  fieldStone(f, sx, sy, sz, .070 * s, .058 * s, .046 * s, STONES[(j + idx) % STONES.length], seed + j * 97, 1);
 }
}
