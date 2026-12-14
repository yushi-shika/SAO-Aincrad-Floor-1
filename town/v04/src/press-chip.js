// Sun-and-air-dried heirloom apple rings (干し林檎) hung under the cider mill
// front eave in quarter-north.js.
// Pure deterministic math (zero k.rng() calls), continuous per-vertex RGB tones
// on shared smooth-normal meshes using existing craft-material.js kinds:
//   - 'appleChip' (72): thin translucent backlit dried-apple flesh with cinnamon core
//                   and curled heirloom russet-crimson peel margin
//   - 'crumb' (38): slender braided hemp twine, eave loops & carved wood toggles
// Preserves rail clearance, head height (>= 2.65 m), and stays visible across LOD 0/1/2.

const {PI,sin,cos,sqrt,hypot,min,max,abs,floor,round,pow}=Math;
const TAU=2*PI;

function hash(a,b=0){
 let h=Math.imul(Math.round(a*1000)|0,374761393)^Math.imul(Math.round(b*1000)|0,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

const clamp01=v=>v<0?0:v>1?1:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const mixRGB=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a,fb=[0,0,1])=>{
 const l=hypot(a[0],a[1],a[2]);
 return l>1e-7?[a[0]/l,a[1]/l,a[2]/l]:fb;
};

// Late-summer / early-autumn dried apple palette (sRGB 0..255).
// Sheltered/freshly-strung slices stay warm butter-ivory; sun-exposed outer/west
// slices cure toward honey-apricot and toasted amber.
const FLESH_FRESH=[236,214,162];  // pale cream-ivory newly cut apple flesh
const FLESH_CURED=[214,154,82];   // sun-cured warm honey-apricot amber
const CORE_FRESH=[142,92,48];     // warm cinnamon-oxidized seed cavity rim
const CORE_CURED=[104,58,28];     // caramelized toasted core margin
const PEEL_PALETTE=[
 [158,66,44],  // dried heirloom crimson-russet peel
 [136,54,36],  // deep ruby-mahogany curled skin
 [176,104,48], // autumn russet-orange peel
 [166,128,54]  // golden pippin dried peel
];
const TWINE_LIGHT=[174,145,102];
const TWINE_SHADE=[126,102,69];
const TOGGLE_WOOD=[104,72,46];
const TOGGLE_DARK=[74,50,32];

// Compact per-kind continuous-tone indexed mesh bucket.
function createBuckets(){
 const map=new Map();
 function bucket(kind){
  let b=map.get(kind);
  if(!b){b={mat:[kind,'#ffffff'],pts:[],nrms:[],tones:[],tris:[]};map.set(kind,b)}
  return b;
 }
 function pushVert(b,p,n,rgb){
  const idx=b.pts.length;
  b.pts.push(p);
  b.nrms.push(n);
  b.tones.push(
   max(0,min(255,round(rgb[0]))),
   max(0,min(255,round(rgb[1]))),
   max(0,min(255,round(rgb[2])))
  );
  return idx;
 }
 function addTri(b,i0,i1,i2){
  const p0=b.pts[i0],p1=b.pts[i1],p2=b.pts[i2];
  const ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2];
  const vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(nx*nx+ny*ny+nz*nz<1e-18)return;
  const n0=b.nrms[i0],n1=b.nrms[i1],n2=b.nrms[i2];
  const mx=n0[0]+n1[0]+n2[0],my=n0[1]+n1[1]+n2[1],mz=n0[2]+n1[2]+n2[2];
  if(nx*mx+ny*my+nz*mz>=0){b.tris.push(i0,i1,i2)}
  else{b.tris.push(i0,i2,i1)}
 }
 function flush(k){
  for(const b of map.values()){
   if(!b.tris.length)continue;
   k.indexed(b.pts,b.mat,b.nrms,new Uint16Array(b.tris),new Uint8Array(b.tones));
  }
 }
 return {bucket,pushVert,addTri,flush};
}

