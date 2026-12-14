// High-craft botanical geometry and glazed vertex shading for market
// heirloom autumn squash (sp=2) and savoy green cabbage (sp=4).
// Uses only existing craft.js / craft-material.js materials (peel k=37,
// crumb k=38) with smooth octahedral normals and glazedMesh vertex tones
// (zero new textures, samplers, or shader changes).
import {paletteEntry,glazeMix,glazeTone,glazeEase,glazedMesh} from './goods-glaze.js';
const {sin,cos,atan2,hypot,PI,min,max,abs,exp,pow,floor}=Math,tau=2*PI;

// ---- Shared math helpers ----
function wrapAngle(a){
 a%=tau;
 if(a>PI)a-=tau;
 else if(a<-PI)a+=tau;
 return a;
}
function crossUnit(ax,ay,az,bx,by,bz){
 const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
 const inv=1/(hypot(nx,ny,nz)||1);
 return [nx*inv,ny*inv,nz*inv];
}
function rgb(hex){return paletteEntry(['crumb',hex])}
// Strictly enforce peel (k=37) linear R/G^2 < 2.10 (< 2.20 apple-stripe trigger).
function safePeel(c){
 const g=max(1,c[1]),rMax=floor(g*1.435);
 return [min(c[0],rMax),c[1],c[2]];
}

// ============================================================================
// PART 1: HEIRLOOM AUTUMN SQUASH (sp = 2)
// ============================================================================
// 5 heirloom autumn squash varieties (all peel-safe: (R/G)^2 <= 2.08).
const squashPalettes=[
 {body:rgb('#b68030'),crest:rgb('#ce9c46'),furrow:rgb('#443c19'),sage:rgb('#546229'),belly:rgb('#ac9556'),shade:rgb('#312713'),sageAmt:.54},
 {body:rgb('#aa782d'),crest:rgb('#c49340'),furrow:rgb('#3f3717'),sage:rgb('#4d5d26'),belly:rgb('#a28c50'),shade:rgb('#2c2311'),sageAmt:.70},
 {body:rgb('#bf8736'),crest:rgb('#d4a64e'),furrow:rgb('#4a401a'),sage:rgb('#5c692d'),belly:rgb('#b59f5e'),shade:rgb('#352a14'),sageAmt:.40},
 {body:rgb('#a1732c'),crest:rgb('#ba8c3e'),furrow:rgb('#3c3617'),sage:rgb('#4b5b27'),belly:rgb('#9d894f'),shade:rgb('#2b2311'),sageAmt:.78},
 {body:rgb('#b27d2f'),crest:rgb('#ca9844'),furrow:rgb('#433a19'),sage:rgb('#57652a'),belly:rgb('#a99254'),shade:rgb('#302613'),sageAmt:.60}
];

const crownSeam=rgb('#3b3319');
const crownFoldDark=rgb('#524824');
const crownFoldLight=rgb('#7c6e42');
const stemGroove=rgb('#322a16');
const stemBody=rgb('#544928');
const stemRidge=rgb('#7d6e43');
const stemTipBark=rgb('#453a20');
const stemPithRing=rgb('#7e6f45');
const stemPithCore=rgb('#a89866');
const wartRim=rgb('#5c4a26');
const wartCap=rgb('#a48d59');

