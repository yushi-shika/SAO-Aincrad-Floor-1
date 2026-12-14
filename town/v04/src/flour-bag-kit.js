// Sculpted woven-cloth flour sacks for the plains windmill flourShed and
// adjacent yard cluster. Built strictly with existing craft.js / yardFragment
// materials (linen k=9, rope k=22, oak k=1, cedar k=24) and zero new shaders
// or texture units.
//
// Critical shader contract (building-surface.js:120 & building-surface-uv.js):
//   Linen (k=9) with octahedral normals (uv.y ~ 1536) is classified as glazed
//   stoneware (`pot = true`, rough = 0.287, coat = 0.79). Every cloth sack
//   mesh here uses f.indexed() with 2D metric cloth UVs (|uv.y| < 512) and
//   shared-grid topology so alignJoinery skips it and yardFragment renders it
//   through scanFace(144) woven linen (rough = 0.864, coat = 0, backlit glow)
//   plus per-vertex RGB shading (weave warmth, woven mill stripes, flour dust,
//   pleat/fold crevices, and plank/stack contact occlusion).
const {PI,sin,cos,abs,min,max,hypot,sqrt,exp,pow,floor,round}=Math;
const TAU=PI*2;

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sq=x=>x*x;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

function hash(a,b=0,c=0){
 let h=Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b^0x85ebca6b,2246822519)^Math.imul(c^0xc2b2ae35,3266489917);
 h=Math.imul(h^h>>>15,2246822519);
 h=Math.imul(h^h>>>13,3266489917);
 return ((h^h>>>16)>>>0)/4294967296;
}

// Smooth C2 periodic value noise on (angle in rad, v in [0..1])
function clothNoise(ang,v,seed){
 const u=((ang/TAU)%1+1)%1*8;
 const y=v*6+seed*.37;
 const i=floor(u),j=floor(y),fx=u-i,fy=y-j;
 const wx=fx*fx*fx*(fx*(fx*6-15)+10);
 const wy=fy*fy*fy*(fy*(fy*6-15)+10);
 const at=(ix,iy)=>hash(((ix%8)+8)%8,iy,seed);
 return (at(i,j)*(1-wx)+at(i+1,j)*wx)*(1-wy)+(at(i,j+1)*(1-wx)+at(i+1,j+1)*wx)*wy-.5;
}

function rgb(hex){
 const n=parseInt(hex.slice(1),16);
 return [(n>>16)&255,(n>>8)&255,n&255];
}

// Restrained historical mill-linen & unbleached hemp palettes (all k=9 woven cloth).
export const CLOTH={
 bleached:{base:rgb('#e3d6bc'),dark:rgb('#b8a586'),dust:rgb('#f4ecda'),uvScale:1.18},
 flax:    {base:rgb('#d9c8a6'),dark:rgb('#a8936f'),dust:rgb('#efe4cc'),uvScale:1.05},
 oatmeal: {base:rgb('#ccb68f'),dark:rgb('#99825d'),dust:rgb('#e7dac0'),uvScale:.92},
 hemp:    {base:rgb('#bfa376'),dark:rgb('#8a6f48'),dust:rgb('#e1d3b6'),uvScale:.78},
 burlap:  {base:rgb('#b39468'),dark:rgb('#7d623e'),dust:rgb('#d8c7a7'),uvScale:.70}
};

const DYE={
 madder:rgb('#8c3d35'),
 indigo:rgb('#3a4f63'),
 moss:  rgb('#4c6244'),
 umber: rgb('#6e553b'),
 seam:  rgb('#7d684c'),
 flour: rgb('#f3ead7'),
 flourShade:rgb('#d9ccb0')
};

const CORD_MAT=['rope','#a88959'];
const CORD_DARK=['rope','#85683f'];
const TAG_MAT=['linen','#e7dbc1'];

function mixRGB(a,b,t){
 const s=1-t;
 return [s*a[0]+t*b[0],s*a[1]+t*b[1],s*a[2]+t*b[2]];
}

function scaleRGB(c,k){
 return [c[0]*k,c[1]*k,c[2]*k];
}

function writeRGB(dst,idx,c){
 const o=idx*3;
 dst[o]=clamp(round(c[0]),0,255);
 dst[o+1]=clamp(round(c[1]),0,255);
 dst[o+2]=clamp(round(c[2]),0,255);
}

// Traditional mill-owner warp stripes woven lengthwise down the front and back
// faces of the sack (deg = angular distance from front/back center line).
function stripeBlend(stripe,deg,tAlong){
 if(!stripe||stripe==='none')return null;
 const d=abs(deg);
 if(stripe==='doubleRed'){
  const m=max(
   1-smooth(3.2,6.2,abs(d-7.8)),
   .92*(1-smooth(1.8,4.0,abs(d-15.5)))
  );
  return m>.01?[DYE.madder,m*.84]:null;
 }
 if(stripe==='tripleIndigo'){
  const m=max(
   1-smooth(3.6,6.8,d),
   .88*(1-smooth(2.0,4.5,abs(d-13.5)))
  );
  return m>.01?[DYE.indigo,m*.82]:null;
 }
 if(stripe==='mossBand'){
  const m=max(
   1-smooth(4.8,8.2,d),
   .80*(1-smooth(1.8,4.2,abs(d-15.0)))
  );
  return m>.01?[DYE.moss,m*.78]:null;
 }
 if(stripe==='bandRed'){
  // Horizontal woven red-madder girth band + fine flanking weave lines
  const h=abs(tAlong-.36);
  const m=max(
   1-smooth(.026,.048,h),
   .72*(1-smooth(.008,.020,abs(h-.068)))
  );
  return m>.01?[DYE.madder,m*.78]:null;
 }
 if(stripe==='singleRed'){
  const m=1-smooth(3.5,6.8,d);
  return m>.01?[DYE.madder,m*.80]:null;
 }
 return null;
}

