// Solid wall-mounted fittings and seated window trim shared by Horunka,
// Medai and Tolbana. Every bracket, cleat, stanchion and sill guard embeds
// into the masonry, stone sill or timber post it bears on, and stays in
// the same LOD tier as the load it carries so nothing hangs in thin air.
import {WOOD,CARVED,BOARDS,IRON,GOLD,CLOTH,CUT,UMBRA,JEWEL,ROOF,
 tint,mix,lin,iron,brass,cream,bark,dark,clay,straw,dice,
 slab,plate,figure,star,planting} from './house-trim-kit.js';

const {PI,sin,cos,hypot,max,min,round}=Math;
const cork=lin(.42,.27,.12),fir=lin(.2,.12,.06),
 scale=lin(.16,.21,.26),flesh=lin(.60,.44,.28),
 maize=[lin(.60,.34,.045),lin(.50,.21,.03),lin(.30,.055,.03)],
 herbs=[lin(.11,.17,.08),lin(.15,.16,.11),lin(.20,.14,.18)];

const unit=(x,y,z)=>{const k=1/(hypot(x,y,z)||1);return [x*k,y*k,z*k]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Lean 4-sided rectangular bar without hidden end caps (8 tris vs 12 for K.beam).
function bar(K,a,b,w,h,mat){
 const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],len=hypot(ax,ay,az)||1;
 const dx=ax/len,dy=ay/len,dz=az/len;
 let ux,uy,uz;
 if(Math.abs(dz)>.999){ux=1;uy=0;uz=0}
 else{const l=hypot(dy,dx)||1;ux=dy/l;uy=-dx/l;uz=0}
 const vx=uy*dz-uz*dy,vy=uz*dx-ux*dz,vz=ux*dy-uy*dx;
 const hw=w*.5,hh=h*.5;
 const ring=o=>[
  [o[0]-ux*hw-vx*hh,o[1]-uy*hw-vy*hh,o[2]-uz*hw-vz*hh],
  [o[0]+ux*hw-vx*hh,o[1]+uy*hw-vy*hh,o[2]+uz*hw-vz*hh],
  [o[0]+ux*hw+vx*hh,o[1]+uy*hw+vy*hh,o[2]+uz*hw+vz*hh],
  [o[0]-ux*hw+vx*hh,o[1]-uy*hw+vy*hh,o[2]-uz*hw+vz*hh]
 ];
 const f=ring(a),t=ring(b);
 for(let i=0;i<4;i++){const j=(i+1)%4;K.face([f[i],f[j],t[j],t[i]],mat)}
}

// Capless hexagonal tube (12 tris vs 20 for K.rod) for collars and sleeves.
function sleeve(K,a,b,r,mat,n=6){
 const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],len=hypot(ax,ay,az)||1;
 const dx=ax/len,dy=ay/len,dz=az/len;
 let ux,uy,uz;
 if(Math.abs(dz)>.999){ux=1;uy=0;uz=0}
 else{const l=hypot(dy,dx)||1;ux=dy/l;uy=-dx/l;uz=0}
 const vx=uy*dz-uz*dy,vy=uz*dx-ux*dz,vz=ux*dy-uy*dx;
 const lo=[],hi=[];
 for(let i=0;i<n;i++){
  const ang=PI*2*i/n,c=cos(ang)*r,s=sin(ang)*r;
  lo.push([a[0]+ux*c+vx*s,a[1]+uy*c+vy*s,a[2]+uz*c+vz*s]);
  hi.push([b[0]+ux*c+vx*s,b[1]+uy*c+vy*s,b[2]+uz*c+vz*s]);
 }
 for(let i=0;i<n;i++){const j=(i+1)%n;K.face([lo[i],lo[j],hi[j],hi[i]],mat)}
}