// Sculpt deeply lobed, asymmetric heirloom squash body with sunken crown well,
// exact smooth grid normals, and rich furrow/sage/crest/contact vertex glazing.
export function sculptSquashShell(form,around,seed,at,to,bed,toneIdx){
 const {point,inner,botPole,topPole}=form;
 const pal=squashPalettes[(toneIdx+seed)%squashPalettes.length];
 const lobes=9;
 // Compute sculpted local coordinates on the (inner x around) grid.
 const loc=new Float64Array(inner*around*3);
 const valleyArr=new Float32Array(inner*around);
 const ridgeArr=new Float32Array(inner*around);
 const sageArr=new Float32Array(inner*around);
 const bumpArr=new Float32Array(inner*around);

 const ph1=seed*1.73,ph2=seed*2.41,ph3=seed*.97;
 for(let q=0;q<inner;q++){
  const qNorm=q/(inner-1);
  // Strong furrow depth across equator and upper shoulders; zero shift at bottom contact.
  const botGuard=glazeEase(.06,.28,qNorm);
  const crownZone=glazeEase(.56,1.0,qNorm);
  const innerWell=glazeEase(.78,1.0,qNorm);
  const girdle=glazeEase(.02,.22,qNorm)*(1-.36*glazeEase(.84,1.0,qNorm));
  for(let j=0;j<around;j++){
   const idx=q*around+j,o=idx*3;
   const px=point[o],py=point[o+1],pz=point[o+2];
   const rOrig=hypot(px,py);
   const th=tau*j/around;
   // Asymmetric organic rib phase (smoothly 2*PI-periodic).
   const ribPhase=lobes*th+.13*sin(3*th+ph1)+.075*cos(2*th-ph2);
   const u=.5*(1-cos(ribPhase)); // 0 on crest, 1 in valley
   // Pinched deep furrow: broad pillowy lobe crest, sharp V/U sulcus crease.
   const valley=pow(u,2.25);
   const crest=pow(1-u,1.6);
   valleyArr[idx]=valley;
   ridgeArr[idx]=crest;

   // Per-lobe organic fullness variation (strictly <= 1.0 so hull never grows).
   const lobeFull=1-.024*(.5+.5*sin(3*th+ph2))-.015*(.5+.5*cos(4*th-ph1));
   // Extra inward furrow carve (adds ~12% on top of base 8.8% rib = ~20% total relief!).
   const furrowCut=.118*valley*girdle;
   // Subtle heirloom rind irregularity (strictly inward <= 0 so zero collision gain).
   const bump=.011*(sin(5*th+qNorm*5.2+ph3)*cos(7*th-qNorm*4.1+ph1)-1)*.5*girdle;
   bumpArr[idx]=bump;
   const rScale=min(1,lobeFull*(1-furrowCut)+bump);
   const rNew=rOrig*rScale;

   // Vertical lobing: plump lifted shoulders on lobe crests, carved valleys plunging into sunken crown well.
   const lobeH=.014*sin(3*th+ph2)+.009*cos(2*th-ph3);
   const shoulderLift=(.032*crest+lobeH*crest)*crownZone*(1-.55*innerWell);
   const furrowDip=-.068*valley*crownZone;
   const wellDrop=-.072*innerWell*innerWell;
   const zNew=pz+botGuard*(shoulderLift+furrowDip+wellDrop);

   const c=cos(th),s=sin(th);
   loc[o]=rNew*c;
   loc[o+1]=rNew*s;
   loc[o+2]=zNew;

   // Heirloom sage-olive mottling radiating from crown and nestling in furrows.
   const streak=.5+.5*sin(lobes*th+1.4*sin(2*th+ph1)+qNorm*2.5);
   const patch=.5+.5*sin(3*th-qNorm*4.5+ph2)*cos(4*th+qNorm*3.2-ph3);
   sageArr[idx]=pal.sageAmt*glazeEase(.18,.88,.55*valley+.45*crownZone)*(.42+.58*streak)*(.55+.45*patch);
  }
 }

 const localBotPole=[botPole[0],botPole[1],botPole[2]];
 const localTopPole=[topPole[0],topPole[1],topPole[2]-.115];

 // Recompute smooth central-difference surface normals on the displaced grid.
 const locN=new Float64Array(inner*around*3);
 for(let q=0;q<inner;q++){
  for(let j=0;j<around;j++){
   const jL=(j+around-1)%around,jR=(j+1)%around;
   const oL=(q*around+jL)*3,oR=(q*around+jR)*3;
   const tx=loc[oR]-loc[oL],ty=loc[oR+1]-loc[oL+1],tz=loc[oR+2]-loc[oL+2];

   let bx0,by0,bz0,bx1,by1,bz1;
   if(q===0){
    bx0=localBotPole[0];by0=localBotPole[1];bz0=localBotPole[2];
   }else{
    const o0=((q-1)*around+j)*3;
    bx0=loc[o0];by0=loc[o0+1];bz0=loc[o0+2];
   }
   if(q===inner-1){
    bx1=localTopPole[0];by1=localTopPole[1];bz1=localTopPole[2];
   }else{
    const o1=((q+1)*around+j)*3;
    bx1=loc[o1];by1=loc[o1+1];bz1=loc[o1+2];
   }
   const sx=bx1-bx0,sy=by1-by0,sz=bz1-bz0;
   // Outward normal: tangent(theta) x meridian(+q)
   const nrm=crossUnit(tx,ty,tz,sx,sy,sz);
   const o=(q*around+j)*3;
   locN[o]=nrm[0];locN[o+1]=nrm[1];locN[o+2]=nrm[2];
  }
 }

 // Transform vertices and normals into crate space & paint smooth heirloom vertex glaze.
 const P=[],N=[];
 const totalVerts=inner*around+1; // +1 for botPole (top closed by sculpted crown collar)
 const colors=new Uint8Array(totalVerts*3);
 const bellyAng=seed*2.17;

 for(let q=0;q<inner;q++){
  const qNorm=q/(inner-1);
  for(let j=0;j<around;j++){
   const idx=q*around+j,o=idx*3;
   const rawWp=at(loc[o],loc[o+1],loc[o+2]);
   const wp=rawWp[2]<bed+.0005?[rawWp[0],rawWp[1],bed+.0005]:rawWp;
   const wn=to(locN[o],locN[o+1],locN[o+2]);
   P.push(wp);
   N.push(wn);

   const th=tau*j/around;
   const valley=valleyArr[idx],crest=ridgeArr[idx],sage=sageArr[idx];
   const nz=wn[2],h=wp[2]-bed;

   // Base rich autumn squash tone -> sunlit warm crest -> deep carved olive-umber furrow.
   let c=glazeMix(pal.body,pal.crest,.52*crest*glazeEase(-.15,.72,nz));
   // Subtle pale ground-spot blush on one lower flank where squash ripened on straw.
   const spot=glazeEase(.48,.96,cos(th-bellyAng))*glazeEase(.06,.38,qNorm)*(1-glazeEase(.44,.74,qNorm));
   c=glazeMix(c,pal.belly,.42*spot);
   // Heirloom sage-olive shoulder streaks & crease hints.
   c=glazeMix(c,pal.sage,min(.78,sage));
   // Deep dark shadow inside the pinched vertical rib furrows (popping 3D rib silhouette!).
   const furrowShade=min(.86,.78*pow(valley,.82)*(0.55+0.45*glazeEase(.08,.75,qNorm)));
   c=glazeMix(c,pal.furrow,furrowShade);
   // Darken sunken inner crown rim so it nests seamlessly into the pleated collar.
   const crownDark=glazeEase(.84,1.0,qNorm)*.45;
   c=glazeMix(c,pal.furrow,crownDark);
   // Natural ground-contact occlusion and underside shading.
   const lit=glazeEase(-.66,.16,nz)*(.52+.48*glazeEase(.002,.042,h));
   c=glazeMix(pal.shade,c,lit);
   glazeTone(colors,idx,safePeel(c));
  }
 }

 const down=to(0,0,-1);
 const rawBot=at(...localBotPole);
 P.push(rawBot[2]<bed+.0005?[rawBot[0],rawBot[1],bed+.0005]:rawBot);
 N.push(down);
 glazeTone(colors,inner*around,safePeel(pal.shade));

 return {P,N,colors,loc,locN,localTopPole,valleyArr};
}

