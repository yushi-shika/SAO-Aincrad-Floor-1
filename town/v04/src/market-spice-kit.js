// Shared sculpted sacks, baskets, stoneware crocks, wooden caddies, and
// coopered grain measures for the Three-Roads Market (market-spice*.js).
//
// Strict craft.js / yardFragment (YARD_FINISH) material contracts:
//   - Cloth sacks ('linen', k=9) MUST use 2D metric UVs (|uv.y| < 512) via
//     k.indexed() so building-surface.js:120 keeps pot=false (real scanned
//     woven linen, rough=0.864, coat=0, backlit fabric glow).
//   - Granular spice/grain mounds ('crumb', k=38) use smooth 3D octahedral
//     normals via k.indexed() (matte organic fresh shader, never glossy).
//   - Wheel-thrown glazed stoneware crocks ('lime' k=0 / 'linen' k=9 with
//     3D octahedral normals) intentionally trigger pot=true (wheel-thrown
//     throwing rings, rough=0.287, coat=0.79).
//   - Stateless deterministic hash(): NEVER consumes kit.rng!
const {PI,sin,cos,abs,min,max,hypot,sqrt,exp,pow,floor,round}=Math;
export const TAU=PI*2;
export const sides=[-1,1];

export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const sq=x=>x*x;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

export function hash(a,b=0,c=0){
 let h=Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b^0x85ebca6b,2246822519)^Math.imul(c^0xc2b2ae35,3266489917);
 h=Math.imul(h^h>>>15,2246822519);
 h=Math.imul(h^h>>>13,3266489917);
 return ((h^h>>>16)>>>0)/4294967296;
}

export const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const scale3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit3=a=>{const l=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*l,a[1]*l,a[2]*l]};

export function rgb(hex){
 const n=parseInt(hex.slice(1),16);
 return [(n>>16)&255,(n>>8)&255,n&255];
}
export function mixRGB(a,b,t){
 const s=1-t;
 return [s*a[0]+t*b[0],s*a[1]+t*b[1],s*a[2]+t*b[2]];
}
export function scaleRGB(c,k){return [c[0]*k,c[1]*k,c[2]*k]}
export function writeRGB(dst,idx,c){
 const o=idx*3;
 dst[o]=clamp(round(c[0]),0,255);
 dst[o+1]=clamp(round(c[1]),0,255);
 dst[o+2]=clamp(round(c[2]),0,255);
}

// Smooth periodic value noise on (ang in rad, v in [0..1])
function clothNoise(ang,v,seed){
 const u=((ang/TAU)%1+1)%1*8;
 const y=v*6+seed*.37;
 const i=floor(u),j=floor(y),fx=u-i,fy=y-j;
 const wx=fx*fx*fx*(fx*(fx*6-15)+10);
 const wy=fy*fy*fy*(fy*(fy*6-15)+10);
 const at=(ix,iy)=>hash(((ix%8)+8)%8,iy,seed);
 return (at(i,j)*(1-wx)+at(i+1,j)*wx)*(1-wy)+(at(i,j+1)*(1-wx)+at(i+1,j+1)*wx)*wy-.5;
}