// Solid carved triangular timber corbel embedded into wall (yBack>0),
// supporting a horizontal shelf/soffit at zTop out to yFront (10 tris total).
function corbel(K,x,zTop,zBot,yFront,yBack,w,mat){
 const a=x-w*.5,b=x+w*.5,yToe=-.045,zLip=zTop-.036;
 // Left (-X) & right (+X) outward-wound profile cheeks.
 K.face([[a,yBack,zBot],[a,yToe,zBot],[a,yFront,zLip],[a,yFront,zTop],[a,yBack,zTop]],mat);
 K.face([[b,yBack,zTop],[b,yFront,zTop],[b,yFront,zLip],[b,yToe,zBot],[b,yBack,zBot]],mat);
 // Front nose and sloped underside soffit.
 K.face([[a,yFront,zLip],[b,yFront,zLip],[b,yFront,zTop],[a,yFront,zTop]],mat);
 K.face([[a,yToe,zBot],[b,yToe,zBot],[b,yFront,zLip],[a,yFront,zLip]],mat);
}

// Turned clay/glazed pot with smooth radial vertex normals (28 tris total).
function turnedPot(K,x,y,z,r,h,glaze){
 const n=6,r0=r*.72,r1=r,r2=r*1.12,z1=z+h,z2=z1+.022;
 const ring=(rad,zv)=>{
  const pts=[];
  for(let i=0;i<n;i++){const a=PI*2*i/n;pts.push([x+cos(a)*rad,y+sin(a)*rad,zv])}
  return pts;
 };
 const b0=ring(r0,z),b1=ring(r1,z1),b2=ring(r2,z1),b3=ring(r2,z2);
 const slope=(r0-r1)/h,nBody=[],nRim=[];
 for(let i=0;i<n;i++){
  const a=PI*2*i/n,ca=cos(a),sa=sin(a);
  nBody.push(unit(ca,sa,slope));
  nRim.push([ca,sa,0]);
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  K.face([b0[i],b0[j],b1[j],b1[i]],glaze,[nBody[i],nBody[j],nBody[j],nBody[i]]);
  K.face([b2[i],b2[j],b3[j],b3[i]],glaze,[nRim[i],nRim[j],nRim[j],nRim[i]]);
 }
 // Soil fill closing the rim opening.
 K.face(ring(r2*.9,z2-.004),[UMBRA,bark]);
}

// Closed 3D paddle blade extruded between front and back profiles along +s*X.
function blade3D(K,x0,y,z0,s,profile,thick,mat){
 const n=profile.length,front=[],back=[];
 for(let i=0;i<n;i++){
  const [u,v,t]=profile[i],h=thick*t*.5;
  front.push([x0+s*u,y-h,z0+v]);
  back.push([x0+s*u,y+h,z0+v]);
 }
 K.face(s>0?front:front.slice().reverse(),mat);
 K.face(s>0?back.slice().reverse():back,mat);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  const quad=[front[i],front[j],back[j],back[i]];
  K.face(s>0?quad.reverse():quad,mat);
 }
}