// Small Hermite spline evaluator over sorted [s, val] control points.
function spline(pts){
 const n=pts.length;
 const m=new Array(n);
 for(let i=0;i<n;i++){
  const a=pts[max(0,i-1)],b=pts[min(n-1,i+1)];
  m[i]=(b[1]-a[1])/(b[0]-a[0]||1);
 }
 return s=>{
  if(s<=pts[0][0])return pts[0][1];
  if(s>=pts[n-1][0])return pts[n-1][1];
  let i=0;
  while(pts[i+1][0]<s)i++;
  const [s0,v0]=pts[i],[s1,v1]=pts[i+1],h=s1-s0,t=(s-s0)/h,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*v0+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*v1+(t3-t2)*h*m[i+1];
 };
}

const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit3=a=>{const l=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*l,a[1]*l,a[2]*l]};

// Swept closed-or-open hemp cord tube using shared indexed vertices (cuts
// twine vertex cost by ~80% vs isolated quads) with 2D metric UVs and subtle
// helical twist-ply vertex shading.
function emitTwineTube(k,pts,r,mat,sides,closed=false){
 const L=pts.length;
 if(L<2)return;
 const baseCol=rgb(Array.isArray(mat)?mat[1]:'#a88959');
 const rows=closed?L+1:L;
 const stride=sides+1;
 const vPts=[],vUvs=[];
 const vTones=new Uint8Array((rows*stride+(closed?0:2))*3);
 const ringLen=TAU*r;
 let ref=null,cumLen=0;
 const rings=[];
 for(let j=0;j<L;j++){
  const p=pts[j];
  if(j>0)cumLen+=hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1],p[2]-pts[j-1][2]);
  const prev=pts[j===0?(closed?L-1:0):j-1];
  const next=pts[j===L-1?(closed?0:L-1):j+1];
  const d=unit3(sub3(next,prev));
  if(!ref)ref=abs(d[2])>.85?[1,0,0]:[0,0,1];
  const u=unit3(cross3(ref,d)),v=cross3(d,u);
  ref=v;
  rings.push({p,u,v,s:cumLen});
 }
 const closeSeg=closed?hypot(pts[0][0]-pts[L-1][0],pts[0][1]-pts[L-1][1],pts[0][2]-pts[L-1][2]):0;
 for(let rj=0;rj<rows;rj++){
  const {p,u,v,s}=rings[rj%L];
  const sCur=rj===L?cumLen+closeSeg:s;
  for(let ci=0;ci<=sides;ci++){
   const frac=ci/sides,a=TAU*frac,ca=r*cos(a),sa=r*sin(a);
   const idx=vPts.length;
   vPts.push([p[0]+ca*u[0]+sa*v[0],p[1]+ca*u[1]+sa*v[1],p[2]+ca*u[2]+sa*v[2]]);
   vUvs.push([frac*ringLen,sCur]);
   const ply=1+.13*cos(TAU*(sCur/.024+frac*2));
   writeRGB(vTones,idx,scaleRGB(baseCol,ply));
  }
 }
 const tris=[];
 for(let rj=0;rj<rows-1;rj++){
  const r0=rj*stride,r1=(rj+1)*stride;
  for(let ci=0;ci<sides;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   tris.push(a,b,d, a,d,e);
  }
 }
 if(!closed){
  const c0=vPts.length;
  vPts.push(pts[0]);vUvs.push([0,0]);writeRGB(vTones,c0,scaleRGB(baseCol,.78));
  const c1=vPts.length;
  vPts.push(pts[L-1]);vUvs.push([0,cumLen]);writeRGB(vTones,c1,scaleRGB(baseCol,.78));
  const lastRow=(rows-1)*stride;
  for(let ci=0;ci<sides;ci++){
   tris.push(c0,ci+1,ci);
   tris.push(c1,lastRow+ci,lastRow+ci+1);
  }
 }
 k.indexed(vPts,mat,vUvs,tris,vTones);
}

// Small hanging parchment mill-grade tag tied beneath the twine knot.
function emitMillTag(k,anchor,outDir,downDir,stripe){
 const out=unit3(outDir);
 const side=unit3(cross3([0,0,1],out));
 const down=unit3(downDir);
 const w=.023,h=.068,t=.0025;
 const p0=[anchor[0]+out[0]*.007,anchor[1]+out[1]*.007,anchor[2]+out[2]*.007];
 // Thin twine hanger loop from knot to tag eyelet
 k.beam(anchor,[p0[0]+down[0]*.016,p0[1]+down[1]*.016,p0[2]+down[2]*.016],.0038,.0038,CORD_DARK);
 const topC=[p0[0]+down[0]*.014,p0[1]+down[1]*.014,p0[2]+down[2]*.014];
 const midC=[topC[0]+down[0]*(h*.72),topC[1]+down[1]*(h*.72),topC[2]+down[2]*(h*.72)];
 const botC=[topC[0]+down[0]*h,topC[1]+down[1]*h,topC[2]+down[2]*h];
 const pt=(c,su,st)=>[c[0]+side[0]*su+out[0]*st,c[1]+side[1]*su+out[1]*st,c[2]+side[2]*su+out[2]*st];
 const bandHex=stripe==='tripleIndigo'?'#3a4f63':stripe==='mossBand'?'#4c6244':'#8c3d35';
 // Front and back faces of card with 2D metric UVs (< 512 so pot=false!)
 const uvTop=[[0,0],[w*2,0],[w*2,h*.72],[0,h*.72]];
 const uvBot=[[0,h*.72],[w*2,h*.72],[w*2,h],[0,h]];
 k.face([pt(topC,-w,t),pt(topC,w,t),pt(midC,w,t),pt(midC,-w,t)],TAG_MAT,uvTop);
 k.face([pt(midC,-w,t),pt(midC,w,t),pt(botC,w,t),pt(botC,-w,t)],['linen',bandHex],uvBot);
 k.face([pt(topC,w,-t),pt(topC,-w,-t),pt(midC,-w,-t),pt(midC,w,-t)],['linen','#cfc1a4'],uvTop);
 k.face([pt(midC,w,-t),pt(midC,-w,-t),pt(botC,-w,-t),pt(botC,w,-t)],['linen',bandHex],uvBot);
}

