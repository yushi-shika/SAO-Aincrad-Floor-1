// Standing water inside the surveyed settlements: two village wells and the
// coaching inn's horse trough. Every number below was read from the faces of
// the shipped villages.bin by worldgen/trough-water/survey.mjs (metres, in the
// film's original survey frame; z is absolute). Nothing is inferred from paint.
import {shifts} from './district-centres.js';

export const WELL_SIDES=14;
// Kerb left around the water on the old flat disc, measured from the apothem.
export const KERB=.09;
// The rim of a well stands 1.44 m above the paving, so a walker's eye passes
// only 18 cm above it (poses.mjs). The water therefore stays brim-full, just
// this far under the top of the kerb: any lower and nobody could see it.
export const WELL_DROP=.015;
export const wells=[
 {key:'horunka',kind:16,at:[-2360.955,2643.582],z:9.7422,radius:1.6626,turn:-1.3463,
  skirt:.078,ceiling:2.426,eaves:4.38,posts:3.25,postTurn:-1.2,bucket:[.184,-.006],
  timber:[.104,.051,.017],roofTone:[.19,.092,.047]},
 {key:'medai',kind:16,at:[2345.379,2256.168],z:10.2422,radius:1.7727,turn:-14.6793,
  skirt:.078,ceiling:2.734,eaves:4.67,posts:3.46,postTurn:-14.6,bucket:[.176,-.043],
  timber:[.104,.051,.017],roofTone:[.06,.105,.092]}
];
// Ten square roof posts stand round each well (posts.mjs): half-width.
export const POST=.18;
// Bucket staves hang from the spindle: radius, foot and lip above the disc.
export const bucket={radius:.30,foot:-.023,lip:.379};

// Trough of the junction shelter. Local +x runs east along the trough.
export const trough={key:'join',kind:26,at:[-297.955,7345.494],z:15.3867,
 half:[1.447,.346],      // the face in the pack, let slightly into the boards
 inner:[1.44,.34],       // wetted faces of the end and side boards
 depth:.284,             // water box of stable.py
 freeboard:.204,         // top of the capping above the water
 inlet:[-1.1305,.0625],  // middle of the packed rod's footprint (selection)
 foot:[-1.1286,.0591],   // where its axis meets the water (thread.mjs)
 lean:[-.0078,.0063],    // offset of the axis at the nozzle; it leans over the upper 18 cm
 fall:.441,              // lip of the brass nozzle above the water
 jet:.008,               // packed radius of the thread
 rings:[.006,.03],       // height band of the three retired modelled rings
 // The shelter in the junction's own axes (stable.py), relative to the datum.
 datum:13.2674,ridgeLine:42.56,soffit:6.163,fallNorth:.3992,fallSouth:.4635,
 roofU:[-53.1,-34.9],roofV:[37.55,47.5],site:[-250,7300],
 posts:[[-2.045,.466],[2.045,.466]],postHalf:.145};

export const world=(key,[x,y])=>[x+shifts[key][0],y+shifts[key][1]];

// The same membership test as the GLSL below, for the data audit.
// p is a world-space point, n the unit face normal.
export function classify(key,kind,p,n){
 for(let i=0;i<wells.length;i++){
  const w=wells[i];
  if(key!==w.key||kind!==w.kind)continue;
  const [cx,cy]=world(w.key,w.at),r=Math.hypot(p[0]-cx,p[1]-cy),z=p[2]-w.z;
  if(z>-w.skirt-.012&&z<.012&&r<w.radius+.03)return n[2]>.5?'mouth':n[2]<-.5?'under':'kerb';
 }
 if(key===trough.key&&kind===trough.kind){
  const [cx,cy]=world(trough.key,trough.at),x=p[0]-cx,y=p[1]-cy,z=p[2]-trough.z;
  if(Math.abs(x)<trough.half[0]+.023&&Math.abs(y)<trough.half[1]+.024&&z>-trough.depth-.016&&z<trough.fall+.019){
   if(n[2]>.9&&Math.abs(z)<.004)return 'water';
   if(Math.hypot(x-trough.inlet[0],y-trough.inlet[1])<.04&&z>-.002)return 'thread';
   if(z>.004&&z<trough.rings[1])return 'ring';
   return 'box';
  }
 }
 return null;
}

