// Inlays that give two wide pavements a memory: the itinerary rule down
// the main street of Tolbana and the bearing stones about Medai's lake
// seal. See worldgen/market-inlay for the survey of the paving under
// them, the plan and the checks. Each mesh uses the villages' own
// material, so it takes their sun, lamps, rain film and distance haze.
// Nothing here stops a walker or changes the height of the ground: the
// highest stud stands 6 mm over the setts.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {centres} from './district-centres.js';
import {view,meshes,town,ground,lines,northLine} from './market-inlay-plan.js';
import {itinerary,compass} from './market-inlay-forms.js';
const {abs,min,max,round,hypot}=Math;
// One entry to a mesh of the plan: its place and the pieces it builds.
export const sites=Object.entries(meshes).map(([name,{place}])=>{
 const part=name.slice(place.length+1);
 return {name,place,make:(k,pass,log)=>(place==='town'?itinerary:compass)(k,pass,log,part)};
});
// Build one mesh in the passes of the plan. Faces of a later pass follow
// those of an earlier one, so a draw range ends each pass. The pieces are
// laid out about the centre of their town and moved into the world at the
// end: the face charts of the villages' material keep planar coordinates
// under 512 m apart from their other encodings.
export function fit(world,{name,place,make},log){
 const passes=meshes[name].widths.length,marks=[],[X,Y]=centres[place];
 const site=buildSite({x:X,y:Y,yaw:0,id:'market-inlay-'+name,build:k=>{
  const local={...k,face:(points,mat)=>k.face(points.map(q=>[q[0]-X,q[1]-Y,q[2]]),mat)};
  for(let pass=0;pass<passes;pass++){marks.push(k.mark());make(local,pass,log)}
 }},world,2);
 const [{positions:p,rgba,uv,index}]=site.parts;
 const n=p.length/3,band=new Uint8Array(n),light=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0;i<n;i++){
  while(j+1<marks.length&&i>=marks[j+1])j++;
  band[i]=passes-1-j;
 }
 alignJoinery(p,uv,rgba,index);
 for(let i=0;i<p.length;i+=3){p[i]+=X;p[i+1]+=Y}
 for(let f=0;f<index.length;f+=3){
  const a=3*index[f],b=3*index[f+1],c=3*index[f+2];
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,up=abs(nz)/(hypot(nx,ny,nz)||1);
  // An open street: the whole sky on a top, a little less in an arris.
  // The sun is left open, for the towns' own shadow map to close.
  for(const v of [a,b,c]){light[2*v/3]=round(255*(up>.9?.93:.8));light[2*v/3+1]=255}
 }
 for(let i=0,j=1;i<index.length&&j<marks.length;i+=3)while(j<marks.length&&index[i]>=marks[j]){cut.push(i);j++}
 // cut[t] ends pass t. A pass with nothing in it ends where it began.
 while(cut.length<passes)cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(light,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,cut};
}
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
// How much of each pass to draw from an eye: [last pass begun, how far it
// has thinned]. box: bounds of the mesh. z: its ground. run: for a mesh
// whose pieces all lie along one line, the ends of that line; else null.
export function passesInView(eye,box,z,widths,run,lite=false){
 let cx=min(box.max.x,max(box.min.x,eye.x)),cy=min(box.max.y,max(box.min.y,eye.y)),lengthwise=0;
 if(run){
  // The nearest point of the line itself, not of its box: the street
  // does not run square to the map.
  const [a,b]=run,ux=b[0]-a[0],uy=b[1]-a[1],L=hypot(ux,uy);
  const t=min(1,max(0,((eye.x-a[0])*ux+(eye.y-a[1])*uy)/(L*L)));
  cx=a[0]+t*ux;cy=a[1]+t*uy;
  const far=hypot(cx-eye.x,cy-eye.y);
  // Seen from beyond an end the line points at the eye, and shows its
  // whole width across the view. Seen from abeam it is squeezed.
  if(far>1e-6)lengthwise=abs((cx-eye.x)*ux+(cy-eye.y)*uy)/(far*L);
 }
 const flat=hypot(cx-eye.x,cy-eye.y),height=max(view.eye,abs((eye.z??z+1.62)-z)),d=hypot(flat,height);
 if(d>=view.far)return [-1,1];
 // Radians covered by one metre of width lying on the ground.
 const squeezed=height/(d*d),unit=squeezed+(1/d-squeezed)*lengthwise;
 const px=(lite?view.lite:view.pixels)*unit,leaving=1-ease((d/view.far-.7)/.3);
 let last=-1,thin=1;
 for(let i=0;i<widths.length;i++){
  let open=ease((px*widths[i]-view.gone)/(view.whole-view.gone));
  if(i===0)open=min(open,leaving);
  if(open<=0)break;
  last=i;thin=1-open;
  if(open<1)break;
 }
 return [last,thin];
}
// The line the rule lies along, from its last station to the tower's.
export const ruleRun=[town.plan(0,lines[2].path[2][1]),town.plan(0,northLine.path[1][1])];
// peopleShade: set once villages-material.js shades MARKET_INLAY faces with
// roadlifeLight, as it does the setts (see the README). Without it the
// inlays share the villages' compiled program and take no passer's shadow.
export function createMarketInlay({group,U,world,air,shader},{peopleShade=false}={}){
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 if(peopleShade)defines.MARKET_INLAY=1;
 const parts=sites.map(site=>{
  const {geometry,cut}=fit(world,site),{widths,along}=meshes[site.name];
  // The same program and dithered fade as the town about it.
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  material.name='Paving inlay, '+site.name;
  // The tops lie 3 to 6 mm over the setts. Hold them in front of the
  // paving where the depth buffer can no longer tell the two apart.
  material.polygonOffset=true;material.polygonOffsetFactor=-.5;material.polygonOffsetUnits=-2;
  const mesh=new T.Mesh(geometry,material);
  // Not a 'Roadside / Market' name: a flat inlay casts no shadow.
  mesh.name='Paving inlay '+site.name;
  mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
  mesh.renderOrder=8;group.add(mesh);
  geometry.setDrawRange(0,0);
  return {mesh,geometry,material,uniforms,cut,widths,box:geometry.boundingBox,z:ground[site.place],run:along?ruleRun:null};
 });
 function show(fr,q,h,eye){
  for(const {mesh,geometry,uniforms,cut,widths,box,z,run} of parts){
   // Never in the mirrored pass: the inlay is the floor of the reflection.
   const [last,thin]=h<0?passesInView(eye,box,z,widths,run,q===0):[-1,1];
   mesh.visible=last>=0&&fr.intersectsBox(box);
   if(!mesh.visible)continue;
   geometry.setDrawRange(0,cut[last]);
   uniforms.villageRange.value=widths.length-1-last+thin;
  }
 }
 function dispose(){
  for(const {mesh,geometry,material} of parts){group.remove(mesh);geometry.dispose();material.dispose()}
 }
 return {show,dispose};
}