// Pair of harbour oars cradled on two timber wall cleats and forged J-hooks.
// Cleats, hooks and 3D oars share tier 1 so the oars never float unbraced.
export function oarsRack(K,x,z,hs,tier){
 if(tier===0)return;
 const timber=[WOOD,hs.wood],shaft=[WOOD,fir],bladeWood=[WOOD,tint(fir,1.26)],
  band=[BOARDS,hs.paint],metal=[IRON,iron],wrap=[CLOTH,tint(fir,.65)];
 const cleats=[-.66,.66],rows=[[0,1],[.21,-1]];
 if(tier===1){
  for(const cx of cleats){
   // Vertical wall cleat embedded 16 mm into masonry.
   slab(K,x+cx,z-.105,.072,.44,-.038,.016,timber);
   for(const [v] of rows){
    const zh=z+v-.026;
    bar(K,[x+cx,-.024,zh],[x+cx,-.130,zh],.020,.020,metal);
    bar(K,[x+cx,-.124,zh-.004],[x+cx,-.134,zh+.056],.018,.018,metal);
    bar(K,[x+cx,-.032,zh-.062],[x+cx,-.106,zh-.004],.014,.016,metal);
   }
  }
  for(const [v,s] of rows){
   const y=-.088,zc=z+v;
   K.rod([x-s*1.20,y,zc],[x-s*.96,y,zc],.014,shaft,6,.021);
   K.rod([x-s*.96,y,zc],[x+s*.64,y,zc],.023,shaft,6,.020);
   blade3D(K,x+s*.64,y,zc,s,[
    [0,-.019,1.0],[.12,-.064,.82],[.36,-.070,.62],
    [.36,.070,.62],[.12,.064,.82],[0,.019,1.0]
   ],.028,bladeWood);
   blade3D(K,x+s*.64,y,zc,s,[
    [.36,-.070,.62],[.50,-.068,.46],[.56,0,.36],
    [.50,.068,.46],[.36,.070,.62]
   ],.028,band);
  }
 }else{
  for(const [v,s] of rows)
   sleeve(K,[x-s*.42,-.088,z+v],[x-s*.26,-.088,z+v],.0265,wrap,6);
  for(const cx of cleats)for(const dz of [-.065,.295])
   plate(K,x+cx,z+dz,.024,.024,-.042,metal);
 }
}

// Split fish drying on a timber pole carried by wall-anchored iron brackets.
// Brackets, pole, twine cords and 3D folded fish all appear in tier 1.
export function dryingFishRack(K,x,z,w,hs,seed,tier){
 if(tier===0)return;
 const g=dice(seed),zr=z-.29,y=-.215,metal=[IRON,iron];
 const spans=[x-(w*.5-.08),x+(w*.5-.08)];
 const n=max(4,round(w/.23));
 const items=[];
 for(let i=0;i<n;i++){
  items.push({
   u:x+(w-.28)*((i+.5)/n-.5)+(g()-.5)*.028,
   k:1.18+.36*g(),
   drop:.038+.028*g(),
   tone:.76+.42*g(),
   yaw:(g()-.5)*.58
  });
 }
 if(tier===1){
  K.rod([x-w*.5,y,zr],[x+w*.5,y,zr],.020,[WOOD,fir],6,.020);
  for(const bx of spans){
   slab(K,bx,zr-.145,.042,.18,-.020,.016,metal);
   bar(K,[bx,.008,zr-.020],[bx,y-.028,zr-.020],.020,.020,metal);
   bar(K,[bx,y-.024,zr-.024],[bx,y-.030,zr+.024],.016,.016,metal);
   bar(K,[bx,-.012,zr-.128],[bx,y+.026,zr-.020],.015,.016,metal);
  }
  for(const {u,k,drop,tone,yaw} of items){
   const top=zr-drop,c=cos(yaw),s=sin(yaw);
   bar(K,[u,y,zr+.012],[u,y,top-.008],.008,.008,[CLOTH,straw]);
   const pt=(lx,ly,lz)=>[u+c*lx-s*ly,y+s*lx+c*ly,top+lz];
   const head=pt(0,.008,0),spine=pt(0,.018,-.13*k),vent=pt(0,-.006,-.13*k),
    tail=pt(0,.005,-.225*k),left=pt(-.040*k,-.016,-.115*k),right=pt(.040*k,-.016,-.115*k),
    fl=pt(-.036*k,-.008,-.285*k),fr=pt(.036*k,-.008,-.285*k);
   const backMat=[CARVED,tint(scale,tone)],bellyMat=[CARVED,tint(flesh,tone)],
    finMat=[CARVED,tint(scale,tone*.82)];
   K.face([head,vent,left],bellyMat);K.face([left,vent,tail],bellyMat);
   K.face([head,right,vent],bellyMat);K.face([vent,right,tail],bellyMat);
   K.face([head,left,spine],backMat);K.face([left,tail,spine],backMat);
   K.face([head,spine,right],backMat);K.face([spine,tail,right],backMat);
   K.face([tail,fl,fr],finMat);
  }
 }else{
  for(const {u} of items)sleeve(K,[u-.012,y,zr],[u+.012,y,zr],.0235,[CLOTH,straw],4);
  for(const bx of spans)for(const dz of [-.120,.010])
   plate(K,bx,zr+dz,.018,.018,-.024,metal);
 }
}

