// Closed-stall drapery, curtains, side-table covers & hardware (F04 local metres).
import {stock,matById} from './city-fold-kit.js';

const {sin,cos,exp,sqrt,max,min,abs,PI,hypot}=Math,TAU=2*PI;
const clamp=(v,a,b)=>max(a,min(b,v));
const sq=x=>x*x;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ROPE_XS=[-1.12,0,1.12];

export function counterCrownZ(spec,x,y){
 const seed=spec.n*1.37+.4;
 const backFall=1-smooth(-.435,-.375,y);
 const sideBevel=1-.08*smooth(1.69,1.728,abs(x));
 const frontRoll=1-.14*smooth(-1.318,-1.355,y);
 const env=backFall*sideBevel*frontRoll;

 let crown=1.355;
 if(spec.type==='fruit'){
  let bDome=0;
  for(let i=0;i<4;i++){
   const bx=(i-2)*.692,dx=(x-bx)/.42,dy=(y+.94)/.40;
   bDome=max(bDome,exp(-(dx*dx*.95+dy*dy*.85)));
  }
  const leftZone=1-smooth(.86,1.18,x);
  const bottleZone=exp(-sq((x-1.32)/.32)-sq((y+.50)/.28));
  crown=1.338+.048*leftZone+.042*bDome+.038*bottleZone;
 }else if(spec.type==='pottery'){
  let peakAdd=0;
  for(const [px,py,pz,rx,ry] of spec.peaks){
   const dx=x-px,dy=y-py,sx=max(.30,rx+.22),sy=max(.28,ry+.20);
   const g=exp(-sq(dx/sx)-sq(dy/sy)),needed=pz+.068-1.368;
   if(needed>0)peakAdd=max(peakAdd,needed*g);
  }
  crown=1.372+peakAdd+.010*sin(x*4.7+seed)*cos((y+.85)*5.1);
 }else{
  let pDome=0;
  for(let i=0;i<7;i++){
   const px=(i-3)*.49,dx=(x-px)/.32,dy=(y+.85)/.38;
   pDome=max(pDome,exp(-(dx*dx+dy*dy)));
  }
  crown=1.374+.044*pDome+.007*sin(x*3.3+seed);
 }

 let cinch=0;
 for(const rx of ROPE_XS){const d=(x-rx)/.055;cinch+=.012*exp(-d*d)}
 const fold=.006*sin(x*8.5+y*4.2+seed)+.0035*cos(x*14.1-y*6.3+seed*2);
 return 1.032+(crown-1.032+fold-cinch*smooth(.2,.8,env))*env;
}

function ropeGroove(x){
 let w=0;
 for(const rx of ROPE_XS){const d=(x-rx)/.048;w=max(w,exp(-d*d))}
 return w;
}

function counterCoverPoint(spec,u,v){
 const seed=spec.n*1.37+.4,x=-1.728+3.456*u,gRope=ropeGroove(x);
 const sideEdge=1-smooth(.02,.08,min(u,1-u));
 let y,z,sky;
 if(v<=.62){
  const t=v/.62;y=-.375-t*.975;z=counterCrownZ(spec,x,y);
  sky=.68+.24*clamp((z-1.03)/.38,0,1)-.15*gRope-.10*(1-smooth(0,.16,t))-.08*sideEdge;
 }else if(v<=.72){
  const t=(v-.62)/.10,ang=t*PI*.5,edgeZ=max(1.028,counterCrownZ(spec,x,-1.35));
  y=-1.35-.132*sin(ang)-.004*sin(u*PI*11+seed)*sin(ang);
  z=1.018+(edgeZ-1.018)*cos(ang);
  sky=.82-.10*t-.14*gRope-.06*sideEdge;
 }else if(v<=.96){
  const t=(v-.72)/.24,zBottom=.752+.007*cos(u*PI*6+seed)-.005*sin(u*PI*14);
  z=v<=.86?1.018-(v-.72)*(.158/.14):.86-(v-.86)*10*(.86-zBottom);
  const waist=exp(-sq((z-.86)/.034));
  const pleat=.0095*sin(u*PI*12+seed)+.0058*cos(u*PI*22-t*1.8);
  y=-1.482-.014*t-pleat*(.48+.52*t)+.007*waist+.008*gRope-.006*sideEdge*t;
  sky=.72-.16*t-.12*waist-.10*gRope*(1-.4*t)+.06*sin(u*PI*12+seed);
 }else{
  const t=(v-.96)/.04,zBottom=.752+.007*cos(u*PI*6+seed)-.005*sin(u*PI*14);
  const pleat=.0095*sin(u*PI*12+seed)+.0058*cos(u*PI*22-1.8)-.008*gRope+.006*sideEdge;
  z=zBottom+.018*t;y=-1.496-pleat+.016*t;sky=.48;
 }
 return {p:[x,y,z],sky:clamp(sky,.38,.96)};
}

