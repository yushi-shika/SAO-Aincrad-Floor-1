// Artisan bakery finish and item-aligned contact-occlusion crate beds
// for the plains market stalls (zero new textures or samplers).
// Uses existing craft-material.js mechanisms:
// - packing (k=40) per-pixel radial occlusion + woven thread for grounded beds & baker's couche
// - peel (k=37, rLin/gLin < 2.15) steam-baked caramelized crust sheen & blisters
// - crumb (k=38) matte stone-ground flour dusting, charred curled ears, torn open crumb & micro-cracks
import {paletteEntry,glazeMix,glazeTone,glazeEase,glazedMesh} from './goods-glaze.js';
import {species,meridian,frame} from './market-square-goods-forms.js';
const {sin,cos,atan2,hypot,PI,min,max,abs,exp,floor}=Math,tau=2*PI;

// Warm oatmeal flax baker's cloth (couche) tones on k=40 (packing: zero backlight glow, real weave + AO).
const coucheCenter=['packing','#8c775a'];
const coucheSkirt=['packing','#a28c6d'];
const coucheCrest=['packing','#b6a080'];
const coucheCrevice=['packing','#746046'];
const coucheHem=['packing','#8f7a5d'];

// Woven maize-husk straw packing tones on k=40 for produce crates.
const strawCenter=['packing','#674c2a'];
const strawSkirt=['packing','#775933'];
const strawCrest=['packing','#886941'];
const strawCrevice=['packing','#573f22'];
const strawRim=['packing','#6a4f2d'];

// Bread finish palettes per baking roast index (0..4).
// All peel (k=37) entries strictly keep (R/G)^2 < 2.14 so apple striping never triggers.
const crustPalettes=[
 {belly:['peel','#a47440'],shoulder:['peel','#8b5f32'],roast:['crumb','#64391c'],hearth:['crumb','#472a16'],blister:['peel','#a87943']},
 {belly:['peel','#ad7c45'],shoulder:['peel','#946736'],roast:['crumb','#6e4020'],hearth:['crumb','#4d2e18'],blister:['peel','#b08048']},
 {belly:['peel','#9b6c39'],shoulder:['peel','#82582e'],roast:['crumb','#5a3218'],hearth:['crumb','#412513'],blister:['peel','#a0723e']},
 {belly:['peel','#ab7a44'],shoulder:['peel','#906334'],roast:['crumb','#693c1e'],hearth:['crumb','#4b2c17'],blister:['peel','#ad7d46']},
 {belly:['peel','#a0703d'],shoulder:['peel','#875c30'],roast:['crumb','#5f361a'],hearth:['crumb','#442815'],blister:['peel','#a47640']}
];
const flourHeavy=['crumb','#d1bc96'];
const flourLight=['crumb','#be9f76'];
const crumbBright=['crumb','#e4ca95'];
const crumbMid=['crumb','#d3b278'];
const crumbDeep=['crumb','#8c6032'];
const earChar=['crumb','#3f200e'];
const earRoast=['crumb','#542c15'];
const earUnder=['crumb','#6e4320'];
const crackPale=['crumb','#cca86e'];
const crackDark=['crumb','#4a2813'];
const blisterRing=['crumb','#5a3218'];

// Fast compact indexed emitter for a triangle subset sharing vertex/normal arrays (zero Map GC).
let remapBuf=new Int32Array(512);
export function emitBucket(k,P,N,tris,mat){
 if(!tris.length)return;
 const pn=P.length;
 if(remapBuf.length<pn)remapBuf=new Int32Array(pn*2);
 remapBuf.fill(-1,0,pn);
 const subP=[],subN=[],subI=new Uint16Array(tris.length);
 for(let i=0;i<tris.length;i++){
  const idx=tris[i];
  let m=remapBuf[idx];
  if(m<0){
   m=subP.length;
   remapBuf[idx]=m;
   subP.push(P[idx]);
   subN.push(N[idx]);
  }
  subI[i]=m;
 }
 if(k.indexed)k.indexed(subP,mat,subN,subI);
 else for(let i=0;i<subI.length;i+=3){
  const a=subI[i],b=subI[i+1],c=subI[i+2];
  k.face([subP[a],subP[b],subP[c]],mat,[subN[a],subN[b],subN[c]]);
 }
}

