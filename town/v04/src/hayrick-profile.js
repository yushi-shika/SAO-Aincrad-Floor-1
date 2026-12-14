// Parametric multi-layer hayrick profile, weighted-rope compression channels
// (重りの筋), shingled course layout, and Adael working-sector no-bulge guard.
import {
 TAU, rngFor, clamp, sstep, wrapAngle, sampleSwath
} from './hayrick-kit.js';

const {PI, sin, cos, max, min, abs, exp, floor} = Math;

// Adael stands in Rick 0's local frame at (+0.596, +2.356), angle 1.323 rad.
// His right hand reaches da in [+1.3°, +7.6°], z in [0.90, 1.20] m; his head
// and shoulders span da in [-6°, +8.5°], z in [1.10, 1.72] m.
export const ADAEL_ANGLE = 1.323;

// Six overlapping shingled courses from ground-anchored skirt (裾) to cinched
// rain-cap crown (笠). Each course overlaps the one below by 8–9% of total
// height with gentle settled flare and a snug swath underside return so layers
// nestle into each other without jagged floating steps or dark cavities.
export const COURSE_DEFS = [
 // 0: Ground-anchored settled skirt (裾)
 {id: 'skirt', uBot: 0.00, uTop: 0.255, nr: 20, flare: .012, flute: .028, droop: 0.000, tuck: false, phase: 0.00, uvScaleX: 2.05},
 // 1: Lower belly lift (下胴) — Adael's hands work on this fluted face
 {id: 'lower', uBot: 0.165, uTop: 0.415, nr: 22, flare: .014, flute: .036, droop: .007, tuck: true, phase: 0.43, uvScaleX: 2.15},
 // 2: Mid compressed belly (中胴)
 {id: 'mid', uBot: 0.325, uTop: 0.565, nr: 18, flare: .014, flute: .032, droop: .008, tuck: true, phase: 0.89, uvScaleX: 2.15},
 // 3: Upper shoulder under girdle (肩)
 {id: 'shoulder', uBot: 0.475, uTop: 0.705, nr: 16, flare: .015, flute: .030, droop: .009, tuck: true, phase: 1.37, uvScaleX: 2.10},
 // 4: Lower combed rain-cap hood (笠・下段)
 {id: 'capLo', uBot: 0.620, uTop: 0.855, nr: 20, flare: .022, flute: .032, droop: .013, tuck: true, phase: 1.91, uvScaleX: 2.25},
 // 5: Upper cinched rain-cap crown (笠・上段)
 {id: 'capHi', uBot: 0.775, uTop: 1.000, nr: 13, flare: .015, flute: .028, droop: .009, tuck: true, phase: 2.47, uvScaleX: 2.10}
];