// Smooth shared-vertex tube along a 3D polyline (twine, rail loop, wooden toggle).
function emitTube(B,kind,pts,rads,sides,toneFn,capEnds=false){
 const n=pts.length;
 if(n<2)return;
 let T=unit(sub(pts[1],pts[0]),[0,0,-1]);
 const ref=abs(T[2])<.9?[0,0,1]:[1,0,0];
 let U=unit(cross(ref,T),[1,0,0]);
 let V=cross(T,U);
 const frames=[];
 for(let i=0;i<n;i++){
  if(i>0){
   const nextT=i<n-1?unit(sub(pts[i+1],pts[i-1]),T):unit(sub(pts[i],pts[i-1]),T);
   U=unit(sub(U,mul(nextT,dot(U,nextT))),U);
   V=cross(nextT,U);
   T=nextT;
  }
  frames.push({p:pts[i],T,U,V,r:rads[i]});
 }
 const b=B.bucket(kind);
 const start=b.pts.length;
 for(let i=0;i<n;i++){
  const f=frames[i],t=i/(n-1);
  for(let j=0;j<sides;j++){
   const a=TAU*j/sides,ca=cos(a),sa=sin(a);
   const nrm=[f.U[0]*ca+f.V[0]*sa,f.U[1]*ca+f.V[1]*sa,f.U[2]*ca+f.V[2]*sa];
   const pos=add(f.p,mul(nrm,f.r));
   B.pushVert(b,pos,nrm,toneFn(t,j/sides,nrm));
  }
 }
 for(let i=0;i<n-1;i++){
  const r0=start+i*sides,r1=start+(i+1)*sides;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   B.addTri(b,r0+j,r0+l,r1+l);
   B.addTri(b,r0+j,r1+l,r1+j);
  }
 }
 if(capEnds){
  const f0=frames[0],fn=frames[n-1];
  const n0=mul(f0.T,-1),nn=fn.T;
  const c0=B.pushVert(b,add(f0.p,mul(n0,f0.r*.4)),n0,toneFn(0,0,n0));
  const cn=B.pushVert(b,add(fn.p,mul(nn,fn.r*.4)),nn,toneFn(1,0,nn));
  const lastRow=start+(n-1)*sides;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   B.addTri(b,c0,start+l,start+j);
   B.addTri(b,cn,lastRow+j,lastRow+l);
  }
 }
}

// Compute the deterministic draped spline & slice specs for all 10 drying strands.
// Position-aware:
//  - s=+1 is the west rail (warmer afternoon sun -> more golden-amber cured slices)
//  - s=-1 is the east rail (morning sun / afternoon eave shade -> paler ivory-gold slices)
//  - Outer strands (higher i) catch slightly more orchard breeze drape & sun curing.
export function planDriedAppleRack(){
 const strands=[];
 const railY=-3.166,railBotZ=3.958,railTopZ=4.064;
 // Prevailing gentle yard breeze in mill local frame (outward-east drift)
 const breezeX=-0.30,breezeY=-0.42;

 for(const s of [-1,1]){
  const sideCure=s>0?0.50:0.22; // west-facing rail cures deeper amber
  for(let i=0;i<5;i++){
   const x0=s*(1.635+0.272*i); // |x| in [1.635, 2.723], inside rail [1.516, 2.828]
   const seed=s*100+i*17+7;
   const edgeFactor=i/4; // 0 = sheltered inner press bay, 1 = open eave verge
   // Scalloped authentic hanging lengths (lowest toggle >= 2.71 m -> >= 2.62 m headroom)
   const zBot=2.98+0.21*cos(1.38*i+0.82*s)+0.05*sin(2.4*i-s);
   const length=railBotZ-zBot;
   // Gentle gravity-weighted breeze drape (1.4..3.2 cm at tip; never touches braces or neighbours)
   const swayMag=0.015+0.026*edgeFactor+0.006*hash(seed,1);
   const swayX=breezeX*swayMag+s*(0.004*edgeFactor);
   const swayY=breezeY*swayMag;
   const wobblePh=hash(seed,2)*TAU;

   // Evaluate draped twine position at u in [0, 1] (0 = under rail, 1 = bottom toggle)
   const evalCord=u=>{
    const bend=pow(u,1.85);
    const micro=0.0032*sin(u*PI*2.5+wobblePh)*sin(u*PI);
    return [
     x0+swayX*bend+micro,
     railY+swayY*bend+micro*0.7,
     lerp(railBotZ,zBot,u)
    ];
   };

   // 8 to 11 thin dried apple rings per strand, settling slightly closer toward bottom toggle
   const sliceCount=max(8,min(11,round(length*9.5)));
   const slices=[];
   for(let j=0;j<sliceCount;j++){
    const sSeed=seed*31+j*13;
    // Gravity-settled spacing flow: airier near rail, snugger near bottom toggle
    const frac=(j+0.55)/(sliceCount+0.18);
    const u=0.07+0.86*pow(frac,0.88);
    const pos=evalCord(u);
    const posNext=evalCord(min(1,u+0.03));
    const cordTan=unit(sub(posNext,pos),[0,0,-1]);

    // Natural dried-apple ring proportions: 6.8..8.2 cm diameter, 7..9 mm thick, 2.0..2.5 cm core hole
    const rOut=0.0345+0.0068*hash(sSeed,1);
    const rIn=rOut*(0.28+0.05*hash(sSeed,2));
    const thick=0.0070+0.0022*hash(sSeed,3);

    // Organic tilt (12..25 deg) alternating cleanly along strand so slices show both faces & peel rim
    const tiltAng=0.22+0.21*hash(sSeed,4);
    const tiltAz=j*2.25+s*0.8+hash(sSeed,5)*0.6;
    const cup=(0.0030+0.0024*hash(sSeed,6))*(hash(sSeed,7)>.5?1:-1);
    const saddle=0.0024+0.0020*hash(sSeed,8);
    const warpPh=hash(sSeed,9)*TAU;

    // Position- & season-driven curing level: west side + verge edge + lower sun-exposed rings cure warmer
    const sunCure=clamp01(sideCure+0.26*edgeFactor+0.18*u+(hash(sSeed,10)-0.5)*0.18);
    const peelIdx=floor(hash(sSeed,11)*PEEL_PALETTE.length)%PEEL_PALETTE.length;
    slices.push({
     u,pos,cordTan,rOut,rIn,thick,tiltAng,tiltAz,cup,saddle,warpPh,sunCure,peelIdx,seed:sSeed
    });
   }

   // Build twine sample points
   const cordPts=[];
   const cordSteps=6;
   for(let q=0;q<=cordSteps;q++)cordPts.push(evalCord(q/cordSteps));

   strands.push({
    side:s,index:i,x0,railY,railBotZ,railTopZ,zBot,length,seed,
    edgeFactor,sideCure,cordPts,slices
   });
  }
 }
 return strands;
}