function spline(pts){
 const n=pts.length,m=new Array(n);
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

export const CLOTH={
 bleached:{base:rgb('#e1d4b8'),dark:rgb('#b5a182'),dust:rgb('#f2ead6'),uvScale:1.22},
 flax:    {base:rgb('#d6c4a0'),dark:rgb('#a48f6b'),dust:rgb('#ece0c6'),uvScale:1.08},
 oatmeal: {base:rgb('#cab28a'),dark:rgb('#957e58'),dust:rgb('#e5d7bb'),uvScale:.96},
 hemp:    {base:rgb('#bc9f72'),dark:rgb('#876c45'),dust:rgb('#decfa9'),uvScale:.82},
 burlap:  {base:rgb('#ad8d62'),dark:rgb('#785d3a'),dust:rgb('#d3c19f'),uvScale:.74}
};

export const SPICE_FILL={
 flour:   {hi:rgb('#f2e8d2'),lo:rgb('#d4c4a4')},
 millet:  {hi:rgb('#e0b960'),lo:rgb('#b08635')},
 turmeric:{hi:rgb('#d99326'),lo:rgb('#9e5f14')},
 paprika: {hi:rgb('#b53322'),lo:rgb('#7a1c14')},
 lentils: {hi:rgb('#88924c'),lo:rgb('#56612c')},
 oats:    {hi:rgb('#dfd1b0'),lo:rgb('#b09d78')},
 herbs:   {hi:rgb('#6c7f43'),lo:rgb('#445427')},
 beans:   {hi:rgb('#7c4632'),lo:rgb('#4d281b')}
};

const DYE={
 madder:rgb('#8c3c34'),
 indigo:rgb('#374d61'),
 moss:  rgb('#4a6142'),
 ochre: rgb('#a8722d'),
 seam:  rgb('#7a654a')
};

export const CORD_MAT=['rope','#ab8b5a'];
export const CORD_DARK=['rope','#83663d'];
export const CORD_OAT=['rope','#cbb68e'];
const TAG_MAT=['linen','#e6d9be'];

function stripeBlend(stripe,deg,tAlong){
 if(!stripe||stripe==='none')return null;
 const d=abs(deg);
 if(stripe==='doubleRed'){
  const m=max(1-smooth(3.4,6.4,abs(d-8.0)),.90*(1-smooth(1.9,4.2,abs(d-15.8))));
  return m>.01?[DYE.madder,m*.84]:null;
 }
 if(stripe==='tripleIndigo'){
  const m=max(1-smooth(3.8,7.0,d),.86*(1-smooth(2.0,4.5,abs(d-13.8))));
  return m>.01?[DYE.indigo,m*.82]:null;
 }
 if(stripe==='mossBand'){
  const m=max(1-smooth(4.8,8.4,d),.78*(1-smooth(1.9,4.4,abs(d-15.0))));
  return m>.01?[DYE.moss,m*.78]:null;
 }
 if(stripe==='bandRed'){
  const h=abs(tAlong-.38);
  const m=max(1-smooth(.028,.052,h),.72*(1-smooth(.009,.022,abs(h-.072))));
  return m>.01?[DYE.madder,m*.78]:null;
 }
 if(stripe==='bandOchre'){
  const h=abs(tAlong-.35);
  const m=max(1-smooth(.030,.056,h),.70*(1-smooth(.009,.022,abs(h-.074))));
  return m>.01?[DYE.ochre,m*.78]:null;
 }
 if(stripe==='singleRed'){
  const m=1-smooth(3.6,7.0,d);
  return m>.01?[DYE.madder,m*.80]:null;
 }
 return null;
}

// Swept indexed hemp twine/stem tube with 2D metric UVs & subtle helical ply shading.
export function emitTwineTube(k,pts,r,mat=CORD_MAT,sidesN=4,closed=false){
 const L=pts.length;
 if(L<2)return;
 const baseCol=rgb(Array.isArray(mat)?mat[1]:'#ab8b5a');
 const rows=closed?L+1:L,stride=sidesN+1;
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
  for(let ci=0;ci<=sidesN;ci++){
   const frac=ci/sidesN,a=TAU*frac,ca=r*cos(a),sa=r*sin(a);
   const idx=vPts.length;
   vPts.push([p[0]+ca*u[0]+sa*v[0],p[1]+ca*u[1]+sa*v[1],p[2]+ca*u[2]+sa*v[2]]);
   vUvs.push([frac*ringLen,sCur]);
   const ply=1+.13*cos(TAU*(sCur/.022+frac*2));
   writeRGB(vTones,idx,scaleRGB(baseCol,ply));
  }
 }
 const tris=[];
 for(let rj=0;rj<rows-1;rj++){
  const r0=rj*stride,r1=(rj+1)*stride;
  for(let ci=0;ci<sidesN;ci++){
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
  for(let ci=0;ci<sidesN;ci++){
   tris.push(c0,ci+1,ci);
   tris.push(c1,lastRow+ci,lastRow+ci+1);
  }
 }
 k.indexed(vPts,mat,vUvs,tris,vTones);
}

// Small hanging parchment merchant grade tag tied beneath the sack knot.
function emitGradeTag(k,anchor,outDir,downDir,stripe){
 const out=unit3(outDir);
 const side=unit3(cross3([0,0,1],out));
 const down=unit3(downDir);
 const w=.017,h=.050,t=.002;
 const p0=[anchor[0]+out[0]*.005,anchor[1]+out[1]*.005,anchor[2]+out[2]*.005];
 k.beam(anchor,[p0[0]+down[0]*.012,p0[1]+down[1]*.012,p0[2]+down[2]*.012],.003,.003,CORD_DARK);
 const topC=[p0[0]+down[0]*.010,p0[1]+down[1]*.010,p0[2]+down[2]*.010];
 const midC=[topC[0]+down[0]*(h*.70),topC[1]+down[1]*(h*.70),topC[2]+down[2]*(h*.70)];
 const botC=[topC[0]+down[0]*h,topC[1]+down[1]*h,topC[2]+down[2]*h];
 const pt=(c,su,st)=>[c[0]+side[0]*su+out[0]*st,c[1]+side[1]*su+out[1]*st,c[2]+side[2]*su+out[2]*st];
 const bandHex=stripe==='tripleIndigo'?'#374d61':stripe==='mossBand'?'#4a6142':stripe==='bandOchre'?'#a8722d':'#8c3c34';
 const uvTop=[[0,0],[w*2,0],[w*2,h*.70],[0,h*.70]];
 const uvBot=[[0,h*.70],[w*2,h*.70],[w*2,h],[0,h]];
 k.face([pt(topC,-w,t),pt(topC,w,t),pt(midC,w,t),pt(midC,-w,t)],TAG_MAT,uvTop);
 k.face([pt(midC,-w,t),pt(midC,w,t),pt(botC,w,t),pt(botC,-w,t)],['linen',bandHex],uvBot);
 k.face([pt(topC,w,-t),pt(topC,-w,-t),pt(midC,-w,-t),pt(midC,w,-t)],['linen','#cdc0a2'],uvTop);
 k.face([pt(midC,w,-t),pt(midC,-w,-t),pt(botC,-w,-t),pt(botC,w,-t)],['linen',bandHex],uvBot);
}

// ============================================================================
// 1. STANDING / SLUMPED SHELF TIED SACK (strictly 2D metric cloth UVs!)
// ============================================================================
const tiedProfile=spline([
 [0.00, 0.79],
 [0.05, 0.95],
 [0.13, 1.00],
 [0.25, 1.01],
 [0.39, 0.97],
 [0.53, 0.88],
 [0.65, 0.72],
 [0.74, 0.48],
 [0.81, 0.21],
 [0.85, 0.23],
 [0.92, 0.35],
 [0.99, 0.43]
]);

export function emitShelfTiedSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  h=.54,rx=.16,ry=.115,
  leanX=0,leanY=0,
  neckTiltX=0,neckTiltY=0,
  slump=1.0,
  cloth='flax',stripe='doubleRed',
  dust=.18,hasTag=false,baseDrop=.0015,seed=1
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.flax;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?20:9;
 const ph1=hash(seed,11,1)*TAU,ph2=hash(seed,23,2)*TAU,ph3=hash(seed,37,3)*TAU;
 const ph4=hash(seed,53,4)*TAU,ph5=hash(seed,71,5)*TAU;

 const sList=detail>1
  ?[0,.03,.08,.15,.24,.34,.45,.56,.66,.74,.79,.815,.85,.91,.96,.99, 1.006,1.035,1.06]
  :[0,.12,.32,.56,.75,.815,.93,.99, 1.04];

 const nRings=sList.length,stride=cols+1;
 const pts=[],uvs=[];
 const toneArr=new Uint8Array((nRings*stride+2)*3);
 const girthApprox=PI*(1.5*(rx+ry)-sqrt(rx*ry));
 const neckS=.815;

 function spineAt(s){
  const t=clamp(s,0,1),t2=t*t;
  let cx=leanX*(.35*t+.65*t2),cy=leanY*(.35*t+.65*t2);
  if(t>neckS){
   const nt=(t-neckS)/(1-neckS);
   cx+=neckTiltX*nt*nt;cy+=neckTiltY*nt*nt;
  }
  return [cx,cy];
 }
 function pleatWave(ang){
  return .50*sin(6*ang+ph1)+.32*sin(9*ang+ph2)+.20*sin(13*ang+ph3);
 }
 function evalShell(s,ang){
  const ca=cos(ang),sa=sin(ang);
  const baseScale=tiedProfile(s);
  const bellyBoost=1+(slump-1)*.08*exp(-sq((s-.20)/.18));
  let ax=rx*baseScale*bellyBoost,ay=ry*baseScale*bellyBoost;
  const sqP=2.0+.30*smooth(.28,.02,s);
  const neckBlend=smooth(.62,.82,s);
  const rMean=.5*(ax+ay);
  ax=mix(ax,rMean,neckBlend*.65);
  ay=mix(ay,rMean,neckBlend*.65);
  let r=1/pow(pow(abs(ca)/max(1e-4,ax),sqP)+pow(abs(sa)/max(1e-4,ay),sqP),1/sqP);

  const ear=exp(-((1-abs(ca))/.052)-sq((s-.055)/.052));
  r+=.024*rx*ear*slump;

  const bodyEnv=smooth(.02,.10,s)*smooth(.76,.56,s);
  const lump=clothNoise(ang,s,seed);
  const settleCrease=sin(s*34+1.1*sin(2*ang+ph4)+ph5)*smooth(.06,.16,s)*smooth(.46,.22,s);
  r*=1+bodyEnv*(.034*lump+.015*slump*settleCrease);

  const pw=pleatWave(ang);
  const gatherEnv=smooth(.52,.815,s)*smooth(.94,.815,s);
  const cuffEnv=smooth(.815,.99,s);
  r*=1+.14*pw*gatherEnv+.24*pw*cuffEnv;

  const seamSide=exp(-((1-abs(ca))/.012))*smooth(.04,.14,s)*smooth(.86,.74,s);
  r+=.0024*seamSide;

  const [cx,cy]=spineAt(s);
  const rimWave=cuffEnv*h*(.042*sin(2*ang+ph4)+.026*cos(3*ang-ph5)+.014*pw);
  return {px:cx+r*ca,py:cy+r*sa,pz:s*h-baseDrop+rimWave,r,pw,settleCrease,seamSide,lump,cuffEnv,gatherEnv};
 }

 for(let ri=0;ri<nRings;ri++){
  const sRaw=sList[ri],isLip=sRaw>1.0;
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols,ang=PI*.5+frac*TAU,sa=sin(ang);
   let px,py,pz,shade=1,pw=0,settle=0,seamSide=0,sTone=min(1,sRaw);
   if(!isLip){
    const ev=evalShell(sRaw,ang);
    px=ev.px;py=ev.py;pz=ev.pz;pw=ev.pw;settle=ev.settleCrease;seamSide=ev.seamSide;
    const baseAO=1-.24*smooth(.12,0,sRaw);
    const cinchAO=1-.25*exp(-sq((sRaw-neckS)/.040));
    const pleatAO=1+(.11*pw)*(ev.gatherEnv+.85*ev.cuffEnv);
    const settleAO=1+.05*settle*smooth(.06,.16,sRaw)*smooth(.46,.22,sRaw);
    shade=baseAO*cinchAO*pleatAO*settleAO*(1+.045*ev.lump);
   }else{
    const rim=evalShell(.99,ang);
    const [cx,cy]=spineAt(.99);
    const dx=rim.px-cx,dy=rim.py-cy,rr=hypot(dx,dy)||.01,ux=dx/rr,uy=dy/rr;
    pw=rim.pw;
    if(sRaw<1.02){
     px=rim.px-ux*.0055;py=rim.py-uy*.0055;pz=rim.pz+.003;shade=.92+.06*pw;sTone=.99;
    }else if(sRaw<1.05){
     const [nx,ny]=spineAt(.87);const ir=max(.016,rr*.56);
     px=nx+ux*ir;py=ny+uy*ir;pz=mix(rim.pz,neckS*h+.016,.55);shade=.48+.08*pw;sTone=.90;
    }else{
     const [nx,ny]=spineAt(neckS);
     px=nx+ux*.010;py=ny+uy*.010;pz=neckS*h-.004;shade=.24;sTone=neckS;
    }
   }
   const vIdx=pts.length;
   pts.push([px,py,pz]);
   uvs.push([frac*girthApprox*pal.uvScale,sRaw*h*pal.uvScale]);

   let col=mixRGB(pal.dark,pal.base,clamp(.58+.42*smooth(0,.35,sTone),0,1));
   const degFromFront=abs(((ang+PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const degFromBack=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,min(degFromFront,degFromBack),sTone);
   if(st&&!isLip)col=mixRGB(col,st[0],st[1]);
   else if(st&&sRaw<1.02)col=mixRGB(col,st[0],st[1]*.85);
   if(seamSide>.25)col=mixRGB(col,DYE.seam,.22*seamSide);
   if(dust>.01&&!isLip){
    const dMask=dust*(.42*smooth(.32,.76,sTone)*smooth(.90,.66,sTone)+.32*smooth(.86,.99,sTone)+.20*max(0,-sa)*smooth(.18,.52,sTone));
    col=mixRGB(col,pal.dust,clamp(dMask*(.72+.50*clothNoise(ang*1.7,sTone*1.4,seed+99)),0,.50));
   }
   writeRGB(toneArr,vIdx,scaleRGB(col,clamp(shade,.20,1.14)));
  }
 }

 const botIdx=pts.length;
 pts.push([0,0,-baseDrop]);uvs.push([.5*girthApprox*pal.uvScale,0]);
 writeRGB(toneArr,botIdx,scaleRGB(pal.dark,.48));
 const [tnx,tny]=spineAt(neckS);
 const topIdx=pts.length;
 pts.push([tnx,tny,neckS*h-.008]);uvs.push([.5*girthApprox*pal.uvScale,h*pal.uvScale]);
 writeRGB(toneArr,topIdx,scaleRGB(pal.dark,.20));

 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;tris.push(a,b,d, a,d,e)}
 }
 for(let ci=0;ci<cols;ci++)tris.push(botIdx,ci+1,ci);
 const lastRow=(nRings-1)*stride;
 for(let ci=0;ci<cols;ci++)tris.push(topIdx,lastRow+ci,lastRow+ci+1);
 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Hemp twine collar + knot + hanging tails + optional parchment tag
 const turns=detail>1?3:1,ringSegs=detail>1?16:8,cordSides=detail>1?4:3;
 const cordR=detail>1?.0062:.008;
 const [ncx,ncy]=spineAt(neckS);
 for(let t=0;t<turns;t++){
  const sRing=neckS+(t-(turns-1)*.5)*.018;
  const ringPts=[];
  for(let i=0;i<ringSegs;i++){
   const ang=TAU*i/ringSegs,ev=evalShell(sRing,ang);
   const dx=ev.px-ncx,dy=ev.py-ncy,rr=hypot(dx,dy)||.01;
   ringPts.push([ev.px+(dx/rr)*(cordR*.65),ev.py+(dy/rr)*(cordR*.65),ev.pz+(i/ringSegs-.5)*.002]);
  }
  emitTwineTube(lf,ringPts,cordR,t===1?CORD_MAT:CORD_DARK,cordSides,true);
 }
 if(detail>1){
  const knotAng=-PI*.5+(hash(seed,91,7)-.5)*.45;
  const kev=evalShell(neckS,knotAng);
  const kdx=kev.px-ncx,kdy=kev.py-ncy,krr=hypot(kdx,kdy)||.01;
  const kux=kdx/krr,kuy=kdy/krr,ktx=-kuy,kty=kux;
  const knotC=[kev.px+kux*(cordR*1.25),kev.py+kuy*(cordR*1.25),kev.pz];
  emitTwineTube(lf,[
   [knotC[0]-ktx*.011,knotC[1]-kty*.011,knotC[2]+.004],
   [knotC[0]+kux*.007,knotC[1]+kuy*.007,knotC[2]+.001],
   [knotC[0]+ktx*.011,knotC[1]+kty*.011,knotC[2]-.004]
  ],cordR*1.12,CORD_MAT,4,false);
  for(const sgn of sides){
   const tailPts=[knotC];
   const tailLen=sgn<0?.22:.16,spreadAng=sgn*(.19+.10*hash(seed,sgn+5,8));
   for(let st=1;st<=4;st++){
    const fStep=st/4,sCur=neckS-fStep*tailLen;
    const aCur=knotAng+spreadAng*pow(fStep,.85)+.05*sgn*sin(fStep*PI);
    const ev=evalShell(sCur,aCur),[scx,scy]=spineAt(sCur);
    const dx=ev.px-scx,dy=ev.py-scy,rr=hypot(dx,dy)||.01;
    tailPts.push([ev.px+(dx/rr)*(cordR*.92),ev.py+(dy/rr)*(cordR*.92),ev.pz]);
   }
   emitTwineTube(lf,tailPts,cordR*.80,CORD_DARK,3,false);
  }
  if(hasTag){
   const tagAng=knotAng+.24;
   const tev0=evalShell(neckS-.01,tagAng),tev1=evalShell(neckS-.16,tagAng+.03);
   const [tcx,tcy]=spineAt(neckS-.08);
   emitGradeTag(lf,[tev0.px+kux*.009,tev0.py+kuy*.009,tev0.pz-.003],
    [tev1.px-tcx,tev1.py-tcy,.10],sub3([tev1.px,tev1.py,tev1.pz],[tev0.px,tev0.py,tev0.pz]),stripe);
  }
 }
}

