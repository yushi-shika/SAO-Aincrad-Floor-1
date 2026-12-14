// Sculpted terracotta urn, dressed stone plinth, brass/verdigris collar,
// rolled hollow rim, and mounded granular loam bed for roadside planters.
// Uses craft.js indexed() octahedral smooth normals so every material band
// (including limestone k=12, which building-surface-uv.js yard[] omits from
// BAND) renders with smooth radial lighting and kiln throwing-ring relief.
const {PI,sin,cos,hypot,min,max,round}=Math;
const TAU=PI*2;

function unit3(x,y,z){
 const l=hypot(x,y,z)||1;
 return [x/l,y/l,z/l];
}

function clampByte(v){return max(0,min(255,round(v)))}

// Revolve a single material band run with smooth radial normals, explicit
// meridian crease control, and optional per-row RGB vertex tones.
// Row format: [r, z, rgb, crease?]
function emitBand(a,rows,n,mat,phase=0,wobble=null){
 const m=rows.length;
 if(m<2)return;
 const segN=[];
 for(let i=0;i<m-1;i++){
  const dr=rows[i+1][0]-rows[i][0],dz=rows[i+1][1]-rows[i][1];
  const l=hypot(dr,dz)||1;
  segN.push([dz/l,-dr/l]);
 }
 const rowNormal=(i,side)=>{
  const crease=!!rows[i][3];
  const prev=i>0?segN[i-1]:null;
  const next=i<m-1?segN[i]:null;
  if(!prev)return next;
  if(!next)return prev;
  if(crease)return side<0?prev:next;
  const dot=prev[0]*next[0]+prev[1]*next[1];
  if(dot<.42)return side<0?prev:next;
  const nr=prev[0]+next[0],nz=prev[1]+next[1],l=hypot(nr,nz)||1;
  return [nr/l,nz/l];
 };
 const cs=new Float64Array(n),sn=new Float64Array(n);
 for(let j=0;j<n;j++){
  const ang=phase+TAU*j/n;
  cs[j]=cos(ang);sn[j]=sin(ang);
 }
 const pts=[],nrms=[],tris=[],tones=[];
 const cache=new Map();
 const addRing=(rowIdx,side)=>{
  const key=rowIdx*3+(side+1);
  if(cache.has(key))return cache.get(key);
  const [r0,z0,rgb]=rows[rowIdx];
  const [nr,nz]=rowNormal(rowIdx,side);
  const start=pts.length;
  for(let j=0;j<n;j++){
   const ang=phase+TAU*j/n;
   const rad=wobble?r0*wobble(ang,rowIdx):r0;
   const c=cs[j],s=sn[j];
   pts.push([rad*c,rad*s,z0]);
   nrms.push(unit3(nr*c,nr*s,nz));
   // Subtle organic kiln / mineral variation around the circumference.
   const drift=1+.028*sin(ang*2+rowIdx*1.3)+.016*cos(ang*5-.7);
   tones.push(clampByte(rgb[0]*drift),clampByte(rgb[1]*drift),clampByte(rgb[2]*drift));
  }
  cache.set(key,start);
  return start;
 };
 for(let i=0;i<m-1;i++){
  const lo=addRing(i,1),hi=addRing(i+1,-1);
  for(let j=0;j<n;j++){
   const j1=(j+1)%n;
   tris.push(lo+j,lo+j1,hi+j1,lo+j,hi+j1,hi+j);
  }
 }
 if(tris.length)a.indexed(pts,mat,nrms,tris,tones);
}