// Emit one sculpted hollow-core curled dried-apple ring (LOD 2) into translucent 'appleChip'
// bucket with continuous radial vertex color: caramelized core -> luminous flesh -> curled peel rim.
function emitAppleRingLod2(B,sl){
 const {pos,rOut,rIn,thick,tiltAng,tiltAz,cup,saddle,warpPh,sunCure,peelIdx,seed}=sl;
 const sides=8;
 // Ring local basis tilted by tiltAng around tiltAz
 const ct=cos(tiltAng),st=sin(tiltAng),ca=cos(tiltAz),sa=sin(tiltAz);
 const N0=[st*ca,st*sa,ct];
 const U0=unit(cross([0,0,1],N0),[1,0,0]);
 const V0=cross(N0,U0);

 const fleshTop=mixRGB(FLESH_FRESH,FLESH_CURED,sunCure);
 const fleshBot=[fleshTop[0]*0.86,fleshTop[1]*0.85,fleshTop[2]*0.84];
 const coreCol=mixRGB(CORE_FRESH,CORE_CURED,sunCure);
 const peelRaw=PEEL_PALETTE[peelIdx];
 const peelCol=mixRGB(peelRaw,[peelRaw[0]*0.82,peelRaw[1]*0.78,peelRaw[2]*0.75],sunCure*0.6);

 // 4 closed cross-section profile rings around the hollow torus-annulus:
 //   0: upper inner core lip   (r = rIn,  z = +h/2)
 //   1: upper outer peel lip   (r = rOut, z = +h/2 + curl)
 //   2: lower outer peel lip   (r = rOut, z = -h/2 + curl)
 //   3: lower inner core lip   (r = rIn,  z = -h/2)
 const b=B.bucket('appleChip');
 const halfH=thick*0.5;
 const start=b.pts.length;
 const prof=[
  {r:rIn, z:+halfH,w:0.15,col:coreCol, nR:-0.55,nZ:+0.83},
  {r:rOut,z:+halfH,w:1.00,col:fleshTop,nR:+0.38,nZ:+0.92},
  {r:rOut,z:-halfH,w:1.00,col:peelCol, nR:+0.82,nZ:-0.57},
  {r:rIn, z:-halfH,w:0.15,col:coreCol, nR:-0.55,nZ:-0.83}
 ];
 // Slight natural ovality of a hand-cut apple ring
 const ovA=1+0.07*(hash(seed,21)-0.5);
 const ovB=1/ovA;

 for(let p=0;p<4;p++){
  const pr=prof[p];
  for(let j=0;j<sides;j++){
   const ang=TAU*j/sides;
   const c=cos(ang),s=sin(ang);
   // Subtle wavy drying margin + organic edge irregularity
   const edgeIrreg=1+0.055*sin(ang*3+warpPh)+0.035*cos(ang*5-warpPh*0.7);
   const rr=pr.r*(p===1||p===2?edgeIrreg:1);
   const rx=rr*c*ovA,ry=rr*s*ovB;
   const curl=pr.w*(cup+saddle*cos(2*ang+warpPh));
   const lz=pr.z+curl;

   const worldP=[
    pos[0]+U0[0]*rx+V0[0]*ry+N0[0]*lz,
    pos[1]+U0[1]*rx+V0[1]*ry+N0[1]*lz,
    pos[2]+U0[2]*rx+V0[2]*ry+N0[2]*lz
   ];
   const radDir=unit([U0[0]*c+V0[0]*s,U0[1]*c+V0[1]*s,U0[2]*c+V0[2]*s],U0);
   const nrm=unit(add(mul(radDir,pr.nR),mul(N0,pr.nZ)),N0);

   // Blend flesh smoothly toward warm peel margin on upper lip & subtle bottom shading
   let vCol=pr.col;
   if(p===1){
    const rimTint=0.14+0.10*sin(ang*2+warpPh);
    vCol=mixRGB(fleshTop,peelCol,rimTint);
   }else if(p===2){
    vCol=mixRGB(peelCol,fleshBot,0.22);
   }
   B.pushVert(b,worldP,nrm,vCol);
  }
 }

 // Connect the 4 profile rings into a closed smooth hollow ring (4 * sides * 2 = 64 tris)
 for(let p=0;p<4;p++){
  const pNext=(p+1)%4;
  const r0=start+p*sides,r1=start+pNext*sides;
  for(let j=0;j<sides;j++){
   const l=(j+1)%sides;
   B.addTri(b,r0+j,r0+l,r1+l);
   B.addTri(b,r0+j,r1+l,r1+j);
  }
 }
}