// ============================================================================
// 2. OPEN ROLLED-CUFF SACK WITH GRANULAR GRAIN/SPICE HEAP & WOODEN SCOOP
// ============================================================================
export function emitShelfOpenSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  h=.36,rx=.155,ry=.120,
  cloth='bleached',stripe='doubleRed',fill='flour',
  hasScoop=true,baseDrop=.0015,seed=41
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.bleached;
 const fPal=SPICE_FILL[fill]||SPICE_FILL.flour;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?20:9,stride=cols+1;
 const ph1=hash(seed,13,1)*TAU,ph2=hash(seed,29,2)*TAU;
 const girthApprox=PI*(1.5*(rx+ry)-sqrt(rx*ry));

 const ringSpec=detail>1?[
  [.00,.00,.81,0,.76,false],[.05,.05,.96,0,.88,false],[.15,.15,1.01,0,.96,false],
  [.32,.32,1.00,0,1.00,false],[.52,.52,.96,0,1.00,false],[.68,.68,.93,0,.94,false],
  [.77,.74,.95,0,.82,false],[.79,.73,1.04,1,.88,false],[.87,.84,1.08,1,.99,false],
  [.95,.97,1.04,1,1.04,false],[1.00,1.01,.96,1,1.06,false],[1.03,.97,.88,1,.95,true],
  [1.08,.78,.85,0,.76,true]
 ]:[
  [.00,.00,.82,0,.80,false],[.22,.22,1.01,0,.96,false],[.58,.58,.96,0,1.00,false],
  [.84,.82,1.06,1,.98,false],[1.00,1.00,.96,1,1.04,false],[1.08,.78,.85,0,.76,true]
 ];

 const nRings=ringSpec.length,pts=[],uvs=[];
 const toneArr=new Uint8Array((nRings*stride+1)*3);

 for(let ri=0;ri<nRings;ri++){
  const [sBody,zFrac,rMul,isCuff,shadeMul,isInt]=ringSpec[ri];
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols,ang=PI*.5+frac*TAU,ca=cos(ang),sa=sin(ang);
   const sqP=2.0+.26*smooth(.28,.02,sBody);
   let r=1/pow(pow(abs(ca)/(rx*rMul),sqP)+pow(abs(sa)/(ry*rMul),sqP),1/sqP);
   r+=.020*rx*exp(-((1-abs(ca))/.052)-sq((sBody-.055)/.052));
   const lump=clothNoise(ang,min(1,sBody),seed);
   const cuffWave=isCuff?(.024*sin(4*ang+ph1)+.014*cos(7*ang+ph2)):0;
   r*=1+.028*lump+cuffWave;
   const rimZ=isCuff?h*(.026*sin(2*ang+ph2)+.014*cos(5*ang+ph1)):0;
   const vIdx=pts.length;
   pts.push([r*ca,r*sa,zFrac*h-baseDrop+rimZ]);
   uvs.push([frac*girthApprox*pal.uvScale,sBody*h*pal.uvScale]);

   let col=mixRGB(pal.dark,pal.base,.64+.36*smooth(0,.35,min(1,sBody)));
   const degFromFront=abs(((ang+PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const degFromBack=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,min(degFromFront,degFromBack),min(1,sBody));
   if(st&&!isInt&&!isCuff)col=mixRGB(col,st[0],st[1]);
   const dustAmt=isCuff?.30:isInt?.48:(.16*smooth(.38,.82,sBody));
   col=mixRGB(col,fPal.hi,clamp(dustAmt*(.72+.40*lump),0,.55));
   writeRGB(toneArr,vIdx,scaleRGB(col,shadeMul*(1+.04*lump)));
  }
 }
 const botIdx=pts.length;
 pts.push([0,0,-baseDrop]);uvs.push([.5*girthApprox*pal.uvScale,0]);
 writeRGB(toneArr,botIdx,scaleRGB(pal.dark,.48));

 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;tris.push(a,b,d, a,d,e)}
 }
 for(let ci=0;ci<cols;ci++)tris.push(botIdx,ci+1,ci);
 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Heaped granular spice/grain dome using matte 'crumb' (k=38) with authored 3D normals!
 const fCols=detail>1?16:8,fRings=detail>1?5:2;
 const fPts=[],fNorms=[];
 const fTones=new Uint8Array((fRings*fCols+1)*3);
 const fBaseZ=h*.84;
 const evalHeap=(px,py)=>{
  const rr=hypot(px/(rx*.86),py/(ry*.86));
  const dome=.064*(1-rr*rr);
  const dip=hasScoop?-.020*exp(-sq((px-.032)/.065)-sq((py+.024)/.065)):0;
  const rip=.004*sin(px*36+py*29+ph1);
  return fBaseZ+dome+dip+rip;
 };
 for(let ri=0;ri<fRings;ri++){
  const radFrac=(ri+1)/fRings;
  for(let ci=0;ci<fCols;ci++){
   const ang=TAU*ci/fCols,px=rx*.86*radFrac*cos(ang),py=ry*.86*radFrac*sin(ang);
   const pz=evalHeap(px,py);
   const eps=.006;
   const dzx=(evalHeap(px+eps,py)-evalHeap(px-eps,py))/(2*eps);
   const dzy=(evalHeap(px,py+eps)-evalHeap(px,py-eps))/(2*eps);
   const vIdx=fPts.length;
   fPts.push([px,py,pz]);
   fNorms.push(unit3([-dzx,-dzy,1]));
   const edgeSh=1-.16*smooth(.65,1.0,radFrac)+.05*sin(ang*3+ph2);
   writeRGB(fTones,vIdx,scaleRGB(mixRGB(fPal.lo,fPal.hi,.68+.32*(1-radFrac)),clamp(edgeSh,.70,1.05)));
  }
 }
 const fCenterIdx=fPts.length;
 fPts.push([0,0,evalHeap(0,0)]);fNorms.push([0,0,1]);
 writeRGB(fTones,fCenterIdx,fPal.hi);

 const fTris=[];
 for(let ci=0;ci<fCols;ci++)fTris.push(fCenterIdx,ci,(ci+1)%fCols);
 for(let ri=0;ri<fRings-1;ri++){
  const r0=ri*fCols,r1=(ri+1)*fCols;
  for(let ci=0;ci<fCols;ci++){
   const hci=(ci+1)%fCols;
   fTris.push(r0+ci,r1+ci,r1+hci, r0+ci,r1+hci,r0+hci);
  }
 }
 lf.indexed(fPts,'crumb',fNorms,fTris,fTones);

 // Carved cedar wooden scoop resting in the open grain/spice mound
 if(detail>1&&hasScoop){
  const sf=lf.frame(.028,-.020,fBaseZ+.040,.56);
  const bowlL=.092,bowlR=.030,segs=6,ringPts=[];
  for(let j=0;j<2;j++){
   const bx=j?bowlL*.55:-bowlL*.45,bz=j?.020:-.010,rCur=j?bowlR*.92:bowlR;
   const arc=[];
   for(let i=0;i<=segs;i++){const a=PI+(i/segs)*PI;arc.push([bx,rCur*cos(a),bz+rCur*sin(a)])}
   ringPts.push(arc);
  }
  for(let i=0;i<segs;i++){
   const a0=ringPts[0][i],a1=ringPts[0][i+1],b0=ringPts[1][i],b1=ringPts[1][i+1];
   sf.face([a0,b0,b1,a1],'cedar');
   sf.face([[a0[0],a0[1],a0[2]+.005],[a1[0],a1[1],a1[2]+.005],[b1[0],b1[1],b1[2]+.005],[b0[0],b0[1],b0[2]+.005]],['cedar','#c28b5b']);
  }
  sf.box(bowlL*.52,0,.020,.009,bowlR*1.6,bowlR*.9,'cedar');
  sf.rod([bowlL*.54,0,.034],[bowlL*.54+.076,0,.082],.010,'oak',6,.012);
 }
}