// ============================================================================
// 1. STANDING / SLUMPED HEAVY TIED FLOUR SACK
// ============================================================================
const tiedProfile=spline([
 [0.00, 0.78],
 [0.04, 0.94],
 [0.11, 1.00],
 [0.22, 1.015],
 [0.35, 0.98],
 [0.48, 0.90],
 [0.60, 0.77],
 [0.70, 0.57],
 [0.77, 0.34],
 [0.815, 0.195], // tight twine cinch throat
 [0.845, 0.215],
 [0.91,  0.34],
 [0.985, 0.42]   // organic flared cloth cuff rim
]);

export function emitTiedSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  h=.84,rx=.31,ry=.27,
  leanX=0,leanY=0,
  neckTiltX=0,neckTiltY=0,
  slump=1.0,
  cloth='flax',stripe='doubleRed',
  flourDust=.22,
  hasTag=false,
  groundSlope=null, // [gx, gy] in f's local frame (before sack yaw)
  baseDrop=.002,
  seed=1
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.flax;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?24:10;
 const ph1=hash(seed,11,1)*TAU,ph2=hash(seed,23,2)*TAU,ph3=hash(seed,37,3)*TAU;
 const ph4=hash(seed,53,4)*TAU,ph5=hash(seed,71,5)*TAU;

 // Rotate terrain slope into sack's local yaw frame so bottom hugs sloped turf
 let slX=0,slY=0;
 if(groundSlope){
  const c=cos(yaw),s=sin(yaw);
  // craft frame point: (c*u + s*v, -s*u + c*v), so local gradient matches
  slX=c*groundSlope[0]-s*groundSlope[1];
  slY=s*groundSlope[0]+c*groundSlope[1];
 }

 // Vertical ring stations s in [0..1] plus rolled lip & recessed dark throat.
 const sList=detail>1
  ?[0,.025,.065,.12,.19,.27,.36,.46,.56,.65,.73,.785,.815,.845,.895,.95,.99, 1.005,1.03,1.06]
  :[0,.08,.22,.42,.62,.76,.815,.91,.99, 1.04];

 const nRings=sList.length;
 const stride=cols+1; // duplicate seam column for monotonic metric cloth UVs
 const pts=[];
 const uvs=[];
 const toneArr=new Uint8Array((nRings*stride+2)*3);

 const girthApprox=PI*(1.5*(rx+ry)-sqrt(rx*ry));
 const neckS=.815;

 function spineAt(s){
  const t=clamp(s,0,1);
  const t2=t*t;
  let cx=leanX*(.35*t+.65*t2);
  let cy=leanY*(.35*t+.65*t2);
  if(t>neckS){
   const nt=(t-neckS)/(1-neckS);
   cx+=neckTiltX*nt*nt;
   cy+=neckTiltY*nt*nt;
  }
  return [cx,cy];
 }

 function pleatWave(ang){
  return .50*sin(6*ang+ph1)+.32*sin(9*ang+ph2)+.20*sin(13*ang+ph3);
 }

 // Evaluate outer cloth shell at normalized height s in [0..0.99] and angle ang
 function evalShell(s,ang){
  const ca=cos(ang),sa=sin(ang);
  const baseScale=tiedProfile(s);
  // Gravity slump broadens the lower belly and slightly softens upper shoulder
  const bellyBoost=1+(slump-1)*.09*exp(-sq((s-.20)/.18));
  let ax=rx*baseScale*bellyBoost;
  let ay=ry*baseScale*bellyBoost;
  // Transition smoothly from squircle/oval belly to nearly circular cinched neck
  const sqP=2.0+.34*smooth(.28,.02,s);
  const neckBlend=smooth(.62,.82,s);
  const rMean=.5*(ax+ay);
  ax=mix(ax,rMean,neckBlend*.72);
  ay=mix(ay,rMean,neckBlend*.72);
  let r=1/pow(pow(abs(ca)/max(1e-4,ax),sqP)+pow(abs(sa)/max(1e-4,ay),sqP),1/sqP);

  // Soft sewn bottom-corner "ears" at +-X near base
  const ear=exp(-((1-abs(ca))/.048)-sq((s-.055)/.052));
  r+=.026*rx*ear*slump;

  // Belly swells slightly toward the direction of lean (settled weight)
  const leanMag=hypot(leanX,leanY);
  if(leanMag>.002){
   const bellyPush=(ca*leanX+sa*leanY)/leanMag;
   r*=1+.048*bellyPush*smooth(.02,.18,s)*smooth(.65,.22,s);
  }

  // Organic grain/flour lumps + soft horizontal compression wrinkles in lower belly
  const bodyEnv=smooth(.02,.10,s)*smooth(.76,.56,s);
  const lump=clothNoise(ang,s,seed);
  const settleCrease=sin(s*38+1.1*sin(2*ang+ph4)+ph5)*smooth(.06,.16,s)*smooth(.46,.22,s);
  r*=1+bodyEnv*(.032*lump+.014*slump*settleCrease);

  // Radiating gather pleats into neck and deep organic ruffles in upper cuff
  const pw=pleatWave(ang);
  const gatherEnv=smooth(.52,.815,s)*smooth(.94,.815,s);
  const cuffEnv=smooth(.815,.985,s);
  r*=1+.15*pw*gatherEnv+.26*pw*cuffEnv;

  // Subtle stitched side-seam ridge at ang=0 and ang=PI
  const seamSide=exp(-((1-abs(ca))/.010))*smooth(.04,.14,s)*smooth(.86,.74,s);
  r+=.0035*seamSide;

  const [cx,cy]=spineAt(s);
  let px=cx+r*ca;
  let py=cy+r*sa;
  // Wavy organic cuff rim height above twine (destroys flat vase-lid look)
  const rimWave=cuffEnv*h*(.044*sin(2*ang+ph4)+.028*cos(3*ang-ph5)+.014*pw);
  let pz=s*h-baseDrop+rimWave;

  // Conform bottom skirt to local terrain slope if sitting on sloped grass
  if(groundSlope){
   const gW=smooth(.28,.0,s);
   pz+=(px*slX+py*slY)*gW;
  }

  return {px,py,pz,r,pw,settleCrease,seamSide,lump,cuffEnv,gatherEnv};
 }

 for(let ri=0;ri<nRings;ri++){
  const sRaw=sList[ri];
  const isLip=sRaw>1.0;
  for(let ci=0;ci<=cols;ci++){
   // Seam placed at +Y (back side, ang = PI/2) so front face has zero seam
   const frac=ci/cols;
   const ang=PI*.5+frac*TAU;
   const ca=cos(ang),sa=sin(ang);

   let px,py,pz,shade=1,pw=0,settle=0,seamSide=0,sTone=min(1,sRaw);
   if(!isLip){
    const ev=evalShell(sRaw,ang);
    px=ev.px;py=ev.py;pz=ev.pz;
    pw=ev.pw;settle=ev.settleCrease;seamSide=ev.seamSide;
    // Contact AO at deck/grass base, twine groove shadow, pleat valley shadow
    const baseAO=1-.24*smooth(.12,0,sRaw);
    const cinchAO=1-.25*exp(-sq((sRaw-neckS)/.038));
    const pleatAO=1+(.11*pw)*(ev.gatherEnv+.85*ev.cuffEnv);
    const settleAO=1+.05*settle*smooth(.06,.16,sRaw)*smooth(.46,.22,sRaw);
    const lumpAO=1+.045*ev.lump;
    shade=baseAO*cinchAO*pleatAO*settleAO*lumpAO;
   }else{
    // Rolled-over top lip (1.005) -> inner collar wall (1.03) -> deep dark throat (1.06)
    const rim=evalShell(.99,ang);
    const [cx,cy]=spineAt(.99);
    const dx=rim.px-cx,dy=rim.py-cy,rr=hypot(dx,dy)||.01;
    const ux=dx/rr,uy=dy/rr;
    pw=rim.pw;
    if(sRaw<1.015){
     // Rolled cloth lip thickness (~8 mm)
     px=rim.px-ux*.008;
     py=rim.py-uy*.008;
     pz=rim.pz+.004;
     shade=.92+.06*pw;
     sTone=.99;
    }else if(sRaw<1.045){
     // Descending inside gathered collar
     const [nx,ny]=spineAt(.87);
     const ir=max(.024,rr*.58);
     px=nx+ux*ir;
     py=ny+uy*ir;
     pz=mix(rim.pz,neckS*h+.025,.55);
     shade=.48+.08*pw;
     sTone=.90;
    }else{
     // Deep recessed cinch throat
     const [nx,ny]=spineAt(neckS);
     const ir=.014;
     px=nx+ux*ir;
     py=ny+uy*ir;
     pz=neckS*h-.005;
     shade=.24;
     sTone=neckS;
    }
   }

   const vIdx=pts.length;
   pts.push([px,py,pz]);
   // Strictly 2D metric cloth UVs with |v| < 3 << 512 (guarantees pot=false, real linen weave!)
   const uTex=frac*girthApprox*pal.uvScale;
   const vTex=sRaw*h*pal.uvScale;
   uvs.push([uTex,vTex]);

   // Vertex color: natural unbleached linen + woven owner's stripes + flour dust + seam + AO
   let col=mixRGB(pal.dark,pal.base,clamp(.58+.42*smooth(0,.35,sTone),0,1));
   // Angle relative to front (-Y, ang=-PI/2) or back (+Y, ang=+PI/2) center line for warp stripes
   const degFromFront=abs(((ang+PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const degFromBack=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,min(degFromFront,degFromBack),sTone);
   if(st&&!isLip)col=mixRGB(col,st[0],st[1]);
   else if(st&&sRaw<1.02)col=mixRGB(col,st[0],st[1]*.85);

   if(seamSide>.25)col=mixRGB(col,DYE.seam,.22*seamSide);

   // Soft pale flour dusting on upper belly, shoulders & mouth rim
   if(flourDust>.01&&!isLip){
    const dustMask=flourDust*(.45*smooth(.32,.76,sTone)*smooth(.90,.66,sTone)+.35*smooth(.86,.99,sTone)+.20*max(0,-sa)*smooth(.18,.52,sTone));
    const dustPatch=clamp(dustMask*(.72+.55*clothNoise(ang*1.7,sTone*1.4,seed+99)),0,.55);
    col=mixRGB(col,pal.dust,dustPatch);
   }

   col=scaleRGB(col,clamp(shade,.20,1.14));
   writeRGB(toneArr,vIdx,col);
  }
 }

 // Bottom cap center & top inner throat floor center
 const botCenterIdx=pts.length;
 pts.push([0,0,-baseDrop]);
 uvs.push([.5*girthApprox*pal.uvScale,0]);
 writeRGB(toneArr,botCenterIdx,scaleRGB(pal.dark,.48));

 const [tnx,tny]=spineAt(neckS);
 const topCenterIdx=pts.length;
 pts.push([tnx,tny,neckS*h-.012]);
 uvs.push([.5*girthApprox*pal.uvScale,h*pal.uvScale]);
 writeRGB(toneArr,topCenterIdx,scaleRGB(pal.dark,.20));

 // Indexed triangulation (strictly outward CCW winding)
 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   tris.push(a,b,d, a,d,e);
  }
 }
 // Bottom cap (normal -Z)
 for(let ci=0;ci<cols;ci++)tris.push(botCenterIdx,ci+1,ci);
 // Recessed throat floor (normal +Z)
 const lastRow=(nRings-1)*stride;
 for(let ci=0;ci<cols;ci++)tris.push(topCenterIdx,lastRow+ci,lastRow+ci+1);

 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Multi-turn hemp twine binding + knot + gravity-draped cord tails + optional mill tag
 const turns=detail>1?3:1;
 const ringSegs=detail>1?18:8;
 const cordSides=detail>1?5:4;
 const cordR=detail>1?.0092:.012;
 const [ncx,ncy]=spineAt(neckS);

 for(let t=0;t<turns;t++){
  const sRing=neckS+(t-(turns-1)*.5)*.016;
  const ringPts=[];
  for(let i=0;i<ringSegs;i++){
   const ang=TAU*i/ringSegs;
   const ev=evalShell(sRing,ang);
   const dx=ev.px-ncx,dy=ev.py-ncy,rr=hypot(dx,dy)||.01;
   const ux=dx/rr,uy=dy/rr;
   // Sit tightly on the gathered neck pleats with gentle helical pitch
   ringPts.push([ev.px+ux*(cordR*.62),ev.py+uy*(cordR*.62),ev.pz+(i/ringSegs-.5)*.003]);
  }
  emitTwineTube(lf,ringPts,cordR,t===1?CORD_MAT:CORD_DARK,cordSides,true);
 }

 if(detail>1){
  // Knot on oblique front (-PI/2 + small per-sack offset)
  const knotAng=-PI*.5+(hash(seed,91,7)-.5)*.45;
  const kev=evalShell(neckS,knotAng);
  const kdx=kev.px-ncx,kdy=kev.py-ncy,krr=hypot(kdx,kdy)||.01;
  const kux=kdx/krr,kuy=kdy/krr;
  const ktx=-kuy,kty=kux;
  const knotCenter=[kev.px+kux*(cordR*1.25),kev.py+kuy*(cordR*1.25),kev.pz];

  // Compact tied reef-knot loop
  emitTwineTube(lf,[
   [knotCenter[0]-ktx*.015,knotCenter[1]-kty*.015,knotCenter[2]+.006],
   [knotCenter[0]+kux*.009,knotCenter[1]+kuy*.009,knotCenter[2]+.002],
   [knotCenter[0]+ktx*.015,knotCenter[1]+kty*.015,knotCenter[2]-.006]
  ],cordR*1.12,CORD_MAT,5,false);

  // Two soft gravity-draped cord tails resting directly along the upper shoulder contour
  for(const sideSign of [-1,1]){
   const tailPts=[knotCenter];
   const tailLen=sideSign<0?.21:.16;
   const spreadAng=sideSign*(.18+.10*hash(seed,sideSign+5,8));
   for(let st=1;st<=5;st++){
    const fStep=st/5;
    const sCur=neckS-fStep*tailLen;
    const aCur=knotAng+spreadAng*pow(fStep,.85)+.05*sideSign*sin(fStep*PI);
    const ev=evalShell(sCur,aCur);
    const [scx,scy]=spineAt(sCur);
    const dx=ev.px-scx,dy=ev.py-scy,rr=hypot(dx,dy)||.01;
    // Hug the cloth surface cleanly (+cordR*0.85) so tail never floats or clips!
    tailPts.push([ev.px+(dx/rr)*(cordR*.90),ev.py+(dy/rr)*(cordR*.90),ev.pz]);
   }
   emitTwineTube(lf,tailPts,cordR*.82,CORD_DARK,4,false);
  }

  if(hasTag){
   const tagAng=knotAng+.22;
   const tev0=evalShell(neckS-.01,tagAng);
   const tev1=evalShell(neckS-.15,tagAng+.03);
   const [tcx,tcy]=spineAt(neckS-.08);
   const out=[tev1.px-tcx,tev1.py-tcy,.12];
   const down=sub3([tev1.px,tev1.py,tev1.pz],[tev0.px,tev0.py,tev0.pz]);
   emitMillTag(lf,[tev0.px+kux*.012,tev0.py+kuy*.012,tev0.pz-.004],out,down,stripe);
  }
 }
}

