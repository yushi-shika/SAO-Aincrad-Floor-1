// Market crossroads festival pennants, structural brackets, and grounded right-end banner mast.
// Fixes P1-1: removes roof-clipping ridge anchors, grounds the right span end on a
// basalt-plinthed oak banner mast (with tension back-stay to pastry's front-north eave),
// adds wrought-iron tie brackets + rope hitches at every anchor, and subdivides each
// pennant into gently billowing cloth with heading tape and zero Z-fighting.
const {PI,sin,cos,hypot,atan2,min,max,abs}=Math;
const TAU=PI*2;
const linen=['linen','#ffeac3'];
const ruby=['red','#b03832'];
const blue=['linen','#2e6092'];
const ropeCol=['rope','#b5915b'];
const ropeDark=['rope','#8d6c3d'];
const tapeCol=['linen','#e5d2ab'];

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*l,a[1]*l,a[2]*l]};

// Prevailing gentle south-westerly breeze in market site coordinates.
const WIND_X=.76,WIND_Y=.65;

// Multi-segment 3D hemp rope cord (r < 0.0185m triggers twisted-rope ply in yard shader).
function ropeCord(k,pts,r,m=ropeCol,n=4){
 const L=pts.length;
 if(L<2)return;
 let last,side;
 for(let j=0;j<L;j++){
  const p=pts[j];
  const next=pts[min(L-1,j+1)],prev=pts[max(0,j-1)];
  const d=unit(sub(next,prev));
  if(!side)side=abs(d[2])>.82?[1,0,0]:[0,0,1];
  const u=unit(cross(side,d)),v=cross(d,u);
  side=v;
  const q=[];
  for(let i=0;i<n;i++){
   const a=TAU*i/n,ca=r*cos(a),sa=r*sin(a);
   q.push([p[0]+ca*u[0]+sa*v[0],p[1]+ca*u[1]+sa*v[1],p[2]+ca*u[2]+sa*v[2]]);
  }
  if(last)for(let i=0;i<n;i++){const t=(i+1)%n;k.face([last[i],last[t],q[t],q[i]],m)}
  last=q;
 }
}

// Small forged-iron wall/eave bracket + eye-ring + rope hitch at a pennant endpoint.
function tieAnchor(k,ringPt,wallPt,dirToSpan){
 if(!k.detail)return;
 // Iron bracket arm from structural wall/eave timber to eye-ring
 k.rod(wallPt,ringPt,.022,'iron',k.detail>1?6:4,.018);
 if(k.detail>1){
  // Mounting plate at wallPt
  const dir=unit(sub(ringPt,wallPt));
  const plateEnd=[wallPt[0]+dir[0]*.045,wallPt[1]+dir[1]*.045,wallPt[2]+dir[2]*.045];
  k.rod(wallPt,plateEnd,.055,'iron',6,.048);
  // Small forged iron eye-ring around ringPt
  const ax=unit(dirToSpan);
  const up=[0,0,1];
  const side=unit(cross(ax,up));
  const R=.042,ringPts=[];
  for(let i=0;i<=8;i++){
   const a=TAU*i/8;
   ringPts.push([
    ringPt[0]+ax[0]*R*cos(a)+side[0]*R*.25*sin(a),
    ringPt[1]+ax[1]*R*cos(a)+side[1]*R*.25*sin(a),
    ringPt[2]+R*sin(a)
   ]);
  }
  ropeCord(k,ringPts,.010,'iron',4);
  // Short wrapped hemp rope hitch + knotted tail
  const hitchEnd=[ringPt[0]+ax[0]*.11,ringPt[1]+ax[1]*.11,ringPt[2]+ax[2]*.11];
  k.rod(ringPt,hitchEnd,.020,ropeDark,5,.016);
  ropeCord(k,[
   hitchEnd,
   [hitchEnd[0]+ax[0]*.02,hitchEnd[1]+ax[1]*.02,hitchEnd[2]-.10],
   [hitchEnd[0]+WIND_X*.04,hitchEnd[1]+WIND_Y*.04,hitchEnd[2]-.22]
  ],.011,ropeDark,3);
 }
}