// Sculpted pleated sunken crown collar + 5-fluted gnarled woody peduncle + corky rind warts.
export function drawSquashPeduncle(k,at,to,sort,seed,shell,around,inner){
 const {P,N,loc,locN,localTopPole,valleyArr}=shell;
 const last=(inner-1)*around;
 const topZ=localTopPole[2];
 const ph=seed*1.31;

 // ---- A. Seamless pleated sunken crown collar (crumb k=38) ----
 // Stitches directly to exact outer shell ring P[last + j] (zero gap!).
 const cP=[],cN=[],cCol=[];
 const cIdx=[];
 const ringMidStart=around;
 const ringInStart=around*2;
 const centerIdx=around*3;

 // Ring 0: exact shell top ring (matches shell vertices 1:1).
 for(let j=0;j<around;j++){
  cP.push(P[last+j]);
  cN.push(N[last+j]);
  const v=valleyArr[last+j];
  cCol.push(glazeMix(crownFoldDark,crownSeam,.55+.45*v));
 }
 // Ring 1: pleated radial fold ring hugging inward toward the 5-claw stem foot.
 for(let j=0;j<around;j++){
  const th=tau*j/around;
  const o=(last+j)*3;
  const rx=loc[o],ry=loc[o+1],rz=loc[o+2];
  const pleat=.5+.5*cos(5*th+ph);
  const finePleat=.5+.5*cos(15*th-ph*2);
  const radScale=.56+.05*pleat;
  const lx=rx*radScale,ly=ry*radScale;
  const lz=topZ+.028*pleat+.008*finePleat+(rz-topZ)*.32;
  cP.push(at(lx,ly,lz));
  const nx=-cos(th)*.28+sin(5*th+ph)*.18,ny=-sin(th)*.28-cos(5*th+ph)*.18;
  const inv=1/(hypot(nx,ny,.94)||1);
  cN.push(to(nx*inv,ny*inv,.94*inv));
  cCol.push(glazeMix(crownFoldDark,crownFoldLight,.35+.45*pleat+.20*finePleat));
 }
 // Ring 2: deep socket right under the flared peduncle claws.
 for(let j=0;j<around;j++){
  const th=tau*j/around;
  const r=.085+.012*cos(5*th+ph);
  cP.push(at(r*cos(th),r*sin(th),topZ-.006));
  cN.push(to(0,0,1));
  cCol.push(crownSeam);
 }
 cP.push(at(0,0,topZ-.015));
 cN.push(to(0,0,1));
 cCol.push(crownSeam);

 for(let j=0;j<around;j++){
  const h=(j+1)%around;
  cIdx.push(j,h,ringMidStart+h,j,ringMidStart+h,ringMidStart+j);
  cIdx.push(ringMidStart+j,ringMidStart+h,ringInStart+h,ringMidStart+j,ringInStart+h,ringInStart+j);
  cIdx.push(centerIdx,ringInStart+j,ringInStart+h);
 }
 const cBytes=new Uint8Array(cP.length*3);
 for(let i=0;i<cP.length;i++)glazeTone(cBytes,i,cCol[i]);
 glazedMesh(k,cP,['crumb','#625530'],cN,new Uint16Array(cIdx),cBytes);

 // ---- B. Fluted 5-ribbed flared woody peduncle (crumb k=38) ----
 const [,baseLen,baseLean]=sort.peduncle;
 // Rises proudly from the deep sunken crown well (topZ~0.465 -> tip~0.96..1.00R) so
 // the gnarled 5-fluted woody stem & flared claw foot read crisply from -13 deg eye level!
 const stemLen=baseLen*(1.34+.16*sin(seed*2.9));
 const leanAmt=baseLean*(1.28+.28*cos(seed*1.7));
 const leanAng=seed*1.85;
 const ldx=cos(leanAng),ldy=sin(leanAng);
 const twistTotal=(seed%2===0?1:-1)*(.36+.18*((seed*5)%7)/7);

 const sides=20; // 4 verts per woody rib x 5 deep flutes!
 // 7 stations: embedded socket -> flared 5-claw foot -> tapered neck -> curved stalk -> knobby cut flare.
 const stations=[
  {t:-.06,rBase:.165,flute:.36,bend:.00},
  {t:.07, rBase:.158,flute:.44,bend:.03},
  {t:.22, rBase:.106,flute:.34,bend:.14},
  {t:.44, rBase:.084,flute:.28,bend:.36},
  {t:.68, rBase:.076,flute:.26,bend:.64},
  {t:.88, rBase:.082,flute:.24,bend:.88},
  {t:1.00,rBase:.092,flute:.22,bend:1.00}
 ];
 const nSt=stations.length;
 const sLoc=new Float64Array(nSt*sides*3);
 const sFlute=new Float32Array(nSt*sides);
 const cutTiltX=.22*ldx,cutTiltY=.22*ldy;

 for(let q=0;q<nSt;q++){
  const st=stations[q];
  const cx=ldx*leanAmt*st.bend,cy=ldy*leanAmt*st.bend;
  const cz=topZ+stemLen*st.t;
  const tw=ph+twistTotal*max(0,st.t);
  for(let j=0;j<sides;j++){
   const th=tau*j/sides;
   // Sharp 5-pointed fluted woody ribs (raised narrow ridge, deep concave bark channel).
   const ribWave=cos(5*(th-tw));
   const ridge=pow(.5+.5*ribWave,1.65);
   const r=st.rBase*(1-st.flute*.55+st.flute*ridge);
   // Slight downward claw grip at flared foot (q===0..1), oblique knife-cut at tip (q===nSt-1).
   const clawDip=q<=1?-.026*ridge*(q===0?1:.45):0;
   const oblique=q>=nSt-2?(q===nSt-1?1:.45)*(cutTiltX*r*cos(th)+cutTiltY*r*sin(th)):0;
   const o=(q*sides+j)*3;
   sLoc[o]=cx+r*cos(th);
   sLoc[o+1]=cy+r*sin(th);
   sLoc[o+2]=cz+clawDip+oblique;
   sFlute[q*sides+j]=ridge;
  }
 }

 const sP=[],sN=[],sCol=[],sIdx=[];
 for(let q=0;q<nSt;q++){
  const t=max(0,stations[q].t);
  for(let j=0;j<sides;j++){
   const jL=(j+sides-1)%sides,jR=(j+1)%sides;
   const oL=(q*sides+jL)*3,oR=(q*sides+jR)*3;
   const tx=sLoc[oR]-sLoc[oL],ty=sLoc[oR+1]-sLoc[oL+1],tz=sLoc[oR+2]-sLoc[oL+2];
   const q0=max(0,q-1),q1=min(nSt-1,q+1);
   const o0=(q0*sides+j)*3,o1=(q1*sides+j)*3;
   const sx=sLoc[o1]-sLoc[o0],sy=sLoc[o1+1]-sLoc[o0+1],sz=sLoc[o1+2]-sLoc[o0+2];
   const nrm=crossUnit(tx,ty,tz,sx,sy,sz);
   const idx=q*sides+j,o=idx*3;
   sP.push(at(sLoc[o],sLoc[o+1],sLoc[o+2]));
   sN.push(to(nrm[0],nrm[1],nrm[2]));

   const ridge=sFlute[idx];
   let col=glazeMix(stemGroove,stemBody,.25+.75*ridge);
   col=glazeMix(col,stemRidge,pow(ridge,2.1)*(.55+.35*t));
   if(q===0)col=glazeMix(col,crownSeam,.45);
   if(q===nSt-1)col=glazeMix(col,stemTipBark,.32);
   sCol.push(col);
  }
 }
 for(let q=0;q<nSt-1;q++){
  const a=q*sides,b=a+sides;
  for(let j=0;j<sides;j++){
   const h=(j+1)%sides;
   sIdx.push(a+j,a+h,b+h,a+j,b+h,b+j);
  }
 }

 // Oblique rough dry-cut top cap (bark rim -> fibrous ring -> recessed pale pith center).
 const tipCx=ldx*leanAmt,tipCy=ldy*leanAmt,tipCz=topZ+stemLen;
 const capN=to(-cutTiltX*.85,-cutTiltY*.85,.95);
 const capRimStart=sP.length;
 const capMidStart=capRimStart+sides;
 const capCenter=capMidStart+sides;
 for(let j=0;j<sides;j++){
  const o=((nSt-1)*sides+j)*3;
  sP.push(at(sLoc[o],sLoc[o+1],sLoc[o+2]));
  sN.push(capN);
  sCol.push(stemTipBark);
 }
 for(let j=0;j<sides;j++){
  const o=((nSt-1)*sides+j)*3;
  const mx=tipCx+(sLoc[o]-tipCx)*.58,my=tipCy+(sLoc[o+1]-tipCy)*.58;
  const mz=tipCz+(sLoc[o+2]-tipCz)*.58-.008;
  sP.push(at(mx,my,mz));
  sN.push(capN);
  sCol.push(stemPithRing);
 }
 sP.push(at(tipCx,tipCy,tipCz-.014));
 sN.push(capN);
 sCol.push(stemPithCore);

 for(let j=0;j<sides;j++){
  const h=(j+1)%sides;
  sIdx.push(capRimStart+j,capRimStart+h,capMidStart+h,capRimStart+j,capMidStart+h,capMidStart+j);
  sIdx.push(capCenter,capMidStart+j,capMidStart+h);
 }
 const sBytes=new Uint8Array(sP.length*3);
 for(let i=0;i<sP.length;i++)glazeTone(sBytes,i,sCol[i]);
 glazedMesh(k,sP,['crumb','#5b4e2b'],sN,new Uint16Array(sIdx),sBytes);

 // ---- C. Subtle 3D heirloom corky rind freckles/warts on upper shoulders (crumb k=38) ----
 const wP=[],wN=[],wCol=[],wIdx=[];
 const wartCount=4+(seed%2);
 for(let w=0;w<wartCount;w++){
  // Upper-mid shoulders (q in 6..9) so warts never touch neighbors or crate walls.
  const q=6+((seed*3+w*2)%4);
  const j=((seed*7+w*11+floor(around/5*w))%around);
  const o=(q*around+j)*3;
  const bx=loc[o],by=loc[o+1],bz=loc[o+2];
  const nx=locN[o],ny=locN[o+1],nz=locN[o+2];
  const up=abs(nz)<.88?[0,0,1]:[1,0,0];
  const t1=crossUnit(up[0],up[1],up[2],nx,ny,nz);
  const t2=crossUnit(nx,ny,nz,t1[0],t1[1],t1[2]);
  const rx=.026+.015*((seed+w*5)%5)/5;
  const ry=rx*(.76+.35*((seed*3+w)%4)/4);
  const bh=.011+.007*((seed*7+w)%4)/4;
  const baseI=wP.length,ws=5;
  for(let s=0;s<ws;s++){
   const a=tau*s/ws+w*.7,ca=cos(a),sa=sin(a);
   const ux=t1[0]*rx*ca+t2[0]*ry*sa,uy=t1[1]*rx*ca+t2[1]*ry*sa,uz=t1[2]*rx*ca+t2[2]*ry*sa;
   wP.push(at(bx+ux-nx*.004,by+uy-ny*.004,bz+uz-nz*.004));
   const mnx=nx*.82+(t1[0]*ca+t2[0]*sa)*.57,mny=ny*.82+(t1[1]*ca+t2[1]*sa)*.57,mnz=nz*.82+(t1[2]*ca+t2[2]*sa)*.57;
   const mi=1/(hypot(mnx,mny,mnz)||1);
   wN.push(to(mnx*mi,mny*mi,mnz*mi));
   wCol.push(wartRim);
  }
  wP.push(at(bx+nx*bh,by+ny*bh,bz+nz*bh));
  wN.push(to(nx,ny,nz));
  wCol.push(wartCap);
  const apex=baseI+ws;
  for(let s=0;s<ws;s++){
   const sn=(s+1)%ws;
   wIdx.push(baseI+s,baseI+sn,apex);
  }
 }
 if(wP.length){
  const wBytes=new Uint8Array(wP.length*3);
  for(let i=0;i<wP.length;i++)glazeTone(wBytes,i,wCol[i]);
  glazedMesh(k,wP,['crumb','#8b7647'],wN,new Uint16Array(wIdx),wBytes);
 }
}