// Small domed aged-brass medallion bosses encircling the verdigris frieze,
// echoing the Guildhall Square columns and stone planters.
function emitCollarBosses(a,s,count,phase){
 const rBand=.3145*s,zBand=.383*s;
 const rDisk=.015*s,hDome=.0058*s;
 const segs=6;
 const pts=[],nrms=[],tris=[],tones=[];
 const rimCol=[158,125,70],peakCol=[206,170,104];
 for(let b=0;b<count;b++){
  const ang=phase+TAU*(b+.5)/count;
  const ca=cos(ang),sa=sin(ang);
  const tx=-sa,ty=ca;
  const cx=rBand*ca,cy=rBand*sa;
  const centerIdx=pts.length;
  pts.push([cx+hDome*ca,cy+hDome*sa,zBand]);
  nrms.push([ca,sa,0]);
  tones.push(...peakCol);
  for(let j=0;j<segs;j++){
   const u=TAU*j/segs,cu=cos(u),su=sin(u);
   const px=cx+rDisk*(tx*cu)+.0012*s*ca;
   const py=cy+rDisk*(ty*cu)+.0012*s*sa;
   const pz=zBand+rDisk*su;
   pts.push([px,py,pz]);
   nrms.push(unit3(.84*ca+.54*tx*cu,.84*sa+.54*ty*cu,.54*su));
   tones.push(...rimCol);
  }
  for(let j=0;j<segs;j++){
   const j1=(j+1)%segs;
   tris.push(centerIdx,centerIdx+1+j,centerIdx+1+j1);
  }
 }
 a.indexed(pts,'brass',nrms,tris,tones);
}

// Mounded, damp granular potting soil (craft.js material 'loam', k=60) with
// organic surface undulation, shadowed rim trough, and a few settled pebbles.
function emitSoilBed(a,s,detail,phase,next){
 const n=detail>=2?18:10;
 const rings=detail>=2?[0,.36,.72,1]:[0,.62,1];
 const rEdge=.290*s;
 const zEdge=.422*s,zCrown=.462*s;
 const soilH=(frac,ang)=>{
  const dome=zEdge+(zCrown-zEdge)*(1-frac*frac*.92);
  if(frac<=0||frac>=1)return dome;
  const clod=(.0085*sin(ang*3+phase*2.1)+.0055*cos(ang*5-phase*1.7)+.004*sin(ang*7+frac*4))*s;
  return dome+clod*(1-frac*.45);
 };
 const pts=[],nrms=[],tris=[],tones=[];
 // Center apex vertex (index 0).
 pts.push([0,0,zCrown]);
 nrms.push([0,0,1]);
 tones.push(58,41,29); // deep damp loam under stem crown
 for(let ri=1;ri<rings.length;ri++){
  const frac=rings[ri],r=rEdge*frac;
  // Darker damp earth near rim shadow and crown, warmer crumbs on mid-mound.
  const base=ri===rings.length-1?[52,37,26]:ri===1?[82,60,43]:[94,69,50];
  for(let j=0;j<n;j++){
   const ang=phase+TAU*j/n;
   const ca=cos(ang),sa=sin(ang);
   const z=soilH(frac,ang);
   pts.push([r*ca,r*sa,z]);
   // Radial slope + gentle clod normal tilt.
   const dr=(zCrown-zEdge)*1.84*frac/max(.001,rEdge);
   const nx=ca*dr+.14*sin(ang*3+phase)*ca;
   const ny=sa*dr+.14*cos(ang*5-phase)*sa;
   nrms.push(unit3(nx,ny,1));
   const shade=.88+.22*sin(ang*4+ri*1.9+phase);
   tones.push(clampByte(base[0]*shade),clampByte(base[1]*shade),clampByte(base[2]*shade));
  }
 }
 // Center fan -> ring 1.
 for(let j=0;j<n;j++){
  const j1=(j+1)%n;
  tris.push(0,1+j,1+j1);
 }
 // Outer concentric soil rings.
 for(let ri=1;ri<rings.length-1;ri++){
  const a0=1+(ri-1)*n,b0=1+ri*n;
  for(let j=0;j<n;j++){
   const j1=(j+1)%n;
   tris.push(a0+j,b0+j,b0+j1,a0+j,b0+j1,a0+j1);
  }
 }
 a.indexed(pts,'loam',nrms,tris,tones);

 if(detail<2)return;
 // 5 small weathered limestone/sandstone pebbles partially nestled in the soil.
 const pPts=[],pNrms=[],pTris=[],pTones=[];
 // Use the actual triangle under each stone. Sampling the analytic mound
 // alone can miss the facets between two neighbouring clods.
 function bed(x,y){
  for(let t=0;t<tris.length;t+=3){
   const a=pts[tris[t]],b=pts[tris[t+1]],c=pts[tris[t+2]];
   const p=b[0]-a[0],q=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=p*v-u*q;
   const i=((x-a[0])*v-(y-a[1])*u)/d,j=((y-a[1])*p-(x-a[0])*q)/d;
   if(i>=-1e-7&&j>=-1e-7&&i+j<1.0000001)return a[2]+i*(b[2]-a[2])+j*(c[2]-a[2]);
  }
  return zEdge;
 }
 const pCount=5;
 for(let i=0;i<pCount;i++){
  const ang=phase+i*2.41+next()*.45;
  const frac=.62+.23*next();
  const r=rEdge*frac;
  const cx=r*cos(ang),cy=r*sin(ang),cz=bed(cx,cy)+.0005*s;
  const rx=(.013+.009*next())*s,ry=(.010+.007*next())*s,rz=(.007+.005*next())*s;
  const yaw=next()*TAU,cyw=cos(yaw),syw=sin(yaw);
  const tone=i%2?[174,154,126]:[148,136,120];
  const base=pPts.length;
  // Follow the two radii in the stone's own frame, rotate only after
  // solving the ellipsoid gradient. Embed the last ring under the soil.
  const n=7;
  pPts.push([cx,cy,cz+rz]);pNrms.push([0,0,1]);
  pTones.push(...tone.map(v=>clampByte(1.08*v)));
  for(let t=0;t<4;t++){
   const a=[.837,1.31,1.715,2.37][t],rad=sin(a),h=cos(a);
   const row=base+1+t*n;
   for(let j=0;j<n;j++){
    const u=TAU*j/n,ux=cos(u)*rad,uy=sin(u)*rad;
    pPts.push([cx+ux*rx*cyw-uy*ry*syw,cy+ux*rx*syw+uy*ry*cyw,t===3?min(cz+h*rz,bed(cx+ux*rx*cyw-uy*ry*syw,cy+ux*rx*syw+uy*ry*cyw)-.001*s):cz+h*rz]);
    pNrms.push(unit3(ux*cyw/rx-uy*syw/ry,ux*syw/rx+uy*cyw/ry,h/rz));
    pTones.push(...tone.map(v=>clampByte(v*(.88+.16*h))));
    const l=row+j,r=row+(j+1)%n;
    if(t===0)pTris.push(base,l,r);
    else pTris.push(l-n,l,r,l-n,r,r-n);
   }
  }
 }
 a.indexed(pPts,'limestone',pNrms,pTris,pTones);
}