// Grounded stone-plinthed oak market banner mast (visible in both market and fork views).
// Collisions are identical across LOD 0/1/2.
export function bannerMast(k,x,y,h=6.35){
 const z0=k.g(x,y);
 k.circle(x,y,.28);
 const f=k.frame(x,y,z0);
 const d=k.detail;
 const n=d===2?8:d===1?6:5;
 // Dressed basalt plinth seated 15cm into paving/turf + sandstone cap
 f.post(0,0,-.15,.57,.255,'basalt',n,.218);
 if(d>0)f.post(0,0,.38,.13,.258,'sandstone',n,.202);
 // Tapered octagonal oak mast
 f.post(0,0,d>0?.48:-.10,h-(d>0?.22:-.32),.122,'oak',n,.082);
 // Brass finial crown at top of mast
 f.post(0,0,h+.22,.34,.065,'brass',d>1?8:5,.012);
 if(d===0)return;
 if(d>1){
  f.ellipsoid(0,0,h+.34,.105,.105,.118,'gold',8,4);
  // Iron base ferrule and 3 forged collar bands up the mast
  f.post(0,0,.49,.14,.134,'iron',8,.128);
  for(const z of [1.75,3.95,h-.16]){
   f.post(0,0,z,.12,.118-(z/h)*.026,'iron',8,.118-(z/h)*.026);
   f.post(0,0,z+.04,.032,.124-(z/h)*.026,'brass',8,.124-(z/h)*.026);
  }
  // Curved decorative iron bracket arm supporting the upper collar ring
  f.beam([0,.08,h-.68],[0,.24,h-.14],.036,.038,'iron');
  f.box(0,.12,h-.12,.06,.24,.045,'iron');
  // Chest-height timber/iron rope cleat + taut halyard running up the mast
  const cz=1.32;
  f.box(-.11,0,cz,.09,.042,.26,'iron');
  f.rod([-.155,-.02,cz+.08],[-.155,-.02,h-.12],.011,ropeCol,4);
  // Coiled excess rope hung neatly on the cleat
  const coil=[];
  for(let i=0;i<=10;i++){
   const a=TAU*i/10;
   coil.push([-.155-.022*sin(a),.048*cos(a),cz-.12+.14*sin(a)]);
  }
  ropeCord(f,coil,.010,ropeDark,3);
 }else{
  f.post(0,0,h-.16,.13,.105,'iron',6,.105);
 }
}