// ============================================================================
// 3. HORIZONTAL LAID-DOWN / STACKED SHELF PILLOW SACK (2D metric cloth UVs!)
// ============================================================================
const lyingW=spline([[-1,.78],[-.88,.96],[-.68,1.02],[-.25,1.03],[.22,1.00],[.54,.80],[.78,.28],[.96,.46],[1,.38]]);
const lyingH=spline([[-1,.42],[-.86,.82],[-.62,.98],[-.15,1.02],[.28,.96],[.56,.76],[.78,.28],[.96,.44],[1,.36]]);

export function emitShelfLyingSack(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  length=.46,width=.23,height=.145,
  drapeSag=0,cloth='hemp',stripe='none',dust=.14,baseDrop=.0015,seed=101
 }=opts;

 const pal=CLOTH[cloth]||CLOTH.hemp;
 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?18:8,stride=cols+1;
 const ph1=hash(seed,17,1)*TAU,ph2=hash(seed,31,2)*TAU,ph3=hash(seed,47,3)*TAU;
 const halfL=length*.5,halfW=width*.5,halfH=height*.5;
 const cinchU=.78;

 const uList=detail>1
  ?[-1,-.94,-.82,-.64,-.40,-.12,.16,.40,.58,.70,.78,.86,.95,1.00]
  :[-1,-.74,-.28,.22,.60,.78,.96];

 const nRings=uList.length,pts=[],uvs=[];
 const toneArr=new Uint8Array((nRings*stride+2)*3);
 const girthApprox=PI*(1.5*(halfW+halfH)-sqrt(halfW*halfH));

 function evalRing(u,ang){
  const ca=cos(ang),sa=sin(ang);
  const wS=lyingW(u),hS=lyingH(u);
  const rx=halfW*wS,rz=halfH*hS;
  const sqP=2.0+.34*smooth(.50,-.50,u);
  let r=1/pow(pow(abs(ca)/max(1e-4,rx),sqP)+pow(abs(sa)/max(1e-4,rz),sqP),1/sqP);
  const bodyEnv=smooth(-.96,-.75,u)*smooth(.74,.46,u);
  const lump=clothNoise(ang,(u+1)*.5,seed);
  const pleat=.48*sin(6*ang+ph1)+.32*sin(9*ang+ph2);
  const mouthEnv=smooth(.54,.78,u);
  r*=1+bodyEnv*(.032*lump)+mouthEnv*(.16*pleat);
  // Corner ears at sewn end u ~ -1
  const ear=exp(-sq((u+.92)/.10))*pow(abs(ca),3);
  r+=.018*halfW*ear;

  const px=u*halfL;
  const py=r*ca;
  // Rest flat on shelf bottom (z=0), softly draping down at ends if stacked
  const flatBot=sa<0?mix(1,.74,smooth(-.90,-.50,u)*smooth(.68,.40,u)):1;
  const sag=drapeSag*pow(abs(u),1.75);
  let pz=halfH*(.92+.08*smooth(.70,1.0,u))+r*sa*flatBot-sag-baseDrop;
  if(!drapeSag)pz=max(-baseDrop,pz);
  const seamSide=exp(-((1-abs(ca))/.016))*bodyEnv;
  return {px,py,pz,pleat,lump,seamSide};
 }

 for(let ri=0;ri<nRings;ri++){
  const u=uList[ri];
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols,ang=frac*TAU;
   const ev=evalRing(u,ang);
   const vIdx=pts.length;
   pts.push([ev.px,ev.py,ev.pz]);
   uvs.push([(u+1)*halfL*pal.uvScale,frac*girthApprox*pal.uvScale]);

   const botAO=1-.24*smooth(.05,-.95,sin(ang));
   const cinchAO=1-.26*exp(-sq((u-cinchU)/.048));
   const pleatAO=1+.10*ev.pleat*smooth(.54,.78,u);
   const shade=botAO*cinchAO*pleatAO*(1+.045*ev.lump);

   let col=mixRGB(pal.dark,pal.base,.64+.36*smooth(-.9,.5,sin(ang)));
   const degTop=abs(((ang-PI*.5+PI)%TAU+TAU)%TAU-PI)*180/PI;
   const st=stripeBlend(stripe,degTop,(u+1)*.5);
   if(st)col=mixRGB(col,st[0],st[1]);
   if(ev.seamSide>.25)col=mixRGB(col,DYE.seam,.22*ev.seamSide);
   if(dust>.01)col=mixRGB(col,pal.dust,clamp(dust*(.4+.4*max(0,sin(ang)))*(.7+.4*ev.lump),0,.42));
   writeRGB(toneArr,vIdx,scaleRGB(col,clamp(shade,.22,1.12)));
  }
 }

 const sewnIdx=pts.length;
 pts.push([-halfL,0,halfH*.72-drapeSag-baseDrop]);uvs.push([0,.5*girthApprox*pal.uvScale]);
 writeRGB(toneArr,sewnIdx,scaleRGB(pal.dark,.70));
 const mouthIdx=pts.length;
 pts.push([cinchU*halfL+.01,0,halfH*.88-drapeSag*.6-baseDrop]);uvs.push([length*pal.uvScale,.5*girthApprox*pal.uvScale]);
 writeRGB(toneArr,mouthIdx,scaleRGB(pal.dark,.22));

 const tris=[];
 for(let ri=0;ri<nRings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;tris.push(a,b,d, a,d,e)}
 }
 for(let ci=0;ci<cols;ci++)tris.push(sewnIdx,ci+1,ci);
 const lastRow=(nRings-1)*stride;
 for(let ci=0;ci<cols;ci++)tris.push(mouthIdx,lastRow+ci,lastRow+ci+1);
 lf.indexed(pts,'linen',uvs,tris,toneArr);

 // Hemp twine cinch at u = cinchU
 const turns=detail>1?2:1,rSegs=detail>1?14:8,cR=.0055;
 for(let t=0;t<turns;t++){
  const uC=cinchU+(t-(turns-1)*.5)*.024;
  const rPts=[];
  for(let i=0;i<rSegs;i++){
   const ang=TAU*i/rSegs,ev=evalRing(uC,ang);
   rPts.push([ev.px,ev.py*(1+.08),ev.pz]);
  }
  emitTwineTube(lf,rPts,cR,t?CORD_DARK:CORD_MAT,detail>1?4:3,true);
 }
}