// ============================================================================
// 2. OPEN ROLLED-CUFF WORKING FLOUR SACK WITH HEAPED FLOUR & WOODEN SCOOP
// ============================================================================
const openOuterProfile=spline([
 [0.00, 0.80],
 [0.05, 0.96],
 [0.16, 1.02],
 [0.34, 1.00],
 [0.56, 0.95],
 [0.74, 0.91],
 [0.88, 0.94],
 [1.00, 0.99]
]);

export function emitOpenFlourSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  h=.58,rx=.29,ry=.26,
  cloth='bleached',stripe='doubleRed',
  baseDrop=.002,
  seed=41
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.bleached;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?24:10;
 const ph1=hash(seed,13,1)*TAU,ph2=hash(seed,29,2)*TAU;
 const stride=cols+1;
 const girthApprox=PI*(1.5*(rx+ry)-sqrt(rx*ry));

 // Continuous profile: bottom -> belly -> outer rolled-down cuff lip -> inner mouth wall
 // Each entry: [sBody, zFrac, rMul, cuffDrop, shadeMul, isInterior]
 const ringSpec=detail>1?[
  [.00, .00, .80,  0,    .76, false],
  [.04, .04, .95,  0,    .86, false],
  [.12, .12, 1.01, 0,    .95, false],
  [.24, .24, 1.02, 0,    .99, false],
  [.38, .38, .99,  0,   1.00, false],
  [.54, .54, .95,  0,   1.00, false],
  [.68, .68, .92,  0,    .95, false],
  [.77, .74, .94,  0,    .82, false], // shadow tuck beneath turned-down cuff
  [.79, .73, 1.035,1,    .88, false], // bottom lip of turned-down cuff
  [.86, .84, 1.08, 1,    .99, false], // plump outer rolled cuff belly
  [.95, .97, 1.04, 1,   1.04, false], // top outer shoulder of rolled collar
  [1.00,1.01,.96,  1,   1.06, false], // rounded top rim
  [1.03,.97, .88,  1,    .96, true ], // inner lip
  [1.08,.80, .85,  0,    .78, true ]  // inner wall descending into flour mound
 ]:[
  [.00, .00, .82, 0, .80, false],
  [.15, .15, 1.01,0, .96, false],
  [.45, .45, .97, 0,1.00, false],
  [.76, .75, .94, 0, .88, false],
  [.88, .86, 1.06,1, .98, false],
  [1.00,1.00,.96, 1,1.04, false],
  [1.08,.80, .85, 0, .78, true ]
 ];

 const nRings=ringSpec.length;
 const pts=[],uvs=[];
 const toneArr=new Uint8Array((nRings*stride+1)*3);

 for(let ri=0;ri<nRings;ri++){
  const [sBody,zFrac,rMul,isCuff,shadeMul,isInt]=ringSpec[ri];
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols;
   const ang=PI*.5+frac*TAU;
   const ca=cos(ang),sa=sin(ang);
   const sqP=2.0+.28*smooth(.28,.02,sBody);
   const ax=rx*rMul,ay=ry*rMul;
   let r=1/pow(pow(abs(ca)/ax,sqP)+pow(abs(sa)/ay,sqP),1/sqP);

   const ear=exp(-((1-abs(ca))/.050)-sq((sBody-.055)/.050));
   r+=.022*rx*ear;
   const lump=clothNoise(ang,min(1,sBody),seed);
   const cuffWave=isCuff?(.024*sin(4*ang+ph1)+.014*cos(7*ang+ph2)):0;
   r*=1+.026*lump+cuffWave;

   const rimZ=isCuff?h*(.024*sin(2*ang+ph2)+.015*cos(5*ang+ph1)):0;
   const px=r*ca;
   const py=r*sa;
   const pz=zFrac*h-baseDrop+rimZ;

   const vIdx=pts.length;
   pts.push([px,py,pz]);
   uvs.push([frac*girthApprox*pal.uvScale,sBody*h*pal.uvScale]);

   let col=mixRGB(pal.dark,pal.base,.64+.36*smooth(0,.35,min(1,sBody)));
   const degFromFront=abs(((ang+PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const degFromBack=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,min(degFromFront,degFromBack),min(1,sBody));
   if(st&&!isInt&&!isCuff)col=mixRGB(col,st[0],st[1]);
   // Generous flour dusting around the rolled collar and front lip of this active sack!
   const dustAmt=isCuff?.46:isInt?.62:(.26*smooth(.35,.80,sBody)+.14*max(0,-sa)*smooth(.18,.68,sBody));
   col=mixRGB(col,pal.dust,clamp(dustAmt*(.75+.40*lump),0,.72));
   col=scaleRGB(col,shadeMul*(1+.04*lump));
   writeRGB(toneArr,vIdx,col);
  }
 }

 const botCenterIdx=pts.length;
 pts.push([0,0,-baseDrop]);
 uvs.push([.5*girthApprox*pal.uvScale,0]);
 writeRGB(toneArr,botCenterIdx,scaleRGB(pal.dark,.48));

 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   tris.push(a,b,d, a,d,e);
  }
 }
 for(let ci=0;ci<cols;ci++)tris.push(botCenterIdx,ci+1,ci);
 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Heaped creamy wheat flour mound nestled inside the open sack (z ~ 0.48..0.585 m)
 const fCols=detail>1?18:8,fRings=detail>1?6:3;
 const fStride=fCols+1;
 const fPts=[],fUvs=[];
 const fTones=new Uint8Array((fRings*fStride+1)*3);
 const fBaseZ=h*.84;
 for(let ri=0;ri<fRings;ri++){
  const radFrac=(ri+1)/fRings;
  for(let ci=0;ci<=fCols;ci++){
   const frac=ci/fCols,ang=frac*TAU;
   const ca=cos(ang),sa=sin(ang);
   const rX=rx*.855*radFrac,rY=ry*.855*radFrac;
   const px=rX*ca,py=rY*sa;
   // Softly domed powder heap with slight scoop hollow on the +X/-Y side
   const dome=.078*(1-radFrac*radFrac);
   const scoopDip=-.026*exp(-sq((px-.055)/.095)-sq((py+.045)/.095));
   const ripple=.006*sin(px*28+py*22+ph1);
   const pz=fBaseZ+dome+scoopDip+ripple;
   const vIdx=fPts.length;
   fPts.push([px,py,pz]);
   fUvs.push([(px+.4)*1.3,(py+.4)*1.3]);
   // Subtle warm shadow near collar wall & inside scoop hollow
   const edgeShade=1-.14*smooth(.68,1.0,radFrac)+scoopDip*2.6;
   writeRGB(fTones,vIdx,scaleRGB(mixRGB(DYE.flourShade,DYE.flour,.74+.26*(1-radFrac)),clamp(edgeShade,.72,1.04)));
  }
 }
 const fCenterIdx=fPts.length;
 fPts.push([0,0,fBaseZ+.080]);
 fUvs.push([.52,.52]);
 writeRGB(fTones,fCenterIdx,DYE.flour);

 const fTris=[];
 for(let ci=0;ci<fCols;ci++)fTris.push(fCenterIdx,ci,ci+1);
 for(let ri=0;ri<fRings-1;ri++){
  const r0=ri*fStride,r1=(ri+1)*fStride;
  for(let ci=0;ci<fCols;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   fTris.push(a,e,d, a,d,b);
  }
 }
 lf.indexed(fPts,'linen',fUvs,fTris,fTones);

 // Carved wooden flour scoop resting in the flour heap (LOD2 detail)
 if(detail>1){
  const sf=lf.frame(.045,-.035,fBaseZ+.048,.52);
  // Scoop trough (U-shaped cedar bowl nestled in the flour)
  const bowlL=.135,bowlR=.044,segs=7;
  const ringPts=[];
  for(let j=0;j<2;j++){
   const bx=j?bowlL*.55:-bowlL*.45;
   const bz=j?.028:-.014;
   const rCur=j?bowlR*.92:bowlR;
   const arc=[];
   for(let i=0;i<=segs;i++){
    const a=PI+(i/segs)*PI; // bottom half-cylinder U-trough
    arc.push([bx,rCur*cos(a),bz+rCur*sin(a)]);
   }
   ringPts.push(arc);
  }
  const tThick=.007;
  for(let i=0;i<segs;i++){
   const a0=ringPts[0][i],a1=ringPts[0][i+1],b0=ringPts[1][i],b1=ringPts[1][i+1];
   sf.face([a0,b0,b1,a1],'cedar');
   sf.face([[a0[0],a0[1],a0[2]+tThick],[a1[0],a1[1],a1[2]+tThick],[b1[0],b1[1],b1[2]+tThick],[b0[0],b0[1],b0[2]+tThick]],['cedar','#c28b5b']);
  }
  // Closed rear end cap of scoop + turned oak handle rising gently toward rim
  sf.box(bowlL*.52,0,.028,.012,bowlR*1.65,bowlR*.92,'cedar');
  sf.rod([bowlL*.54,0,.048],[bowlL*.54+.105,0,.115],.014,'oak',7,.017);
 }
}