// Draped catenary string of softly billowing cloth pennants.
// Keeps default face normals (!curved()) so yardFragment preserves scanned linen weave
// and backlit sunlit cloth translucency.
export function marketSpan(k,a,b,sag,tone,count,phaseSeed=0){
 const d=k.detail;
 const spanVec=sub(b,a);
 const spanLen=hypot(spanVec[0],spanVec[1],spanVec[2])||1;
 const tx=spanVec[0]/spanLen,ty=spanVec[1]/spanLen;
 // Horizontal perpendicular to rope, oriented downwind
 let nx=-ty,ny=tx;
 if(nx*WIND_X+ny*WIND_Y<0){nx=-nx;ny=-ny}
 // Subtle downwind bow of the catenary itself (alive in the breeze)
 const windBow=min(.22,spanLen*.011);
 const p=t=>{
  const arc=4*t*(1-t);
  // Slightly weighted catenary shape (steeper near tied ends, softer belly)
  const drop=sag*(.86*arc+.14*sin(PI*t));
  return [
   a[0]+spanVec[0]*t+nx*windBow*arc,
   a[1]+spanVec[1]*t+ny*windBow*arc,
   a[2]+spanVec[2]*t-drop
  ];
 };

 // Continuous 3D twisted hemp rope along the span
 const ropeSteps=d>1?max(count,16):max(8,Math.round(count*.6));
 const ropePts=[];
 for(let i=0;i<=ropeSteps;i++)ropePts.push(p(i/ropeSteps));
 if(d)ropeCord(k,ropePts,.0145,ropeCol,d>1?4:3);
 else for(let i=1;i<ropePts.length;i++){
  const a=ropePts[i-1],b=ropePts[i],under=([x,y,z])=>[x,y,z-.034];
  k.face([a,b,under(b),under(a)],ropeCol);
 }

 // Leave short clean tied lead-ins at both ends (no pennant pressed against wall/mast)
 const lead=min(.055,.72/spanLen);
 const usable=1-2*lead;
 for(let i=0;i<count;i++){
  const u0=lead+usable*(i+.10)/count;
  const u1=lead+usable*(i+.90)/count;
  const A=p(u0),B=p(u1);
  const topW=hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]);
  const h=.52+.085*sin(i*2.37+phaseSeed);
  const mat=i%3===0?'gold':i%3===1?tone:linen;
  const accent=i%3===1;
  // Individual pennant wind flutter (consistent prevailing breeze + gentle per-flag variation)
  const gust=.19+.055*sin(i*1.63+phaseSeed)+.03*cos(i*3.17);
  const sideTwist=.038*sin(i*2.11+phaseSeed*1.7);
  const billowX=WIND_X*gust+nx*.04+tx*sideTwist;
  const billowY=WIND_Y*gust+ny*.04+ty*sideTwist;

  if(!d){
   k.face([A,B,[(A[0]+B[0])*.5+billowX,(A[1]+B[1])*.5+billowY,(A[2]+B[2])*.5-h]],mat);
   continue;
  }
  if(d===1){
   // LOD 1: 2-tier gently curved cloth pennant (3 tris, no coplanar overlap)
   const midA=[(A[0]+B[0])*.5+billowX*.42,(A[1]+B[1])*.5+billowY*.42,(A[2]+B[2])*.5-h*.48];
   const mL=[A[0]*.72+B[0]*.28+billowX*.40,A[1]*.72+B[1]*.28+billowY*.40,A[2]*.72+B[2]*.28-h*.48];
   const mR=[A[0]*.28+B[0]*.72+billowX*.40,A[1]*.28+B[1]*.72+billowY*.40,A[2]*.28+B[2]*.72-h*.48];
   const tip=[(A[0]+B[0])*.5+billowX*1.05,(A[1]+B[1])*.5+billowY*1.05,(A[2]+B[2])*.5-h];
   k.face([A,B,mR],mat);
   k.face([A,mR,mL],mat);
   k.face([mL,mR,tip],accent?'gold':mat);
   continue;
  }

  // LOD 2: Heading tape folded over rope + 3-tier x 2-column curved billowing cloth
  // Parametric point on pennant surface: v in [0,1] (top->tip), s in [-1,1] (left->right)
  const cloth=(v,s)=>{
   const taper=1-v;
   const u=u0+(u1-u0)*(.5+.5*s*taper);
   const top=p(u);
   // Natural gravity hang at top curving smoothly downwind with subtle crosswise cup
   const sway=v**1.42;
   const cup=.028*sin(PI*v)*(1-s*s);
   const wave=.022*sin(PI*v*1.5+i*1.9+phaseSeed)*v;
   const pull=sway+wave;
   return [
    top[0]+billowX*pull+nx*cup,
    top[1]+billowY*pull+ny*cup,
    top[2]-h*v+.025*sway*(1-.4*abs(s))
   ];
  };

  // Reinforced stitched linen heading tape wrapping the rope top edge
  const h0L=cloth(0,-1),h0C=cloth(0,0),h0R=cloth(0,1);
  const h1L=cloth(.085,-1),h1C=cloth(.085,0),h1R=cloth(.085,1);
  k.face([h0L,h0C,h1C],tapeCol);k.face([h0L,h1C,h1L],tapeCol);
  k.face([h0C,h0R,h1R],tapeCol);k.face([h0C,h1R,h1C],tapeCol);

  // 3 draped cloth tiers down to the tip (accent flags get a woven gold band, zero Z-fighting)
  const vRows=[.085,.40,.72,1];
  for(let r=0;r<vRows.length-1;r++){
   const va=vRows[r],vb=vRows[r+1];
   const rowMat=accent&&r===1?'gold':mat;
   const aL=cloth(va,-1),aC=cloth(va,0),aR=cloth(va,1);
   if(vb>=.999){
    const tip=cloth(1,0);
    k.face([aL,aC,tip],rowMat);
    k.face([aC,aR,tip],rowMat);
   }else{
    const bL=cloth(vb,-1),bC=cloth(vb,0),bR=cloth(vb,1);
    k.face([aL,aC,bC],rowMat);k.face([aL,bC,bL],rowMat);
    k.face([aC,aR,bR],rowMat);k.face([aC,bR,bC],rowMat);
   }
  }
 }
}

// Compute site-local coordinates from a building's frame parameters (matching siteFrame in quarter-plains.js).
function siteFrameZ(k,x,y,a,w,d){
 const f=k.frame(x,y,0,a);
 let z=f.g(0,0);
 for(const u of [-1,1])for(const v of [-1,1])z=max(z,f.g(u*w/2,v*d/2));
 return z+.034;
}
function bldPt(ox,oy,oz,a,u,v,w){
 const c=cos(a),s=sin(a);
 return [ox+c*u+s*v,oy-s*u+c*v,oz+w];
}