// Build the counter dust-sheet + closed side end-tucks + 3 vertical & 1 horizontal cinch ropes (Tier 0).
function buildCounterCover(k,spec){
 const coarse=stock.coarse,band=matById.get(spec.band)||stock.madder;
 // Force each cord and its bedding into the cloth grid, including
 // intermediate samples around the rounded counter lip.
 const xx=[-1.728];
 for(const a of ROPE_XS){
  for(const d of [-.56,-.45,-.34,-.23,-.14,-.072,-.034,0,.034,.072,.14,.23,.34,.45])xx.push(a+d);
 }
 xx.push(1.68,1.728);
 const vv=[0,.026,.06,.11,.17,.24,.31,.38,.45,.52,.57,.597,.608,.62,
  .64,.66,.68,.695,.71,.72,.758,.802,.837,.86,.882,.91,.928,.943,.96,1];
 const uAt=i=>(xx[i]+1.728)/3.456,at=(i,j)=>counterCoverPoint(spec,uAt(i),vv[j]);
 const top=vv.indexOf(.72),end=vv.indexOf(.96),waist=vv.indexOf(.86);
 const stripe=j=>vv[j]>=.86&&vv[j]<.91||vv[j]===.928?band:coarse;
 k.grid(xx.length-1,vv.length-1,at,(i,j)=>stripe(j),{uvOffset:[spec.n*.31,0]});

 // Close both left & right side ends of the counter cover (x = +-1.728) cleanly down to the counter slab (z = 1.032)
 // so side views see a solid mitered cloth fold tucked right against the dark-oak front posts (|x|=1.735).
 for(const side of [-1,1]){
  const x=side*1.728;
  const uEdge=side<0?0:1;
  k.grid(top,3,(i,j,u,v)=>{
   const vt=vv[i];
   const top=counterCoverPoint(spec,uEdge,vt);
   const y=top.p[1];
   const z=top.p[2]*(1-v)+1.032*v;
   const inset=side*(.004*sin(v*PI));
   return {p:[x-inset,y,z],sky:clamp(top.sky*(.86-.14*v),.45,.88)};
  },()=>coarse,{flip:side<0,uvOffset:[.2,spec.n*.17]});

  // Short mitered side return of the front skirt (wrapping back from y = -1.49 to y = -1.36 below counter lip).
  k.grid(4,end-top,(i,j,u,v)=>{
   const vf=vv[top+j];
   const front=counterCoverPoint(spec,uEdge,vf);
   const y=front.p[1]*(1-u)+(-1.358)*u;
   return {p:[x-side*.003*u,y,front.p[2]],sky:clamp(front.sky*(.85-.15*u),.42,.82)};
  },(i,j)=>stripe(top+j),{flip:side>0});
 }

 // Offset the two incident segments and intersect them. The rope now
 // beds against the triangulated fabric even where the slope turns.
 for(const rx of ROPE_XS){
  const i=xx.indexOf(rx),pts=[];
  const arc=vv.slice(0,waist+1).map((_,j)=>at(i,j).p);
  const normal=(a,b)=>{
   const y=b[2]-a[2],z=a[1]-b[1],r=hypot(y,z);
   return [y/r,z/r];
  };
  arc.forEach(([x,y,z],j)=>{
   const a=normal(arc[max(j,1)-1],arc[max(j,1)]);
   const b=normal(arc[min(j,waist-1)],arc[min(j,waist-1)+1]);
   const h=.0072/(1+a[0]*b[0]+a[1]*b[1]);
   pts.push([x,y+h*(a[0]+b[0]),z+h*(a[1]+b[1])]);
  });
  k.tube(pts,.0075,5,stock.twine,.69);
 }
 k.tube(xx.map((x,i)=>[x,at(i,waist).p[1]-.0069,.86]),.0072,5,stock.twine,.66);
}

