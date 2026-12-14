// Quiet weathered stone remnants for two understated stretches (W2 and W5):
// a low mossy field-boundary cobble row on the SE plain shelf, and collapsed
// forest-edge limestone masonry north of the eastern ruins.
// Same tuple shape as lakeside-traces.js / watermarks.js; no atlas pin added.
import {fieldBoundary} from './boundary-remnants-field.js';
import {ruinVerge} from './boundary-remnants-ruin.js';

const deg = Math.PI / 180;

export const boundaryRemnants = [
 {
  id: 'field_fieldbound',
  name: '古びた畑境の石列',
  x: 179.0,
  y: 635.5,
  yaw: -18 * deg,
  radius: 13.5,
  view: [-5.8, -1.6, 78 * deg, -6 * deg],
  note: '昔の畝境から拾い集めた小石の列が、苔に沈みながら二か所で途切れている。曲がりの角石だけが草の丈よりわずかに高い。',
  build: fieldBoundary
 },
 {
  id: 'field_ruinverge',
  name: '林縁の崩れた石列',
  x: 1065.6,
  y: 2334.7,
  yaw: 129 * deg,
  radius: 8.5,
  view: [4.6, -4.4, -46 * deg, -6 * deg],
  note: '東の遺跡と同じ石灰岩の低い縁石が、林縁の苔に半ば埋まっている。脇の街道を南へたどると遺跡へ出る。',
  build: ruinVerge
 }
];

// Narrow grass-exclusion & damp-seam soil strips for worksoil.js, keyed by
// site id without "field_". Format: [half-width, wear, dampness, u0,v0, ...].
// Short lead segments at both ends ensure full inner-leg strength without wide
// bare patches, keeping meadow and forest grass hugging the stone edges.
export const boundaryRemnantRoutes = {
 fieldbound: [
  // Narrow stone-bed strip closely following spineX(v) under SE cobble run (v = -8.6 .. -3.8)
  [.44, .74, .34, -.64,-9.2, -.59,-8.5, -.52,-7.0, -.42,-5.5, -.28,-4.2, -.20,-3.4],
  // Faint narrow foot-crease threading the main walkable breach (v = -3.6 .. -1.0)
  [.24, .54, .18, -1.8,-2.3, -.9,-2.2, -.05,-2.15, .9,-2.1, 1.8,-2.0],
  // Narrow stone-bed strip under headland corner boulder & central run (v = -0.7 .. +4.6)
  [.46, .76, .38, .02,-1.1, .09,-.5, .28,1.0, .30,2.5, .17,4.0, .06,4.7, -.02,5.2],
  // Narrow stone-bed strip under NW fading remnant (v = +7.3 .. +9.6)
  [.38, .68, .32, -.16,6.8, -.16,7.4, -.16,8.5, -.23,9.5, -.30,10.1]
 ],
 ruinverge: [
  // Narrow damp stone-bed under the retaining kerb (v = -5.4 .. +0.6)
  [.44, .74, .50, -.28,-5.9, -.26,-5.2, -.18,-3.4, -.04,-1.7, .12,.1, .16,.7],
  // Narrow bed under the slid coping block on the road-facing verge
  [.34, .68, .44, .62,-.75, .92,-.55, 1.18,-.38, 1.48,-.22],
  // Narrow bed under the square plinth stub and the fallen half-buried fluted drum
  [.50, .76, .54, -1.35,2.92, -.78,2.95, -.05,3.10, .62,3.25, 1.15,3.45],
  // Narrow bed under the two tumbled arch/coping blocks SE of the drum
  [.38, .66, .46, -.22,5.08, .14,4.92, .72,4.78, 1.18,4.65, 1.54,4.55]
 ]
};
