// Radial altitude-aware woodland shadow window and far-range canopy projection.
// Coordinates are east, north and elevation in metres. Zero extra samplers on
// terrain/water (reuses already-bound groveShadeMap and groveRange).
export const shadeStep = 8;
export const shadeSpan = 128;

// Cast shadow fades radially from 34 m to 58 m, woodland floor from 32 m to 56 m.
// Max eye-to-grid-origin offset is 4 m per axis (4*sqrt(2) = 5.657 m Euclidean),
// leaving >2 m (and >0.34 m even under Euclidean bound + drift/wind) inside the
// 64 m atlas half-span so 8 m atlas scrolling never produces a visible step.
export const shadeReach = [34., 58., 32., 56.];
export const altitudeSpan = [36., 92.];
export const farCastScale = 8.8;
export const maxFlightLead = 20.;

const maxCornerOffset = .5 * shadeStep * Math.SQRT2;
if (shadeReach[1] + maxCornerOffset >= .5 * shadeSpan ||
    shadeReach[3] + maxCornerOffset >= .5 * shadeSpan) {
 throw Error('Shadow window exceeds atlas safe margin');
}
if (maxFlightLead >= shadeReach[0]) {
 throw Error('Flight shadow lead exceeds inner full-strength radius');
}

// Dynamic bin search margin for lightAt(eye). Covers the 64 m atlas half-span
// plus the longest projected crown tip even at low sunset sun (flat ~ 3.84 -> 145 m).
export function eveningSearchSpan(flat) {
 return Math.min(148, Math.max(112, Math.ceil(68 + 20 * flat)));
}

function smooth(a, b, x) {
 const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
 return t * t * (3 - 2 * t);
}

// Shared radial + altitude window chunk. Compatible with all vertex and fragment
// shaders (does not depend on eyePoint(); uses Three.js built-in cameraPosition
// for the vec3 overload, and safe zero-default uniform groveAloft for both).
export const shadeWindow = `
uniform vec2 groveEye;
uniform vec4 groveReach;
uniform vec2 groveAloft;
vec2 groveWindow(vec2 xy){
 float e=length(xy-groveEye);
 return (1.-smoothstep(groveReach.xz,groveReach.yw,vec2(e)))*(1.-groveAloft);
}
vec2 groveWindow(vec3 p){
 float e=length(p.xy-groveEye);
 float alt=1.-smoothstep(${altitudeSpan[0].toFixed(1)},${altitudeSpan[1].toFixed(1)},max(0.,cameraPosition.z-p.z));
 return (1.-smoothstep(groveReach.xz,groveReach.yw,vec2(e)))*min(1.-groveAloft,vec2(alt));
}
`;

// Near-atlas canopy shadow (1 sampler: groveShadeMap). Keeps exact proportionality
// with groveWindow(p.xy).x for shaders like groves-stone.js that divide by reach,
// and adds zero samplers for villages/craft/karst/sward/roadsigns/wildlife.
export const canopyShadow = `
uniform sampler2D groveShadeMap;
uniform vec2 groveCentre;
uniform vec3 groveDrift;
uniform float groveClock;
${shadeWindow}
float groveShadow(vec3 p){
 vec2 q=(p.xy-groveCentre)/128.;
 float edge=max(abs(q.x),abs(q.y));
 if(edge>=.5)return 1.;
 float reach=groveWindow(p).x;
 if(reach<=0.)return 1.;
 // The ground and the wind-swept herbs share this shadow. A filtered
 // second sample disturbs the light gaps, leaving the contact patch fixed.
 vec2 uv=q+.5+groveDrift.xy;
 vec2 shadeAndFoot=texture2D(groveShadeMap,uv).rg;
 float shade=shadeAndFoot.x;
 if(shade>.021&&shade<.74){
  float a=groveClock*1.53+dot(p.xy,vec2(.453,.182));
  vec2 wind=vec2(sin(a+.83*sin(p.y)),.35*cos(.75*a+p.x*1.345));
  shade=mix(shade,texture2D(groveShadeMap,uv+.00172*wind).r,.57);
 }
 float shadow=mix(.193*shadeAndFoot.y,shade,groveDrift.z);
 return 1.-reach*shadow;
}
`;