function buildFrontCurtain(k,spec){
 const flax=stock.flax,dye=matById.get(spec.dye)||stock.crimson,band=matById.get(spec.band)||stock.madder;
 const seed=spec.n*1.93+.7;
 // Upper oiled-oak curtain rod & weighted lower hem-bar resting cleanly on counter top (z = 1.027).
 k.tube([[-1.765,-.352,2.665],[1.765,-.352,2.665]],.020,7,stock.oak,.72);
 k.tube([[-1.710,-.356,1.048],[1.710,-.356,1.048]],.019,7,stock.oak,.70);

 // Two overlapping leaves (left leaf slightly behind right leaf by 1.6 cm at center overlap).
 const leaves=[
  {x0:-1.705,x1:.055,yBase:-.348,phase:seed,pleats:7},
  {x0:-.035,x1:1.705,yBase:-.364,phase:seed+1.6,pleats:7}
 ];
 for(const leaf of leaves){
  const span=leaf.x1-leaf.x0;
  k.grid(42,12,(i,j,u,v)=>{
   const x=leaf.x0+span*u;
   const z=2.638-v*(2.638-1.064);
   // Pleat depth grows gently from tight gathers under the brass rings, peaks at mid-height,
   // and settles smoothly into the weighted oak hem-bar.
   const swell=sin(v*PI);
   const gather=smooth(.04,.18,abs(x));
   const amp=(.005+.024*swell)*gather;
   const ang=u*leaf.pleats*TAU+leaf.phase*.25+.18*sin(v*PI*1.3+leaf.phase);
   const p1=sin(ang),p2=.28*sin(2*ang+.7);
   // Subtle natural sag/belly forward at mid-height + gentle inward gather near overlap seam.
   const belly=-.017*swell-.007*(1.-gather)+.005*swell*sin(u*9.+seed);
   const y=leaf.yBase+belly+amp*(p1+p2);
   // Deep realistic AO inside pleat valleys (p1 > 0 recedes into stall) and under eave shadow (v < 0.25).
   const eaveShade=.72+.28*smooth(0,.28,v);
   const foldShade=.779-.199*p1*gather-.068*p2-.18*(1-gather);
   const hemShade=.84+.16*(1-smooth(.82,1,v));
   const sky=clamp(eaveShade*foldShade*hemShade,.44,.94);
   return {p:[x,y,z],sky};
  },(i,j,um,vm)=>{
   // Top tab header band in stall's awning dye, flax body, thin accent stripe, broad dyed hem border.
   if(vm<.08)return dye;
   if(i===0||i===41||vm>.917)return dye;
   if(vm>.73&&vm<.79)return band;
   return flax;
  },{flip:true,uvOffset:[leaf.x0+2,seed*.1]});
 }
}

