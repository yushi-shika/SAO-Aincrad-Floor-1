// Hand-stacked drying hayricks for the harvest yard.
// Four distinct drying stacks built from multi-layer shingled fluted straw
// courses, overhanging scalloped rain-cap hoods, curved folded straw locks,
// snapped stray stalks with golden wheat ears, helical-plied binding ropes
// seated in pressed weight grooves (重りの筋), cradled fieldstones, and
// terrain-hugging damp skirts. Preserves exact collision circles, existing
// craft.js material IDs, 3 LODs, and Adael's no-bulge working clearance.
import {STYLES, classifyStyle} from './hayrick-kit.js';
import {makeRickPlan} from './hayrick-profile.js';
import {buildShingledCourses, buildTuftsAndEars, buildBindingsAndGround, buildCoarseRick} from './hayrick-detail.js';

const {round, imul} = Math;

export function rick(k, x, y, s = 1) {
 const idx = classifyStyle(x, y, s);
 const st = STYLES[idx];
 const seed = (imul(round(x * 100), 374761393) ^ imul(round(y * 100), 668265263) ^ imul(round(s * 100), 1442695041) ^ (idx * 9187)) >>> 0;

 // Ground-seated local frame; collision circle matches baseline identically.
 const base = k.frame(x, y, 0, 0);
 const f = base.frame(0, 0, base.g(0, 0));
 f.circle(0, 0, 1.096 * s);
 if (!f.mark) return; // collision-only survey

 const d = k.detail;
 const plan = makeRickPlan(f, x, y, s, idx, st, seed);

 // Central timber stacking pole (心棒) at all LODs
 const poleTop = [plan.leanX * 1.12, plan.leanY * 1.12, st.poleH * s];
 const poleBase = [plan.leanX * .82, plan.leanY * .82, plan.H * .82];
 const poleN = d === 2 ? 7 : d === 1 ? 5 : 4;
 f.rod(poleBase, poleTop, st.poleR * s, st.poleMat, poleN, st.poleR * .70 * s);
 if (d === 2) {
  f.rod(
   [poleTop[0], poleTop[1], poleTop[2] - .010 * s],
   [poleTop[0] + .004 * s, poleTop[1] - .003 * s, poleTop[2] + .012 * s],
   st.poleR * .64 * s, st.cutMat, 7, st.poleR * .48 * s
  );
 }

 if (d < 2) {
  buildCoarseRick(plan, d);
  return;
 }

 buildShingledCourses(plan);
 buildTuftsAndEars(plan);
 buildBindingsAndGround(plan);
}