// Compute horizontal footprint semi-axes & bearing of a layer-0 produce/bread item for bed contact shadow.
function itemFootprint(sp,row){
 const [x4,y4,,sc3,b3,l3,r3]=row;
 const sort=species[sp],R=sort.radius*sc3*1e-3;
 const [ox,oy]=sort.oval||[1,1];
 const bearing=b3*1e-3,lean=l3*1e-3,roll=r3*1e-3;
 let rx=R*ox,ry=R*oy,ang=roll;
 if(sp===7||sp===8){
  // Flat-bottomed hearth loaves: contact footprint is ~0.82 of full belly, oriented by roll when flat.
  const M=frame(bearing,lean,roll);
  ang=atan2(M[1],M[0]);
  rx=R*ox*.86;ry=R*oy*.86;
 }else if(sp===6||sp===3){
  // Elongated eggplants / reclining pears stretch along their lean bearing!
  const stretch=1+.45*sin(lean);
  rx=R*stretch*.95;ry=R*.88;ang=bearing;
 }else if(sp===4){
  rx=R*1.04;ry=R*1.04;ang=bearing;
 }else if(sp===2){
  rx=R*.92;ry=R*.92;ang=bearing;
 }else{
  rx=R*.88;ry=R*.88;ang=bearing;
 }
 return {cx:x4*1e-4,cy:y4*1e-4,rx,ry,ang};
}