// ============================================================================
// PART 2: SAVOY GREEN CABBAGE (sp = 4)
// ============================================================================
const heartPalettes=[
 {leafA:rgb('#6e8f44'),leafB:rgb('#7c9c50'),leafC:rgb('#62823a'),vein:rgb('#adc07e'),midrib:rgb('#c1cd94'),lip:rgb('#9fb76c'),crease:rgb('#2f4d1d'),shade:rgb('#223b15')},
 {leafA:rgb('#66863d'),leafB:rgb('#749449'),leafC:rgb('#5b7a35'),vein:rgb('#a5b877'),midrib:rgb('#bac78d'),lip:rgb('#96af65'),crease:rgb('#2a461a'),shade:rgb('#1f3613')},
 {leafA:rgb('#75964a'),leafB:rgb('#83a356'),leafC:rgb('#698940'),vein:rgb('#b3c584'),midrib:rgb('#c7d29a'),lip:rgb('#a6be73'),crease:rgb('#345320'),shade:rgb('#253f17')}
];

const stalkCore=rgb('#d6d0a4');
const stalkRing=rgb('#98a26a');
const stalkCollar=rgb('#4f6730');

// Sculpt layered spiral-wrapped inner cabbage heart (NO smooth bald ball!):
// 4 overlapping inner leaves wrapping asymmetrically over the crown with
// 3D leaf-edge steps, shadow creases, raised creamy midribs, branching veins & savoy crinkle.
export function sculptCabbageHeart(form,around,seed,at,to,bed,toneIdx){
 const {point,inner,botPole,topPole}=form;
 const pal=heartPalettes[(toneIdx+seed)%heartPalettes.length];
 const leafColors=[pal.leafA,pal.leafB,pal.leafC,glazeMix(pal.leafA,pal.leafB,.5)];

 const loc=new Float64Array(inner*around*3);
 const info=new Array(inner*around);

 // 4 overlapping wrapped inner leaves in golden-angle phyllotaxis across the crown.
 const nInner=4;
 const innerPhases=[];
 for(let l=0;l<nInner;l++)innerPhases.push(seed*1.37+l*2.24);

 const evalHeart=(lx,ly,lz)=>{
  const r=hypot(lx,ly),th=atan2(ly,lx),phi=atan2(lz,r);
  const botGuard=glazeEase(-.76,-.28,lz);
  let disp=0,topLeaf=0,edgeShadow=0,edgeLip=0,ribVal=0,veinVal=0;
  let bestCov=0;
  for(let l=0;l<nInner;l++){
   const da=wrapAngle(th-innerPhases[l]);
   // Curved sweeping upper leaf margin arcing across the crown dome.
   const edgePhi=.72+.28*cos(da)+.16*(l/(nInner-1))+.07*sin(3*da+l*2.1+seed)+.03*cos(5*da-l);
   const d=edgePhi-phi;
   const cov=glazeEase(-.07,.09,d);
   // Step height of each successively overlapping inner leaf.
   disp+=.011*cov;
   // Crevice shadow tucked just outside/under the leaf lip.
   const sh=exp(-pow((d+.055)/.075,2))*glazeEase(-.15,.65,phi);
   edgeShadow=max(edgeShadow,sh);
   // Crisp pale edge lip right on the upper margin of the leaf.
   const lp=exp(-pow((d-.042)/.060,2))*glazeEase(-.10,.60,phi);
   edgeLip=max(edgeLip,lp);
   if(cov>.45&&cov>=bestCov-.05){
    bestCov=cov;
    topLeaf=l;
    // Raised central midrib tapering toward crown edge.
    const rb=exp(-pow(da/.17,2))*glazeEase(-.45,.25,phi)*(1-glazeEase(.82,1.35,phi))*cov;
    ribVal=max(ribVal,rb);
    // V-shaped arching lateral veins branching from midrib.
    const vc=phi-.52*abs(da)-.10*da*da;
    const vn=pow(max(0,sin(vc*19+l*1.4)),5)*glazeEase(.07,.24,abs(da))*(1-glazeEase(.78,1.32,abs(da)))*cov;
    veinVal=max(veinVal,vn);
   }
  }
  // Organic savoy puckering/crinkle in the inter-vein lamina.
  const crinkle=.009*sin(11*th+9*phi+seed*2.3)*cos(9*th-12*phi+seed)*glazeEase(-.35,.35,phi);
  const dr=botGuard*(disp+.016*ribVal+.007*veinVal+crinkle-.014*edgeShadow);
  // Keep heart comfortably inside r<=1.015 so embracing wrapper leaves never Z-fight.
  const sc=min(1.015,1+dr);
  return {
   x:lx*sc,y:ly*sc,z:lz*(1+dr*.42),
   topLeaf,edgeShadow,edgeLip,ribVal,veinVal,crinkle,phi
  };
 };

 for(let q=0;q<inner;q++){
  for(let j=0;j<around;j++){
   const idx=q*around+j,o=idx*3;
   const ev=evalHeart(point[o],point[o+1],point[o+2]);
   loc[o]=ev.x;loc[o+1]=ev.y;loc[o+2]=ev.z;
   info[idx]=ev;
  }
 }
 const topEv=evalHeart(topPole[0],topPole[1],topPole[2]);
 const localTopPole=[topEv.x,topEv.y,topEv.z];
 const localBotPole=[botPole[0],botPole[1],botPole[2]];

 // Smooth central-difference normals on the sculpted heart dome.
 const locN=new Float64Array(inner*around*3);
 for(let q=0;q<inner;q++){
  for(let j=0;j<around;j++){
   const jL=(j+around-1)%around,jR=(j+1)%around;
   const oL=(q*around+jL)*3,oR=(q*around+jR)*3;
   const tx=loc[oR]-loc[oL],ty=loc[oR+1]-loc[oL+1],tz=loc[oR+2]-loc[oL+2];
   let bx0,by0,bz0,bx1,by1,bz1;
   if(q===0){bx0=localBotPole[0];by0=localBotPole[1];bz0=localBotPole[2]}
   else{const o0=((q-1)*around+j)*3;bx0=loc[o0];by0=loc[o0+1];bz0=loc[o0+2]}
   if(q===inner-1){bx1=localTopPole[0];by1=localTopPole[1];bz1=localTopPole[2]}
   else{const o1=((q+1)*around+j)*3;bx1=loc[o1];by1=loc[o1+1];bz1=loc[o1+2]}
   const nrm=crossUnit(tx,ty,tz,bx1-bx0,by1-by0,bz1-bz0);
   const o=(q*around+j)*3;
   locN[o]=nrm[0];locN[o+1]=nrm[1];locN[o+2]=nrm[2];
  }
 }

 const P=[],N=[];
 const totalVerts=inner*around+2;
 const colors=new Uint8Array(totalVerts*3);
 for(let q=0;q<inner;q++){
  for(let j=0;j<around;j++){
   const idx=q*around+j,o=idx*3;
   const wp=at(loc[o],loc[o+1],loc[o+2]);
   const wn=to(locN[o],locN[o+1],locN[o+2]);
   P.push(wp);N.push(wn);
   const ev=info[idx],nz=wn[2],h=wp[2]-bed;

   let c=leafColors[ev.topLeaf];
   // Savoy crinkle micro-contrast.
   c=glazeMix(c,ev.crinkle>0?pal.vein:pal.crease,min(.28,abs(ev.crinkle)*22));
   // Pale veins & creamy midrib.
   c=glazeMix(c,pal.vein,.52*ev.veinVal);
   c=glazeMix(c,pal.midrib,.72*ev.ribVal);
   // Crisp pale leaf edge lip + dark tucked crevice shadow right below each overlap.
   c=glazeMix(c,pal.lip,.55*ev.edgeLip);
   c=glazeMix(c,pal.crease,.74*ev.edgeShadow);
   // Deep ambient shadow around lower belly (tucked inside the wrapper leaves & near bed).
   const pocket=glazeEase(-.58,.32,ev.phi);
   c=glazeMix(pal.shade,c,.46+.54*pocket);
   const lit=glazeEase(-.64,.18,nz)*(.55+.45*glazeEase(.003,.038,h));
   c=glazeMix(pal.shade,c,lit);
   glazeTone(colors,idx,c);
  }
 }
 // Bottom & top poles.
 P.push(at(...localBotPole));N.push(to(0,0,-1));
 glazeTone(colors,inner*around,pal.shade);
 P.push(at(...localTopPole));N.push(to(0,0,1));
 glazeTone(colors,inner*around+1,glazeMix(pal.leafB,pal.crease,.38));

 return {P,N,colors};
}