// Cork and painted wood floats threaded onto a 3D catenary line between two
// wall-embedded iron eye-hooks. Hooks, rope and floats share tier 1.
export function netFloatLine(K,x,z,w,seed,tier){
 if(tier===0)return;
 const g=dice(seed),n=6,pts=[],metal=[IRON,iron],rope=[CLOTH,fir];
 for(let i=0;i<=n;i++){
  const t=i/n,sag=4*t*(1-t);
  pts.push([x+w*(t-.5),-.082-.042*sag,z-.18-.26*sag]);
 }
 if(tier===1){
  for(const u of [0,n]){
   const p=pts[u];
   slab(K,p[0],p[2]-.026,.038,.056,-.018,.016,metal);
   bar(K,[p[0],.008,p[2]],[p[0],p[1]-.010,p[2]+.006],.015,.015,metal);
  }
  for(let i=0;i<n;i++)bar(K,pts[i],pts[i+1],.012,.012,rope);
  for(let i=1;i<n;i++){
   const prev=pts[i-1],curr=pts[i],next=pts[i+1];
   const dir=unit(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
   const half=.046;
   const a=[curr[0]-dir[0]*half,curr[1]-dir[1]*half,curr[2]-dir[2]*half];
   const b=[curr[0]+dir[0]*half,curr[1]+dir[1]*half,curr[2]+dir[2]*half];
   const c=i%3===1?lin(.50,.11,.07):i%3===2?cream:cork;
   K.rod(a,b,.036,[CARVED,c],6,.036);
  }
 }else{
  for(let i=1;i<n;i++){
   const prev=pts[i-1],curr=pts[i],next=pts[i+1];
   const dir=unit(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
   const a=[curr[0]-dir[0]*.012,curr[1]-dir[1]*.012,curr[2]-dir[2]*.012];
   const b=[curr[0]+dir[0]*.012,curr[1]+dir[1]*.012,curr[2]+dir[2]*.012];
   sleeve(K,a,b,.039,[CLOTH,straw],6);
  }
 }
}

// Woven blanket or rug draped naturally over a stone or timber sill: wraps
// around the sill nose, settles inward under gravity with smooth 3D pleats
// and carries a turned hem edge so it never reads like a flat pasted card.
export function drapedCloth(K,x,z,w,drop,seed,colours,tier){
 if(tier===0)return;
 const g=dice(seed),cols=4,skew=(g()-.5)*.09,phase=g()*PI*2;
 const hang=max(.28,drop-.13);
 const profile=[
  [-.045,z+.043,0,0],
  [-.278,z+.042,0,0],
  [-.292,z-.018,.12,0],
  [-.285,z-.112,.32,0],
  [-.242,z-.112-hang*.32,.66,1],
  [-.212,z-.112-hang*.68,.88,2],
  [-.198,z-.112-hang,1.0,3]
 ];
 const rowMat=[
  [CLOTH,colours[0]],[CLOTH,colours[0]],[CLOTH,colours[0]],
  [CLOTH,colours[1]],[CLOTH,colours[2]],[CLOTH,colours[3]]
 ];
 const grid=[];
 for(let r=0;r<profile.length;r++){
  const [py,pz,pleatScale,dropFrac]=profile[r],row=[];
  for(let i=0;i<=cols;i++){
   const t=i/cols,u=t-.5;
   const pinch=1-.03*pleatScale;
   const wave=(sin(t*PI*3+phase)*.015+sin(t*PI*5-phase)*.005)*pleatScale;
   const droop=dropFrac>0?skew*u*hang*.55*(dropFrac/3)-.024*(u*u*4)*pleatScale:0;
   row.push([x+u*w*pinch,py-wave,pz+droop]);
  }
  grid.push(row);
 }
 if(tier===1){
  const norms=grid.map((row,r)=>row.map((p,i)=>{
   const pL=row[max(0,i-1)],pR=row[min(cols,i+1)];
   const pU=grid[max(0,r-1)][i],pD=grid[min(grid.length-1,r+1)][i];
   const du=[pR[0]-pL[0],pR[1]-pL[1],pR[2]-pL[2]];
   const dv=[pD[0]-pU[0],pD[1]-pU[1],pD[2]-pU[2]];
   const n=cross(dv,du);
   return unit(n[0],n[1],n[2]);
  }));
  for(let r=0;r<grid.length-1;r++){
   const mat=rowMat[r];
   for(let i=0;i<cols;i++){
    K.face(
     [grid[r+1][i],grid[r+1][i+1],grid[r][i+1],grid[r][i]],
     mat,
     [norms[r+1][i],norms[r+1][i+1],norms[r][i+1],norms[r][i]]
    );
   }
  }
  const bot=grid[grid.length-1],hemMat=[CLOTH,tint(colours[3],.62)];
  for(let i=0;i<cols;i++){
   const a=bot[i],b=bot[i+1];
   K.face([a,b,[b[0],b[1]+.018,b[2]+.012],[a[0],a[1]+.018,a[2]+.012]],hemMat);
  }
  for(const side of [0,cols]){
   const sign=side===0?-1:1;
   for(let r=2;r<grid.length-1;r++){
    const a=grid[r][side],b=grid[r+1][side];
    const quad=[a,[a[0]-sign*.005,a[1]+.015,a[2]],[b[0]-sign*.005,b[1]+.015,b[2]],b];
    K.face(side===0?quad:quad.reverse(),hemMat);
   }
  }
 }else{
  const bot=grid[grid.length-1],fMat=[CLOTH,colours[1]];
  for(let i=0;i<cols;i++){
   const a=bot[i],b=bot[i+1];
   for(const s of [.24,.76]){
    const x0=a[0]+(b[0]-a[0])*(s-.14),x1=a[0]+(b[0]-a[0])*(s+.14);
    const y0=a[1]+(b[1]-a[1])*s,z0=a[2]+(b[2]-a[2])*s;
    K.face([[x0,y0,z0+.004],[x1,y0,z0+.004],[x1,y0+.003,z0-.042],[x0,y0+.003,z0-.042]],fMat);
   }
  }
 }
}

// Wrought-iron sill guard seated ON the stone sill top (z+0.038, inside the
// -0.2805 front edge) with solid return bars anchored into the jambs and wall.
export function windowGuard(K,x,z,w,hs,tier){
 if(tier===0)return;
 const steel=[IRON,mix(iron,hs.paint,.28)],y=-.254,sill=z+.038,
  low=sill+.028,high=z+.445;
 if(tier===1){
  // Top and bottom solid horizontal rails (6 tris each).
  for(const v of [low,high]){
   slab(K,x,v,w,.022,y-.011,y+.011,steel,false);
   // Solid 3D side returns anchored through the jamb (-0.129) into wall (+0.016).
   for(const s of [-1,1])
    bar(K,[x+s*(w*.5-.008),y,v+.011],[x+s*(w*.5-.008),.016,v+.011],.018,.018,steel);
  }
  // Corner uprights seated 8 mm into the stone sill top.
  for(const s of [-1,1])
   bar(K,[x+s*(w*.5-.010),y,sill-.008],[x+s*(w*.5-.010),y,high+.022],.020,.020,steel);
  // Primary vertical pickets in tier 1; the two inner pickets also extend down
  // into the stone sill so the rail bears solidly at 4 points.
  for(const [u,foot] of [[-.34,false],[-.16,true],[.16,true],[.34,false]]){
   const px=x+u*w,z0=foot?sill-.008:low+.020;
   bar(K,[px,y,z0],[px,y,high],.013,.013,steel);
  }
 }else{
  // Central brass 8-ray star (DoubleSide renders both faces), forged diamond
  // collar, jamb rosettes and finial caps.
  const mid=(low+high)*.5+.011,r=.092;
  const pts=[[0,-r],[r,0],[0,r],[-r,0]];
  for(let i=0;i<4;i++){
   const a=pts[i],b=pts[(i+1)%4];
   K.face([[x+a[0],y-.006,mid+a[1]],[x+b[0],y-.006,mid+b[1]],[x+b[0],y+.006,mid+b[1]],[x+a[0],y+.006,mid+a[1]]],steel);
  }
  star(K,x,y-.004,mid,.068,[GOLD,brass]);
  for(const s of [-1,1]){
   slab(K,x+s*(w*.5-.010),high+.022,.026,.018,y-.013,y+.013,[GOLD,brass]);
   for(const v of [low,high])
    plate(K,x+s*(w*.5-.008),v-.010,.038,.038,-.133,steel);
  }
 }
}

// Turned clay and glazed pots seated solidly on the stone sill top, with an
// optional forged-iron retaining bar anchored to both sill and jambs.
export function seatedSillPots(K,x,z,w,hs,seed,tier,hues,rail=true){
 if(tier===0)return;
 const g=dice(seed),count=2+(seed&1),sill=z+.038,y=-.148;
 for(let i=0;i<count;i++){
  const u=x+w*((i+.5)/count-.5)*.70+(g()-.5)*.04,r=.068+.020*g(),h=.12+.04*g();
  const glaze=i===1?[CARVED,mix(hs.paint,cream,.35)]:[CARVED,tint(clay,.82+.44*g())];
  if(tier===1)turnedPot(K,u,y,sill-.004,r,h,glaze);
  planting(K,u,y,sill+h+.018,.18,.11,seed+i*31,tier,hues);
 }
 if(rail&&tier===1){
  const metal=[IRON,iron],ry=-.256,rz=sill+.116;
  bar(K,[x-w*.5,ry,rz],[x+w*.5,ry,rz],.013,.013,metal);
  for(const s of [-1,1]){
   bar(K,[x+s*w*.5,ry,sill-.006],[x+s*w*.5,ry,rz+.008],.014,.014,metal);
   bar(K,[x+s*w*.5,ry,rz],[x+s*w*.5,.014,rz],.012,.012,metal);
  }
 }
}

// Timber flower trough supported by two solid wall-anchored timber corbels
// in tier 0 (zero floating legs, zero unbraced distant troughs).
export function bracketedFlowerBox(K,x,z,w,hs,seed,tier,hues){
 const timber=[WOOD,tint(hs.fascia,1.12)],darkWood=[WOOD,hs.wood];
 if(tier===0){
  slab(K,x,z-.25,w,.195,-.44,-.23,timber);
  K.face([
   [x-w*.5+.02,-.425,z-.072],[x+w*.5-.02,-.425,z-.072],
   [x+w*.5-.02,-.245,z-.072],[x-w*.5+.02,-.245,z-.072]
  ],[UMBRA,bark]);
  for(const s of [-1,1])corbel(K,x+s*w*.35,z-.248,z-.50,-.425,.018,.054,darkWood);
 }else if(tier===1){
  slab(K,x,z-.078,w+.036,.030,-.454,-.434,darkWood,false);
  plate(K,x,z-.185,w-.08,.034,-.444,[CARVED,tint(hs.paint,1.1)]);
 }else{
  figure(K,x,-.4445,z-.138,[[0,-.034],[.026,0],[0,.034],[-.026,0]],[UMBRA,dark]);
  for(const s of [-1,1])plate(K,x+s*(w*.5-.018),z-.242,.034,.160,-.443,[IRON,iron]);
 }
 planting(K,x,-.335,z-.072,w-.05,.15,seed,tier,hues,5);
}

// Timber peg rail carried on two solid wall-anchored corbel brackets in tier 0,
// holding pegs, twine cords, maize cobs and multi-stem herb bunches in tier 1.
export function wallDryingRail(K,x,z,w,hs,seed,tier){
 const g=dice(seed),zr=z-.34,yRail=-.200,yHang=-.238;
 if(tier===0){
  slab(K,x,zr,w,.058,-.222,-.174,[WOOD,hs.fascia]);
  for(const s of [-1,1])corbel(K,x+s*(w*.5-.06),zr+.006,zr-.115,-.220,.018,.044,[WOOD,hs.wood]);
  return;
 }
 const n=max(4,round(w/.21));
 const items=[];
 for(let i=0;i<n;i++){
  items.push({
   u:x+w*((i+.5)/n-.5)+(g()-.5)*.026,
   long:.18+.07*g(),
   sway:(g()-.5)*.026,
   herb:g()<.28,
   shade:.78+.38*g(),
   drop:.032+.036*g(),
   mIdx:Math.floor(g()*3)
  });
 }
 if(tier===1){
  for(let i=0;i<items.length;i++){
   const {u,long,sway,herb,shade,drop,mIdx}=items[i],top=zr-drop;
   bar(K,[u,yRail,zr+.032],[u,yHang-.014,zr+.032],.016,.016,[WOOD,hs.wood]);
   bar(K,[u,yHang,zr+.030],[u,yHang,top-.008],.008,.008,[CLOTH,straw]);
   if(herb){
    const c0=tint(herbs[i%3],shade),c1=tint(herbs[(i+1)%3],shade*.92);
    for(const [dx,dy,dl,col] of [[-.022,-.008,1.08,c0],[.022,-.006,1.0,c1],[0,.014,1.16,c0]])
     K.rod([u,yHang,top],[u+sway+dx,yHang+dy,top-long*dl],.008,[CARVED,col],4,.019);
   }else{
    const c=tint(maize[mIdx],shade);
    K.rod([u,yHang,top],[u+sway,yHang-.005,top-long],.024,[CARVED,c],6,.013);
   }
  }
 }else{
  for(const {u,herb,drop} of items){
   const top=zr-drop;
   if(herb){
    sleeve(K,[u,yHang,top+.006],[u,yHang,top-.016],.014,[CLOTH,straw],4);
   }else{
    for(const [sx,sy] of [[-1,-.4],[1,-.4],[0,-1]])
     K.face([
      [u,yHang,top+.004],[u+sx*.044,yHang+sy*.022,top+.016],
      [u+sx*.056,yHang+sy*.034,top-.066],[u+sx*.016,yHang+sy*.012,top-.034]
     ],[CLOTH,straw]);
   }
  }
 }
}

// Solid shingled pent hood with timber soffit, bargeboards and wall-anchored
// corbel brackets in tier 0 so upward lane views never reduce it to a thin slit.
export function pentHood(K,x,z,w,rise,hs,tier){
 const top=z+rise,eave=z+.044,t=.046,a=x-w*.5,b=x+w*.5;
 const timber=[WOOD,hs.fascia],darkWood=[WOOD,hs.wood],shingle=[ROOF,hs.roof];
 if(tier===0){
  K.face([[a,.016,top],[b,.016,top],[b,-.405,eave],[a,-.405,eave]],shingle);
  K.face([[a,-.398,eave-t],[b,-.398,eave-t],[b,.016,top-t],[a,.016,top-t]],darkWood);
  K.face([[a,-.405,eave-t],[b,-.405,eave-t],[b,-.405,eave],[a,-.405,eave]],timber);
  K.face([[a,.016,top-t],[a,.016,top],[a,-.405,eave],[a,-.398,eave-t]],timber);
  K.face([[b,.016,top],[b,.016,top-t],[b,-.398,eave-t],[b,-.405,eave]],timber);
  // Two solid timber corbels embedded into wall, staying above shutter top (z-0.099).
  for(const u of [a+.10,b-.10])corbel(K,u,eave-t+.012,z-.078,-.355,.018,.052,darkWood);
 }else if(tier===1){
  slab(K,x,top-.022,w+.02,.048,-.058,.016,timber,false);
 }else{
  for(const u of [a+.24,x,b-.24])
   bar(K,[u,-.22,eave-t+.04],[u,-.395,eave-t-.012],.042,.046,timber);
 }
}

// Timber nesting box mounted via a vertical back-cleat embedded into the bay
// post (front face y=-0.1865), with a solid double-faced pitched roof.
export function timberNestBox(K,x,z,hs,tier){
 if(tier===0)return;
 const y0=-.185,y1=-.330,body=[WOOD,mix(hs.fascia,straw,.25)],roof=[ROOF,hs.roof],t=.022;
 if(tier===1){
  slab(K,x,z-.045,.096,.305,-.198,-.172,[WOOD,hs.wood]);
  slab(K,x,z,.17,.20,y1,y0,body);
  figure(K,x,y1,z+.20,[[-.085,0],[.085,0],[0,.076]],body);
  for(const s of [-1,1]){
   K.face([[x+s*.124,y1-.028,z+.184],[x,y1-.028,z+.292],[x,y0+.012,z+.292],[x+s*.124,y0+.012,z+.184]],roof);
   K.face([[x,y0+.012,z+.292-t],[x,y1-.028,z+.292-t],[x+s*.124,y1-.028,z+.184-t],[x+s*.124,y0+.012,z+.184-t]],[WOOD,hs.wood]);
  }
 }else{
  figure(K,x,y1-.003,z+.125,[[0,-.030],[.026,-.015],[.026,.015],[0,.030],[-.026,.015],[-.026,-.015]],[UMBRA,dark]);
  sleeve(K,[x,y1+.005,z+.060],[x,y1-.062,z+.060],.008,[WOOD,hs.wood],5);
  plate(K,x,z+.238,.018,.018,-.201,[IRON,iron]);
 }
}

// Stone dripstone label seated directly on the window cap (no 4 mm gap),
// with a deeply bedded keystone and stop returns.
export function stoneLabel(K,x,z,w,room,hs,tier){
 const stone=[CUT,hs.stone];
 if(tier===0)slab(K,x,z-.004,w,.106,-.250,.012,stone);
 else if(tier===1){
  const top=z+min(.20,room-.07),low=z-.135,a=.055,b=.088,y=-.276;
  K.face([[x-a,y,low],[x+a,y,low],[x+b,y,top],[x-b,y,top]],[CUT,tint(hs.stone,1.12)]);
  K.face([[x-b,y,top],[x+b,y,top],[x+b,.010,top],[x-b,.010,top]],stone);
  K.face([[x-a,.010,low],[x+a,.010,low],[x+a,y,low],[x-a,y,low]],stone);
  for(const s of [-1,1]){
   K.face([[x+s*a,y,low],[x+s*a,.010,low],[x+s*b,.010,top],[x+s*b,y,top]],stone);
   slab(K,x+s*(w*.5-.045),z-.140,.090,.144,-.232,.012,stone);
  }
 }else figure(K,x,-.2795,z+.015,[[0,-.05],[.03,0],[0,.05],[-.03,0]],[JEWEL,hs.paint]);
}

// Solid forged-iron tie-rod S-anchor embedded into the stone pilaster (-0.119).
export function wallAnchor(K,x,z,flip){
 const m=[IRON,iron];
 slab(K,x,z,.032,.300,-.136,-.106,m);
 slab(K,x+flip*.032,z+.270,.084,.030,-.136,-.106,m,false);
 slab(K,x-flip*.032,z,.084,.030,-.136,-.106,m,false);
 plate(K,x,z+.136,.038,.028,-.141,m);
}