// Concentric item-aligned k=40 (packing) bed mesh with exact per-item elliptical contact occlusion,
// organic baker's couche cloth pleats (for bread), and darkened wall-tuck crevice borders.
export function drawCrateBed(a,wide,bed,isBread,sp,layout){
 const w=wide*.5,A=w-.041,B=.292;
 const inset=isBread?.020:.016;
 const Ai=A-inset,Bi=B-inset;
 const [cols,rows]=layout?.grid||[3,2];
 const items=layout?.items||[];
 const n0=min(items.length,cols*rows);
 if(n0<cols*rows){
  // Fallback if layout missing
  const pts=[[-A,-B,bed],[A,-B,bed],[A,B,bed],[-A,B,bed]];
  a.face(pts,isBread?coucheCrest:strawCrest,pts.map(([u,v])=>[u/.16+3,v/.16+2]));
  return;
 }

 // Extract layer-0 footprints into [r][c] grid.
 const cells=[];
 for(let r=0;r<rows;r++){
  const rowArr=[];
  for(let c=0;c<cols;c++)rowArr.push(itemFootprint(sp,items[r*cols+c]));
  cells.push(rowArr);
 }

 // Build (rows+1) x (cols+1) cell-corner grid G[r][c] inside [-Ai, Ai] x [-Bi, Bi].
 const G=[];
 for(let r=0;r<=rows;r++){
  const grow=[];
  for(let c=0;c<=cols;c++){
   let gx,gy;
   if(c===0)gx=-Ai;
   else if(c===cols)gx=Ai;
   else{
    let s=0,cnt=0;
    for(const rr of [r-1,r]){
     if(rr>=0&&rr<rows){s+=.5*(cells[rr][c-1].cx+cells[rr][c].cx);cnt++}
    }
    gx=s/cnt;
   }
   if(r===0)gy=-Bi;
   else if(r===rows)gy=Bi;
   else{
    let s=0,cnt=0;
    for(const cc of [c-1,c]){
     if(cc>=0&&cc<cols){s+=.5*(cells[r-1][cc].cy+cells[r][cc].cy);cnt++}
    }
    gy=s/cnt;
   }
   grow.push([gx,gy]);
  }
  G.push(grow);
 }

 // Height helper for cloth ridges / gentle straw puff between items (strictly safe below item skins).
 const ridgeZ=(x,y)=>{
  if(!isBread)return bed+.0014;
  // Soft organic baker's couche fold waves between loaves (3-6 mm).
  return bed+.0046+.0018*sin(x*19.5+y*11.3)+.0011*cos(y*23.1-x*8.7);
 };
 const matC=isBread?coucheCenter:strawCenter;
 const matS=isBread?coucheSkirt:strawSkirt;
 const matO=isBread?coucheCrest:strawCrest;
 const matCrev=isBread?coucheCrevice:strawCrevice;
 const matRim=isBread?coucheHem:strawRim;

 // Emit each cell (c, r) with exact radial-elliptical UV contact occlusion centered on item (cx, cy).
 for(let r=0;r<rows;r++){
  for(let c=0;c<cols;c++){
   const f=cells[r][c];
   const q0=G[r][c],q1=G[r][c+1],q2=G[r+1][c+1],q3=G[r+1][c];
   const mid=(p,q)=>[.5*(p[0]+q[0]),.5*(p[1]+q[1])];
   const Bxy=[q0,mid(q0,q1),q1,mid(q1,q2),q2,mid(q2,q3),q3,mid(q3,q0)];
   const Buv=[[c,r],[c+.5,r],[c+1,r],[c+1,r+.5],[c+1,r+1],[c+.5,r+1],[c,r+1],[c,r+.5]];
   const Bpt=Bxy.map(([x,y])=>[x,y,ridgeZ(x,y)]);
   // Keep center strictly inside cell quad even under heavy jitter.
   const cx=max(min(q0[0],q3[0])+.008,min(max(q1[0],q2[0])-.008,f.cx));
   const cy=max(min(q0[1],q1[1])+.008,min(max(q2[1],q3[1])-.008,f.cy));
   const Cpt=[cx,cy,bed-(isBread?.0030:.0024)];
   const Cuv=[c+.5,r+.5];

   const Ipt=[],Iuv=[],Opt=[],Ouv=[];
   for(let k=0;k<8;k++){
    const dx=Bxy[k][0]-cx,dy=Bxy[k][1]-cy,distB=hypot(dx,dy)||.02;
    const ang=atan2(dy,dx),da=ang-f.ang;
    const rEll=(f.rx*f.ry)/(hypot(f.ry*cos(da),f.rx*sin(da))||1e-4);
    const tIn=min(.56,max(.16,(.78*rEll)/distB));
    const tOut=min(.84,max(tIn+.12,(1.26*rEll)/distB));
    const ix=cx+dx*tIn,iy=cy+dy*tIn;
    const ox=cx+dx*tOut,oy=cy+dy*tOut;
    Ipt.push([ix,iy,bed-(isBread?.0016:.0014)]);
    Opt.push([ox,oy,bed+(isBread?.0012:.0004)]);
    // UV pulls smoothly from (c+0.5, r+0.5) [0.15x shadow] -> 0.16 [0.22x] -> 0.56 [0.64x] -> boundary [1.0x].
    const uIn=isBread?.16:.15,uOut=isBread?.52:.56;
    Iuv.push([Cuv[0]+(Buv[k][0]-Cuv[0])*uIn,Cuv[1]+(Buv[k][1]-Cuv[1])*uIn]);
    Ouv.push([Cuv[0]+(Buv[k][0]-Cuv[0])*uOut,Cuv[1]+(Buv[k][1]-Cuv[1])*uOut]);
   }
   for(let k=0;k<8;k++){
    const n=(k+1)%8;
    a.face([Cpt,Ipt[k],Ipt[n]],matC,[Cuv,Iuv[k],Iuv[n]]);
    a.face([Ipt[k],Opt[k],Opt[n],Ipt[n]],matS,[Iuv[k],Ouv[k],Ouv[n],Iuv[n]]);
    a.face([Opt[k],Bpt[k],Bpt[n],Opt[n]],matO,[Ouv[k],Buv[k],Buv[n],Ouv[n]]);
   }
  }
 }

 // Perimeter wall-tuck crevice ring: dips into a dark crevice along all 4 crate walls,
 // then tucks gently up the inner wooden wall (organic draped cloth for bread, banked straw for produce).
 const perim=[];
 // Bottom edge (front wall, y = -Bi -> -B): c = 0..cols
 for(let c=0;c<cols;c++){
  const p=G[0][c],q=G[0][c+1];
  perim.push([p,[c,0]],[[.5*(p[0]+q[0]),.5*(p[1]+q[1])],[c+.5,0]]);
 }
 // Right edge (x = +Ai -> +A): r = 0..rows
 for(let r=0;r<rows;r++){
  const p=G[r][cols],q=G[r+1][cols];
  perim.push([p,[cols,r]],[[.5*(p[0]+q[0]),.5*(p[1]+q[1])],[cols,r+.5]]);
 }
 // Top edge (back wall, y = +Bi -> +B): c = cols..0
 for(let c=cols;c>0;c--){
  const p=G[rows][c],q=G[rows][c-1];
  perim.push([p,[c,rows]],[[.5*(p[0]+q[0]),.5*(p[1]+q[1])],[c-.5,rows]]);
 }
 // Left edge (x = -Ai -> -A): r = rows..0
 for(let r=rows;r>0;r--){
  const p=G[r][0],q=G[r-1][0];
  perim.push([p,[0,r]],[[.5*(p[0]+q[0]),.5*(p[1]+q[1])],[0,r-.5]]);
 }

 const P0=[],UV0=[],P1=[],UV1=[],P2=[],UV2=[];
 const nP=perim.length;
 for(let i=0;i<nP;i++){
  const [[x,y],[u,v]]=perim[i];
  const sx=abs(x)>=Ai-1e-4?(x>0?1:-1):0;
  const sy=abs(y)>=Bi-1e-4?(y>0?1:-1):0;
  // Inner seam matches exact cell-boundary vertex & UV (watertight).
  P0.push([x,y,ridgeZ(x,y)]);
  UV0.push([u,v]);
  // Recessed crevice valley (darkened both by face color and smooth k=40 UV shift into occlusion).
  const vx=sx?sx*(A-.007):x,vy=sy?sy*(B-.007):y;
  P1.push([vx,vy,bed-(isBread?.0045:.0032)]);
  UV1.push([u+sx*.26,v+sy*.26]);
  // Softly tucked rim hugging the inner wooden crate wall (organic cloth wave on bread!).
  const wx=sx?sx*(A-.001):x,wy=sy?sy*(B-.001):y;
  const wave=isBread?.0045*sin(x*17+y*13)+.0025*cos(x*29-y*19):.0015*sin(x*21+y*17);
  const rimH=isBread?.019+wave:.008+wave;
  P2.push([wx,wy,bed+rimH]);
  UV2.push([u+sx*.36,v+sy*.36]);
 }
 for(let i=0;i<nP;i++){
  const j=(i+1)%nP;
  // CCW outward (up/inward) winding: P0[i]->P1[i]->P1[j]->P0[j]
  a.face([P0[i],P1[i],P1[j],P0[j]],matCrev,[UV0[i],UV1[i],UV1[j],UV0[j]]);
  a.face([P1[i],P2[i],P2[j],P1[j]],matRim,[UV1[i],UV2[i],UV2[j],UV1[j]]);
 }

 // Inside bread crates, add thin dark recessed inner corner cleats along the wooden walls
 // so wooden interior depth & shadow reads immediately from the foreground.
 if(isBread){
  for(const sx of [-1,1]){
   for(const sy of [-1,1]){
    a.box(sx*(A-.010),sy*(B-.010),bed-.012,.020,.020,.068,'walnut');
   }
  }
 }
}

