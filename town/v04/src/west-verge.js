// A small roadside mowing clearing half-sunken in meadow grass inside the
// curve of road:forkWest (W4). Same tuple shape as lakeside-traces.js and
// watermarks.js; no atlas pin added, viewpoint stays inside reservation.
import {mowHollow} from './west-verge-hollow.js';

const deg = Math.PI / 180;

export const westVerge = [
 {
  id: 'field_mowhollow',
  name: '草に沈む刈り場',
  x: -517.0,
  y: 870.0,
  yaw: -118 * deg,
  radius: 11.5,
  view: [4.2, -5.8, -0.58, -0.14],
  note: '街道の曲がりの内側に、刈りかけの草の畝と低い干し掛け架が半ば草に沈んでいる。木歯の熊手と水差しの脇に、結びかけの麻縄が残っている。',
  build: mowHollow
 }
];

// Ground wear & grass-exclusion strips for worksoil.js, keyed by site id
// without "field_". Format: [half-width, wear, dampness, u0,v0, u1,v1, ...].
// Short end leads preserve inner-leg wear while keeping wild meadow grass
// creeping tightly up to the hurdle legs, bench chocks, stakes and swaths.
export const westRoutes = {
 mowhollow: [
  // Outbound road-verge foot crease peeling softly off road:forkWest past entry stone to rake & hurdle
  [0.26, 0.64, 0.16, 6.2, -6.4, 5.2, -5.5, 4.0, -4.4, 2.7, -3.7, 1.8, -3.2, 1.1, -2.8],
  // Return road-verge foot crease peeling off the SW curve past cobble to rest bench & basket
  [0.26, 0.62, 0.18, 5.8, 6.2, 4.9, 5.4, 3.8, 4.5, 2.4, 3.9, 1.4, 3.6, 0.6, 3.4],
  // Under & immediately around the drying hurdle (suppresses wild grass poking through low draped hay)
  [0.64, 0.76, 0.28, 1.05, -4.55, 0.85, -3.95, 0.40, -2.60, -0.05, -1.25, -0.25, -0.65],
  // Work lane connecting hurdle front to rest bench and stone/basket corner
  [0.34, 0.66, 0.20, 1.45, -2.55, 1.42, -1.40, 1.32, 0.15, 1.15, 1.65, 0.85, 2.85, 0.45, 3.45],
  // Footing under the rest bench, stone pad and overflowing willow basket
  [0.54, 0.72, 0.26, 1.55, 2.95, 1.05, 3.15, 0.25, 3.48, -0.45, 3.85, -1.05, 3.72, -1.35, 3.60],
  // Narrow mown strips directly under the three curved grass swaths (grass stays alive between them)
  [0.44, 0.62, 0.22, 1.12, -0.70, 0.85, -0.25, 0.42, 0.55, -0.08, 1.35, -0.52, 2.08, -0.78, 2.52],
  [0.46, 0.62, 0.24, -1.22, -3.95, -1.38, -3.35, -1.72, -1.95, -2.12, -0.45, -2.28, 1.10, -1.96, 2.48, -1.72, 3.02],
  [0.40, 0.58, 0.24, -3.22, -2.12, -3.48, -1.55, -3.98, -0.15, -4.28, 1.32, -3.96, 2.68, -3.76, 3.22],
  // Small mown pad under the low haycock at the SE floor corner
  [0.62, 0.68, 0.26, -3.65, -3.95, -3.30, -3.68, -3.00, -3.42, -2.65, -3.15],
  // Short mown patch under the two bound sheaves beside the outbound hurdle end
  [0.44, 0.66, 0.22, 1.85, -3.05, 2.15, -3.35, 2.65, -4.08, 2.95, -4.45]
 ]
};
