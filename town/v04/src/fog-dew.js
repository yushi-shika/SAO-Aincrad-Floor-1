// Fog-harvesting dew geometry, drip schedule, and shader fragments for the
// coppiced hazel bow (field_hazel). The narrow rivulet hugs the hollowed oak
// floor, pulses down to a bevelled spout nose, and feeds staggered drops.
const {hypot,sin,cos,sqrt,PI}=Math;

export const hazelBed=x=>.725-.074*x;
export const gutterY=-.138;
export const gutterStart=-1.128;
export const gutterSplit=1.24;
export const gutterEnd=1.361;
export const gutterOuter=.109;
export const gutterInner=.081;
export const spoutAdvance=.012;
export const spoutUndercut=.012;
export const spoutTipX=gutterEnd+spoutAdvance; // 1.373, directly over the jar mouth

// Unique chart tag for the hazel gutter runnel (chalk uses 64 & 128).
export const dewTag=192;
// Thin-film velocity along the 7.4% wooden trough slope (m/s).
export const dewSpeed=.38;

// Deterministic drop epochs within the 1.61 s shared drip period (flow-courses.js).
// Primary & secondary spout drops alternate at 0.77 s / 0.84 s intervals;
// the snapped warp strand (i=7) drips independently into the trough.
export const spoutPrimaryEcho=.14;
export const spoutSecondaryEcho=.91;
export const strandEcho=.56;

// Inner lip projects into a crisp carved spout nose; outer bottom is undercut
// so water detaches cleanly instead of creeping back under the cut end-grain.
export function gutterLipX(a,outer){
 const s=sin(a);
 return outer?gutterEnd-spoutUndercut*s:gutterEnd+spoutAdvance*s*s;
}

// Concave cross-section of the wet-wood + dew-rivulet ribbon, identical across
// all LODs so the snapped-strand landing height matches to 0.000 mm.
// Heights stay 1.2–2.6 mm above both the LOD 1 (n=8) and LOD 2 (n=18) inner wood.
const crossY=[-0.026,-0.013,0,0.013,0.026];
const crossDZ=[0.0196,0.0168,0.0148,0.0168,0.0196];
// Transverse metric arc-length coordinates matching crossY/crossDZ.
const crossV=(()=>{
 const out=[0,0,0,0,0];
 for(let i=3;i<5;i++){
  out[i]=out[i-1]+hypot(crossY[i]-crossY[i-1],crossDZ[i]-crossDZ[i-1]);
  out[4-i]=-out[i];
 }
 return out;
})();

export function dewFloorZ(x,yOff=0){
 const a=Math.abs(yOff);
 let dz;
 if(a<=.013)dz=.0148+(.0168-.0148)*(a/.013);
 else dz=.0168+(.0196-.0168)*Math.min(1,(a-.013)/.013);
 return hazelBed(x)+dz;
}

// Snapped strand (i=7) landing inside the gutter, clearing the iron rod (y=-0.143)
// and keeping its 12 mm ripple disk strictly inside the [-0.026..+0.026] ribbon.
export const strandDropFrom=[-.4187,-.14,1.247];
export const strandDropTo=[-.409,gutterY-.013,dewFloorZ(-.409,-.013)];
export const strandDropRadius=.0044;
export const strandDropLimit=.012;

// Spout pendant drops leave tangent to the -0.074 gutter slope from the wet nose.
export const spoutDropFrom=[spoutTipX+.001,gutterY,hazelBed(spoutTipX)+.0145];
export const spoutPrimaryToX=1.384;
export const spoutSecondaryToX=1.382;
export const spoutPrimaryRadius=.0062;
export const spoutSecondaryRadius=.0046;
export const spoutPrimaryLimit=.148;
export const spoutSecondaryLimit=.132;

export function spoutArc(waterZ,toX,r,limit,echo){
 const from=spoutDropFrom;
 const to=[toX,gutterY,waterZ];
 const dx=to[0]-from[0];
 const fall=from[2]-to[2];
 // Leave tangent to the -0.074 wooden trough slope so -v0 clears the hollow bed.
 const sweep=fall-.074*dx;
 return {from,to,r,sweep,options:{drip:true,echo,limit}};
}