// ============================================================================
// 4. WHEEL-THROWN GLAZED STONEWARE SPICE CROCK (pot=true throwing rings!)
// ============================================================================
export function emitSpiceCrock(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  r=.074,h=.20,
  bodyHex='#e4d7bd',bandHex='#2d656d',
  hasCork=true,hasLabel=true,seed=1
 }=opts;

 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?14:7;
 // Profile [zFrac, rFrac, isBand, isRim]
 const prof=[
  [.00,.72,0,0],[.08,.86,0,0],[.26,1.00,0,0],[.50,.98,0,0],
  [.64,.90,1,0],[.74,.74,1,0],[.83,.58,0,0],[.92,.64,0,1],
  [1.00,.62,0,1],[.98,.50,0,1],[.86,.48,0,0]
 ];
 const nR=prof.length;
 const pts=[],norms=[];
 const tones=new Uint8Array((nR*cols+2)*3);
 const cBody=rgb(bodyHex),cBand=rgb(bandHex),cRim=mixRGB(cBody,cBand,.35);

 for(let ri=0;ri<nR;ri++){
  const [zf,rf,isB,isRim]=prof[ri];
  const prev=prof[max(0,ri-1)],next=prof[min(nR-1,ri+1)];
  const dr=next[1]-prev[1],dz=next[0]-prev[0];
  const isInner=ri>=9;
  const nr=isInner?-dz:dz,nz=isInner?dr:-dr;
  const nl=hypot(nr*h,nz*r)||1;
  const nRad=(nr*h)/nl,nZ=(nz*r)/nl;
  for(let ci=0;ci<cols;ci++){
   const a=TAU*ci/cols,ca=cos(a),sa=sin(a);
   const idx=pts.length;
   pts.push([r*rf*ca,r*rf*sa,h*zf]);
   norms.push(unit3([nRad*ca,nRad*sa,nZ]));
   const col=isB?cBand:isRim?cRim:cBody;
   const sh=isInner?.42:(.84+.16*smooth(0,.35,zf));
   writeRGB(tones,idx,scaleRGB(col,sh));
  }
 }
 const bIdx=pts.length;pts.push([0,0,0]);norms.push([0,0,-1]);writeRGB(tones,bIdx,scaleRGB(cBody,.45));
 const iIdx=pts.length;pts.push([0,0,h*.84]);norms.push([0,0,1]);writeRGB(tones,iIdx,scaleRGB(cBody,.30));

 const tris=[];
 for(let ri=0;ri<nR-1;ri++){
  const r0=ri*cols,r1=(ri+1)*cols;
  for(let ci=0;ci<cols;ci++){
   const hci=(ci+1)%cols;
   tris.push(r0+ci,r0+hci,r1+hci, r0+ci,r1+hci,r1+ci);
  }
 }
 for(let ci=0;ci<cols;ci++){
  const hci=(ci+1)%cols;
  tris.push(bIdx,hci,ci);
  tris.push(iIdx,(nR-1)*cols+ci,(nR-1)*cols+hci);
 }
 // 'lime' (k=0) with octahedral normals triggers pot=true glazed stoneware!
 lf.indexed(pts,'lime',norms,tris,tones);

 if(hasCork){
  lf.post(0,0,h*.90,h*.16,r*.47,['cedar','#8d613e'],detail>1?8:5,r*.52);
 }
 if(detail>1&&hasLabel){
  // Subtle parchment apothecary label on front (-Y) using 2D metric linen UV (<512 -> matte paper!)
  const lw=.038,lh=.048,z0=h*.34,rL=r*1.015;
  const a0=-PI*.5-.36,a1=-PI*.5+.36;
  const p=(a,zz)=>[rL*cos(a),rL*sin(a),zz];
  const uv=[[0,0],[lw,0],[lw,lh],[0,lh]];
  lf.face([p(a0,z0),p(a1,z0),p(a1,z0+lh),p(a0,z0+lh)],['linen','#efe4ca'],uv);
  // Thin crimson rule line across parchment label
  const rL2=r*1.018;
  const p2=(a,zz)=>[rL2*cos(a),rL2*sin(a),zz];
  lf.face([p2(a0+.06,z0+lh*.62),p2(a1-.06,z0+lh*.62),p2(a1-.06,z0+lh*.70),p2(a0+.06,z0+lh*.70)],['linen','#7d332c'],[[0,0],[.02,0],[.02,.005],[0,.005]]);
 }
}