// Emit lightweight tilted hexagonal dried-apple slice for LOD 1 (46-184 m) so hanging
// apple strings stay visibly warm ivory/amber instead of vanishing into bare sticks!
function emitAppleRingLod1(B,sl){
 const {pos,rOut,thick,tiltAng,tiltAz,sunCure,peelIdx}=sl;
 const sides=6;
 const ct=cos(tiltAng),st=sin(tiltAng),ca=cos(tiltAz),sa=sin(tiltAz);
 const N0=[st*ca,st*sa,ct];
 const U0=unit(cross([0,0,1],N0),[1,0,0]);
 const V0=cross(N0,U0);
 const flesh=mixRGB(FLESH_FRESH,FLESH_CURED,sunCure);
 const peel=PEEL_PALETTE[peelIdx];
 const rim=mixRGB(flesh,peel,0.38);
 const halfH=thick*0.75;
 const b=B.bucket('appleChip');

 const topC=B.pushVert(b,add(pos,mul(N0,halfH)),N0,flesh);
 const botC=B.pushVert(b,add(pos,mul(N0,-halfH)),mul(N0,-1),[flesh[0]*0.82,flesh[1]*0.82,flesh[2]*0.82]);
 const ringIdx=b.pts.length;
 for(let j=0;j<sides;j++){
  const a=TAU*j/sides,c=cos(a),s=sin(a);
  const rd=[U0[0]*c+V0[0]*s,U0[1]*c+V0[1]*s,U0[2]*c+V0[2]*s];
  B.pushVert(b,add(pos,mul(rd,rOut)),unit(add(rd,mul(N0,0.25)),rd),rim);
 }
 for(let j=0;j<sides;j++){
  const l=(j+1)%sides;
  B.addTri(b,topC,ringIdx+j,ringIdx+l);
  B.addTri(b,botC,ringIdx+l,ringIdx+j);
 }
}

