// Living facial vertex deformation and exact 24-bit instance packing inside
// `motion.w` (`pose[19]`). Zero new attributes, uniforms, textures, or samplers.
//
// Bit layout in `motion.w` (exact non-negative integer in [0, 16,777,215] < 2^24):
//   bits  0..1  (2 bits): original stance mode (0=stand, 1=walk, 2=sit)  [STRICT]
//   bits  2..6  (5 bits): eyeYaw   [-15..+15] + 16 -> [-18°, +18°] (1.2° step)
//   bits  7..11 (5 bits): eyePitch [-15..+15] + 16 -> [-15°, +24°] (1° near centre, 2° down past 6°)
//   bits 12..15 (4 bits): smile    [  0..15 ]      -> [ 0.0, 1.0 ] (corners + cheeks + Duchenne lower lid)
//   bits 16..19 (4 bits): brow     [ -7..+7 ] + 8  -> [-1.0, +1.0] (-1 knit/focus, +1 warm lift)
//   bits 20..23 (4 bits): mouth    [  0..15 ]      -> [ 0.0, 1.0 ] (restrained speech opening, <=2.4mm)
//
// CRITICAL IEEE 754 float32 rule:
//   Integers in [2^23, 2^24) have ULP = 1.0, so `v + 0.5` rounds odd integers UP
//   (corrupting bit 0 = stance mode!). Never add 0.5 when decoding: convert
//   directly with `uint(max(0., motion.w))` in GLSL and `Math.trunc(w) >>> 0` in JS.
//   Legacy values 0, 1, 2 (< 4) decode as neutral expression with mode preserved.

export const eyeReach={
 yaw:0.314159265,      // ±18°
 pitch:Math.PI/12,    // six fine downward steps, then nine at double pitch
 pitchUp:0.191986218,  // -11° comfortable upward ocular limit
 pitchDown:Math.PI*24/180 // close work with lowered lids
};

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const roundClamp=(v,lo,hi)=>clamp(Math.round(v),lo,hi);

// Exact 24-bit integer pack into `motion.w` (bits 0..1 = original mode).
// Neutral expression collapses to raw `mode` (0/1/2) for GPU early-out.
export function packFace(mode,eyeYaw=0,eyePitch=0,smile=0,brow=0,mouth=0){
 const m=mode&3;
 const ey=roundClamp(eyeYaw/eyeReach.yaw*15,-15,15)+16;     // 1..31 (16 = 0)
 const degrees=eyePitch/eyeReach.pitch*15;
 const ep=roundClamp(degrees>6?3+.5*degrees:degrees,-15,15)+16; // 1..31 (16 = 0)
 const sm=roundClamp(smile*15,0,15);                        // 0..15
 const br=roundClamp(brow*7,-7,7)+8;                        // 1..15 (8 = 0)
 const mo=roundClamp(mouth*15,0,15);                        // 0..15
 if(ey===16&&ep===16&&sm===0&&br===8&&mo===0)return m;
 return (m|(ey<<2)|(ep<<7)|(sm<<12)|(br<<16)|(mo<<20))>>>0;
}

// Exact integer decode (zero +0.5 rounding, float32-safe across all 2^24 values).
export function unpackFace(w,out={}){
 const bits=w>0?Math.trunc(w)>>>0:0;
 out.mode=bits&3;
 if(bits<4){
  out.eyeYaw=out.eyePitch=out.smile=out.brow=out.mouth=0;
  return out;
 }
 const ey=(bits>>>2)&31;
 const ep=(bits>>>7)&31;
 const sm=(bits>>>12)&15;
 const br=(bits>>>16)&15;
 const mo=(bits>>>20)&15;
 out.eyeYaw=(ey-16)/15*eyeReach.yaw;
 out.eyePitch=(ep-16+Math.max(0,ep-22))/15*eyeReach.pitch;
 out.smile=sm/15;
 out.brow=(br-8)/7;
 out.mouth=mo/15;
 return out;
}