// Compute safe foundation depth so the dressed stone plinth embeds cleanly into
// sloped ground AND fully wraps quarter-plains.js's 12-sided basalt stub
// (r = 0.235*s, h in [-0.109, +0.002]) with zero floating or z-fighting.
function plinthFloor(a,s){
 let gMin=0;
 if(typeof a.g==='function'){
  gMin=a.g(0,0);
  const r=.265*s;
  for(let i=0;i<8;i++){
   const th=TAU*i/8;
   gMin=min(gMin,a.g(r*cos(th),r*sin(th)));
  }
 }
 return max(-.105,min(-.038,gMin-.036));
}

export function emitVessel(a,s,detail,phase,next){
 const n=detail>=2?20:detail===1?12:8;
 const zBot=plinthFloor(a,s);

 // Subtle organic wheel-thrown hand-craft variation (<= 0.4% radius) at LOD2.
 const hand=detail>=2?(ang,rowIdx)=>1+.0035*sin(ang*2+phase)+.002*cos(ang*3-rowIdx*.7):null;

 // 1) Dressed dark basalt plinth base (envelopes quarter-plains.js 12-gon post).
 //    Top sits at +0.012*s (>= +12mm above k.post top +0.002m) with r=0.260*s
 //    (>= +25mm outside k.post r=0.235*s).
 emitBand(a,[
  [.264*s,zBot,[92,87,82],true],
  [.260*s,.012*s,[114,108,101],true],
  [.245*s,.030*s,[126,119,111],true],
  [.226*s,.033*s,[88,83,77],true]
 ],n,'basalt',phase);

 // 2) Carved warm limestone seating collar with ovolo profile and inset bed.
 if(detail>=1){
  emitBand(a,[
   [.226*s,.033*s,[166,149,122],true],
   [.236*s,.046*s,[198,178,147]],
   [.232*s,.059*s,[204,185,154]],
   [.218*s,.067*s,[186,168,139],true],
   [.188*s,.068*s,[148,133,109],true]
  ],n,'limestone',phase);
 }

 // 3) Fired terracotta foot ring and classical ovoid belly.
 //    All RGB tones maintain r/g >= 1.56 and r/b >= 2.15 so linear redClay
 //    stays 100% active in building-surface.js (wheel throwing rings + satin terracotta).
 const belly=detail>=2?[
  [.193*s,.066*s,[140,76,54],true],
  [.215*s,.081*s,[168,94,67]],
  [.206*s,.097*s,[154,84,60]],
  [.197*s,.112*s,[144,78,56]],
  [.232*s,.156*s,[172,97,70]],
  [.271*s,.214*s,[188,108,78]],
  [.298*s,.274*s,[194,113,82]],
  [.310*s,.318*s,[184,106,77]],
  [.312*s,.342*s,[152,83,59],true]
 ]:[
  [.195*s,.066*s,[152,84,60],true],
  [.264*s,.204*s,[186,106,77]],
  [.311*s,.342*s,[170,96,69],true]
 ];
 emitBand(a,belly,n,'clay',phase,hand);

 // 4) Lower turned brass bead, verdigris bronze frieze, upper brass bead.
 if(detail>=1){
  emitBand(a,[
   [.311*s,.341*s,[148,118,66],true],
   [.321*s,.347*s,[192,154,88]],
   [.323*s,.354*s,[198,160,94]],
   [.313*s,.360*s,[142,113,63],true]
  ],n,'brass',phase);

  emitBand(a,[
   [.312*s,.360*s,[54,108,97],true],
   [.316*s,.406*s,[64,126,113],true]
  ],n,'verdigris',phase);

  emitBand(a,[
   [.315*s,.406*s,[148,118,66],true],
   [.325*s,.412*s,[196,158,92]],
   [.327*s,.419*s,[202,164,97]],
   [.318*s,.425*s,[144,114,64],true]
  ],n,'brass',phase);

  if(detail>=2)emitCollarBosses(a,s,10,phase);

  // 5) Flared sandstone collar transition beneath the overhanging lip.
  emitBand(a,[
   [.318*s,.425*s,[154,124,91],true],
   [.344*s,.452*s,[192,155,114],true]
  ],n,'sandstone',phase);
 }

 // 6) Thick rolled overhanging terracotta rim wrapping cleanly into the
 //    shadowed hollow interior throat down below the soil line.
 const lip=detail>=2?[
  [.343*s,.451*s,[146,80,57],true],
  [.356*s,.469*s,[186,108,78]],
  [.349*s,.488*s,[198,117,86]],
  [.328*s,.496*s,[194,114,83]],
  [.302*s,.489*s,[172,97,70]],
  [.290*s,.460*s,[134,72,51]],
  [.284*s,.412*s,[104,54,38],true]
 ]:[
  [.343*s,.452*s,[166,93,67],true],
  [.354*s,.480*s,[194,113,82]],
  [.316*s,.495*s,[184,105,76]],
  [.286*s,.420*s,[114,60,42],true]
 ];
 emitBand(a,lip,n,'clay',phase,hand);

 // 7) Granular mounded potting soil bed + nestled pebbles.
 emitSoilBed(a,s,detail,phase,next);
}
