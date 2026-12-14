// Lake wind streaks ("cat's paws"), crossing non-river wave spectra,
// shallow littoral sloshing and optional per-floating-leaf capillary ripples.
// Shared constants keep the GLSL surface model and offline Node checks aligned.

export const LAKE_LEAF_NODES = 24;

export const LAKE_WIND_CONFIG = Object.freeze({
 // Matches lacustrine-light.js reed bend (.943,.332) and survey lee (.94,.34).
 windDir: [0.938, 0.347],
 crossDir: [-0.347, 0.938],
 // Gust envelope propagation speeds along windDir (m/s), aligned with
 // lacustrine-light.js reed gusts (1.558 / 0.4335 = 3.59 m/s).
 gustSpeeds: { front: 3.10, ribbon: 2.64, puff: 2.15 },
 // Crossing wave phase speeds (m/s) chosen so net optical drift cancels
 // while waves interfere and shimmer locally rather than flowing like a river.
 waveSpeeds: { chopA: 0.218, chopB: 0.216, chopBack: 0.212, ripA: 0.231, ripB: 0.205, fineA: 0.160, fineB: 0.162 },
 // Shallow littoral slosh and floating-leaf bobbing angular frequency (rad/s),
 // synchronized with lacustrine-light.js pad bobbing (2.07 rad/s -> T = 3.035 s).
 sloshOmega: 2.07,
 sloshEbbOmega: 1.82,
 sloshBreathOmega: 1.29,
 sloshK: 4.8,
 leafNodes: LAKE_LEAF_NODES,
});

// Zero-sampler per-leaf uniform declarations for #ifdef LAKE.
// When unbound by the host, WebGL2 initializes vec4 uniforms to zero so the
// per-leaf loop is skipped cleanly with zero cost and zero sampler overhead.
export const lakeLeafUniforms = `
#define LAKE_LEAF_NODES ${LAKE_LEAF_NODES}
uniform vec4 lakeLeafField;
uniform vec4 lakeLeafNodes[LAKE_LEAF_NODES];
`;

// Core lake wind-streak, crossing-wave and littoral-slosh GLSL helpers.
// Uses only existing uniforms (wearTex, sceneTime, earth) inside #ifdef LAKE.
export const lakeWindField = `
// Evaluate travelling wind-gust streaks ("cat's paws") along the shared lake
// wind axis (0.938, 0.347). Returns:
//   x: windBand (0 = glassy lee lane, 1 = active ruffled wind streak)
//   y: streakCore (inner glistening capillary ribbon)
//   z: front (broad low-frequency gust field)
//   w: ribbon (elongated wind-streak field)
vec4 lakeWindState(vec2 v, float t, float depth, vec2 bankVec, float fetch) {
 float front = texture(wearTex, vec3(v * vec2(.0042, .0076) - vec2(.0130 * t, .0011 * t), .19 + .016 * t)).r;
 vec2 meander = vec2(0., (front - .5) * .115);
 float ribbon = texture(wearTex, vec3(v * vec2(.0076, .0355) - vec2(.0201 * t, -.0018 * t) + meander, .63 - .022 * t)).r;
 vec2 vPuff = mat2(.985, .174, -.174, .985) * v;
 float puff = texture(wearTex, vec3(vPuff * vec2(.0185, .064) - vec2(.0398 * t, .0032 * t) + (ribbon - .5) * .09, .37 + .031 * t)).r;
 // Shelter near an upwind bank (earth.gb points from water towards shore).
 float bankLen = length(bankVec);
 float upwind = clamp(-dot(bankVec, vec2(.938, .347)) / max(.015, bankLen), 0., 1.) * smoothstep(.015, .11, bankLen);
 float shelter = 1. - .52 * upwind * (1. - smoothstep(.12, 1.85, depth));
 // wearTex averages ~0.491 (std ~0.102); the 3-band blend has std ~0.061.
 float rawBand = .34 * front + .44 * ribbon + .22 * puff;
 float windBand = smoothstep(.405, .585, rawBand) * shelter * fetch;
 float streakCore = smoothstep(.462, .612, .54 * ribbon + .46 * puff) * shelter * fetch;
 return vec4(windBand, streakCore, front, ribbon);
}

// Crossing and counter-reflected broad lake chop. Forward oblique waves (+32/-35 deg)
// balance a counter-reflected basin component (+156 deg) plus in-place 3-D phase
// morphing so the water heaves locally instead of scrolling like a river.
vec2 lakeChopSlope(vec2 v, float t, vec2 bend) {
 vec2 vA = mat2(.848, .530, -.530, .848) * v;
 vec2 vB = mat2(.819, -.574, .574, .819) * v;
 vec2 vC = mat2(-.914, .407, -.407, -.914) * v;
 float sA = texture(wearTex, vec3(vA * vec2(.078, .036) - vec2(.017 * t, .003 * t) + .16 * bend, .14 + .032 * t)).r - .5;
 float sB = texture(wearTex, vec3(vB * vec2(.074, .039) - vec2(.016 * t, -.003 * t) - .14 * bend, .47 - .029 * t)).r - .5;
 float sC = texture(wearTex, vec3(vC * vec2(.066, .048) - vec2(.014 * t, .002 * t) + .11 * bend.yx, .79 + .026 * t)).r - .5;
 return vec2(.24 * (sA + sB) - .19 * sC, .17 * (sA - sB) + .10 * sC);
}

// Short gravity-capillary wind ripples woken up inside passing gusts.
// Counter-oblique crossing trains (+30 deg and -144 deg) plus weak standing
// diamond interference prevent unidirectional river-like texture scrolling.
vec2 lakeShortRipples(vec2 v, float t, vec2 chop, float detail) {
 if (detail <= .001) return vec2(0.);
 vec2 rA = mat2(.866, .500, -.500, .866) * v;
 vec2 rB = mat2(-.809, -.588, .588, -.809) * v;
 float wA = texture(wearTex, vec3(rA * vec2(.355, .148) + .18 * chop - vec2(.082 * t, .012 * t), .31 - .094 * t)).r - .5;
 float wB = texture(wearTex, vec3(rB * vec2(.332, .162) - .17 * chop.yx - vec2(.068 * t, -.014 * t), .76 + .098 * t)).r - .5;
 // Standing-crossing interference prevents ruler-straight parallel wave stripes.
 float standX = sin(dot(v, vec2(10.8, 2.9)) + 11. * chop.x + 3.4 * wA - 2.45 * t)
              * cos(dot(v, vec2(7.4, -8.3)) + 9. * chop.y + 2.8 * wB + 2.38 * t);
 float standY = sin(dot(v, vec2(6.2, -9.7)) + 10. * chop.y + 3.1 * wB - 2.24 * t)
              * cos(dot(v, vec2(9.1, 5.6)) + 8. * chop.x - 2.7 * wA + 2.15 * t);
 vec2 rip = vec2(.34 * (wA - .92 * wB) + .018 * standX, .23 * (wA + .92 * wB) + .013 * standY);
 return rip * detail;
}

// Near-field counter-crossing capillary micro-ripples (6..16 cm scale).
// Opposing oblique directions (+38 deg and +139 deg) cancel net horizontal drift.
vec2 lakeFineCapillary(vec2 v, float t, vec2 chop, vec2 rip, float closeCap) {
 if (closeCap <= .001) return vec2(0.);
 vec2 skin = v + .075 * chop + .024 * rip;
 vec2 fA = mat2(.788, .616, -.616, .788) * skin;
 vec2 fB = mat2(-.755, .656, -.656, -.755) * skin;
 float a = textureLod(wearTex, vec3(fA * vec2(1.62, .94) - vec2(.26, -.05) * t, .28 - .15 * t), .42).r - .5;
 float b = textureLod(wearTex, vec3(fB * vec2(1.48, 1.04) - vec2(.24, .06) * t, .64 + .14 * t), .42).r - .5;
 return vec2(.152 * (a - .82 * b), .108 * (a + .86 * b)) * closeCap;
}

`;