// Cached inverse meridian lookup table r -> s in [0.46, 1.0] for O(1) domeAt queries.
const domeLutCache=new Map();
function getDomeLut(sp){
 let lut=domeLutCache.get(sp);
 if(lut)return lut;
 const line=meridian(species[sp]);
 const N=64;
 lut=new Float64Array(N+1);
 for(let i=0;i<=N;i++){
  const targetR=i/N;
  let lo=.46,hi=1.0;
  for(let it=0;it<12;it++){
   const mid=.5*(lo+hi);
   const idx=mid*(line.n-1),i0=floor(idx),i1=min(line.n-1,i0+1),f=idx-i0;
   const rm=line.r[i0]+(line.r[i1]-line.r[i0])*f;
   if(rm>targetR)lo=mid;else hi=mid;
  }
  lut[i]=.5*(lo+hi);
 }
 domeLutCache.set(sp,lut);
 return lut;
}

// Organic continuous loaf surface evaluation in species-unit space (base at z=0, crown at z=zPeak).
function makeLoafSurface(sp,seed){
 const sort=species[sp],line=meridian(sort),lut=getDomeLut(sp);
 const [ox,oy]=sort.oval||[1,1];
 const isBatard=sp===7;
 const zPeak=line.z[line.n-1];
 const evalMeridian=(s)=>{
  const idx=max(0,min(line.n-1,s*(line.n-1)));
  const i0=floor(idx),i1=min(line.n-1,i0+1),f=idx-i0;
  return [line.r[i0]+(line.r[i1]-line.r[i0])*f,line.z[i0]+(line.z[i1]-line.z[i0])*f];
 };
 const pointAt=(s,theta)=>{
  const [r0,z0]=evalMeridian(s);
  const c=cos(theta),sn=sin(theta);
  const belly=sin(PI*min(1,max(0,s)));
  const aboveBase=min(1,max(0,(z0-.03)/.18));
  const endPinch=isBatard?1-.085*c*c*c*c*aboveBase:1;
  const asym=1+aboveBase*belly*(.022*sin(2*theta+seed*1.3)+.014*cos(3*theta-seed*2.1)+.007*sin(5*theta+s*6.4+seed*3.1));
  const rx=ox*r0*asym;
  const ry=oy*r0*endPinch*asym;
  const lift=aboveBase*aboveBase*(.018*sin(theta*2+seed*.9)+.010*cos(theta*3-seed*1.7))*(1-.55*abs(s-.72));
  return [rx*c,ry*sn,max(0,z0+lift)];
 };
 const normalAt=(s,theta)=>{
  if(s<=.002)return [0,0,-1];
  if(s>=.998)return [0,0,1];
  const ds=.005,dt=.014;
  const pS0=pointAt(max(0,s-ds),theta),pS1=pointAt(min(1,s+ds),theta);
  const pT0=pointAt(s,theta-dt),pT1=pointAt(s,theta+dt);
  const tx=pT1[0]-pT0[0],ty=pT1[1]-pT0[1],tz=pT1[2]-pT0[2];
  const sx=pS1[0]-pS0[0],sy=pS1[1]-pS0[1],sz=pS1[2]-pS0[2];
  const nx=ty*sz-tz*sy,ny=tz*sx-tx*sz,nz=tx*sy-ty*sx;
  const inv=1/(hypot(nx,ny,nz)||1);
  return [nx*inv,ny*inv,nz*inv];
 };
 const domeAt=(u,v,lift=0)=>{
  const theta=atan2(v/oy,u/ox);
  const targetR=min(.96,hypot(u/ox,v/oy));
  const f=targetR*64,i0=floor(f),i1=min(64,i0+1);
  const s=lut[i0]+(lut[i1]-lut[i0])*(f-i0);
  const p=pointAt(s,theta),n=normalAt(s,theta);
  return {p:[p[0]+n[0]*lift,p[1]+n[1]*lift,p[2]+n[2]*lift],n,s,theta};
 };
 // Distance to nearest scoring cut center line (for carving flour away from freshly torn slashes).
 const cuts=isBatard
  ?[[[-.60,-.24],[-.08,.24]],[[-.22,-.26],[.30,.24]],[[.16,-.24],[.62,.20]]]
  :(seed%2===0
    ?[[[-.60,-.05],[.60,.05]],[[-.05,-.58],[.05,.58]]]
    :[[[-.52,-.32],[.48,-.24]],[[-.48,.28],[.52,.22]],[[-.36,-.44],[-.26,.46]]]);
 const distToCut=(x,y)=>{
  let best=9;
  for(const [a,b] of cuts){
   const ax=a[0]*ox,ay=a[1]*oy,bx=b[0]*ox,by=b[1]*oy;
   const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;
   const t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/l2));
   best=min(best,hypot(x-(ax+dx*t),y-(ay+dy*t)));
  }
  return best;
 };
 return {pointAt,normalAt,domeAt,cuts,distToCut,zPeak,ox,oy,isBatard};
}