// ============================================================================
// 5. WOVEN WILLOW MARKET BASKET WITH RIM BRAID & OPTIONAL GRANULAR FILL
// ============================================================================
export function emitWillowBasket(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  rx=.145,ry=.115,h=.145,
  fill=null,seed=1
 }=opts;

 const lf=f.frame(x,y,z,yaw);
 const cols=detail>1?16:8,rings=detail>1?8:4,stride=cols+1;
 const pts=[],uvs=[];
 const tones=new Uint8Array((rings*stride+2)*3);
 const cLight=rgb('#b6925e'),cDark=rgb('#856338');

 for(let ri=0;ri<rings;ri++){
  const t=ri/(rings-1);
  const rMul=.82+.22*smooth(0,1,t)+.018*sin(t*PI*6);
  const rib=1+.022*sin(t*PI*(rings-1)*2);
  for(let ci=0;ci<=cols;ci++){
   const frac=ci/cols,a=TAU*frac;
   const weave=.012*sin(a*cols*.5+(ri%2)*PI);
   const px=rx*rMul*rib*(1+weave)*cos(a);
   const py=ry*rMul*rib*(1+weave)*sin(a);
   const idx=pts.length;
   pts.push([px,py,t*h]);
   uvs.push([frac*TAU*.5*(rx+ry),t*h]);
   const stripeBand=(ri===rings-2||ri===2)?.82:1.0;
   const col=mixRGB(cDark,cLight,clamp(.45+.35*t+.18*sin(a*cols*.5+ri*PI),0,1));
   writeRGB(tones,idx,scaleRGB(col,stripeBand*(.82+.18*t)));
  }
 }
 const bIdx=pts.length;pts.push([0,0,0]);uvs.push([0,0]);writeRGB(tones,bIdx,scaleRGB(cDark,.55));
 const iIdx=pts.length;pts.push([0,0,h*.28]);uvs.push([.1,.1]);writeRGB(tones,iIdx,scaleRGB(cDark,.42));

 const tris=[];
 for(let ri=0;ri<rings-1;ri++){
  const r0=ri*stride,r1=(ri+1)*stride;
  for(let ci=0;ci<cols;ci++){
   const a=r0+ci,b=r0+ci+1,d=r1+ci+1,e=r1+ci;
   tris.push(a,b,d, a,d,e);
   // Inner wall for top half
   if(ri>=rings-4)tris.push(a,d,b, a,e,d);
  }
 }
 for(let ci=0;ci<cols;ci++){
  tris.push(bIdx,ci+1,ci);
  tris.push(iIdx,ci,ci+1);
 }
 lf.indexed(pts,'rope',uvs,tris,tones);

 // Thick braided willow rim hoop
 const rimPts=[];
 for(let i=0;i<cols;i++){
  const a=TAU*i/cols;
  rimPts.push([rx*1.04*cos(a),ry*1.04*sin(a),h]);
 }
 emitTwineTube(lf,rimPts,.011,CORD_MAT,detail>1?5:3,true);

 // Side braided ear handles (LOD 2)
 if(detail>1){
  for(const s of sides){
   const hPts=[
    [s*rx*1.02,-.036,h*.90],[s*rx*1.12,-.024,h*1.12],
    [s*rx*1.14,0,h*1.18],[s*rx*1.12,.024,h*1.12],[s*rx*1.02,.036,h*.90]
   ];
   emitTwineTube(lf,hPts,.0075,CORD_DARK,4,false);
  }
 }

 // Optional heaped dried goods (beans, nuts, herbs) inside basket ('crumb' k=38)
 if(fill){
  const fPal=SPICE_FILL[fill]||SPICE_FILL.beans;
  const fCols=detail>1?12:6,fRings=detail>1?4:2;
  const fPts=[],fNorms=[],fTones=new Uint8Array((fRings*fCols+1)*3);
  const z0=h*.80;
  for(let ri=0;ri<fRings;ri++){
   const rf=(ri+1)/fRings;
   for(let ci=0;ci<fCols;ci++){
    const a=TAU*ci/fCols,px=rx*.94*rf*cos(a),py=ry*.94*rf*sin(a);
    const dome=.045*(1-rf*rf)+.005*sin(a*5+seed)+.004*cos(px*40-py*35);
    const idx=fPts.length;
    fPts.push([px,py,z0+dome]);
    fNorms.push(unit3([.25*rf*cos(a),.25*rf*sin(a),1]));
    writeRGB(fTones,idx,mixRGB(fPal.lo,fPal.hi,.55+.40*(1-rf)+.10*sin(a*3+seed)));
   }
  }
  const cIdx=fPts.length;fPts.push([0,0,z0+.048]);fNorms.push([0,0,1]);writeRGB(fTones,cIdx,fPal.hi);
  const fTris=[];
  for(let ci=0;ci<fCols;ci++)fTris.push(cIdx,ci,(ci+1)%fCols);
  for(let ri=0;ri<fRings-1;ri++){
   const r0=ri*fCols,r1=(ri+1)*fCols;
   for(let ci=0;ci<fCols;ci++){const hci=(ci+1)%fCols;fTris.push(r0+ci,r1+ci,r1+hci, r0+ci,r1+hci,r0+hci)}
  }
  lf.indexed(fPts,'crumb',fNorms,fTris,fTones);
 }
}