// Build the concave dew-rivulet ribbon (material 'runnel', k=42) hugging the
// wooden trough floor across all LODs. st.x <= 0 ends at 0 at the spout nose.
export function buildDewRunnel(k){
 const xs=k.detail===2
  ?[-.96,-.65,-.409,-.12,.22,.56,.90,1.16,1.28,1.345,1.363,spoutTipX]
  :k.detail===1
  ?[-.96,-.409,.15,.72,1.24,1.355,spoutTipX]
  :[-.96,-.409,1.24,spoutTipX];
 // Width scale narrows cleanly onto the carved spout tongue beyond x=1.24.
 const widthAt=x=>{
  if(x<=1.24)return 1;
  const u=Math.min(1,(x-1.24)/(spoutTipX-1.24));
  return 1-.68*u*u;
 };
 const rows=xs.map((x,ri)=>{
  const s=widthAt(x);
  const atLip=ri===xs.length-1;
  const tipDrop=x>gutterEnd?-.0006*((x-gutterEnd)/spoutAdvance):0;
  return {
   x,s,
   pts:crossY.map((yo,j)=>{
    const yOff=yo*s;
    const vx=atLip?gutterLipX(Math.acos(yOff/gutterInner),false):x;
    return [vx,gutterY+yOff,hazelBed(vx)+crossDZ[j]+tipDrop-(1-s)*(crossDZ[j]-.0148)];
   }),
   v:crossV.map(v=>v*s)
  };
 });
 // Signed arc length from the spout nose (u=0 at spoutTipX, negative upstream).
 let u=0;
 rows[rows.length-1].u=0;
 for(let i=rows.length-2;i>=0;i--){
  const a=rows[i].pts[2],b=rows[i+1].pts[2];
  u-=hypot(b[0]-a[0],b[2]-a[2]);
  rows[i].u=u;
 }
 // Deep damp oak-water base tint so distant/fallback views never read as cyan tape.
 const mat=['runnel','#2b3b36'];
 for(let i=0;i<rows.length-1;i++){
  const A=rows[i],B=rows[i+1];
  for(let j=0;j<4;j++){
   // Winding gives upward normal (nz > 0) for +x downstream, +y left-to-right.
   k.face([A.pts[j],B.pts[j],B.pts[j+1],A.pts[j+1]],mat,
    [[A.u,dewTag+A.v[j]],[B.u,dewTag+B.v[j]],[B.u,dewTag+B.v[j+1]],[A.u,dewTag+A.v[j+1]]]);
  }
 }
}

// --- GLSL snippets exported for parent integration into flow-bed.js & flow-light.js ---

// Travelling capillary wave train & dual drop-synced surges for the hazel gutter.
// All frequencies (< 4.4 Hz) stay well below 30 fps Nyquist (15 Hz).
export const dewCrests=`
float dewCrest(float epoch){
 return .48*sin(11.708*epoch+.4)
       +.34*sin(27.319*epoch-.9+.35*sin(5.854*epoch))
       +.18*cos(18.43*epoch+1.1);
}
float dewSurge(float epoch){
 float p1=fract((epoch-${(spoutPrimaryEcho+.17).toFixed(3)})/1.61+.5)-.5;
 float p2=fract((epoch-${(spoutSecondaryEcho+.17).toFixed(3)})/1.61+.5)-.5;
 return max(exp(-18.*p1*p1),.72*exp(-22.*p2*p2));
}
`;