// Sculpted 3D bakery slash + curled caramelized "ear" (grigne) + torn golden-cream crumb.
function drawSlash(k,at,to,surf,p0,p1,halfW,seed){
 const {ox,oy}=surf;
 const a0=[p0[0]*ox,p0[1]*oy],a1=[p1[0]*ox,p1[1]*oy];
 const dx=a1[0]-a0[0],dy=a1[1]-a0[1],len=hypot(dx,dy)||1;
 const px=-dy/len,py=dx/len;
 // Orient the curled ear on the back/upper flank so from foreground (-Y) you look right into the
 // torn golden crumb AND see the dramatic overhanging dark toasted ear crest!
 const flip=py<0?-1:1;
 const ex=px*flip,ey=py*flip;
 const segs=6;
 const O0=[],L=[],C=[],G=[],U=[],E=[],B=[];
 for(let i=0;i<=segs;i++){
  const t=i/segs;
  const env=Math.pow(sin(PI*t),.82);
  // Subtle organic hand-cut wave & torn crumb irregularity (non-zero 0.08 tip width avoids degenerate end tris).
  const wave=.014*sin(t*11.3+seed*2.1)*env;
  const tear=1+.14*sin(t*19.7+seed*3.7)*env;
  const w=halfW*(.08+.92*env)*tear;
  const u=a0[0]+dx*t+ex*wave,v=a0[1]+dy*t+ey*wave;
  // 7 profile stations across the cut:
  // O0 (crust edge) -> L (left torn lip) -> C (torn cream crumb swell) -> G (shadow under-ear trough)
  // -> U (underside of lifted ear) -> E (curled charred ear razor crest) -> B (outer toasted ear slope)
  const earLift=.014+.078*env;
  const crumbLift=.010+.024*env;
  const pO0=surf.domeAt(u-ex*(w*1.12),v-ey*(w*1.12),.004);
  const pL =surf.domeAt(u-ex*(w*.82), v-ey*(w*.82), .010+.008*env);
  const pC =surf.domeAt(u-ex*(w*.10), v-ey*(w*.10), crumbLift+.008*sin(t*23+seed)*env);
  const pG =surf.domeAt(u+ex*(w*.58), v+ey*(w*.58), .004+.004*env);
  // Overhanging ear curls slightly back toward the slash center!
  const pU =surf.domeAt(u+ex*(w*.36), v+ey*(w*.36), earLift*.62);
  const pE =surf.domeAt(u+ex*(w*.62), v+ey*(w*.62), earLift);
  const pB =surf.domeAt(u+ex*(w*1.38),v+ey*(w*1.38),.005);

  const mk=(d,nxOff=0,nyOff=0,nzOff=0)=>{
   let nx=d.n[0]+nxOff,ny=d.n[1]+nyOff,nz=d.n[2]+nzOff;
   const inv=1/(hypot(nx,ny,nz)||1);
   return {p:at(...d.p),n:to(nx*inv,ny*inv,nz*inv)};
  };
  O0.push(mk(pO0,-ex*.25,-ey*.25,0));
  L.push(mk(pL,ex*.18,ey*.18,.2));
  C.push(mk(pC,0,0,.35));
  G.push(mk(pG,-ex*.45,-ey*.45,-.2));
  U.push(mk(pU,-ex*.65,-ey*.65,-.35));
  E.push(mk(pE,-ex*.20,-ey*.20,.55));
  B.push(mk(pB,ex*.35,ey*.35,.15));
 }
 const quad=(A,B2,i,mat)=>k.face([A[i].p,A[i+1].p,B2[i+1].p,B2[i].p],mat,[A[i].n,A[i+1].n,B2[i+1].n,B2[i].n]);
 for(let i=0;i<segs;i++){
  quad(O0,L,i,earRoast);
  quad(L,C,i,(i+seed)%3===0?crumbMid:crumbBright);
  quad(C,G,i,crumbDeep);
  quad(G,U,i,earUnder);
  quad(U,E,i,(i>=2&&i<=segs-3)?earChar:earRoast);
  quad(E,B,i,earRoast);
 }
}

