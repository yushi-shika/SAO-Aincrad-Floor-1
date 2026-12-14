// Grounded dairy textiles and cheesemonger's beech board.
// Keeps exact stock footprints while eliminating the floating mat skirt,
// stretched selvage smudge, and board corner z-fighting.
const {max,min,abs,hypot,sqrt,sin,cos,exp,round,PI}=Math;

function clampByte(v){return max(0,min(255,round(v)))}
function smoothstep(a,b,x){
 const t=max(0,min(1,(x-a)/max(1e-6,b-a)));
 return t*t*(3-2*t);
}

// Build a subdivided surface on arbitrary sorted grid axes (xs, ys) with
// custom vertex position, RGB tone, and 2D UV chart (or packed normal).
function gridSurface(f,xs,ys,sample,texture){
 const nx=xs.length-1,ny=ys.length-1,cols=nx+1;
 const pts=[],idx=[],uv=[],colors=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=xs[i],y=ys[j],n=pts.length;
  const [z,rgb,chart]=sample(x,y,i,j);
  pts.push([x,y,z]);
  uv.push(chart||[x,y]);
  colors.push(clampByte(rgb[0]),clampByte(rgb[1]),clampByte(rgb[2]));
  if(i&&j)idx.push(n-cols-1,n-cols,n,n-cols-1,n,n-1);
 }
 f.indexed(pts,texture,uv,idx,colors);
}

// Pack a metric cloth chart (cx, cy in metres) and a world-space unit normal
// into the equal-area disk encoding expected by craft-material.js for homespun (k=61).
function packHomespun(cx,cy,wx,wy,wz){
 const len=hypot(wx,wy,wz)||1;
 const nx=wx/len,ny=wy/len,nz=max(-.999,wz/len);
 const scale=sqrt(max(1e-6,2*(1+nz)));
 const dx=max(-.999,min(.999,nx/scale));
 const dy=max(-.999,min(.999,ny/scale));
 const px=max(0,min(1023,round(511.5*(1+dx))));
 const py=max(0,min(1023,round(511.5*(1+dy))));
 return [round(8192+1024*cx)*1024+px,round(8192+1024*cy)*1024+py];
}

// Grounded heavy-linen runner under the milk churns.
// Perimeter hems roll down to z=0.000m on the limestone slab (zero hover gap);
// cloth.x uses true ~1:1 metric scale with symmetric turnarounds so selvage
// stitching and woven diamond borders never stretch or smear.
export function churnMat(k,pots,extras=[]){
 const fine=k.detail===2;
 const cx0=-1.489,w=1.374,h=.83,hw=w*.5,hh=h*.5;
 const f=k.frame(cx0,0,0);
 const [ox,oy]=f.point(0,0,0),[xx,xy]=f.point(1,0,0);
 const rotC=xx-ox,rotS=oy-xy;

 // Build X axis with dense hem samples and exact vertices at cloth.x turnarounds.
 const border=.027,legs=5,legW=(w-2*border)/legs;
 const xs=[];
 if(fine){
  const addSpan=(a,b,steps)=>{
   for(let i=0;i<steps;i++)xs.push(a+(b-a)*i/steps);
  };
  xs.push(-hw,-hw+.004,-hw+.011,-hw+.019);
  for(let l=0;l<legs;l++)addSpan(-hw+border+l*legW,-hw+border+(l+1)*legW,8);
  xs.push(hw-border,hw-.019,hw-.011,hw-.004,hw);
 }else{
  xs.push(-hw,-hw+.012);
  for(let l=0;l<=legs;l++)xs.push(-hw+border+l*legW);
  xs.push(hw-.012,hw);
 }
 // Build Y axis with dense hem samples and an exact vertex at y=0 midline.
 const ys=[];
 if(fine){
  const addSpan=(a,b,steps)=>{for(let i=0;i<steps;i++)ys.push(a+(b-a)*i/steps)};
  ys.push(-hh,-hh+.004,-hh+.011,-hh+.020);
  addSpan(-hh+.032,0,12);
  addSpan(0,hh-.032,12);
  ys.push(hh-.032,hh-.020,hh-.011,hh-.004,hh);
 }else{
  ys.push(-hh,-hh+.012,-hh+.16,0,hh-.16,hh-.012,hh);
 }

 // Signed distance from nearest churn or dipper foot (in f-local coords).
 const distFoot=(x,y)=>{
  let d=1;
  for(const [a,b,s] of pots)d=min(d,hypot(x+cx0-a,y-b)-s*.162);
  for(const [a,b,r] of extras)d=min(d,hypot(x+cx0-a,y-b)-r);
  return d;
 };

 // Continuous cloth height profile: z=0 at outer hem edge, rolled double-hem
 // ridge at 11mm, pressed flat to 1.5mm under heavy vessels, soft organic
 // linen ripples between vessels.
 const heightAt=(x,y)=>{
  const dx=hw-abs(x),dy=hh-abs(y),edge=min(dx,dy);
  if(edge<=1e-6)return 0;
  // Soft rounded hem rising cleanly from z=0 on the stone slab.
  const hemRise=edge<.011?sin((edge/.011)*PI*.5):1;
  const hemRidge=.0011*exp(-(((edge-.0105)/.0055)**2));
  const stitchDip=-.00035*exp(-(((edge-.019)/.0045)**2));
  const d=distFoot(x,y);
  const free=smoothstep(0,.055,d)*smoothstep(.016,.065,edge);
  const ripple=.00125*free*(.58*sin(27*x+5.2*y+.4)+.42*cos(13.5*x-9.1*y-.3));
  const baseThick=.00155+.00055*smoothstep(0,.045,d);
  return max(0,hemRise*(baseThick+hemRidge+stitchDip+ripple));
 };

 // Symmetric 1:1 metric cloth.x mapping matching west-rest-light.js selvage (0.324m span).
 const clothX=x=>{
  const s=x+hw;
  if(s<=border)return s;
  if(s>=w-border)return .324-(w-s);
  const t=(s-border)/legW;
  const leg=min(legs-1,Math.floor(t));
  const frac=t-leg;
  const u=leg%2===0?frac:1-frac;
  return .027+u*.270;
 };

 const eps=.0035;
 gridSurface(f,xs,ys,(x,y)=>{
  const z=heightAt(x,y);
  // Central-difference analytical normal so sunlight rakes across hem & ripples.
  const x0=max(-hw,x-eps),x1=min(hw,x+eps);
  const y0=max(-hh,y-eps),y1=min(hh,y+eps);
  const dzdx=(heightAt(x1,y)-heightAt(x0,y))/max(1e-5,x1-x0);
  const dzdy=(heightAt(x,y1)-heightAt(x,y0))/max(1e-5,y1-y0);
  const nx0=-dzdx,ny0=-dzdy,nz0=1;
  // Transform local normal into world orientation for homespun equal-area disk.
  const wx=rotC*nx0+rotS*ny0,wy=-rotS*nx0+rotC*ny0,wz=nz0;
  const cx=clothX(x);
  const cy=min(hh+y,hh-y);
  const d=distFoot(x,y);
  const edge=min(hw-abs(x),hh-abs(y));
  // Natural unbleached flax linen with soft damp ring & vessel contact AO,
  // plus subtle darkening right where the hem tucks onto the limestone slab.
  const vesselAO=1-.26*exp(-36*max(0,d))-.06*exp(-11*max(0,d));
  const hemShade=.88+.12*smoothstep(0,.008,edge)-.045*exp(-(((edge-.019)/.0045)**2));
  const weaveTone=.98+.02*sin(9*x-6*y);
  const c=vesselAO*hemShade*weaveTone;
  return [z,[208*c,191*c,156*c],packHomespun(cx,cy,wx,wy,wz)];
 },'homespun');
}