// Complete crossroads market pennant installation:
//  - Span 0 (crimson/linen/gold): baker front-north eave bracket -> belfry left pier
//  - Span 1 (green/linen/gold)  : belfry right pier -> exchange front-left eave bracket
//  - Span 2 (blue/linen/gold)   : exchange front-right eave bracket -> grounded right banner mast
//  - Back-stay hemp tension line: grounded right banner mast -> pastry front-north eave bracket
export function marketPennants(k){
 // 1. Grounded right-side banner mast (always emitted so collision matches across all LODs)
 const mastX=10.45,mastY=-1.85;
 const mastZ0=k.g(mastX,mastY);
 const mastH=6.35;
 bannerMast(k,mastX,mastY,mastH);

 // Resolve exact exterior eave/timber attachment points (ZERO roof clipping)
 const bakerZ=siteFrameZ(k,-14.116,-1.16,-1.128,9.334,6.488);
 const bakerWall=bldPt(-14.116,-1.16,bakerZ,-1.128,(9.334+.34)/2,-(6.488+.34)/2,5.68);
 const bakerRing=bldPt(-14.116,-1.16,bakerZ,-1.128,(9.334+1.14)/2,-(6.488+1.3)/2,5.96);

 const belfryL=[-7.393,20.603,8.623];
 const belfryLWall=[-7.22,20.76,8.623];
 const belfryR=[-4.772,21.343,8.623];
 const belfryRWall=[-4.96,21.48,8.623];

 const exZ=siteFrameZ(k,9.55,18.48,.475,7.56,5.91);
 const exLWall=bldPt(9.55,18.48,exZ,.475,-7.469/2,-5.839/2,5.74);
 const exLRing=bldPt(9.55,18.48,exZ,.475,-8.452/2,-6.79/2,6.02);
 const exRWall=bldPt(9.55,18.48,exZ,.475,7.469/2,-5.839/2,5.74);
 const exRRing=bldPt(9.55,18.48,exZ,.475,8.452/2,-6.79/2,6.02);

 const mastRing=[mastX,mastY,mastZ0+mastH-.11];
 const mastCollar=[mastX,mastY,mastZ0+mastH-.14];

 const pastryZ=siteFrameZ(k,15.531,-6.74,1.065,7.794,5.421);
 const pastryWall=bldPt(15.531,-6.74,pastryZ,1.065,-(7.794+.34)/2,-(5.421+.34)/2,5.34);
 const pastryRing=bldPt(15.531,-6.74,pastryZ,1.065,-(7.794+1.14)/2,-(5.421+1.3)/2,5.56);

 // 2. Forged-iron eave/pier tie-off hardware + rope hitches
 tieAnchor(k,bakerRing,bakerWall,sub(belfryL,bakerRing));
 tieAnchor(k,belfryL,belfryLWall,sub(bakerRing,belfryL));
 tieAnchor(k,belfryR,belfryRWall,sub(exLRing,belfryR));
 tieAnchor(k,exLRing,exLWall,sub(belfryR,exLRing));
 tieAnchor(k,exRRing,exRWall,sub(mastRing,exRRing));
 tieAnchor(k,mastRing,[mastX,mastY,mastZ0+mastH-.18],sub(exRRing,mastRing));
 tieAnchor(k,pastryRing,pastryWall,sub(mastCollar,pastryRing));

 // 3. Three festive pennant spans following the three road-sign district colours
 marketSpan(k,bakerRing,belfryL,1.18,ruby,21,.3);
 marketSpan(k,belfryR,exLRing,.74,'green',12,1.9);
 marketSpan(k,exRRing,mastRing,1.02,blue,19,3.7);

 if(!k.detail)return;
 // 4. Taut braided hemp back-stay from banner mast collar to pastry front-north eave
 const stayPts=[];
 const staySteps=k.detail>1?8:4;
 for(let i=0;i<=staySteps;i++){
  const t=i/staySteps;
  stayPts.push([
   mastCollar[0]+(pastryRing[0]-mastCollar[0])*t,
   mastCollar[1]+(pastryRing[1]-mastCollar[1])*t,
   mastCollar[2]+(pastryRing[2]-mastCollar[2])*t-.09*4*t*(1-t)
  ]);
 }
 ropeCord(k,stayPts,.014,ropeDark,k.detail>1?4:3);
}