// Sculpted tiny 3D fermentation blister / oven-spring crust bubble.
function drawBlister(k,at,to,surf,s,theta,rx,ry,h,pal){
 const base=surf.pointAt(s,theta),nrm=surf.normalAt(s,theta);
 // Build local tangent basis (T1, T2, N) on crust surface.
 const up=abs(nrm[2])<.9?[0,0,1]:[1,0,0];
 let t1x=up[1]*nrm[2]-up[2]*nrm[1],t1y=up[2]*nrm[0]-up[0]*nrm[2],t1z=up[0]*nrm[1]-up[1]*nrm[0];
 const inv1=1/(hypot(t1x,t1y,t1z)||1);
 t1x*=inv1;t1y*=inv1;t1z*=inv1;
 const t2x=nrm[1]*t1z-nrm[2]*t1y,t2y=nrm[2]*t1x-nrm[0]*t1z,t2z=nrm[0]*t1y-nrm[1]*t1x;
 const pt=(u,v,w)=>at(
  base[0]+t1x*u+t2x*v+nrm[0]*w,
  base[1]+t1y*u+t2y*v+nrm[1]*w,
  base[2]+t1z*u+t2z*v+nrm[2]*w
 );
 const nm=(u,v,w)=>{
  const nx=t1x*u+t2x*v+nrm[0]*w,ny=t1y*u+t2y*v+nrm[1]*w,nz=t1z*u+t2z*v+nrm[2]*w;
  const inv=1/(hypot(nx,ny,nz)||1);
  return to(nx*inv,ny*inv,nz*inv);
 };
 const sides=5;
 const baseR=[],midR=[];
 const baseN=[],midN=[];
 for(let j=0;j<sides;j++){
  const a=tau*j/sides,ca=cos(a),sa=sin(a);
  baseR.push(pt(rx*1.12*ca,ry*1.12*sa,-.002));
  baseN.push(nm(.45*ca,.45*sa,.89));
  midR.push(pt(rx*.76*ca,ry*.76*sa,h*.62));
  midN.push(nm(.58*ca,.58*sa,.81));
 }
 const apex=pt(0,0,h),apexN=nm(0,0,1);
 const P=[...baseR,...midR,apex],N=[...baseN,...midN,apexN];
 const ringI=[],capI=[];
 for(let j=0;j<sides;j++){
  const n=(j+1)%sides;
  ringI.push(j,n,sides+n,j,sides+n,sides+j);
  capI.push(sides+j,sides+n,2*sides);
 }
 emitBucket(k,P,N,ringI,blisterRing);
 emitBucket(k,P,N,capI,pal.blister);
}

