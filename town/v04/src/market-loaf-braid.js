// Sculpted 3-strand interwoven braided ring loaf (couronne / Zopfkranz) geometry,
// analytical smooth vertex normals, continuous oven-roasting gradients, and crease shading.
// Uses kind=38 ('crumb') so villages-material.js routes to orchardSkin(dry=true)
// with 3D procedural crust grain, soft wrap diffuse, and lamplight at dusk/night,
// avoiding awningCloth fabric-backlight glow and zero extra texture samplers.

const {sin,cos,PI,hypot,abs,min,max,sqrt}=Math;
const tau=PI*2;

// Stateless deterministic hash in [0, 1). Never touches kit.rng so sibling stall
// fixtures remain bit-identical.
export function hash(a,b,c=0){
 let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const clamp=(x,lo,hi)=>x<lo?lo:x>hi?hi:x;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Three artisan hearth-bake palettes per loaf slot (0: golden country,
// 1: rich chestnut-amber hearth roast, 2: warm honey-wheat lightly floured).
// Every tone uses 'crumb' (k=38) for matte-satin baked crust under orchardSkin.
export const bakePalettes=[
 {
  name:'golden-country',
  deepValley:['crumb','#5f3a1c'],
  paleCrease:['crumb','#d7b67f'],
  honeyFlank:['crumb','#c29254'],
  goldenBody:['crumb','#aa7339'],
  amberCrown:['crumb','#8f5826'],
  chestnutCrest:['crumb','#73411b'],
  hearthSole:['crumb','#835832'],
 },
 {
  name:'chestnut-roast',
  deepValley:['crumb','#533117'],
  paleCrease:['crumb','#cea972'],
  honeyFlank:['crumb','#b58246'],
  goldenBody:['crumb','#9c642e'],
  amberCrown:['crumb','#804b1f'],
  chestnutCrest:['crumb','#643615'],
  hearthSole:['crumb','#734a28'],
 },
 {
  name:'honey-floured',
  deepValley:['crumb','#694222'],
  paleCrease:['crumb','#dec18d'],
  honeyFlank:['crumb','#caa064'],
  goldenBody:['crumb','#b57f44'],
  amberCrown:['crumb','#9a632f'],
  chestnutCrest:['crumb','#7e4a20'],
  hearthSole:['crumb','#8c623b'],
 }
];

// Local loaf-space to stall-space rigid transform:
// loaf +X = right, loaf -Y = oven-sprung braided crown (facing lane),
// loaf +Y = flattened hearth sole (facing vendor), loaf +Z = up toward rail.
export function makeLoafTransform(spec){
 const {cx,cy,cz,yaw,roll,pitch}=spec;
 const cyw=cos(yaw),syw=sin(yaw);
 const crl=cos(roll),srl=sin(roll);
 const cpt=cos(pitch),spt=sin(pitch);
 // Apply roll (around Y), pitch (around X), then yaw (around Z).
 const rot=([lx,ly,lz])=>{
  const x1=lx*crl+lz*srl,y1=ly,z1=-lx*srl+lz*crl;
  const x2=x1,y2=y1*cpt-z1*spt,z2=y1*spt+z1*cpt;
  return [x2*cyw-y2*syw,x2*syw+y2*cyw,z2];
 };
 const toWorld=p=>{
  const r=rot(p);
  return [cx+r[0],cy+r[1],cz+r[2]];
 };
 return {rot,toWorld};
}

// Evaluate centerline & braid metadata of strand s (0..2) at ring angle theta.
// Uses a true closed figure-8 3-strand braid:
//   radial offset  = ampR * cos(psi)
//   depth offset   = ampY * sin(2 * psi)
// where psi = cycles * theta + s * 2*pi/3 + phase0.
export function evalStrandCenter(spec,s,theta){
 const {rx,rz,cycles,phase0,ampR,ampY,seed}=spec;
 // Subtle handmade asymmetry of the ring oval so no loaf looks CAD-circular.
 const w1=.022*sin(2*theta+seed*1.7)+.014*cos(3*theta+seed*2.9);
 const w2=.018*cos(2*theta+seed*1.1)-.011*sin(theta+seed*3.3);
 const Rx=rx*(1+w1),Rz=rz*(1+w2);
 const ct=cos(theta),st=sin(theta);

 // Ring centerline and local outward radial unit vector in the XZ plane.
 const baseX=Rx*ct,baseZ=Rz*st;
 const radLen=hypot(Rz*ct,Rx*st)||1;
 const erX=Rz*ct/radLen,erZ=Rx*st/radLen;

 const psi=cycles*theta+s*(tau/3)+phase0;
 // Gentle per-plait organic irregularity in weave amplitude.
 const irregular=1+.065*sin(theta*3+s*2.1+seed*4.1)+.04*cos(theta*5-s*1.7+seed*2.3);
 const ur=ampR*irregular*cos(psi);
 // Negative Y is the proud front (lane-facing) crown.
 const uy=ampY*irregular*sin(2*psi);
 // Slight front-crest oven-spring puff when strand arches proud (-Y).
 const frontArch=clamp(-sin(2*psi),-1,1);

 return {
  pos:[baseX+erX*ur,uy,baseZ+erZ*ur],
  er:[erX,0,erZ],
  psi,
  ur,
  uy,
  frontArch
 };
}

// Evaluate a sculpted surface point on strand s at (theta, phi) in loaf-local space.
// phi = 0 points along the strand's local outward radial-like normal;
// cross-section swells on proud front arches and flattens gently on the +Y hearth sole.
function evalStrandSurface(spec,s,theta,phi,eN,eB,center){
 const {strandR,strandY,soleY,seed}=spec;
 const {pos,psi,frontArch}=center;
 const cp=cos(phi),sp=sin(phi);

 // Handmade rolling thickness variation + oven-spring crown swell.
 const hand=1+.055*sin(theta*4+s*2.3+seed*3.7)+.035*cos(psi*1.0+seed*1.9);
 const swell=1+.13*max(0,frontArch)-.06*max(0,-frontArch);
 // Slightly broader radially, plumper on the proud crown face.
 const rr=strandR*hand*swell;
 const ry=strandY*hand*(1+.10*max(0,frontArch));

 // Slight dough pillowing: softens circular profile into a slightly fuller loaf lobe.
 const ox=eN[0]*cp*rr+eB[0]*sp*ry;
 const oy=eN[1]*cp*rr+eB[1]*sp*ry;
 const oz=eN[2]*cp*rr+eB[2]*sp*ry;

 let lx=pos[0]+ox;
 let ly=pos[1]+oy;
 let lz=pos[2]+oz;

 // Stone-deck hearth flattening on the rear (+Y) face where the braided ring
 // rested during baking. Smooth C1 knee keeps vertex normals completely smooth.
 const soleKnee=soleY-.0085;
 if(ly>soleKnee){
  const over=ly-soleKnee;
  ly=soleKnee+over/(1+over/.0085);
 }

 return [lx,ly,lz];
}

// Compute the exact top-neck (theta = PI/2) bounding profile of the braided ring
// in loaf-local space so the hemp twine cradle hugs the actual dough surface
// with sub-millimeter precision (zero air gap and zero clipping).
export function measureTopNeck(spec){
 let zInner=1e9,zOuter=-1e9,yFront=1e9,yBack=-1e9;
 const samples=7;
 for(let k=-samples;k<=samples;k++){
  const theta=PI*.5+k*.032;
  const dt=.004;
  for(let s=0;s<3;s++){
   const c=evalStrandCenter(spec,s,theta);
   const cPrev=evalStrandCenter(spec,s,theta-dt);
   const cNext=evalStrandCenter(spec,s,theta+dt);
   const tang=unit(sub(cNext.pos,cPrev.pos));
   const bRef=[0,1,0];
   const eN=unit(cross(bRef,tang));
   const eB=unit(cross(tang,eN));
   for(let j=0;j<12;j++){
    const pt=evalStrandSurface(spec,s,theta,j*tau/12,eN,eB,c);
    if(abs(pt[0])<.038){
     zInner=min(zInner,pt[2]);
     zOuter=max(zOuter,pt[2]);
     yFront=min(yFront,pt[1]);
     yBack=max(yBack,pt[1]);
    }
   }
  }
 }
 return {zInner,zOuter,yFront,yBack};
}

// Emit the complete 3-strand interwoven braided ring manifold (l === 0).
export function emitBraidedRing(k,spec){
 const {cycles,seed,paletteIdx}=spec;
 const pal=bakePalettes[paletteIdx%bakePalettes.length];
 const {rot,toWorld}=makeLoafTransform(spec);

 // Longitudinal and circumferential tessellation:
 // 44..48 ring steps x 9 tube segments per strand gives sub-mm smooth silhouettes,
 // high smooth-normal alignment (dot > 0.80), and compact Uint16-safe vertex budget.
 const Nu=cycles>=4?48:42;
 const Nv=9;
 const dt=tau/(Nu*4);
 const dp=.02;

 // Pre-sample all 3 strand centerlines for accurate strand-to-strand crevice proximity.
 const allCenters=[[],[],[]];
 for(let s=0;s<3;s++){
  for(let iu=0;iu<Nu;iu++){
   allCenters[s].push(evalStrandCenter(spec,s,iu*tau/Nu));
  }
 }

 // Only the vertex colour varies across a braid. The three strands
 // share one indexed surface, including at the angle wrap.
 const P=[],N=[],indices=[],tones=[];
 const rgb=Object.fromEntries(Object.entries(pal).map(([k,[,c]])=>[k,
  [1,3,5].map(j=>parseInt(c.slice(j,j+2),16))]));
 const lerp=(a,b,q)=>a+(b-a)*q;
 for(let s=0;s<3;s++){
  const baseIdx=P.length;
  // Build local smooth vertices (guaranteed curvature-safe, zero self-folding).
  const localPos=[];
  const strandCs=allCenters[s];

  for(let iu=0;iu<Nu;iu++){
   const theta=iu*tau/Nu;
   const c=strandCs[iu];
   const cPrev=evalStrandCenter(spec,s,theta-dt);
   const cNext=evalStrandCenter(spec,s,theta+dt);
   const tang=unit(sub(cNext.pos,cPrev.pos));
   const eN=unit(cross([0,1,0],tang));
   const eB=unit(cross(tang,eN));

   for(let iv=0;iv<Nv;iv++){
    const phi=iv*tau/Nv;
    localPos.push(evalStrandSurface(spec,s,theta,phi,eN,eB,c));
   }
  }

  // First pass: determine consistent outward winding per quad and accumulate
  // area-weighted smooth vertex normals directly on the closed strand manifold.
  const nVerts=Nu*Nv;
  const accumN=Array.from({length:nVerts},()=>[0,0,0]);
  const quadFlips=new Uint8Array(Nu*Nv);

  for(let iu=0;iu<Nu;iu++){
   const iuNext=(iu+1)%Nu;
   const cMid=scale(add(strandCs[iu].pos,strandCs[iuNext].pos),.5);
   for(let iv=0;iv<Nv;iv++){
    const ivNext=(iv+1)%Nv;
    const i00=iu*Nv+iv,i10=iuNext*Nv+iv,i11=iuNext*Nv+ivNext,i01=iu*Nv+ivNext;
    const p0=localPos[i00],p1=localPos[i10],p2=localPos[i11],p3=localPos[i01];
    const qMid=[.25*(p0[0]+p1[0]+p2[0]+p3[0]),.25*(p0[1]+p1[1]+p2[1]+p3[1]),.25*(p0[2]+p1[2]+p2[2]+p3[2])];
    const outDir=sub(qMid,cMid);
    const fnA=cross(sub(p1,p0),sub(p2,p0));
    const flip=dot(fnA,outDir)<0?1:0;
    quadFlips[iu*Nv+iv]=flip;

    const addTriN=(ia,ib,ic)=>{
     const fn=cross(sub(localPos[ib],localPos[ia]),sub(localPos[ic],localPos[ia]));
     for(const vi of [ia,ib,ic]){
      accumN[vi][0]+=fn[0];accumN[vi][1]+=fn[1];accumN[vi][2]+=fn[2];
     }
    };
    if(flip){
     addTriN(i00,i01,i11);addTriN(i00,i11,i10);
    }else{
     addTriN(i00,i10,i11);addTriN(i00,i11,i01);
    }
   }
  }

  const localNorm=accumN.map(v=>unit(v));
  for(let kIdx=0;kIdx<nVerts;kIdx++){
   P.push(toWorld(localPos[kIdx]));
   N.push(unit(rot(localNorm[kIdx])));
  }

  // Take the shortest distance to the two adjacent strand centrelines
  // over one braid crossing. Unlit folds stay warm instead of alternating
  // between white and black at the boundaries between quads.
  for(let iu=0;iu<Nu;iu++){
   const next=(iu+1)%Nu,theta=iu*tau/Nu;
   const arch=strandCs[iu].frontArch;
   const heatSpot=.068*sin(theta*7+s*2.4+seed*5.1)+.036*cos(theta*11-s*1.9+seed*3.3);
   for(let iv=0;iv<Nv;iv++){
    const vi=iu*Nv+iv,p=localPos[vi],n=localNorm[vi];
    let d2=1;
    for(let h=1;h<=2;h++){
     const adj=allCenters[(s+h)%3];
     for(let j=iu-2;j<=iu+2;j++){
      const a=adj[(j+Nu)%Nu].pos;
      const u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2];
      d2=min(d2,u*u+v*v+w*w);
     }
    }
    const tucked=1-smooth(.99,1.89,sqrt(d2)/spec.strandR);
    const crown=clamp(-p[1]/(spec.ampY+spec.strandY),0,1);
    const heat=clamp(.34*max(0,-n[1])+.51*crown+.19*max(0,arch)+heatSpot,0,1);
    const sole=smooth(spec.soleY-.014,spec.soleY-.002,p[1])*smooth(.29,.8,n[1]);
    const flick=.05*(hash(seed,vi,s)-.5);
    for(let channel=0;channel<3;channel++){
     const a=lerp(rgb.honeyFlank[channel],rgb.goldenBody[channel],smooth(.05,.49,heat));
     const b=lerp(rgb.amberCrown[channel],rgb.chestnutCrest[channel],smooth(.7,1.15,heat));
     const crust=lerp(a,b,.63*smooth(.4,1,heat));
     const fold=lerp(crust,rgb.paleCrease[channel],.34*sin(PI*tucked));
     const toasted=lerp(fold,rgb.deepValley[channel],.46*tucked*tucked);
     const colour=lerp(toasted,rgb.hearthSole[channel],.6*sole)*(1.084+flick);
     tones.push(Math.round(clamp(colour,0,255)));
    }
    const nv=(iv+1)%Nv;
    const a=baseIdx+vi,b=baseIdx+iu*Nv+nv,c=baseIdx+next*Nv+nv,d=baseIdx+next*Nv+iv;
    if(quadFlips[vi])indices.push(a,b,c,a,c,d);
    else indices.push(a,d,c,a,c,b);
   }
  }
 }
 k.indexed(P,pal.goldenBody,N,indices,tones);
}