// ============================================================================
// 3. HORIZONTAL LAID-DOWN / STACKED HEAVY PILLOW FLOUR SACK
// ============================================================================
// Axis: local X = sack length u in [-L/2 .. +L/2] (-X = sewn end with corner
// ears, +X = gathered tied mouth); local Y = width [-W/2 .. +W/2]; local Z =
// thickness [0 .. H] resting flat on plank or draping softly over a lower sack.
export function emitLyingSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  length=.76,width=.46,height=.26,
  drapeSag=0,      // >0 when resting on top of a lower sack: ends droop softly by drapeSag!
  groundSlope=null, // [gx, gy] in f's local frame (before sack yaw)
  cloth='hemp',stripe='none',
  flourDust=.18,
  baseDrop=.002,
  seed=101
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.hemp;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?22:10; // around cross-section (Y-Z loop)
 const rings=detail>1?16:7; // along length X from sewn end (-1) to tied mouth (+1)
 const stride=cols+1;

 const ph1=hash(seed,17,1)*TAU,ph2=hash(seed,31,2)*TAU,ph3=hash(seed,47,3)*TAU;
 let slX=0,slY=0;
 if(groundSlope){
  const c=cos(yaw),s=sin(yaw);
  slX=c*groundSlope[0]-s*groundSlope[1];
  slY=s*groundSlope[0]+c*groundSlope[1];
 }

 const halfL=length*.5,halfW=width*.5,halfH=height*.5;
 // Length stations u in [-1..+1]:
 //   -1.00 = sewn flat seam end (ears at +-Y)
 //   -0.90..+0.58 = broad heavy pillow belly
 //   +0.78 = pinched twine cinch
 //   +0.96 = flared cloth ruffle end
 //   +1.00 = recessed throat lip
 const uList=detail>1
  ?[-1.00,-.95,-.86,-.72,-.54,-.34,-.12,.12,.34,.52,.66,.75,.80,.87,.95,1.00]
  :[-1.00,-.78,-.36,.08,.48,.76,.96];

 const nRings=uList.length;
 const pts=[],uvs=[];
 const toneArr=new Uint8Array((nRings*stride+2)*3);
 const girthApprox=PI*(1.5*(halfW+halfH)-sqrt(halfW*halfH));
 const cinchU=.78;

 // Width & height envelopes along length u in [-1 .. +1]
 const wEnv=spline([
  [-1.00, .78],
  [-0.90, .96],
  [-0.72, 1.02],
  [-0.30, 1.03],
  [ 0.20, 1.00],
  [ 0.52, .82],
  [ 0.68, .50],
  [ 0.78, .22], // pinched horizontal twine cinch
  [ 0.87, .33],
  [ 0.96, .42],
  [ 1.00, .28]
 ]);
 const hEnv=spline([
  [-1.00, .22], // flat sewn seam ridge at bottom end
  [-0.90, .68],
  [-0.72, .96],
  [-0.30, 1.03],
  [ 0.20, 1.00],
  [ 0.52, .85],
  [ 0.68, .56],
  [ 0.78, .32],
  [ 0.87, .44],
  [ 0.96, .54],
  [ 1.00, .36]
 ]);

 function pleat(ang){
  return .50*sin(6*ang+ph1)+.32*sin(9*ang+ph2)+.18*sin(13*ang+ph3);
 }

 // Evaluate lying-sack cross-section at length station u and loop angle ang (0=+Y, PI/2=+Z, -PI/2=-Z)
 function evalCross(u,ang){
  const cy=cos(ang),sz=sin(ang);
  const wy=halfW*wEnv(u);
  const hz=halfH*hEnv(u);
  // Flat-bottomed pillow cross-section: squircle on bottom half, rounder dome on top
  const sqP=sz<0?2.65:2.15;
  let ry=wy,rz=hz;
  let r=1/pow(pow(abs(cy)/max(1e-4,ry),sqP)+pow(abs(sz)/max(1e-4,rz),sqP),1/sqP);

  // Two distinct sewn-corner "ears" at u ≈ -0.96, |cos(ang)| ≈ 1
  const ear=exp(-((1-abs(cy))/.055)-sq((u+.94)/.09));
  r+=.038*halfW*ear;

  // Organic fill lumps across belly
  const bodyEnv=smooth(-1.0,-.75,u)*smooth(.74,.48,u);
  const lump=clothNoise(ang,(u+1)*.5,seed);
  r*=1+bodyEnv*.036*lump;

  // Gather pleats at tied end (+X)
  const pw=pleat(ang);
  const gatherEnv=smooth(.46,cinchU,u)*smooth(.94,cinchU,u);
  const cuffEnv=smooth(cinchU,.97,u);
  r*=1+.16*pw*gatherEnv+.25*pw*cuffEnv;

  let py=r*cy;
  // Flatten lower underside onto supporting plane so sack rests heavily without floating!
  let zOff=r*sz;
  if(sz<0&&u<cinchU){
   // Gently flatten bottom underside flush to -halfH*.92 so bottom contacts z = -baseDrop
   const flatZone=smooth(-.88,-.50,u)*smooth(.62,.35,u);
   const maxDepth=halfH*(.96-.04*flatZone);
   zOff=max(-maxDepth,zOff);
  }

  // Gravity drape sag when stacked on top of a lower sack (ends bend smoothly downward)
  const sag=-drapeSag*pow(clamp(abs(u)/.92,0,1),1.85);
  // Tied neck naturally droops slightly toward the plank
  const neckDroop=-.022*smooth(.58,.96,u);
  // Subtle wavy ruffle length variation at tied mouth
  const px=u*halfL+cuffEnv*.025*(sin(2*ang+ph2)+.5*pw);

  let pz=halfH*.92+zOff+sag+neckDroop-baseDrop;
  // Keep underside from sinking far below supporting plane if drapeSag == 0
  if(drapeSag<=.001)pz=max(-baseDrop,pz);
  if(groundSlope){
   pz+=px*slX+py*slY;
  }
  return {px,py,pz,pw,lump,gatherEnv,cuffEnv,sz,cy};
 }

 for(let ri=0;ri<nRings;ri++){
  const u=uList[ri];
  const isRecess=u>=.995;
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols;
   // Seam placed along underside (-Z, ang = -PI/2) so top/sides have seamless weave!
   const ang=-PI*.5+frac*TAU;
   const ev=evalCross(isRecess?.95:u,ang);
   let {px,py,pz}=ev;
   let shade=1;
   if(isRecess){
    // Folded inner mouth throat facing +X
    px=cinchU*halfL+.025;
    py*=0.42;
    pz=mix(pz,halfH*.72-drapeSag*.85,.55);
    shade=.28;
   }else{
    const botAO=1-.28*smooth(.0,-.95,ev.sz);
    const cinchAO=1-.26*exp(-sq((u-cinchU)/.045));
    const pleatAO=1+.11*ev.pw*(ev.gatherEnv+.85*ev.cuffEnv);
    const endAO=1-.14*smooth(-.84,-1.0,u);
    shade=botAO*cinchAO*pleatAO*endAO*(1+.045*ev.lump);
   }

   const vIdx=pts.length;
   pts.push([px,py,pz]);
   uvs.push([((u+1)*.5)*length*pal.uvScale,frac*girthApprox*pal.uvScale]);

   let col=mixRGB(pal.dark,pal.base,.56+.44*smooth(-.6,.5,ev.sz));
   // Woven mill stripes run along length (top center line ang = +PI/2, bottom -PI/2)
   const degTop=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const degBot=abs(((ang+PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,min(degTop,degBot),(u+1)*.5);
   if(st&&!isRecess)col=mixRGB(col,st[0],st[1]);

   // Subtle flour dusting on upper belly dome
   if(flourDust>.01&&!isRecess){
    const dMask=flourDust*smooth(-.1,.75,ev.sz)*smooth(-1.0,-.5,u)*smooth(.90,.55,u);
    col=mixRGB(col,pal.dust,clamp(dMask*(.75+.45*ev.lump),0,.45));
   }
   col=scaleRGB(col,clamp(shade,.22,1.12));
   writeRGB(toneArr,vIdx,col);
  }
 }

 // Sewn end cap center (-X) & recessed tied throat center (+X)
 const sewnCenterIdx=pts.length;
 const sewnSag=-drapeSag-baseDrop;
 pts.push([-halfL,0,halfH*.62+sewnSag+(groundSlope?-halfL*slX:0)]);
 uvs.push([0,.5*girthApprox*pal.uvScale]);
 writeRGB(toneArr,sewnCenterIdx,scaleRGB(pal.dark,.72));

 const mouthCenterIdx=pts.length;
 pts.push([cinchU*halfL+.012,0,halfH*.68-drapeSag*.85-baseDrop+(groundSlope?cinchU*halfL*slX:0)]);
 uvs.push([length*pal.uvScale,.5*girthApprox*pal.uvScale]);
 writeRGB(toneArr,mouthCenterIdx,scaleRGB(pal.dark,.22));

 // Winding check for lying sack:
 // T_u = (+1, 0, 0), T_ang = (0, -sin(ang), cos(ang))
 // T_u x T_ang = (0, -cos(ang), -sin(ang)) = INWARD!
 // So T_ang x T_u = (0, cos(ang), sin(ang)) = OUTWARD!
 // Quad corners: a=(r,c), b=(r,c+1), d=(r+1,c+1), e=(r+1,c)
 // (e - a) = +T_u, (b - a) = +T_ang -> (b - a) x (e - a) = T_ang x T_u = OUTWARD!
 // Wait: verify! (b-a)x(e-a) = [0,-sin,cos] x [1,0,0] = [0, cos, sin] = OUTWARD!
 // So [a, b, d] and [a, d, e] are STRICTLY OUTWARD CCW!
 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   tris.push(a,b,d, a,d,e);
  }
 }
 // Sewn end cap (-X normal): [sewnCenter, ci+1, ci] -> (p[ci+1]-c)x(p[ci]-c) points -X!
 for(let ci=0;ci<cols;ci++)tris.push(sewnCenterIdx,ci+1,ci);
 // Mouth throat cap (+X normal): [mouthCenter, last+ci, last+ci+1] -> points +X!
 const lastRow=(nRings-1)*stride;
 for(let ci=0;ci<cols;ci++)tris.push(mouthCenterIdx,lastRow+ci,lastRow+ci+1);

 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Horizontal multi-turn hemp twine ring around the pinched mouth end (+X)
 const turns=detail>1?2:1;
 const rSegs=detail>1?16:8;
 const cordR=detail>1?.0085:.011;
 for(let t=0;t<turns;t++){
  const uRing=cinchU+(t-.5)*.024;
  const rPts=[];
  for(let i=0;i<rSegs;i++){
   const ang=TAU*i/rSegs;
   const ev=evalCross(uRing,ang);
   rPts.push([ev.px,ev.py+cos(ang)*(cordR*.55),ev.pz+sin(ang)*(cordR*.55)]);
  }
  emitTwineTube(lf,rPts,cordR,t?CORD_MAT:CORD_DARK,detail>1?5:4,true);
 }
}