// Fine 3D micro-crack along the loaf side (oven-spring stretch fissure or cooling crust crackle).
function drawSideCrack(k,at,to,surf,s0,th0,s1,th1,halfW,stretch,seed){
 const segs=3;
 const L=[],C=[],R=[];
 for(let i=0;i<=segs;i++){
  const t=i/segs,env=sin(PI*t);
  const s=s0+(s1-s0)*t+.014*sin(t*9.1+seed)*env;
  const th=th0+(th1-th0)*t+.045*cos(t*7.3-seed)*env;
  const p=surf.pointAt(s,th),n=surf.normalAt(s,th);
  // Tangent along crack direction, then perpendicular binormal on surface.
  const ds=(s1-s0)||.001,dth=(th1-th0)||.001;
  const pN=surf.pointAt(min(.98,max(.12,s+ds*.05)),th+dth*.05);
  let tx=pN[0]-p[0],ty=pN[1]-p[1],tz=pN[2]-p[2];
  const tl=hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
  let bx=n[1]*tz-n[2]*ty,by=n[2]*tx-n[0]*tz,bz=n[0]*ty-n[1]*tx;
  const bl=hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
  const w=halfW*(.18+.82*env);
  const liftOut=.0045+.0045*env,liftMid=stretch?.0095*env:.0025;
  const mk=(off,lift,nxB)=>{
   const q=[p[0]+bx*off+n[0]*lift,p[1]+by*off+n[1]*lift,p[2]+bz*off+n[2]*lift];
   let nx=n[0]+bx*nxB,ny=n[1]+by*nxB,nz=n[2]+bz*nxB;
   const inv=1/(hypot(nx,ny,nz)||1);
   return {p:at(...q),n:to(nx*inv,ny*inv,nz*inv)};
  };
  L.push(mk(-w,liftOut,-.42));
  C.push(mk(0,liftMid,stretch?0:.18));
  R.push(mk(w,liftOut,.42));
 }
 const mA=stretch?crackPale:crackDark;
 const mB=crackDark;
 for(let i=0;i<segs;i++){
  k.face([L[i].p,L[i+1].p,C[i+1].p,C[i].p],mA,[L[i].n,L[i+1].n,C[i+1].n,C[i].n]);
  k.face([C[i].p,C[i+1].p,R[i+1].p,R[i].p],mB,[C[i].n,C[i+1].n,R[i+1].n,R[i].n]);
 }
}