// Surveyed per-rig rest-space facial landmarks across all 10 wardrobe meshes
// (unit height H=1, Z-up, face toward -Y). Strictly sorted by `pelvis` (`motion.y`).
// Adjacent pelvis separation >= 0.000172 (~1000x float32 epsilon) -> 427/427 exact lookup.
export const rigLandmarks=Object.freeze([
 // name,      pelvis,   eyeX,   eyeY,    eyeZ,   browZ,  slitY,   slitZ,  cornerX, browMtl, skinMtl, beardMtl
 Object.freeze(['umbrella', 0.522622, 0.0178, -0.0704, 0.9310, 0.9387, -0.0882, 0.8926, 0.0150, 365, 364, 0]),
 Object.freeze(['damask',   0.523858, 0.0177, -0.0702, 0.9331, 0.9412, -0.0885, 0.8952, 0.0155, 327, 326, 0]),
 Object.freeze(['linen',    0.524542, 0.0178, -0.0755, 0.9310, 0.9388, -0.0928, 0.8931, 0.0154, 342, 341, 0]),
 Object.freeze(['wicker',   0.525676, 0.0178, -0.0729, 0.9351, 0.9430, -0.0902, 0.8971, 0.0160, 316, 315, 0]),
 Object.freeze(['jar',      0.526757, 0.0174, -0.0709, 0.9369, 0.9450, -0.0914, 0.8996, 0.0149, 352, 351, 0]),
 Object.freeze(['tallhat',  0.542376, 0.0169, -0.0717, 0.9353, 0.9402, -0.0858, 0.8937, 0.0155, 359, 358, 0]),
 Object.freeze(['fish',     0.542888, 0.0169, -0.0724, 0.9378, 0.9427, -0.0868, 0.8964, 0.0140, 372, 371, 0]),
 Object.freeze(['apron',    0.546511, 0.0167, -0.0713, 0.9352, 0.9396, -0.0842, 0.8942, 0.0143, 379, 378, 381]),
 Object.freeze(['verger',   0.548845, 0.0168, -0.0699, 0.9325, 0.9367, -0.0821, 0.8907, 0.0158, 302, 300, 305]),
 Object.freeze(['weaver',   0.549016, 0.0169, -0.0706, 0.9364, 0.9407, -0.0837, 0.8948, 0.0161, 333, 332, 335]),
]);

export function rigLandmarkOf(pelvis){
 if(pelvis<.52324)return rigLandmarks[0];
 if(pelvis<.52420)return rigLandmarks[1];
 if(pelvis<.52511)return rigLandmarks[2];
 if(pelvis<.52622)return rigLandmarks[3];
 if(pelvis<.53457)return rigLandmarks[4];
 if(pelvis<.54263)return rigLandmarks[5];
 if(pelvis<.54470)return rigLandmarks[6];
 if(pelvis<.54768)return rigLandmarks[7];
 if(pelvis<.54893)return rigLandmarks[8];
 return rigLandmarks[9];
}

const yawStep=(eyeReach.yaw/15).toFixed(7);
const pitchStep=(eyeReach.pitch/15).toFixed(7);

// Fragment-stage matching input declarations (for sibling fragment shader hook in
// `materials.js` / `resident-detail.js` inside `#ifdef PERSON`).
export const faceInputs=`
flat in highp vec4 faceState; // x:smile, y:brow, z:mouth, w:lidClose
flat in highp vec4 faceMark;  // x:eyeX, y:eyeY, z:eyeZ, w:slitZ
`;

