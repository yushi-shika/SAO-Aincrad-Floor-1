// Coaching inn horse trough copper standpipe, forged wrought-iron supports,
// turned cast-brass nozzle with dark hollow bore and weathered mineral scale.
// Replaces only the 142 retired faces (j 28623..28764) of villages.bin ('join')
// without touching the water surface, falling thread, wooden standpost,
// trough boards, collision or packed binaries.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {spoutSite} from './join-spout-survey.js';
import {ledger} from './join-spout-kit.js';
import {assembleSpout} from './join-spout-parts.js';

const {min,max,round,hypot}=Math;

// Three progressive visual stages (metres from the bounding box):
//   0..12 m : full hardware (bolts, pinch nuts, limescale & verdigris crusts)
//   0..36 m : foundry fittings (elbow hubs, hex union nut, stopcock valve)
//   0..120 m: core standpipe, smooth elbows, turned nozzle, dark hollow bore & iron supports
// Each limit is under 0.35 of the previous one so a retiring stage completes
// its dither fade (62..100%) long before the next stage begins to thin.
export const reaches=[120,36,12];
const smooth=t=>t*t*(3-2*t);
const clamp01=t=>min(1,max(0,t));

// Shelter ambient occlusion matched to the surveyed standpost & pipe vertices
// of join (0.34 at grade rising to 0.78 at the upper arm; shadowed under the
// nozzle and beside the post). Direct sun is kept 0 under the roof soffit so
// localSun() supplies angled low-sun lighting consistently with the shelter.
function shelterSky(x,y,z){
 const h=clamp01((z-spoutSite.groundZ)/1.30);
 let ao=0.34+0.44*h;
 // Recessed corner between wooden standpost and trough west end
 if(x<-1.56&&z<0.24)ao*=0.82+0.18*clamp01((x+1.674)/0.11);
 // Subtle under-arm & under-nozzle shadowing
 if(x>-1.22&&z<0.45)ao*=0.78+0.22*clamp01((z-0.418)/0.04);
 return ao;
}

function dropDegenerate(p,index){
 const keep=[];
 for(let t=0;t<index.length;t+=3){
  const a=3*index[t],b=3*index[t+1],c=3*index[t+2];
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
  const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(nx*nx+ny*ny+nz*nz>1e-18)keep.push(index[t],index[t+1],index[t+2]);
 }
 return keep;
}

export function fit(world){
 const [ox,oy,oz]=spoutSite.troughWorld;
 const marks=[],notes=[];
 function build(frame){
  for(let band=0;band<3;band++){
   marks.push(frame.mark());
   assembleSpout(frame,band);
  }
  marks.push(frame.mark());
 }
 ledger(notes);
 let part;
 try{
  [part]=buildSite({x:ox,y:oy,yaw:0,id:'join-spout',build},world,2).parts;
 }finally{
  ledger(null);
 }
 const {positions:p,rgba,uv}=part;
 alignJoinery(p,uv,rgba,part.index);
 const index=part.index.constructor.from(dropDegenerate(p,part.index));
 const n=p.length/3;
 const tier=new Uint8Array(n);
 const light=new Uint8Array(n*2);
 const sky=new Float32Array(n);

 for(let j=0,m=0;j<n;j++){
  while(j>=marks[m+1])m++;
  tier[j]=2-m; // band 0 -> tier 2 (kept farthest), band 1 -> 1, band 2 -> 0 (nearest)
  sky[j]=shelterSky(p[3*j],p[3*j+1],p[3*j+2]);
 }
 for(const {a,b,kind,value} of notes){
  if(kind==='bore'){
   for(let j=a;j<b;j++){
    // Mode 31 bypasses metallic Fresnel clamp in villages-material.js so the
    // recessed bore stays genuinely dark from every angle and hour.
    rgba[4*j+3]=31;
    sky[j]=value;
   }
  }else if(kind==='sky'){
   for(let j=a;j<b;j++)sky[j]=min(sky[j],value);
  }
 }
 for(let j=0;j<n;j++){
  // Map craft.js throat(57) safely to mode 31 if any untagged throat remains.
  if(rgba[4*j+3]===57)rgba[4*j+3]=31;
  light[2*j]=round(255*clamp01(sky[j]));
  light[2*j+1]=0; // under the shelter soffit; localSun() supplies angled daylight
  p[3*j]+=ox;
  p[3*j+1]+=oy;
  p[3*j+2]+=oz;
 }

 const cut=[];
 for(let i=0,m=1;m<marks.length;m++){
  while(i<index.length&&index[i]<marks[m])i+=3;
  cut.push(i);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(light,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(tier,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.userData.solidStart=0;
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 return {geometry,cut,marks};
}

export function spoutWeight(d,scale){
 const r0=reaches[0]*scale;
 if(d>=r0)return [3,-1];
 const tier=d<reaches[2]*scale?2:d<reaches[1]*scale?1:0;
 const t=clamp01((d/(scale*reaches[tier])-.62)/.38);
 return [2-tier+smooth(t),tier];
}

export function drawRange(cut,tier){
 return tier<0?null:[0,cut[tier]];
}

export function createJoinSpout({group,U,world,air,shader}){
 const {geometry,cut}=fit(world);
 const box=geometry.boundingBox;
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 const uniforms=Object.create(U);
 uniforms.villageRange={value:0};
 const material=shader(uniforms,air+villageVertex,villageFragment,defines);
 material.name='Coaching inn copper standpipe and brass spout';
 const mesh=new T.Mesh(geometry,material);
 // 'Roadside / Market ' registers the spout as a shadow caster in the village
 // local sunlight map (villages-architect-light.js).
 mesh.name='Roadside / Market join spout';
 mesh.matrixAutoUpdate=false;
 mesh.frustumCulled=false;
 mesh.renderOrder=8;
 mesh.visible=false;
 group.add(mesh);
 geometry.setDrawRange(0,0);

 function show(fr,q,h,eye){
  const scale=q===0?.72:1;
  const [jx,jy]=spoutSite.joinCentre;
  const range=hypot(eye.x-jx,eye.y-jy);
  if((h>=0&&(h<=3||range>216))||!fr.intersectsBox(box)){
   mesh.visible=false;
   return;
  }
  const d=box.distanceToPoint(eye);
  const [weight,tier]=spoutWeight(d,scale);
  const span=drawRange(cut,tier);
  mesh.visible=!!span&&span[1]>0;
  if(!mesh.visible)return;
  geometry.setDrawRange(span[0],span[1]);
  uniforms.villageRange.value=weight;
 }

 function dispose(){
  group.remove(mesh);
  geometry.dispose();
  material.dispose();
 }

 return {show,dispose};
}