// Complementary near+far canopy shadow for surfaces extending beyond 58 m
// (terrain, lake shoreline, farm crops/fences). Reuses existing groveRange
// with six sun-directed taps and matches both daytime length/strength and
// nighttime contact occlusion without double darkening at any altitude.
export const canopyWorldShadow = `
uniform sampler2D groveShadeMap,groveRange;
uniform vec2 groveCentre,groveCast;
uniform vec3 groveDrift;
uniform vec4 groveUV;
uniform float groveClock;
${shadeWindow}
float groveNearSample(vec3 p){
 vec2 q=(p.xy-groveCentre)/128.;
 float edge=max(abs(q.x),abs(q.y));
 if(edge>=.5)return 0.;
 vec2 uv=q+.5+groveDrift.xy;
 vec2 shadeAndFoot=texture2D(groveShadeMap,uv).rg;
 float shade=shadeAndFoot.x;
 if(shade>.021&&shade<.74){
  float a=groveClock*1.53+dot(p.xy,vec2(.453,.182));
  vec2 wind=vec2(sin(a+.83*sin(p.y)),.35*cos(.75*a+p.x*1.345));
  shade=mix(shade,texture2D(groveShadeMap,uv+.00172*wind).r,.57);
 }
 return mix(.193*shadeAndFoot.y,shade,groveDrift.z);
}
float groveFarSample(vec3 p){
 vec2 uv=p.xy*groveUV.xy+groveUV.zw;
 vec2 stepUV=groveCast*groveUV.xy;
 float foot=texture2D(groveRange,uv).r;
 // Integrate along the projected crown. A maximum of isolated taps drew
 // a row of round shadows in open pastures when the sun was low.
 float c1=texture2D(groveRange,uv+.17*stepUV).g;
 float c2=texture2D(groveRange,uv+.34*stepUV).g;
 float c3=texture2D(groveRange,uv+.51*stepUV).g;
 float c4=texture2D(groveRange,uv+.68*stepUV).g;
 float c5=texture2D(groveRange,uv+.85*stepUV).g;
 float c6=texture2D(groveRange,uv+1.02*stepUV).g;
 float middle=max(c2+c3,max(c3+c4,c4+c5));
 float ends=max(.72*c1+.95*c2,.89*c5+.65*c6);
 float crown=.37*max(middle,ends)+.075*(c1+c2+c3+c4+c5+c6);
 float dayShade=min(.72,max(foot*.49,crown));
 return mix(.193*foot,dayShade,groveDrift.z);
}
float groveShadow(vec3 p){
 float reach=groveWindow(p).x;
 float nearAmt=reach>0.?groveNearSample(p):0.;
 float farAmt=reach<1.?groveFarSample(p):0.;
 return 1.-mix(farAmt,nearAmt,reach);
}
`;

export function shadeUniforms(U, T) {
 U.groveEye = {value: new T.Vector2(30000, 30000)};
 U.groveReach = {value: new T.Vector4(...shadeReach)};
 U.groveAloft = {value: new T.Vector2(0, 0)};
 return U.groveEye.value;
}

// Tracks camera motion to apply gentle forward lead during fast flight (>20 m/s)
// while keeping walking, sprinting, 180-deg turns and teleports strictly centred.
export function createShadowTracker() {
 let lastX = NaN, lastY = NaN, lastZ = NaN, lastT = NaN;
 let leadX = 0, leadY = 0;
 return function updateWoodShadow(U, eye, groundZ, ax, ay, timeSec = NaN) {
  const agl = Number.isFinite(groundZ) ? Math.max(0, eye.z - groundZ) : 0;
  const aloft = smooth(altitudeSpan[0], altitudeSpan[1], agl);
  if (U.groveAloft?.value) U.groveAloft.value.set(aloft, aloft);
  if (U.groveCast?.value) U.groveCast.value.set(farCastScale * ax, farCastScale * ay);

  const hasTime = Number.isFinite(timeSec);
  const dtRaw = hasTime && Number.isFinite(lastT) ? timeSec - lastT : 0;
  const samePose = Number.isFinite(lastX) &&
   Math.abs(eye.x - lastX) < 1e-6 &&
   Math.abs(eye.y - lastY) < 1e-6 &&
   Math.abs(eye.z - lastZ) < 1e-6;

  if (!Number.isFinite(lastX)) {
   leadX = 0; leadY = 0;
  } else if (!(samePose && dtRaw === 0)) {
   const dx = eye.x - lastX, dy = eye.y - lastY;
   const step = Math.hypot(dx, dy);
   // A map jump or a new view of a frozen moment carries no velocity.
   // In particular, do not inject a spurious lead on a short, paused cut.
   if (dtRaw <= 0 || dtRaw > 0.5 || step > Math.min(35, .45 + 125 * dtRaw)) {
    leadX = 0; leadY = 0;
   } else {
    const dt = Math.max(.001, dtRaw);
    const speed = step / dt;
    // Active only above sprint speed (>20 m/s) and attenuated as aloft -> 1.
    const gain = smooth(20, 60, speed) * maxFlightLead * (1 - aloft);
    const tx = step > 1e-4 ? (dx / step) * gain : 0;
    const ty = step > 1e-4 ? (dy / step) * gain : 0;
    const blend = 1 - Math.exp(-dt * 8.5);
    leadX += (tx - leadX) * blend;
    leadY += (ty - leadY) * blend;
   }
  }
  lastX = eye.x; lastY = eye.y; lastZ = eye.z;
  if (hasTime) lastT = timeSec;

  const focusX = eye.x + leadX;
  const focusY = eye.y + leadY;
  if (U.groveEye?.value) U.groveEye.value.set(focusX, focusY);
  const x0 = shadeStep * Math.round(focusX / shadeStep);
  const y0 = shadeStep * Math.round(focusY / shadeStep);
  const flat = Math.hypot(ax, ay);
  return {focusX, focusY, x0, y0, agl, aloft, leadX, leadY, searchSpan: eveningSearchSpan(flat)};
 };
}