// Build left & right side-return curtains closing the gap between front curtain (y=-0.35) and back shelves (y=+0.55) (Tier 0).
function buildSideCurtains(k,spec){
 const flax=stock.flax,dye=matById.get(spec.dye)||stock.crimson;
 const seed=spec.n*2.17;
 for(const side of [-1,1]){
  const xBase=side*1.708;
  // Side chestnut rod tucked under the F04 side rafters.
  k.tube([[xBase,-.355,2.502],[xBase,.542,2.502]],.014,6,stock.chestnut,.68);
  // Pleated side cloth resting right on the top of the F04 side waist wall (z = 0.765).
  k.grid(7,6,(i,j,u,v)=>{
   const y=-.345+u*.882;
   const z=2.488-v*(2.488-.768);
   const swell=sin(v*PI);
   const ang=u*3.5*TAU+seed+side*.9;
   const pleat=(.007+.006*swell)*sin(ang);
   const x=xBase+side*pleat;
   const sky=clamp((.66+.22*smooth(0,.3,v))*(.82+.14*sin(ang)),.44,.88);
   return {p:[x,y,z],sky};
  },(i,j,um,vm)=>vm>.86||vm<.08?dye:flax,{flip:side>0,uvOffset:[side+2,0]});
 }
}

// Side-table flax cover (stalls 0,1,2,3,8,9,10,11): exact S09#265 / runner / F04 clearance.
const ST_XL=-2.842,ST_XR=-1.858,ST_YB=-.522,ST_YF=-1.404,ST_YFL=-1.300,ST_RC=.018;
const ST_CX=-2.30,ST_CY=-.86,ST_WV=.69,ST_WZ=.695;
const ST_VV=[0,.024,.056,.09,.122,.154,.182,.21,.235,.26,.284,.306,.321,.332,.342,.352,.363,.376,.39,.407,.421,.432,.44,.48,.502,.54,.60,.65,ST_WV,.735,.80,.85,.885,.915,.948,.964,1];
const sMax=(a,b,k=.048)=>.5*(a+b+sqrt((a-b)*(a-b)+k*k));

// Corner-locked perimeter sample table (60 cols: exact vertices at all 4 corner arcs prevent chord slicing).
const ST_PERIM=(()=>{
 const r=ST_RC,x0=ST_XL+r,x1=ST_XR-r,yB=ST_YB-r,yF=ST_YF+r,yFL=ST_YFL+r;
 const lR=yB-yF,lB=x1-x0,lL=yB-yFL,lF=hypot(x1-x0,yF-yFL),lA=PI*.5*r;
 const tot=lR+lB+lL+lF+4*lA,cD=d=>exp(-sq(d/.11)),pts=[];
 const push=(s,x,y,nx,ny,corner)=>pts.push({u:s/tot,x,y,nx,ny,corner});
 let o=0;
 for(let i=0;i<11;i++){const d=lR*i/11;push(o+d,ST_XR,yF+d,1,0,max(cD(d),cD(lR-d)))}o+=lR;
 for(let i=0;i<2;i++){const a=PI*.5*i/2;push(o+lA*i/2,x1+r*cos(a),yB+r*sin(a),cos(a),sin(a),1)}o+=lA;
 for(let i=0;i<14;i++){const d=lB*i/14;push(o+d,x1-d,ST_YB,0,1,max(cD(d),cD(lB-d)))}o+=lB;
 for(let i=0;i<2;i++){const a=PI*(.5+.5*i/2);push(o+lA*i/2,x0+r*cos(a),yB+r*sin(a),cos(a),sin(a),1)}o+=lA;
 for(let i=0;i<11;i++){const d=lL*i/11;push(o+d,ST_XL,yB-d,-1,0,max(cD(d),cD(lL-d)))}o+=lL;
 for(let i=0;i<2;i++){const a=PI*(1+.5*i/2);push(o+lA*i/2,x0+r*cos(a),yFL+r*sin(a),cos(a),sin(a),1)}o+=lA;
 for(let i=0;i<16;i++){
  const f=i/16,px=x0+(x1-x0)*f,d=lF*f;
  const t=clamp((px+2.64)/(x0+2.64),0,1),q=t*t*(3-2*t),dq=6*t*(1-t)/(x0+2.64);
  const dy=(ST_YFL-ST_YF)*2*q*dq,il=1/hypot(1,dy);
  push(o+d,px,ST_YF+(ST_YFL-ST_YF)*q*q,dy*il,-il,max(cD(d),cD(lF-d)));
 }o+=lF;
 for(let i=0;i<2;i++){const a=PI*(1.5+.5*i/2);push(o+lA*i/2,x1+r*cos(a),yF+r*sin(a),cos(a),sin(a),1)}
 return pts;
})();
const ST_COLS=ST_PERIM.length;