// Render one complete LOD2 artisan hearth loaf (batard sp=7 or country boule sp=8).
export function drawArtisanLoaf(k,sp,row,seed,bed){
 const [x4,y4,z4,sc3,b3,l3,r3,toneIdx]=row;
 const x=x4*1e-4,y=y4*1e-4,z=z4*1e-4,scale=sc3*1e-3;
 const sort=species[sp],R=sort.radius*scale;
 const M=frame(b3*1e-3,l3*1e-3,r3*1e-3);
 const at=(a,b,c)=>[x+R*(a*M[0]+b*M[3]+c*M[6]),y+R*(a*M[1]+b*M[4]+c*M[7]),z+R*(a*M[2]+b*M[5]+c*M[8])];
 const to=(a,b,c)=>[a*M[0]+b*M[3]+c*M[6],a*M[1]+b*M[4]+c*M[7],a*M[2]+b*M[5]+c*M[8]];
 const pal=crustPalettes[toneIdx%crustPalettes.length];
 const surf=makeLoafSurface(sp,seed);

 // 1. Continuous sculpted crust shell with multi-zone browning + matte flour dusting.
 const around=22;
 // Meridian sample stations from flat hearth base edge up to crown pole.
 const sVals=[.14,.26,.36,.46,.55,.64,.72,.79,.86,.92,.965];
 const inner=sVals.length;
 const P=[],N=[],localPts=[];
 for(let q=0;q<inner;q++){
  const s=sVals[q];
  for(let j=0;j<around;j++){
   const th=tau*j/around;
   const lp=surf.pointAt(s,th),ln=surf.normalAt(s,th);
   localPts.push([lp[0],lp[1],lp[2],th,s]);
   P.push(at(...lp));
   N.push(to(...ln));
  }
 }
 const botIdx=P.length;
 P.push(at(0,0,0));N.push(to(0,0,-1));
 const topIdx=P.length;
 P.push(at(...surf.pointAt(1,0)));N.push(to(0,0,1));

 // Keep the shell connected. Bake colour follows the rising crust and
 // the contact with the cloth, never the edges of individual triangles.
 const pigment=new Uint8Array(P.length*3),tris=[];
 const [hearth,belly,shoulder,roast,light,heavy]=[pal.hearth,pal.belly,pal.shoulder,pal.roast,flourLight,flourHeavy].map(paletteEntry);
 for(let i=0;i<botIdx;i++){
  const [lx,ly,lz,th,s]=localPts[i];
  const hn=lz/surf.zPeak;
  const patch=.5+.5*sin(th*2+seed*1.7)*cos(th*3-seed*.9)+.22*sin(th*5+hn*8+seed);
  const warm=hn+.105*(patch-.5)*(1-glazeEase(.7,.99,s));
  const contact=glazeEase(.02,.255,hn)*glazeEase(-.73,.07,N[i][2])*(.69+.31*glazeEase(.001,.019,P[i][2]-bed));
  let c=glazeMix(hearth,belly,contact);
  c=glazeMix(c,shoulder,contact*glazeEase(.23,.54,warm));
  c=glazeMix(c,roast,glazeEase(.54,.94,warm));
  const rub=.5+.5*sin(surf.isBatard?lx*5.4-ly*4.2+seed*1.3:hn*25+1.1*sin(th*2+seed));
  const flour=glazeEase(.19,.92,.52*patch+.48*rub)*glazeEase(.06,.25,surf.distToCut(lx,ly))
    *glazeEase(.25,.52,hn)*(1-glazeEase(.85,1.,hn));
  glazeTone(pigment,i,glazeMix(c,glazeMix(light,heavy,flour),.43*flour));
 }
 glazeTone(pigment,botIdx,hearth);
 glazeTone(pigment,topIdx,roast);
 const last=(inner-1)*around;
 for(let j=0;j<around;j++){
  const h=(j+1)%around;
  tris.push(botIdx,h,j,topIdx,last+j,last+h);
  for(let q=0;q<inner-1;q++){
   const a=q*around,b=a+around;
   tris.push(a+j,a+h,b+h,a+j,b+h,b+j);
  }
 }
 glazedMesh(k,P,['loaf',pal.shoulder[1]],N,new Uint16Array(tris),pigment);

 // 2. Sculpted 3D scoring slashes & curled caramelized ears (grigne).
 const slashW=surf.isBatard?.088:.084;
 for(let i=0;i<surf.cuts.length;i++){
  drawSlash(k,at,to,surf,surf.cuts[i][0],surf.cuts[i][1],slashW,seed+i*13);
 }

 // 3. Sculpted 3D crust blisters / oven-spring bubbles along shoulders & front flank.
 const blisterCount=surf.isBatard?10:12;
 for(let i=0;i<blisterCount;i++){
  const t=(i+.5)/blisterCount;
  // Bias blisters toward visible front/side shoulders & upper cheeks (s in 0.42..0.82).
  const th=(tau*(i*.618034+seed*.173))%tau;
  const s=.42+.38*((i*7+seed*3)%11)/11;
  const p=surf.pointAt(s,th);
  if(surf.distToCut(p[0],p[1])<.15)continue;
  const rx=.034+.022*((i*5+seed)%7)/7;
  const ry=rx*(.78+.32*((i*3+seed)%5)/5);
  const bh=.020+.015*((i*11+seed)%6)/6;
  drawBlister(k,at,to,surf,s,th,rx,ry,bh,pal);
 }

 // 4. Fine micro-cracks along the sides (oven-spring stretch fissures + cooling crust crackles).
 const crackCount=surf.isBatard?9:10;
 for(let i=0;i<crackCount;i++){
  const baseTh=tau*(i/crackCount)+.18*sin(seed*2.3+i*1.9);
  const stretch=i%2===0;
  // Oven-spring stretch cracks run horizontally/obliquely along lower-mid flank (s=0.32..0.54);
  // cooling crackles angle up onto the mid-upper shoulder (s=0.48..0.74).
  const s0=stretch?(.32+.14*((i*3+seed)%5)/5):(.46+.16*((i*5+seed)%5)/5);
  const s1=stretch?(s0+.05+.05*sin(i+seed)):(s0+.16+.06*cos(i*2+seed));
  const dTh=stretch?(.34+.18*((i*7+seed)%4)/4):(.14+.14*sin(i*3+seed));
  const th0=baseTh-dTh*.5,th1=baseTh+dTh*.5;
  const pm=surf.pointAt(.5*(s0+s1),.5*(th0+th1));
  if(surf.distToCut(pm[0],pm[1])<.14)continue;
  drawSideCrack(k,at,to,surf,s0,th0,s1,th1,stretch?.020:.014,stretch,seed+i*19);
 }
}

function smoothstep(e0,e1,x){
 const t=max(0,min(1,(x-e0)/(e1-e0)));
 return t*t*(3-2*t);
}