const f=v=>{const s=(+v).toFixed(5).replace(/0+$/,'');return s.endsWith('.')?s+'0':s};
const v2=a=>'vec2('+a.map(f).join(',')+')';
const v3=a=>'vec3('+a.map(f).join(',')+')';
const wellRow=w=>{
 const [x,y]=world(w.key,w.at),apothem=w.radius*Math.cos(Math.PI/WELL_SIDES);
 return {centre:v3([x,y,w.z]),limit:f((w.radius+.03)**2),rim:f(apothem-KERB),radius:f(w.radius),
  turn:f(w.turn*Math.PI/180),postTurn:f(w.postTurn*Math.PI/180),ceiling:f(w.ceiling),eaves:f(w.eaves),posts:f(w.posts),
  bucket:v2(w.bucket),timber:v3(w.timber),roof:v3(w.roofTone)};
};
const [a,b]=wells.map(wellRow);
const pick=k=>`(site==1?${a[k]}:${b[k]})`;
const [tx,ty]=world(trough.key,trough.at);
const t=trough;
export const troughSites=`
// Measured in worldgen/trough-water/survey.json. 1 and 2 are the wells of
// the western and eastern villages, 3 is the trough of the coaching inn.
const vec3 twWellA=${a.centre},twWellB=${b.centre};
const vec3 twTrough=${v3([tx,ty,t.z])};
const vec2 twHalf=${v2(t.inner)},twInlet=${v2(t.inlet)};
const float twDrop=${f(WELL_DROP)},twDepth=${f(t.depth)},twBoard=${f(t.freeboard)},twFall=${f(t.fall)};
int twSite(vec3 p,float kind){
 if(kind==16.){
  vec3 a=p-twWellA;
  if(a.z>${f(-wells[0].skirt-.012)}&&a.z<.012&&dot(a.xy,a.xy)<${a.limit})return 1;
  a=p-twWellB;
  if(a.z>${f(-wells[1].skirt-.012)}&&a.z<.012&&dot(a.xy,a.xy)<${b.limit})return 2;
 }else if(kind==26.){
  vec3 a=p-twTrough;
  if(abs(a.x)<${f(t.half[0]+.023)}&&abs(a.y)<${f(t.half[1]+.024)}&&a.z>${f(-t.depth-.016)}&&a.z<${f(t.fall+.019)})return 3;
 }
 return 0;
}
vec3 twCentre(int site){return site==1?twWellA:site==2?twWellB:twTrough;}
float twRim(int site){return ${pick('rim')};}
float twTurn(int site){return ${pick('turn')};}
float twCeiling(int site){return ${pick('ceiling')};}
float twEaves(int site){return ${pick('eaves')};}
float twPosts(int site){return ${pick('posts')};}
float twPostTurn(int site){return ${pick('postTurn')};}
vec2 twBucket(int site){return ${pick('bucket')};}
vec3 twTimber(int site){return ${pick('timber')};}
vec3 twRoofTone(int site){return ${pick('roof')};}
// The junction shelter above the trough, in metres from the trough's centre.
// x: time to the boarded soffit along r from o (negative when it is missed).
float twShelter(vec3 o,vec3 r){
 float v=o.y+${f(t.at[1]-t.site[1]-t.ridgeLine)},z=o.z+${f(t.z-t.datum)};
 float best=-1.;
 float north=r.z+${f(t.fallNorth)}*r.y,south=r.z-${f(t.fallSouth)}*r.y;
 if(north>.0001){
  float s=(${f(t.soffit)}-${f(t.fallNorth)}*v-z)/north,w=v+s*r.y;
  if(s>0.&&w>=0.&&w<${f(t.roofV[1]-t.ridgeLine)})best=s;
 }
 if(south>.0001){
  float s=(${f(t.soffit)}+${f(t.fallSouth)}*v-z)/south,w=v+s*r.y;
  if(s>0.&&w<0.&&w>${f(t.roofV[0]-t.ridgeLine)}&&(best<0.||s<best))best=s;
 }
 if(best>0.){
  float u=o.x+best*r.x+${f(t.at[0]-t.site[0])};
  if(u<${f(t.roofU[0])}||u>${f(t.roofU[1])})best=-1.;
 }
 return best;
}
`;