function sideTableTopZ(spec,x,y,r){
 // Tension spreads the load from the rims to the tucked edge. Surveyed
 // contact patches are in stall coordinates. A broad crock leaves a
 // convex shoulder in the flax; the rectangular tray supports a flat.
 const flower=spec.type==='flower',seed=spec.n*1.71+.3;
 const dx=x+(flower?2.202:2.112),dy=y+(flower?.887:.735);
 const radial=hypot(dx,dy),angle=Math.atan2(dy,dx);
 const edge=min(-1.861-x,x+2.837,-.527-y,y+1.399);
 const soft=(v,r)=>hypot(v,r)-r;
 const shoulder=(h,r,g)=>h-g*soft(max(0,radial-r),.056);
 let tall,low;
 if(flower){
  tall=shoulder(1.294,.089,.982);
  const dist=hypot(max(0,abs(x+2.58)-.138),max(0,abs(y+.736)-.078));
  low=1.115-1.12*soft(dist,.04);
 }else{
  tall=shoulder(1.318,.034,.916);
  const pot=1.129-.90*soft(max(0,hypot(x+2.083,y+1.021)-.069),.047);
  const tray=1.032-.882*soft(hypot(max(0,abs(x+2.505)-.204),max(0,abs(y+.882)-.152)),.05);
  low=sMax(pot,tray,.048);
 }
 const tent=sMax(tall,low,.061);
 const rim=(1-smooth(-1.989,-1.953,x))*smooth(0,.092,edge)*(1-smooth(.853,1,r));
 const strain=smooth(.047,.228,radial);
 const crease=sin(8*angle+.29*sin(10*radial+seed))+.77*sin(13*angle+seed+3.7*radial);
 const hem=.009*sin(17*x+4*y+seed)+.005*sin(45*x-2.7*y);
 const tuck=strain*(.011*crease+.005*sin(23*angle+seed*.48))+.002*sin(19*y+x*8);
 return .840+max(.001,tent-.84+tuck+hem*smooth(.58,.84,r))*rim;
}