// Public entry called from quarter-north.js cider(k) inside `mill` frame.
export function pressDriedApples(mill){
 const d=mill.detail;
 const flax=['wood','#c08d56'];
 const oak=['oak','#603927'];

 // Preserve exact legacy drying rails (now also present as clean timber bar at LOD 0..2)
 for(const s of [-1,1]){
  mill.box(s*2.172,-3.164,3.957,1.311,.131,.107,flax);
  if(d>=1){
   // Two slim timber cleats anchoring each drying rail solidly back into the front tie beam
   // (x = +-1.66, +-2.46: both strictly inside front knee brace at |x| = 2.575).
   for(const cx of [1.66,2.46]){
    mill.box(s*cx,-3.048,3.972,.072,.122,.074,oak);
   }
  }
 }

 const strands=planDriedAppleRack();
 const B=createBuckets();

 const twineTone=(t,u,nrm)=>{
  const twist=0.5+0.5*sin(t*58+u*TAU*3);
  const c=mixRGB(TWINE_SHADE,TWINE_LIGHT,0.35+0.55*twist);
  const g=0.88+0.12*clamp01(nrm[2]*0.5+0.5);
  return [c[0]*g,c[1]*g,c[2]*g];
 };
 const toggleTone=(t,_u,nrm)=>{
  const c=mixRGB(TOGGLE_DARK,TOGGLE_WOOD,0.4+0.6*sin(t*PI));
  const g=0.86+0.14*clamp01(nrm[2]*0.5+0.5);
  return [c[0]*g,c[1]*g,c[2]*g];
 };

 if(d===0){
  // LOD 0 (184 m+): lightweight warm hanging strand accents on alternating strands
  for(let i=0;i<strands.length;i+=2){
   const st=strands[i];
   const amber=mixRGB(FLESH_FRESH,FLESH_CURED,st.sideCure+0.2);
   emitTube(B,'appleChip',[st.cordPts[0],st.cordPts[3],st.cordPts[st.cordPts.length-1]],[.018,.024,.020],4,()=>amber,true);
  }
  B.flush(mill);
  return;
 }

 if(d===1){
  // LOD 1 (46-184 m): all 10 draped strands + 6 tilted amber/ivory slices per strand + toggle
  for(const st of strands){
   emitTube(B,'crumb',[st.cordPts[0],st.cordPts[3],st.cordPts[st.cordPts.length-1]],[.0052,.0048,.0048],4,twineTone,false);
   const step=max(1,floor(st.slices.length/6));
   for(let j=0;j<st.slices.length;j+=step){
    emitAppleRingLod1(B,st.slices[j]);
   }
   const end=st.cordPts[st.cordPts.length-1];
   emitTube(B,'crumb',[[end[0]-.015,end[1],end[2]-.008],[end[0]+.015,end[1],end[2]-.008]],[.005,.005],4,toggleTone,true);
  }
  B.flush(mill);
  return;
 }

 // LOD 2 (close-up): full braided eave loops, slender draped hemp twine, hollow-core
 // curled translucent dried-apple rings, and carved wooden bottom retaining toggles.
 for(const st of strands){
  const {x0,railY,railBotZ,railTopZ,cordPts,slices,seed}=st;

  // Rail hanging loop wrapped cleanly over the drying bar
  const loopPts=[
   [x0,railY-.069,railBotZ+.006],
   [x0,railY-.070,railTopZ+.004],
   [x0,railY+.068,railTopZ+.004],
   [x0,railY+.068,railBotZ+.006],
   [x0,railY,railBotZ-.002]
  ];
  emitTube(B,'crumb',loopPts,[.0036,.0036,.0036,.0036,.0038],4,twineTone,false);

  // Main draped hanging hemp twine (r = 3.2 mm)
  const cordRads=cordPts.map((_,idx)=>idx===0?.0040:.0032);
  emitTube(B,'crumb',cordPts,cordRads,5,twineTone,false);

  // Sculpted hollow-core curled dried-apple rings
  for(const sl of slices){
   emitAppleRingLod2(B,sl);
  }

  // Carved hardwood retaining toggle + small twine tail beneath bottom slice
  const bot=cordPts[cordPts.length-1];
  const togAz=hash(seed,31)*TAU;
  const tx=cos(togAz)*.019,ty=sin(togAz)*.019;
  emitTube(
   B,'crumb',
   [[bot[0]-tx,bot[1]-ty,bot[2]-.007],[bot[0],bot[1],bot[2]-.006],[bot[0]+tx,bot[1]+ty,bot[2]-.007]],
   [.0036,.0052,.0036],5,toggleTone,true
  );
  // Short loose hemp tail below toggle
  emitTube(
   B,'crumb',
   [[bot[0],bot[1],bot[2]-.008],[bot[0]+.004*sin(seed),bot[1]-.003,bot[2]-.034]],
   [.0028,.0016],4,twineTone,true
  );
 }

 B.flush(mill);
}