// ============================================================================
// 6. SLATTED WOODEN SPICE CADDY / RESERVE CRATE (with optional 3-spice fill)
// ============================================================================
export function emitSlattedCaddy(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {
  x=0,y=0,z=0,yaw=0,
  w=.42,d=.22,h=.135,
  spices=null // e.g. ['paprika','turmeric','herbs']
 }=opts;

 const lf=f.frame(x,y,z,yaw);
 if(detail===1){
  lf.box(0,0,0,w,d,h,'cedar');
  if(spices){
   const n=spices.length,sw=(w-.04)/n;
   for(let i=0;i<n;i++){
    const pal=SPICE_FILL[spices[i]]||SPICE_FILL.turmeric;
    const hex='#'+pal.hi.map(c=>c.toString(16).padStart(2,'0')).join('');
    lf.box((i-(n-1)*.5)*sw,0,h-.01,sw-.01,d-.04,.025,['crumb',hex]);
   }
  }
  return;
 }

 const hw=w*.5,hd=d*.5,t=.014;
 // Floor planks
 lf.box(0,0,0,w-.012,d-.012,.014,'oak');
 // Slatted front/back + solid end boards + corner walnut battens
 for(const s of sides){
  lf.box(0,s*(hd-t*.5),.012,w,t,h*.44,'cedar');
  lf.box(0,s*(hd-t*.5),h*.52,w,t,h*.44,'oak');
  lf.box(s*(hw-t*.5),0,.008,t,d-2*t,h-.008,'cedar');
  for(const u of sides)lf.box(s*(hw-.018),u*(hd-.018),.004,.022,.022,h-.004,'walnut');
 }

 if(spices&&spices.length){
  const n=spices.length,innerW=w-2*t,cellW=innerW/n;
  for(let i=1;i<n;i++){
   lf.box(-innerW*.5+i*cellW,0,.014,.010,d-2*t,h-.024,'oak');
  }
  for(let i=0;i<n;i++){
   const pal=SPICE_FILL[spices[i]]||SPICE_FILL.turmeric;
   const cx=-innerW*.5+(i+.5)*cellW;
   const rx=cellW*.46,ry=(d-2*t)*.45;
   const pts=[],norms=[],tones=new Uint8Array(17*3);
   const z0=h*.74;
   for(let j=0;j<16;j++){
    const a=TAU*j/16,ca=cos(a),sa=sin(a);
    const px=cx+rx*ca,py=ry*sa;
    pts.push([px,py,z0+.004*sin(a*3+i)]);
    norms.push(unit3([.30*ca,.30*sa,1]));
    writeRGB(tones,j,mixRGB(pal.lo,pal.hi,.58+.20*sin(a*2+i)));
   }
   pts.push([cx,0,z0+.036]);norms.push([0,0,1]);writeRGB(tones,16,pal.hi);
   const tris=[];
   for(let j=0;j<16;j++)tris.push(16,j,(j+1)%16);
   lf.indexed(pts,'crumb',norms,tris,tones);
  }
 }
}