// Multi-whorl sculpted 3D thick, cupped, veined, ruffled savoy cabbage wrapper leaves
// + fibrous cut base stalk core (all emitted in compact glazedMesh batches, crumb k=38).
export function drawSavoyCabbageLeaves(k,at,to,sort,seed,R,bed){
 // ---- A. Crisp pale fibrous cut stalk disc at the base (grounded >= bed+0.5mm) ----
 const stP=[],stN=[],stCol=[],stIdx=[];
 const clampBed=(wp)=>wp[2]<bed+.0005?[wp[0],wp[1],bed+.0005]:wp;
 stP.push(clampBed(at(0,0,-.86)));stN.push(to(0,0,-1));stCol.push(stalkCore);
 const stSides=9;
 for(let j=0;j<stSides;j++){
  const t=tau*j/stSides;
  stP.push(clampBed(at(.14*cos(t),.14*sin(t),-.84)));
  stN.push(to(.15*cos(t),.15*sin(t),-.988));
  stCol.push(stalkRing);
 }
 for(let j=0;j<stSides;j++){
  const t=tau*j/stSides;
  stP.push(clampBed(at(.26*cos(t),.26*sin(t),-.79)));
  stN.push(to(.42*cos(t),.42*sin(t),-.907));
  stCol.push(stalkCollar);
 }
 for(let j=0;j<stSides;j++){
  const h=(j+1)%stSides;
  stIdx.push(0,1+h,1+j);
  stIdx.push(1+j,1+stSides+h,1+h,1+j,1+stSides+j,1+stSides+h);
 }
 const stBytes=new Uint8Array(stP.length*3);
 for(let i=0;i<stP.length;i++)glazeTone(stBytes,i,stCol[i]);
 glazedMesh(k,stP,['crumb','#b7b786'],stN,new Uint16Array(stIdx),stBytes);

 // ---- B. 3 botanical whorls of thick, curved, veined, ruffled 3D leaves ----
 // Concentric profiles matched to the exact heart dome (z: -0.54->0.93, r: 0.84->1.00->0.19):
 // Whorl 0: 3 inner tight-embracing leaves arching INWARD right over the upper crown dome!
 // Whorl 1: 4 middle cupped leaves hugging the shoulders with softly opening ruffled lips!
 // Whorl 2: 3 outer loosened wrapper leaves cradling the lower belly (strictly r <= 1.124)!
 const whorls=[
  {
   count:3,phase:seed*.73,
   rProf:[.89,1.005,1.040,1.005,.885,.695,.490],
   zProf:[-.50,-.22,.06,.34,.60,.79,.89],
   span:1.06,ruffleR:.015,ruffleZ:.026,curlIn:-.014,tuck:.014,
   dark:rgb('#29461a'),mid:rgb('#567d35'),light:rgb('#6e9545'),
   rib:rgb('#bec98f'),vein:rgb('#91ae61'),lip:rgb('#80a24e'),innerCol:rgb('#6f9345')
  },
  {
   count:4,phase:seed*.73+.56,
   rProf:[.90,1.030,1.072,1.055,.975,.885,.895],
   zProf:[-.54,-.26,.02,.30,.55,.71,.76],
   span:.92,ruffleR:.024,ruffleZ:.038,curlIn:.024,tuck:.024,
   dark:rgb('#1f3915'),mid:rgb('#426829'),light:rgb('#577f35'),
   rib:rgb('#b8c38a'),vein:rgb('#809e53'),lip:rgb('#6f9142'),innerCol:rgb('#5f843a')
  },
  {
   count:3,phase:seed*.73+1.16,
   rProf:[.91,1.045,1.095,1.105,1.080,1.065,1.102],
   zProf:[-.56,-.28,-.02,.22,.42,.54,.58],
   span:.84,ruffleR:.024,ruffleZ:.036,curlIn:.028,tuck:.032,
   dark:rgb('#193010'),mid:rgb('#335620'),light:rgb('#466d2b'),
   rib:rgb('#b2be84'),vein:rgb('#709047'),lip:rgb('#5f8237'),innerCol:rgb('#507430')
  }
 ];

 // Non-uniform u spacing: finer near center midrib (u=0) and ruffled edges (|u|=1).
 const uCols=[-1,-.82,-.58,-.34,-.14,0,.14,.34,.58,.82,1];
 const NU=uCols.length; // 11
 const NV=7;            // v = 0..6 (base to ruffled upper margin)
 const innerStartRow=2; // inner concave face covers upper 5 rows (v = 2..6)
 const NVin=NV-innerStartRow;

 // Merge all 10 leaves of this cabbage into ONE clean glazedMesh batch!
 const allP=[],allN=[],allCol=[],allIdx=[];

 for(let w=0;w<whorls.length;w++){
  const W=whorls[w];
  for(let i=0;i<W.count;i++){
   const leafSeed=seed*13+w*7+i*5;
   const aCenter=tau*i/W.count+W.phase+.09*sin(seed*2.7+i*2.1+w*1.3);
   const hVar=.038*sin(leafSeed*1.9);
   const rVar=.014*cos(leafSeed*2.3);
   // Subtle per-leaf tone shift so overlapping leaves clearly read apart.
   const leafShift=.08*sin(leafSeed*3.1);
   const lMid=glazeMix(W.mid,leafShift>0?W.light:W.dark,abs(leafShift)*2.2);
   const lLight=glazeMix(W.light,W.lip,max(0,leafShift)*2);

   // 1. Evaluate outer convex leaf surface grid (NV x NU) in local cabbage space.
   const outL=new Float64Array(NV*NU*3);
   const ribM=new Float32Array(NV*NU);
   const veinM=new Float32Array(NV*NU);
   const crinkM=new Float32Array(NV*NU);

   for(let r=0;r<NV;r++){
    const v=r/(NV-1);
    const radBase=W.rProf[r]+rVar*(.3+.7*v);
    const zBase=W.zProf[r]+hVar*v;
    // Organic rounded leaf width envelope (narrow tucked petiole base -> broad mid -> softly rounded top).
    const widthEnv=.44+.56*sin(PI*pow(v,.72))+.12*v*(1-v);
    const rimW=glazeEase(.52,1.0,v);
    const topCurl=glazeEase(.74,1.0,v);

    for(let c=0;c<NU;c++){
     const u=uCols[c],au=abs(u);
     const ang=aCenter+u*W.span*widthEnv;

     // Sculpted 3D crunchy central midrib tapering from thick base up toward leaf apex.
     const rib=exp(-pow(u/.14,2))*(1-.68*pow(v,1.25));
     const ribBump=.034*rib;

     // Arching V-shaped lateral veins branching outward & upward from the midrib.
     const veinCoord=v-.38*au-.10*u*u;
     const vein=pow(max(0,sin(veinCoord*17.5+leafSeed*.4)),5)*glazeEase(.08,.22,au)*(1-glazeEase(.78,1.0,au))*(1-.35*v);
     const veinBump=.010*vein;

     // Savoy leaf blistering / organic puckered surface undulation.
     const crinkle=.013*sin(u*8.5+v*9.0+leafSeed*1.3)*cos(u*6.2-v*11.0+leafSeed*.7)*glazeEase(.18,.68,v)*(1-.5*rib);

     // Wavy ruffled scalloped upper margin (multi-harmonic organic frill).
     const frillR=W.ruffleR*(.62*sin(u*5.4+leafSeed*1.7)+.38*cos(u*9.2-leafSeed*2.3))*rimW;
     const frillZ=W.ruffleZ*(.58*cos(u*4.8+leafSeed*1.1)+.42*sin(u*8.6+leafSeed*2.7))*rimW;

     // Cupping curvature: edges curve gently back toward the head, upper tip rolls organically.
     const edgeTuck=-W.tuck*u*u*(1-.35*topCurl);
     const hDrop=-(w===0?.050:.092)*u*u*(.45+.55*v);
     const hh=zBase+hDrop+frillZ;
     // Analytic upper/mid heart dome envelope so NO leaf inner face ever clips into the heart!
     const zNorm=hh>=.06?(hh-.06)/.89:(hh-.06)/.94;
     const heartR=1.015*Math.sqrt(max(0,1-min(.99,zNorm*zNorm)));
     const minClear=heartR+(w===0?.038:w===1?.072:.102);

     // Strict outer radial clamp <= 1.124 so adjacent cabbages & crate walls stay collision-free!
     const rad=min(1.124,max(minClear,radBase+ribBump+veinBump+crinkle+frillR+W.curlIn*topCurl*(.6+.4*u*u)+edgeTuck));

     const idx=r*NU+c,o=idx*3;
     outL[o]=rad*cos(ang);
     outL[o+1]=rad*sin(ang);
     outL[o+2]=hh;
     ribM[idx]=rib;
     veinM[idx]=vein;
     crinkM[idx]=crinkle;
    }
   }

   // 2. Finite-difference outward normals on the outer leaf surface.
   const outN=new Float64Array(NV*NU*3);
   for(let r=0;r<NV;r++){
    for(let c=0;c<NU;c++){
     const c0=max(0,c-1),c1=min(NU-1,c+1);
     const r0=max(0,r-1),r1=min(NV-1,r+1);
     const oL=(r*NU+c0)*3,oR=(r*NU+c1)*3;
     const oD=(r0*NU+c)*3,oU=(r1*NU+c)*3;
     const nrm=crossUnit(
      outL[oR]-outL[oL],outL[oR+1]-outL[oL+1],outL[oR+2]-outL[oL+2],
      outL[oU]-outL[oD],outL[oU+1]-outL[oD+1],outL[oU+2]-outL[oD+2]
     );
     const o=(r*NU+c)*3;
     outN[o]=nrm[0];outN[o+1]=nrm[1];outN[o+2]=nrm[2];
    }
   }

   // 3. Emit outer convex surface vertices (with soft world-bed floor rest).
   const baseOut=allP.length;
   for(let r=0;r<NV;r++){
    const v=r/(NV-1);
    const rimW=glazeEase(.76,1.0,v);
    for(let c=0;c<NU;c++){
     const idx=r*NU+c,o=idx*3;
     const wp=clampBed(at(outL[o],outL[o+1],outL[o+2]));
     const wn=to(outN[o],outN[o+1],outN[o+2]);
     allP.push(wp);
     allN.push(wn);

     const nz=wn[2],h=wp[2]-bed;
     const rib=ribM[idx],vein=veinM[idx],crk=crinkM[idx];
     // Base-to-tip lush green gradient + savoy micro-contrast + veins + crunchy pale midrib + crisp lip.
     let col=glazeMix(W.dark,lMid,glazeEase(.04,.55,v));
     col=glazeMix(col,lLight,glazeEase(.38,.92,v)*(.45+.55*glazeEase(-.25,.65,nz)));
     col=glazeMix(col,crk>0?W.vein:W.dark,min(.26,abs(crk)*18));
     col=glazeMix(col,W.vein,.56*vein);
     col=glazeMix(col,W.rib,.82*rib);
     col=glazeMix(col,W.lip,.48*rimW*(1-.5*rib));
     // Grounding & lower-pocket contact shadow.
     const lit=glazeEase(-.68,.18,nz)*(.48+.52*glazeEase(.002,.042,h));
     col=glazeMix(W.dark,col,lit);
     allCol.push(col);
    }
   }
   for(let r=0;r<NV-1;r++){
    for(let c=0;c<NU-1;c++){
     const a=baseOut+r*NU+c,b=a+1,d=a+NU,e=d+1;
     allIdx.push(a,b,e,a,e,d);
    }
   }

   // 4. Emit inner concave surface (real 3D leaf thickness, visible from above at -14 deg!).
   const baseIn=allP.length;
   for(let r=innerStartRow;r<NV;r++){
    const v=r/(NV-1);
    const rimW=glazeEase(.78,1.0,v);
    for(let c=0;c<NU;c++){
     const idx=r*NU+c,o=idx*3;
     const rib=ribM[idx],vein=veinM[idx];
     // Real botanical leaf thickness: ~2.8mm along midrib, ~1.6mm blade, ~1.1mm crisp rim.
     const thick=.013+.009*(1-v)+.016*rib;
     const ix=outL[o]-outN[o]*thick;
     const iy=outL[o+1]-outN[o+1]*thick;
     const iz=outL[o+2]-outN[o+2]*thick;
     const wp=clampBed(at(ix,iy,iz));
     // True inward/upward normal so inner cup catches soft sky fill cleanly without rim glow artifacts!
     const inx=-outN[o],iny=-outN[o+1],inz=-outN[o+2];
     const wn=to(inx,iny,inz);
     allP.push(wp);
     allN.push(wn);

     // Inner concave leaf face: deep pocket shadow down inside, fresher paler green & pale veins toward rim!
     let col=glazeMix(W.dark,W.innerCol,glazeEase(.26,.88,v));
     col=glazeMix(col,W.vein,.44*vein);
     col=glazeMix(col,W.rib,.68*rib);
     col=glazeMix(col,W.lip,.42*rimW);
     allCol.push(col);
    }
   }
   // Reversed winding for inward-facing concave blade!
   for(let ri=0;ri<NVin-1;ri++){
    for(let c=0;c<NU-1;c++){
     const a=baseIn+ri*NU+c,b=a+1,d=a+NU,e=d+1;
     allIdx.push(a,e,b,a,d,e);
    }
   }

   // 5. Stitch outer & inner faces via a rounded fleshy mid-rim ridge (smooth normals, zero seam fold!).
   const topOut=baseOut+(NV-1)*NU;
   const topIn=baseIn+(NVin-1)*NU;
   const midRimStart=allP.length;
   for(let c=0;c<NU;c++){
    const idx=(NV-1)*NU+c,o=idx*3,oPrev=((NV-2)*NU+c)*3;
    const thick=.013+.016*ribM[idx];
    // Tangential upward direction along the leaf tip.
    let ux=outL[o]-outL[oPrev],uy=outL[o+1]-outL[oPrev+1],uz=outL[o+2]-outL[oPrev+2];
    const ui=1/(hypot(ux,uy,uz)||1);ux*=ui;uy*=ui;uz*=ui;
    const mx=outL[o]-outN[o]*(thick*.5)+ux*.005;
    const my=outL[o+1]-outN[o+1]*(thick*.5)+uy*.005;
    const mz=outL[o+2]-outN[o+2]*(thick*.5)+uz*.005;
    allP.push(clampBed(at(mx,my,mz)));
    allN.push(to(ux,uy,uz));
    allCol.push(glazeMix(W.lip,W.rib,.45*ribM[idx]));
   }
   for(let c=0;c<NU-1;c++){
    allIdx.push(topOut+c,topOut+c+1,midRimStart+c+1,topOut+c,midRimStart+c+1,midRimStart+c);
    allIdx.push(midRimStart+c,midRimStart+c+1,topIn+c+1,midRimStart+c,topIn+c+1,topIn+c);
   }
   // Rounded left & right upper side rims (rows innerStartRow .. NV-1).
   const sideLStart=allP.length;
   for(let ri=0;ri<NVin;ri++){
    const ro=innerStartRow+ri,v=ro/(NV-1),idx=ro*NU,o=idx*3,oIn=(ro*NU+1)*3;
    const thick=.013+.009*(1-v);
    let sx=outL[o]-outL[oIn],sy=outL[o+1]-outL[oIn+1],sz=outL[o+2]-outL[oIn+2];
    const si=1/(hypot(sx,sy,sz)||1);sx*=si;sy*=si;sz*=si;
    allP.push(clampBed(at(outL[o]-outN[o]*(thick*.5)+sx*.004,outL[o+1]-outN[o+1]*(thick*.5)+sy*.004,outL[o+2]-outN[o+2]*(thick*.5)+sz*.004)));
    allN.push(to(sx,sy,sz));
    allCol.push(glazeMix(W.mid,W.lip,glazeEase(.35,1,v)));
   }
   const sideRStart=allP.length;
   for(let ri=0;ri<NVin;ri++){
    const ro=innerStartRow+ri,v=ro/(NV-1),idx=ro*NU+(NU-1),o=idx*3,oIn=(ro*NU+(NU-2))*3;
    const thick=.013+.009*(1-v);
    let sx=outL[o]-outL[oIn],sy=outL[o+1]-outL[oIn+1],sz=outL[o+2]-outL[oIn+2];
    const si=1/(hypot(sx,sy,sz)||1);sx*=si;sy*=si;sz*=si;
    allP.push(clampBed(at(outL[o]-outN[o]*(thick*.5)+sx*.004,outL[o+1]-outN[o+1]*(thick*.5)+sy*.004,outL[o+2]-outN[o+2]*(thick*.5)+sz*.004)));
    allN.push(to(sx,sy,sz));
    allCol.push(glazeMix(W.mid,W.lip,glazeEase(.35,1,v)));
   }
   for(let ri=0;ri<NVin-1;ri++){
    const ro=innerStartRow+ri;
    const o0=baseOut+ro*NU,o1=o0+NU,i0=baseIn+ri*NU,i1=i0+NU,m0=sideLStart+ri,m1=m0+1;
    allIdx.push(o0,o1,m1,o0,m1,m0);
    allIdx.push(m0,m1,i1,m0,i1,i0);
    const ro0=o0+(NU-1),ro1=o1+(NU-1),ri0=i0+(NU-1),ri1=i1+(NU-1),rm0=sideRStart+ri,rm1=rm0+1;
    allIdx.push(ro0,rm1,ro1,ro0,rm0,rm1);
    allIdx.push(rm0,ri1,rm1,rm0,ri0,ri1);
   }
  }
 }

 const allBytes=new Uint8Array(allP.length*3);
 for(let i=0;i<allP.length;i++)glazeTone(allBytes,i,allCol[i]);
 glazedMesh(k,allP,['crumb','#4a712e'],allN,new Uint16Array(allIdx),allBytes);
}