function sideTablePoint(spec,i,v){
 const seed=spec.n*1.71+.3,pm=ST_PERIM[i%ST_COLS],{u,x:px,y:py,nx,ny,corner}=pm,ang=u*TAU;
 if(v<=.44){
  const r=.04+.96*(v/.44),rx=px-.005*nx,ry=py-.005*ny;
  const x=ST_CX+(rx-ST_CX)*r,y=ST_CY+(ry-ST_CY)*r,z=sideTableTopZ(spec,x,y,r);
  const foldAO=.061*sin(8*Math.atan2(y+(spec.type==='flower'?.887:.735),x+(spec.type==='flower'?2.202:2.112))+seed*.15)*smooth(.20,.70,r)*(1-smooth(.8,1,r));
  return {p:[x,y,z],sky:clamp(.723+.195*clamp((z-.84)/.45,0,1)-.19*sin(PI*r)*r+foldAO,.56,.95)};
 }
 if(v<=.54){
  const t=(v-.44)/.10,a=t*PI*.5,off=-.005*(1-sin(a)),z=.814+.026*cos(a);
  return {p:[min(-1.857,px+off*nx),py+off*ny,z],sky:clamp(.80-.07*t,.66,.86)};
 }
 const pWave=sin(ang*10+seed)+.42*sin(ang*18-seed*1.3);
 const zHem=.588+.0048*sin(ang*10+seed)-.0022*cos(ang*18-seed*1.3);
 const cinchDepth=.0115*(1-.50*smooth(-.25,-.75,ny));
 const flareScale=1-.40*smooth(-.2,-.7,nx)*smooth(-.2,-.7,ny);
 const skirtPos=vv=>{
  const t=clamp((vv-.54)/(.964-.54),0,1);
  let z;
  if(vv<=.65)z=.814-(vv-.54)/(.65-.54)*(.814-.734);
  else if(vv<=ST_WV)z=.734-(vv-.65)/(ST_WV-.65)*(.734-ST_WZ);
  else z=ST_WZ-(vv-ST_WV)/(.964-ST_WV)*(ST_WZ-zHem);
  const belowSlab=smooth(.740,.712,z),waist=exp(-sq((z-ST_WZ)/.022))*belowSlab;
  const belowW=smooth(.698,.642,z),grow=smooth(ST_WZ,.588,z);
  const flare=(.011+.008*corner)*flareScale*belowW*(.35+.65*grow);
  const pleat=(.0008+.0088*belowW*(.45+.55*grow))*(1+.30*corner)*flareScale*pWave;
  const off=-cinchDepth*waist+flare+pleat;
  const pleatAO=.078*(pWave/1.42)*(.20+.80*belowW);
  return {p:[min(-1.857,px+off*nx),py+off*ny,z],sky:clamp(.76-.15*t-.17*waist+pleatAO-.04*corner*belowW,.40,.92)};
 };
 if(v<=.964)return skirtPos(v);
 const ht=(v-.964)/.036,b=skirtPos(.964);
 return {p:[min(-1.857,b.p[0]-.014*ht*nx),b.p[1]-.014*ht*ny,b.p[2]+.014*ht],sky:.46};
}

function buildSideTableCover(k,spec){
 if(!spec.sideTable)return;
 const coarse=stock.coarse,band=matById.get(spec.band)||stock.madder;
 k.grid(ST_COLS,ST_VV.length-1,(i,j)=>sideTablePoint(spec,i,ST_VV[j]),(i,j)=>{
  const v0=ST_VV[j];return v0===.85||v0===.915||v0===.48?band:coarse;
 },{flip:true,wrapU:true,uvOffset:[spec.n*.43,.5]});

 // G1-exact apex cap matching grid ring-0 central-difference normals (0 deg seam jump).
 const r0=[],r1=[],rSky=[];
 for(let i=0;i<ST_COLS;i++){
  const a=sideTablePoint(spec,i,0);r0.push(a.p);rSky.push(a.sky);
  r1.push(sideTablePoint(spec,i,ST_VV[1]).p);
 }
 const rNrm=r0.map((p,i)=>{
  const pl=r0[(i+ST_COLS-1)%ST_COLS],pr=r0[(i+1)%ST_COLS],pu=r1[i];
  const tx=pr[0]-pl[0],ty=pr[1]-pl[1],tz=pr[2]-pl[2],bx=pu[0]-p[0],by=pu[1]-p[1],bz=pu[2]-p[2];
  const nx=-(ty*bz-tz*by),ny=-(tz*bx-tx*bz),nz=-(tx*by-ty*bx),l=hypot(nx,ny,nz)||1;
  return [nx/l,ny/l,nz/l];
 });
 const zA=sideTableTopZ(spec,ST_CX,ST_CY,0);
 const e=.004,dzx=(sideTableTopZ(spec,ST_CX+e,ST_CY,0)-sideTableTopZ(spec,ST_CX-e,ST_CY,0))/(2*e);
 const dzy=(sideTableTopZ(spec,ST_CX,ST_CY+e,0)-sideTableTopZ(spec,ST_CX,ST_CY-e,0))/(2*e),al=hypot(dzx,dzy,1)||1;
 k.cap([ST_CX,ST_CY,zA],[-dzx/al,-dzy/al,1/al],clamp(.74+.20*clamp((zA-.84)/.45,0,1),.60,.95),r0,rNrm,rSky,coarse);

 // Taut hemp twine waist rope locked to the perimeter vertices at z = 0.695.
 const loop=[];
 for(let s=0;s<=ST_COLS;s++){
  const pm=ST_PERIM[s%ST_COLS],pt=sideTablePoint(spec,s,ST_WV).p;
  loop.push([min(-1.857,pt[0]+pm.nx*.0046),pt[1]+pm.ny*.0046,ST_WZ]);
 }
 k.tube(loop,.0058,4,stock.twine,.66,{capStart:false,capEnd:false,closed:true});
}