// Vertex-stage GLSL block for `S/deform.js` inside `#ifdef PERSON`, placed after
// `headTurn` and before `dress()`.
// Parent hook in `S/deform.js`:
//   1) Import `{faceVertex}` from `./expression-glsl.js` and insert `${faceVertex}` after `${headTurn}`.
//   2) Inside `dress()`, replace the 3 `motion.w` checks with `stanceMode()`:
//      `motion.w<.5` -> `stanceMode()<.5`, `motion.w==1.` -> `stanceMode()==1.`, `motion.w==2.` -> `stanceMode()==2.`.
//   3) In `main()` `#ifdef PERSON`:
//      `habitRest=p;expressFace(p,n,mtl);silhouette(p,n,tintKey.rgb,scalePhase.x);`
export const faceVertex=`
flat out highp vec4 faceState;
flat out highp vec4 faceMark;
highp uint faceBits(){return uint(max(0.,motion.w));}
float stanceMode(){return float(faceBits()&3u);}
bool isBrowMtl(int m){
 return m==302||m==316||m==327||m==333||m==342||m==352||m==359||m==365||m==372||m==379;
}
bool isBeardMtl(int m){return m==305||m==335||m==381;}
bool isSkinMtl(int m){
 return m==300||m==315||m==326||m==332||m==341||m==351||m==358||m==364||m==371||m==378;
}
// Exact per-rig rest landmarks keyed by pelvis height (motion.y).
void rigFaceMarks(float pel,out vec3 eyeC,out vec3 mouthC,out float browZ){
 if(pel<.52324){eyeC=vec3(.0178,-.0704,.9310);mouthC=vec3(.0150,-.0882,.8926);browZ=.9387;}      // umbrella
 else if(pel<.52420){eyeC=vec3(.0177,-.0702,.9331);mouthC=vec3(.0155,-.0885,.8952);browZ=.9412;} // damask
 else if(pel<.52511){eyeC=vec3(.0178,-.0755,.9310);mouthC=vec3(.0154,-.0928,.8931);browZ=.9388;} // linen
 else if(pel<.52622){eyeC=vec3(.0178,-.0729,.9351);mouthC=vec3(.0160,-.0902,.8971);browZ=.9430;} // wicker
 else if(pel<.53457){eyeC=vec3(.0174,-.0709,.9369);mouthC=vec3(.0149,-.0914,.8996);browZ=.9450;} // jar
 else if(pel<.54263){eyeC=vec3(.0169,-.0717,.9353);mouthC=vec3(.0155,-.0858,.8937);browZ=.9402;} // tallhat
 else if(pel<.54470){eyeC=vec3(.0169,-.0724,.9378);mouthC=vec3(.0140,-.0868,.8964);browZ=.9427;} // fish
 else if(pel<.54768){eyeC=vec3(.0167,-.0713,.9352);mouthC=vec3(.0143,-.0842,.8942);browZ=.9396;} // apron
 else if(pel<.54893){eyeC=vec3(.0168,-.0699,.9325);mouthC=vec3(.0158,-.0821,.8907);browZ=.9367;} // verger
 else{eyeC=vec3(.0169,-.0706,.9364);mouthC=vec3(.0161,-.0837,.8948);browZ=.9407;}                // weaver
}
void expressFace(inout vec3 p,inout vec3 n,int m){
 vec3 eyeC,mouthC;
 float browZ;
 rigFaceMarks(motion.y,eyeC,mouthC,browZ);
 float lid=lidClose();
 highp uint bits=faceBits();
 if(bits<4u&&m==301&&nearCode()>.0)bits=uint(16*4+16*128+8*65536);
 if(bits<4u){
  faceState=vec4(0.,0.,0.,lid);
  faceMark=vec4(eyeC,mouthC.z);
  return;
 }
 float eyeYaw=(float((bits>>2u)&31u)-16.)*${yawStep};
 float dp=float((bits>>7u)&31u)-16.;
 float eyePitch=(dp+max(0.,dp-6.))*${pitchStep};
 float smile=float((bits>>12u)&15u)/15.;
 float brow=(float((bits>>16u)&15u)-8.)/7.;
 float mouth=float((bits>>20u)&15u)/15.;
 faceState=vec4(smile,brow,mouth,lid);
 faceMark=vec4(eyeC,mouthC.z);
 if(p.z<.835)return;
 // 1. Rigid spherical eyeball rotation (mtl==301) around exact socket center.
 if(m==301){
  eyeYaw+=p.x>=0.?-nearAngle():nearAngle();
  if(abs(eyeYaw)+abs(eyePitch)>1.e-4){
   vec3 ctr=vec3(p.x>=0.?eyeC.x:-eyeC.x,eyeC.y,eyeC.z);
   vec3 r=p-ctr;
   // Pitch about +X (positive looks down: -Y rotates toward -Z).
   float cp=cos(eyePitch),sp=sin(eyePitch);
   vec3 r1=vec3(r.x,r.y*cp-r.z*sp,r.y*sp+r.z*cp);
   vec3 n1=vec3(n.x,n.y*cp-n.z*sp,n.y*sp+n.z*cp);
   // Yaw about +Z (positive looks toward person's left +X).
   float cy=cos(eyeYaw),sy=sin(eyeYaw);
   vec3 r2=vec3(r1.x*cy-r1.y*sy,r1.x*sy+r1.y*cy,r1.z);
   vec3 n2=vec3(n1.x*cy-n1.y*sy,n1.x*sy+n1.y*cy,n1.z);
   p=ctr+r2;n=normalize(n2);
  }
  return;
 }
 bool skin=isSkinMtl(m),brw=isBrowMtl(m),brd=isBeardMtl(m),lash=m==303;
 if(!(skin||brw||brd||lash))return;
 float front=1.-smoothstep(-.064,-.042,p.y);
 if(front<=0.)return;
 float ax=abs(p.x),sx=p.x>=0.?1.:-1.;
 // Lower eyelashes (disconnected island with zero blink morph) track lower eyelid
 // during smile; upper eyelashes stay 100% blink-driven.
 if(lash){
  if(smile>1.e-4){
   vec3 bOff=unpackBytes(costume).xyz-128.;
   if(dot(bOff,bOff)<.5){
    float wCheek=exp(-sq((ax-.025)/.017)-sq((p.z-(mouthC.z+.018))/.015))*front;
    p.z+=wCheek*.00085*smile;
    p.y-=wCheek*.00042*smile;
    float belowRim=1.-smoothstep(eyeC.z-.0110,eyeC.z-.0035,p.z);
    float wLowLid=exp(-sq((ax-eyeC.x)/.015)-sq((p.z-(eyeC.z-.0105))/.0080))*front*belowRim;
    p.z+=wLowLid*.00055*smile;
   }
  }
  return;
 }
 // 2. Brow expression (moves brow mesh and forehead skin identically via C1-smooth field).
 if((skin||brw)&&abs(brow)>1.e-4){
  float aboveEye=smoothstep(eyeC.z-.0030,eyeC.z+.0015,p.z);
  float wBrow=exp(-sq((p.z-browZ)/.0095)-sq((ax-eyeC.x)/.018))*front*aboveEye;
  float inner=1.-smoothstep(.005,.024,ax);
  float dz=brow>0.?(.00090*brow*(.52+.48*inner)):(.00068*brow*(.35+.65*inner));
  float dx=brow<0.?(.00042*brow*inner*sx):0.;
  p.z+=wBrow*dz;
  p.x+=wBrow*dx;
 }
 if(brw)return;
 // 3. Subtle smile: mouth corners, zygomatic cheeks, and Duchenne lower eyelid.
 // Applied identically to skin and beard/moustache to prevent separation.
 if(smile>1.e-4){
  float wCorner=exp(-sq((ax-mouthC.x)/.014)-sq((p.z-mouthC.z)/.0125))*smoothstep(.002,.015,ax)*front;
  p.z+=wCorner*.00140*smile;
  p.x+=wCorner*.00082*smile*sx;
  p.y+=wCorner*.00070*smile;
  float wCheek=exp(-sq((ax-.025)/.017)-sq((p.z-(mouthC.z+.018))/.015))*front;
  p.z+=wCheek*.00085*smile;
  p.y-=wCheek*.00042*smile;
  if(skin){
   float belowRim=1.-smoothstep(eyeC.z-.0110,eyeC.z-.0035,p.z);
   float wLowLid=exp(-sq((ax-eyeC.x)/.015)-sq((p.z-(eyeC.z-.0105))/.0080))*front*belowRim;
   p.z+=wLowLid*.00055*smile;
  }
 }
 // 4. Restrained speech mouth opening (lower lip/jaw max ~2.0mm, upper lip ~0.4mm).
 // Smooth cross-slit transition prevents degenerate/dark-crease triangles on all LODs.
 if(mouth>1.e-4){
  float belowSlit=1.-smoothstep(mouthC.z-.0056,mouthC.z+.0014,p.z);
  float aboveNeck=smoothstep(mouthC.z-.038,mouthC.z-.014,p.z);
  float lat=exp(-sq(ax/(mouthC.x*1.35)));
  float wJaw=belowSlit*aboveNeck*lat*front;
  p.z-=wJaw*.00120*mouth;
  p.y+=wJaw*.00036*mouth;
  float wUp=exp(-sq(ax/.013)-sq((p.z-(mouthC.z+.0044))/.0052))*front;
  p.z+=wUp*.00022*mouth;
 }
}
`;