// ============================================================================
// 7. COOPERED WOODEN GRAIN MEASURE (升 / PECK) WITH IRON HOOPS & STRIKE STICK
// ============================================================================
export function emitCooperedMeasure(f,opts){
 const detail=f.detail;
 if(!detail)return;
 const {x=0,y=0,z=0,yaw=0,r=.092,h=.155,fill='oats',hasStrike=true}=opts;
 const lf=f.frame(x,y,z,yaw);
 const n=detail>1?12:6;
 lf.post(0,0,0,h,r,'oak',n,r*1.03);
 if(detail>1){
  // Recessed dark interior + grain fill + two forged iron hoops
  lf.post(0,0,h*.08,h*.026,r*1.015,'iron',n,r*1.020);
  lf.post(0,0,h*.74,h*.028,r*1.035,'iron',n,r*1.038);
  const fPal=SPICE_FILL[fill]||SPICE_FILL.oats;
  const pts=[],norms=[],tones=new Uint8Array((n+1)*3);
  for(let i=0;i<n;i++){
   const a=TAU*i/n;
   pts.push([r*.92*cos(a),r*.92*sin(a),h*.90]);
   norms.push(unit3([.15*cos(a),.15*sin(a),1]));
   writeRGB(tones,i,mixRGB(fPal.lo,fPal.hi,.65));
  }
  pts.push([0,0,h*1.01]);norms.push([0,0,1]);writeRGB(tones,n,fPal.hi);
  const tris=[];
  for(let i=0;i<n;i++)tris.push(n,i,(i+1)%n);
  lf.indexed(pts,'crumb',norms,tris,tones);
  if(hasStrike){
   // Wooden grain-leveling strike stick resting obliquely across the rim
   lf.rod([-r*1.32,-.02,h+0.012],[r*1.32,.03,h+0.012],.011,'cedar',6,.011);
  }
 }
}