// Optional per-floating-leaf concentric meniscus, sway push and lee calming.
// Returns vec4(slopeV.x, slopeV.y, leeCalm, rimSheen).
export const lakeLeafRipples = `
vec4 lakeLeafMotion(vec2 pxy, float t, float depth, float d, float width) {
 vec2 delta = pxy - lakeLeafField.xy;
 if (lakeLeafField.w < .5 || d > 24. || depth > 1.75 || dot(delta, delta) > lakeLeafField.z) {
  return vec4(0.);
 }
 float leafAA = (1. - smoothstep(8., 24., d)) * (1. - smoothstep(.008, .038, width));
 if (leafAA <= .001) return vec4(0.);
 vec2 accSlope = vec2(0.);
 float leeCalm = 0.;
 float rimSheen = 0.;
 for (int i = 0; i < LAKE_LEAF_NODES; i++) {
  if (float(i) >= lakeLeafField.w - .5) break;
  vec4 lf = lakeLeafNodes[i];
  float bob = dot(lf.xy, vec2(2.77, .672)) - 2.07 * t;
  vec2 sway = vec2(.016 * cos(bob * .36), .012 * sin(bob * .43));
  vec2 swayVel = vec2(-.00576 * sin(bob * .36), .00516 * cos(bob * .43));
  vec2 rel = pxy - (lf.xy + sway);
  float r2 = dot(rel, rel);
  float outer = lf.z + .58;
  if (r2 >= outer * outer || r2 < .0004) continue;
  float dist = sqrt(r2);
  float gap = dist - lf.z * .94;
  if (gap < -.03) continue;
  vec2 radial = rel / dist;
  float env = smoothstep(-.02, .032, gap) * exp(-max(0., gap) * 4.2) * (1. - smoothstep(.34, .58, gap));
  float ph = lf.w * 6.2831853;
  float ringOut = 44. * gap - 6.21 * t + ph + .55 * sin(bob);
  float ringBack = 28. * gap + 2.07 * t - ph * .67;
  float ring = (.58 * cos(ringOut) + .42 * cos(ringBack)) * (.72 + .28 * sin(bob + ph));
  float push = dot(radial, swayVel) * 145. * exp(-max(0., gap) * 11.);
  float amp = (.074 * ring + .046 * push) * env;
  vec2 radV = mat2(.938, -.347, .347, .938) * radial;
  accSlope += radV * amp;
  float lee = smoothstep(-.1, .85, dot(radial, vec2(.938, .347))) * exp(-max(0., gap) * 3.8);
  leeCalm = max(leeCalm, lee * .34);
  rimSheen = max(rimSheen, smoothstep(-.01, .025, gap) * exp(-max(0., gap) * 13.) * (.55 + .45 * max(0., ring)));
 }
 return vec4(clamp(accSlope * leafAA, vec2(-.14), vec2(.14)), leeCalm, rimSheen * leafAA);
}
`;