export function makeRickPlan(f, x, y, s, idx, st, seed) {
 const rand = rngFor(seed);
 const H = 2.45 * s * st.hScale;
 const R = .931 * s * st.rScale;

 // Consume the exact same four base phases first to preserve the exact
 // baseline radial silhouette envelope (critical for Adael's clearance!).
 const p2 = rand() * TAU, p3 = rand() * TAU, p5 = rand() * TAU, p7 = rand() * TAU;
 const leanX = st.lean[0] * s, leanY = st.lean[1] * s;

 // Pre-plan hold-down ropes so their weighted compression troughs (重りの筋)
 // are sculpted directly into every overlapping straw course below them.
 const ropeRand = rngFor(seed ^ 0x4f1bbcdc);
 const ropeSpecs = [];
 for (let j = 0; j < st.ropes; j++) {
  let a;
  if (st.ropeStyle === 'paired') {
   const pair = floor(j / 2), side = j % 2 ? 1 : -1;
   a = pair * PI * .5 + side * .17 + st.ropePhase;
  } else {
   a = TAU * j / st.ropes + st.ropePhase + (ropeRand() - .5) * .06;
  }
  const nearAdael = idx === 0 && cos(a - ADAEL_ANGLE) > .55;
  // On Rick 0, keep the foreground rope right beside Adael's right hand
  // (around +0.4° from Adael's center) so his hand works right beside the
  // cinched rope and fluted straw without sinking into a deep cavity.
  if (nearAdael) a = ADAEL_ANGLE + .007;
  const lowStone = nearAdael || st.ropeStyle === 'low' || (j % 3 === 1 && st.ropeStyle !== 'girdle');
  const endU = lowStone ? (.05 + ropeRand() * .03) : (.28 + ropeRand() * .13);
  const sway = (nearAdael ? .008 : .016) * (j % 2 ? 1 : -1);
  const stoneW = (.064 + .018 * ropeRand()) * s;
  const stoneD = (.052 + .016 * ropeRand()) * s;
  const stoneH = (.048 + .016 * ropeRand()) * s;
  ropeSpecs.push({
   j, a, nearAdael, lowStone, endU, sway, stoneW, stoneD, stoneH,
   ply: floor(ropeRand() * 110) + 1
  });
 }

 const girdleU = st.ropeStyle === 'girdle' ? .575 : st.ropeStyle === 'paired' ? .555 : null;
 const neckU = st.capStart + (1 - st.capStart) * .74;

 // Smooth horizontal girdle / diamond lacing height at angle a.
 function cinchUAt(a) {
  if (girdleU !== null) return girdleU + .008 * sin(a * st.ropes);
  if (st.ropeStyle === 'diamond') {
   const k = ropeSpecs.length;
   const uNorm = (((a - st.ropePhase) % TAU) + TAU) % TAU / TAU * k;
   const seg = floor(uNorm), frac = uNorm - seg;
   return seg % 2 ? .52 + .16 * frac : .68 - .16 * frac;
  }
  return -1;
 }

 // Exact baseline radial envelope (used both as base shape and as hard ceiling
 // in Adael's visible & working sector on Rick 0).
 function baseCoreRadius(u, a) {
  const uc = clamp(u, 0, 1);
  let r;
  if (uc < .05) {
   r = .96 + .14 * (uc / .05);
  } else if (uc < st.bellyZ) {
   const t = (uc - .05) / (st.bellyZ - .05);
   r = 1.10 + .052 * sin(t * PI * .78);
  } else {
   const t = (uc - st.bellyZ) / (1 - st.bellyZ);
   r = 1.125 * (1 - t ** st.peakPow) * .96 + .042 * (1 - t) + .046 * sin(t * PI) * (1 - t * .5);
  }
  const asym = (1 - .65 * uc * uc) * st.wobble * (
   .56 * cos(2 * a + p2) + .32 * sin(3 * a + p3) + .14 * cos(5 * a + p5 + uc * 1.8)
  );
  const ph = uc * st.tiers * TAU + .42 * sin(2 * a + p3) + .18 * cos(3 * a + p5);
  const env = sin(min(1, uc * 1.12) * PI) * (uc < st.capStart ? .95 : .18);
  const tier = st.tierAmp * env * (.66 * sin(ph) - .20 * sin(2 * ph));
  const underCap = -.026 * exp(-(((uc - (st.capStart - .025)) / .045) ** 2));
  return max(.034 * s, R * (r * (1 + asym) + tier + underCap));
 }

 // Real-data Adael no-bulge guard masks for Rick 0 (hand-sheaf.js, all 69 keys + SUB=8):
 // Entire body + sleeves + head/hat + both hands span da in [-7.0°, +7.5°].
 // guardMask: full 1.0 across |da| <= 12.6° (0.22 rad), fading smoothly to 0 by 29.8°
 //            (0.52 rad) so the camera-facing flank (da = +43.6°) keeps full straw & fringe.
 // workMask:  tight clearance over his hands/sleeves/head (|da| <= 11°..21°, z in [0.7, 1.85]m).
 // handTouch: exact hand contact patch beside the foreground vertical rope so both hands
 //            retain 3–7 mm contact with zero penetration.
 function adaelGuard(a) {
  if (idx !== 0) return 0;
  const da = abs(wrapAngle(a - ADAEL_ANGLE));
  return 1 - sstep(.22, .52, da);
 }
 function adaelWorkZone(u, a) {
  if (idx !== 0) return 0;
  const da = abs(wrapAngle(a - ADAEL_ANGLE));
  const ang = 1 - sstep(.18, .36, da);
  const ver = sstep(.13, .17, u) * (1 - sstep(.38, .47, u));
  return ang * ver;
 }
 function adaelHandPatch(u, a) {
  if (idx !== 0) return 0;
  const da = wrapAngle(a - (ADAEL_ANGLE + .065));
  const ang = 1 - sstep(.07, .18, abs(da));
  const ver = sstep(.17, .21, u) * (1 - sstep(.29, .35, u));
  return ang * ver;
 }

 // Weighted-rope vertical compression channels (重りの筋) and horizontal cinch
 // indentation (まとめ縄のくびれ). Returns {dr, shade} where dr < 0 indents
 // into the straw and shade in [0, 1] darkens the pressed channel.
 function ropeChannel(u, a) {
  let indent = 0, pillow = 0, shade = 0;
  const guard = adaelGuard(a);
  for (let i = 0; i < ropeSpecs.length; i++) {
   const rp = ropeSpecs[i];
   if (u < rp.endU - .04 || u > .95) continue;
   const span = max(.08, .93 - rp.endU);
   const t = clamp((.93 - u) / span, 0, 1);
   const ra = rp.a + rp.sway * sin(t * PI);
   const da = abs(wrapAngle(a - ra));
   if (da > .24) continue;
   const vEnv = sstep(rp.endU - .04, rp.endU + .04, u) * (1 - sstep(.84, .95, u));
   // Keep the foreground rope's channel crisp & narrow next to Adael's hand
   // so the rope visibly pinches the straw without pulling the hand patch away.
   const halfW = rp.nearAdael ? .034 : .056;
   const depth = rp.nearAdael ? .015 : .022;
   const g = exp(-((da / halfW) ** 2)) * vEnv;
   indent += depth * s * g;
   shade = max(shade, g);
   if (guard < .95) {
    const flank = exp(-(((da - .105) / .050) ** 2)) * vEnv * (1 - guard);
    pillow += .007 * s * flank;
   }
  }
  // Horizontal girdle or diamond cross-rope cinch groove
  const cu = cinchUAt(a);
  if (cu > 0) {
   const cg = exp(-(((u - cu) / .024) ** 2));
   indent += .017 * s * cg;
   shade = max(shade, cg * .88);
  }
  // Upper crown neck-lashing cinch
  const ng = exp(-(((u - neckU) / .022) ** 2));
  indent += .016 * s * ng;
  shade = max(shade, ng * .80);
  return {dr: pillow - indent, shade: min(1, shade)};
 }

 // Hard-enforced no-bulge ceiling on Rick 0 across Adael's entire visible field.
 // Accounts for droopZ so a drooping upper course edge can never protrude past
 // the baseline radius at its actual lowered z height!
 function applyAdaelCeiling(u, a, rr, extraMargin = 0, dz = 0) {
  const g = adaelGuard(a);
  if (g <= 0) return rr;
  const uActual = clamp(u + dz / H, 0, 1);
  const w = adaelWorkZone(uActual, a);
  const hp = adaelHandPatch(uActual, a);
  // Account for the old 28-gon baseline chord sag (~1.1cm) across Adael's
  // entire visible hemisphere (|da| <= 74°), while letting the exact hand
  // contact patch sit crisp and close (~1.8–2.8cm from fingertips).
  const chordSag = .0135 * g * (1 - .50 * hp);
  const margin = (extraMargin + chordSag + .0045 * w * (1 - .75 * hp)) * s;
  const rRef = min(baseCoreRadius(u, a), baseCoreRadius(uActual, a));
  const ceilR = rRef - margin;
  if (rr <= ceilR) return rr;
  return rr + (ceilR - rr) * g;
 }

 // Convert (u, a, radius, dz) into Rick local 3D coordinates, preserving the
 // exact terrain-following skirt anchor and gentle stack lean.
 function ptAtRadius(u, a, rr, dz = 0) {
  const rSafe = max(.012 * s, rr);
  const uc = clamp(u, 0, 1.02);
  const bend = uc * uc * .85 + .15 * uc;
  const px = rSafe * cos(a) + leanX * bend;
  const py = rSafe * sin(a) + leanY * bend;
  let pz;
  if (u <= 0) {
   pz = f.g(px, py) - .105 * s + dz;
  } else {
   const gw = max(0, 1 - uc / .38);
   const gOff = gw * gw * f.g(px, py);
   const waveZ = .016 * s * (.65 * sin(3 * a + p2 + uc * 2.8) + .35 * cos(5 * a + p5 - uc * 2.0)) * (1 - uc * .72);
   pz = gOff + uc * H + waveZ + dz;
  }
  return [px, py, pz];
 }

 // Reference outer surface point (includes rope channels and Adael no-bulge guard).
 function surfacePt(u, a, dr = 0, dz = 0, isRope = false) {
  const base = baseCoreRadius(u, a);
  const ch = ropeChannel(u, a);
  // Add gentle cap-hood step above capStart (suppressed in Adael's work zone)
  let capOut = 0, capDrop = 0;
  if (u >= st.capStart - .04) {
   const v = clamp((u - (st.capStart - .04)) / (1 - (st.capStart - .04)), 0, 1);
   const sc = 1 + .06 * sin(6 * a + p3) + .04 * cos(9 * a + p7);
   capOut = st.capOver * s * ((1 - v) ** 1.18) * sc * (1 - .70 * adaelGuard(a));
   capDrop = -.022 * s * ((1 - v) ** 1.6) * (.75 + .25 * sin(8 * a + p5));
  }
  let rr = base + ch.dr + capOut + dr;
  if (idx === 0) {
   // Even ropes (including their tube radius) in Adael's visible sector stay
   // strictly inside the baseline envelope!
   const margin = isRope ? .013 : .004;
   rr = applyAdaelCeiling(u, a, rr, margin, dz + capDrop);
  }
  return ptAtRadius(u, a, rr, dz + capDrop);
 }

 // Organic damp-to-dry, sun/shade, overhang & rope-groove tonal grading.
 function strawTone(u, a, jitter = 0, shadeBias = 0) {
  const sunBias = .062 * cos(a - 2.15);
  const patch = .044 * sin(3 * a + p2 + u * 3.6) + .032 * cos(7 * a + p5 - u * 2.6) + .022 * sin(11 * a + p7 + u * 1.7);
  const wetH = .42 + .08 * sin(3 * a + p3) + .04 * cos(5 * a + p5);
  const dry = clamp(u / wetH);
  const wetCurve = dry * dry * (3 - 2 * dry);
  const ch = ropeChannel(u, a);
  const t = .24 + .22 * wetCurve + .36 * u + sunBias + patch + jitter - shadeBias - .14 * ch.shade;
  return sampleSwath(st.ramp, t);
 }

 // Build per-course wisp plans once (deterministic) so overhangs, tufts,
 // bent stalks, and ropes can query the real fluted course surface!
 const coursePlans = COURSE_DEFS.map((cd, ci) => {
  const crand = rngFor(seed ^ Math.imul(ci + 1, 2654435761));
  const NR = cd.nr, M = NR * 2;
  const ang = new Float64Array(M);
  const amp = new Float64Array(M);
  const hemJ = new Float64Array(M);
  const midJ = new Float64Array(M);
  const twist = new Float64Array(M);
  const hue = new Float64Array(NR);
  const lift = new Float64Array(M);
  const kick = new Float64Array(M);

  for (let i = 0; i < NR; i++) {
   ang[2 * i] = cd.phase + TAU * (i + .46 * (crand() - .5)) / NR;
   // Ridges swell slightly; grooves carve distinctly inward for tactile relief!
   amp[2 * i] = .004 + .014 * crand();
   twist[2 * i] = (crand() - .5) * .065;
   hue[i] = (crand() - .5) * .09;
   // Soft organic hem undulation instead of sharp sawtooth zig-zag
   const hemWave = .0055 * sin(3 * ang[2 * i] + p2 + ci * 1.4) + .0035 * cos(5 * ang[2 * i] + p5 - ci * .9);
   hemJ[2 * i] = hemWave + (crand() - .5) * .009;
   midJ[2 * i] = (crand() - .5) * .030;
   // Consume the same RNG slots for skirt kick while keeping every skirt base grounded
   if (ci === 0 && crand() < .35) {
    crand(); // lift abolished: skirt stays firmly anchored in turf
    kick[2 * i] = (.010 + .018 * crand()) * s;
   }
  }
  for (let i = 0; i < NR; i++) {
   const a0 = ang[2 * i], a2 = ang[(2 * i + 2) % M] + (i === NR - 1 ? TAU : 0);
   ang[2 * i + 1] = a0 + (a2 - a0) * (.5 + .26 * (crand() - .5));
   // Grooves carve cleanly inward (never outward -> automatically Adael-safe!)
   amp[2 * i + 1] = -cd.flute * (.62 + .78 * crand());
   twist[2 * i + 1] = .5 * (twist[2 * i] + twist[(2 * i + 2) % M]);
   hemJ[2 * i + 1] = .5 * (hemJ[2 * i] + hemJ[(2 * i + 2) % M]) + .0015 + .0035 * crand();
   midJ[2 * i + 1] = .5 * (midJ[2 * i] + midJ[(2 * i + 2) % M]) + (crand() - .5) * .014;
  }

  // Compute exact 3D vertex for column j at vertical parameter q in [0, 1]
  // (0 = lower eave hem, 1 = upper tucked crown of this course).
  // `tuck` = true returns the underside shadow-return point inside the layer below.
  function evalCoursePt(j, q, isTuck = false) {
   const isGroove = (j & 1) === 1;
   const uSpan = cd.uTop - cd.uBot;
   let u;
   if (isTuck) {
    u = max(.015, cd.uBot + hemJ[j] + .008);
   } else if (ci === 0 && q === 0) {
    u = 0;
   } else if (ci === COURSE_DEFS.length - 1 && q === 1) {
    u = .992;
   } else {
    const jitter = q === 0 ? hemJ[j] : q < .99 ? midJ[j] * sin(q * PI) : 0;
    u = clamp(cd.uBot + uSpan * q + jitter, ci === 0 ? 0 : .02, .995);
   }
   const a = ang[j] + twist[j] * (1 - q);
   const baseR = baseCoreRadius(u, a);
   const ch = ropeChannel(u, a);
   const g = adaelGuard(a);

   const hp = adaelHandPatch(u, a);
   // Overhang flare peaks at the bottom eave (q=0) and tucks inward at the top (q=1)
   // so each course roofs cleanly over the course beneath it!
   const topTuckAmt = .010 + .014 * g;
   const topTuck = ci < COURSE_DEFS.length - 1 ? -topTuckAmt * s * (q ** 2.6) * (1 - .55 * hp) : 0;
   const flareScale = 1 - .66 * g;
   const eaveFlare = cd.flare * s * ((1 - q) ** 1.35) * flareScale;
   // Fluted ridge/groove relief; gently shallower right under Adael's fingertips
   // so his hand never hovers in a deep hollow while still reading tactile straw.
   const fluteEnv = .45 + .55 * (1 - .65 * q * q);
   const grooveScale = isGroove ? (1 - .68 * hp) : (1 - .55 * g);
   const fluteAmt = baseR * amp[j] * fluteEnv * grooveScale;
   const skirtKick = (ci === 0 && q === 0) ? kick[j] * (1 - g) : 0;
   let dr;
   if (isTuck) {
    // Follow the eave's fluted relief inward so tuckRow NEVER protrudes outside
    // a groove and NEVER opens a wide hollow step beneath a ridge.
    const eaveDr = eaveFlare + fluteAmt + ch.dr;
    dr = min(eaveDr - .015 * s, -.008 * s + min(0, fluteAmt * .82) + ch.dr);
   } else {
    dr = eaveFlare + topTuck + fluteAmt + ch.dr + skirtKick + (hp * .006 * s);
   }

   const droopZ = isTuck ? -.002 * s : -cd.droop * s * ((1 - q) ** 1.65) * (isGroove ? .65 : 1.08) * (1 - .55 * g);
   let rr = baseR + dr;
   if (idx === 0) {
    rr = applyAdaelCeiling(u, a, rr, isTuck ? .012 : .002, droopZ);
   }

   const pt = ptAtRadius(u, a, rr, droopZ);
   return {pt, u, a, ch, r: rr};
  }

  return {cd, ci, NR, M, ang, amp, hemJ, hue, evalCoursePt};
 });

 // Query the exact outermost shingled course surface radius at target height u
 // and azimuth a by matching real course heights z. Guarantees ropes, girdles,
 // knots, and lock roots seat tightly on the multi-layer straw without floating!
 function shingledPt(u, a, dr = 0, dz = 0, isRope = false) {
  const uc = clamp(u, 0, .995);
  const zTarget = ptAtRadius(uc, a, baseCoreRadius(uc, a), 0)[2];
  let bestR = -1;
  for (let c = 0; c < coursePlans.length; c++) {
   const cp = coursePlans[c], {cd, M, ang, evalCoursePt} = cp;
   if (uc < cd.uBot - .05 || uc > cd.uTop + .02) continue;
   const a0 = ang[0];
   const rel = ((a - a0) % TAU + TAU) % TAU;
   let j0 = M - 1, j1 = 0, frac = 0;
   for (let j = 0; j < M; j++) {
    const lo = ((ang[j] - a0) % TAU + TAU) % TAU;
    const hi = j === M - 1 ? TAU : ((ang[j + 1] - a0) % TAU + TAU) % TAU;
    if (rel >= lo && rel <= hi) {
     j0 = j; j1 = (j + 1) % M;
     frac = (rel - lo) / max(1e-6, hi - lo);
     break;
    }
   }
   const bot0 = evalCoursePt(j0, 0, false), bot1 = evalCoursePt(j1, 0, false);
   const top0 = evalCoursePt(j0, 1, false), top1 = evalCoursePt(j1, 1, false);
   const zLo = bot0.pt[2] * (1 - frac) + bot1.pt[2] * frac;
   const zHi = top0.pt[2] * (1 - frac) + top1.pt[2] * frac;
   if (zTarget < zLo - .005 || zTarget > zHi + .005) continue;
   const q = clamp((zTarget - zLo) / max(1e-4, zHi - zLo), 0, 1);
   const v0 = evalCoursePt(j0, q, false);
   const v1 = evalCoursePt(j1, q, false);
   const r = v0.r * (1 - frac) + v1.r * frac;
   if (r > bestR) bestR = r;
  }
  if (bestR < 0) return surfacePt(uc, a, dr, dz, isRope);
  let rr = bestR + dr;
  if (idx === 0) {
   const margin = isRope ? .012 : .007;
   rr = applyAdaelCeiling(uc, a, rr, margin, dz);
  }
  const bend = uc * uc * .85 + .15 * uc;
  const px = max(.012 * s, rr) * cos(a) + leanX * bend;
  const py = max(.012 * s, rr) * sin(a) + leanY * bend;
  return [px, py, zTarget + dz];
 }

 return {
  f, x, y, s, idx, st, seed, H, R,
  p2, p3, p5, p7, leanX, leanY,
  ropeSpecs, girdleU, neckU, cinchUAt,
  baseCoreRadius, adaelGuard, adaelWorkZone,
  ropeChannel, applyAdaelCeiling, ptAtRadius, surfacePt, shingledPt,
  strawTone, coursePlans
 };
}