function radial(x,y,turn,slice){
 const a=x*cos(turn)-y*sin(turn),b=x*sin(turn)+y*cos(turn),cut=.514136;
 return max(hypot(x,y)-.206,slice?a*.514136+abs(b)*.85771:-abs(a)*.85771-b*cut);
}

// Solid oiled-beech cheesemonger's board with flush mortised walnut breadboard
// ends, shallow whey drip channel, and grounded contact AO (zero hover gap).
export function shelf(k,layers,props=[]){
 const fine=k.detail===2;
 // Main beech body sits flush on the stone slab (z=0..0.0406), strictly inside
 // the breadboard end-cleats so corners never overlap or z-fight, and below
 // the 1.0mm drip channel (z>=0.0410) so the inner box never pokes through.
 k.box(0,0,0,2.004,.801,.0406,['wood','#a87e4d']);
 // Mortised walnut breadboard end cleats seated flush from z=0 to z=0.042.
 for(const side of [-1,1]){
  k.box(side*1.0135,0,0,.023,.801,.042,'walnut');
  if(fine){
   for(const y of [-.31,0,.31])k.post(side*1.0135,y,.0416,.0016,.0075,'walnut',8);
  }
 }
 // Subdivided beech cutting face seated directly on top of the beech slab
 // (z=0.0420) with a 3mm chamfered front/back lip meeting z=0.0406 watertightly
 // and a subtle 1.0mm recessed whey groove inset 2.8cm from the perimeter.
 const bw=2.004,bh=.801,hh=bh*.5,nx=fine?76:20,ny=fine?30:8;
 const xs=[],ys=[];
 for(let i=0;i<=nx;i++)xs.push(bw*(i/nx-.5));
 if(fine){
  ys.push(-hh,-hh+.003);
  for(let j=1;j<ny;j++)ys.push((-hh+.003)+(bh-.006)*j/ny);
  ys.push(hh-.003,hh);
 }else{
  for(let j=0;j<=ny;j++)ys.push(bh*(j/ny-.5));
 }
 gridSurface(k,xs,ys,(x,y)=>{
  let d=min(radial(x-.207,y-.046,-.088,false),radial(x+.076,y+.241,-.045,true));
  for(const [a,b,z,r] of layers)if(!z)d=min(d,hypot(x-a,y-b)-r*.935);
  for(const [a,b,r] of props)d=min(d,hypot(x-a,y-b)-r);
  const edgeY=hh-abs(y);
  const bevel=fine&&edgeY<.0025?edgeY/.0025:1;
  // Subtle recessed drip groove around the working face (fine LOD only).
  const gx=abs(abs(x)-.962),gy=abs(abs(y)-.364);
  const onX=abs(x)<.966&&gy<.010,onY=abs(y)<.368&&gx<.010;
  const gDist=min(onX?gy:1,onY?gx:1);
  const groove=fine?exp(-((gDist/.0048)**2)):0;
  const z=.0406+.0014*bevel-.0010*groove*bevel;
  // Subtle carving wear & knife-score darkening around the cut wedge & 3/4 wheel.
  const workZone=exp(-(((x-.05)/.42)**2)-((y+.14)/.22)**2);
  const c=(.97-.33*exp(-34*max(0,d))-.06*exp(-10*max(0,d))-.14*groove)*(1-.055*workZone)*(.92+.08*bevel);
  return [z,[196*c,150*c,97*c]];
 },'wood');
}