// Fragment block for courseWater() in S/flow-bed.js when abs(st.y - 192.) < .1.
export const dewBedShade=`
   float epoch=t-q.x/${dewSpeed.toFixed(4)};
   float along=clamp(1.+q.x/2.34,0.,1.);
   float taper=1.-.38*smoothstep(-.09,.0,q.x);
   float surge=dewSurge(epoch);
   float crest=dewCrest(epoch);
   float crestHi=smoothstep(-.15,.78,crest+.35*surge+.18*g.x);
   float meander=.0013*sin(8.3*q.x-1.8*t)+.0007*wave.y;
   float lat=abs(q.y+meander);
   float veinW=(.0032+.0042*smoothstep(.0,.82,along))*taper*(1.+.22*surge+.09*crest);
   float inVein=1.-smoothstep(.52*veinW,veinW*1.18,lat);
   float wetMargin=1.-smoothstep(veinW*1.02,.024*taper,lat);
   float meniscus=smoothstep(.35*veinW,.95*veinW,lat)*inVein*sign(q.y+meander);
   vec2 dir=dx*cd.y-dy*ab.y;
   dir=normalize(dir*sign(ab.x*cd.y-ab.y*cd.x)+vec2(1e-9));
   float dCrest=.22*cos(11.708*epoch+.4)+.28*cos(27.319*epoch-.9)+.16*surge;
   vec2 dewSlope=mat2(dir,vec2(-dir.y,dir.x))*vec2(dCrest*.26+.08*g.x,meniscus*.36+.05*g.y)*distanceFade;
   vec3 nDew=normalize(vec3(dewSlope,1.));
   vec3 rDew=reflect(-eye,nDew);
   float fDew=pow(1.-sat(dot(nDew,eye)),3.2);
   vec3 skyDew=min(vec3(2.3),skyRadiance(vec3(rDew.xy,abs(rDew.z)),1.9));
   float sunDew=pow(sat(dot(rDew,sun)),145.)*light;
   float grainVar=.86+.28*g.x+.12*g.y;
   vec3 dryOak=vec3(.095,.034,.016)*grainVar*(.50*occl+.94*solar*shadow);
   vec3 wetOak=vec3(.048,.018,.009)*grainVar*(.46*occl+.88*solar*shadow)+skyDew*(.028+.065*fDew)*wetMargin;
   vec3 dampWood=mix(dryOak,wetOak,wetMargin);
   vec3 filmBed=vec3(.028,.024,.020)*(.42*occl+.76*solar*shadow)+vec3(.006,.020,.022)*occl;
   vec3 filmCol=mix(filmBed,skyDew*(.38+.52*occl),.26+.54*fDew);
   filmCol+=crestHi*(.14+.18*surge)*(.55*skyDew+.45*solar*shadow)+solar*(1.15*sunDew*distanceFade);
   vec3 dewCol=mix(dampWood,filmCol,inVein);
   float resolve=1.-smoothstep(.003,.020,max(length(ab),length(cd)));
   water=mix(mix(wetOak,filmCol,.32),dewCol,resolve);
`;

// Vertex snippet for kind==5 pendant drop sag in S/flow-light.js (preserves exact impact time).
export const dewDripSag=`
    p.z-=.52*size*smoothstep(.08,.335,age)*(1.-smoothstep(.0,.035,dt));
`;

// Fragment block for kind==1 drip ripples (vSource.w > .5) in S/flow-light.js.
// Replaces faint broadband ripple with a physically dispersive capillary ring train
// and crisp near-field rebound dimple, vanishing smoothly before r=1.
export const dewRippleShade=`
   float nearDrip=1.-smoothstep(4.,18.,d);
   float dripSpeed=clamp(scale*1.65,.06,.26);
   float dripLambda=clamp(scale*.21,.005,.032);
   float front=dripSpeed*packet;
   float behind=front-radius;
   float env=smoothstep(-.5*dripLambda,.2*dripLambda,behind)*exp(-max(0.,behind)/max(.012,2.2*dripLambda))*exp(-packet*1.95);
   float kDew=6.2831853*(behind/dripLambda)+.55*surf;
   fine=1.-smoothstep(.65,2.1,radialFoot/dripLambda*4.);
   wave=sin(kDew)*env*1.35;
   float ringCrest=pow(sat(.5+.5*sin(kDew)),2.3)*env*fine;
   pulseBody=env;
   halo=ringCrest*(.75+.55*nearDrip);
   rings=halo*edge*(1.+.85*nearDrip);
   float wet=radius/max(.005,min(.026,scale*.17));
   float linger=1.-smoothstep(.010,.21,packet);
   float crown=smoothstep(.18,.65,wet)*(1.-smoothstep(.65,1.15,wet));
   float jetlet=(1.-smoothstep(.0,.55,wet))*smoothstep(.02,.06,packet)*(1.-smoothstep(.08,.22,packet));
   froth=((1.-smoothstep(.05,1.05,wet))*(.55+.30*lace)+.55*crown+.75*jetlet)*linger*(.85+.65*nearDrip);
`;