// ---- TIER 0 (cloth): full sculpted cloth silhouette + main rods & cinch ropes (0..175m) ----
export function buildCloth(k,spec){
 buildFrontCurtain(k,spec);
 buildCounterCover(k,spec);
 buildSideCurtains(k,spec);
 buildSideTableCover(k,spec);
}

// ---- TIER 1 (trimmings): close-up brass rings, iron hangers, knots, eyelets, post lashings (0..62m) ----
export function buildTrimmings(k,spec){
 // 1. Forged bronze suspension straps anchoring the oak curtain rod (y=-0.352, z=2.665)
 //    up to the existing S09 chestnut hanging rail (y=-0.394, z=2.796).
 for(const x of [-1.56,1.56]){
  k.box(x-.014,x+.014,-.434,-.344,2.642,2.830,stock.iron,{open:'y0y1',sky:.70});
  k.box(x-.014,x+.014,-.434,-.422,2.752,2.830,stock.iron,{sky:.74});
  k.box(x-.014,x+.014,-.356,-.344,2.642,2.830,stock.iron,{sky:.72});
  k.box(x-.015,x+.015,-.434,-.344,2.818,2.832,stock.iron,{sky:.76});
  k.box(x-.015,x+.015,-.382,-.324,2.636,2.650,stock.iron,{sky:.68});
 }

 // 2. Turned chestnut rod finials & brass hem-bar end ferrules.
 for(const side of [-1,1]){
  k.knot([side*1.772,-.352,2.665],.018,.027,.027,stock.chestnut,.76);
  k.tube([[side*1.685,-.356,1.048],[side*1.716,-.356,1.048]],.0215,8,stock.brass,.84);
 }

 // 3. 14 Brass grommet rings along the oak curtain rod.
 for(let i=0;i<14;i++){
  const x=-1.64+i*(3.28/13);
  k.ring([x,-.352,2.665],[0,1,0],[0,0,1],.028,.0045,7,4,stock.brass,.86);
 }

 // 4. 3 Center curtain lace-ties (brass eyelets + cross-cord + knot + two dangling cord tails).
 for(let idx=0;idx<3;idx++){
  const z=1.44+idx*.43;
  const y=-.364-.007-.017*sin(PI*(2.638-z)/1.574)-.005;
  // Two brass eyelets flanking the center overlap seam
  k.ring([-.028,y+.006,z],[1,0,0],[0,0,1],.011,.0032,6,3,stock.brass,.84);
  k.ring([.044,y+.002,z],[1,0,0],[0,0,1],.011,.0032,6,3,stock.brass,.84);
  // Horizontal lace cord + central knot
  k.tube([[-.028,y,z],[.008,y-.008,z],[.044,y-.002,z]],.0042,4,stock.twine,.74);
  k.knot([.008,y-.010,z],.011,.009,.009,stock.twine,.70);
  // Two gently curved dangling cord tails
  const s1=idx%2?1:-1;
  k.tube([[.008,y-.010,z],[-.014,y-.015,z-.032],[-.026-.008*s1,y-.012,z-.078]],.0034,4,stock.twine,.70);
  k.tube([[.008,y-.010,z],[.028,y-.014,z-.035],[.036+.007*s1,y-.010,z-.084]],.0034,4,stock.twine,.70);
 }

 // 5. Front-post lashing coils & knots (wrapping around F04 front posts x=+-1.795, y=-1.14
 //    below the moulded brackets; the horizontal cinch-rope descends to the knot, plus diagonal anchor cords from hem-bar).
 for(const side of [-1,1]){
  const px=side*1.795,py=-1.14,tie=.817;
  // Return cord from the front skirt drops to the inner edge of the post.
  const cornerPt=counterCoverPoint(spec,side<0?0:1,.86).p;
  k.tube([
   [cornerPt[0],cornerPt[1]-.006,.86],
   [side*1.730,-1.36,.839],
   [px-side*.072,py-.072,tie]
  ],.0068,5,stock.twine,.68);
  // Two wrapped rope turns around the dark-oak front post (post box is +-0.060 -> coil at +-0.070)
  for(const dz of [-.008,.008]){
   const z=tie+dz,rX=.071,rY=.071;
   k.tube([
    [px-rX,py-rY,z],[px+rX,py-rY,z],[px+rX,py+rY,z],[px-rX,py+rY,z],[px-rX,py-rY,z]
   ],.0062,4,stock.twine,.64,{capStart:false,capEnd:false,closed:true});
  }
  // Sculpted knot & dangling tails on the inner-front face of each post
  const kx=px-side*.072,ky=py-.072;
  k.knot([kx,ky,tie],.014,.014,.012,stock.twine,.68);
  k.tube([[kx,ky,tie],[kx-side*.010,ky-.010,.772],[kx-side*.004,ky-.006,.712]],.0048,4,stock.twine,.66);
  k.tube([[kx,ky,tie],[kx+side*.008,ky-.012,.769],[kx+side*.014,ky-.008,.719]],.0048,4,stock.twine,.66);

  // Brass cleat + diagonal anchor cord from weighted hem-bar (y=-0.36, z=1.055) to post inner face (y=-1.07, z=1.085)
  k.box(px-side*.066,px-side*.058,py+.055,py+.082,1.062,1.115,stock.brass,{sky:.84});
  k.tube([
   [side*1.695,-.375,1.055],
   [side*1.715,-.72,1.070],
   [px-side*.064,py+.068,1.088]
  ],.0052,4,stock.twine,.72);

  // Side-curtain rear tie-back loops to rear shelf stile (y = 0.54)
  for(const z of [1.34,1.98]){
   k.tube([[side*1.708,.50,z],[side*1.735,.55,z],[side*1.708,.56,z-.018]],.0046,4,stock.twine,.66);
  }
 }

 // 6. 3 Front-skirt rope-junction knots where the 3 vertical cinch-ropes meet the horizontal waist rope.
 for(const rx of ROPE_XS){
  const u=(rx+1.728)/3.456;
  const pt=counterCoverPoint(spec,u,.86).p;
  k.knot([pt[0],pt[1]-.011,.86],.013,.010,.012,stock.twine,.68);
 }

 // 7. Side-table front-center waist knot & dangling tails (index 33 = front-center, z = 0.695).
 if(spec.sideTable){
  const pt=sideTablePoint(spec,33,ST_WV).p;
  const kx=pt[0],ky=pt[1]-.009,kz=ST_WZ;
  k.knot([kx,ky,kz],.014,.011,.012,stock.twine,.70);
  k.tube([[kx,ky,kz],[kx-.018,ky-.011,kz-.046],[kx-.025,ky-.008,kz-.108]],.0045,4,stock.twine,.68);
  k.tube([[kx,ky,kz],[kx+.018,ky-.011,kz-.050],[kx+.024,ky-.008,kz-.098]],.0045,4,stock.twine,.68);
 }
}
