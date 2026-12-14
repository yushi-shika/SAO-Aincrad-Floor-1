// The sawyers' stock on Horunka's square, rebuilt on the surveyed standing
// of the old props (worldgen/market-sawmill/survey.mjs): two decks of round
// timber and a stack of boards in stick. Each is one mesh in absolute
// metres. The walking contours, the paving and the people are untouched.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {centres} from './district-centres.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {villageRange} from './village-range.js';
import {yards} from './market-sawmill-survey.js';
import {ledger,clamp} from './market-sawmill-kit.js';
import {logs,deck,bearer} from './market-sawmill-logs.js';
import {boards,stackShelter} from './market-sawmill-boards.js';

const {hypot,min,max,abs,sin,cos,floor,round}=Math;
// Fine bands leave at these distances from the bounding sphere. Band 0 then
// hands over to four coarse outlines that retire with the village itself.
// The stack's courses are 75 mm apart: they hand over sooner, before the
// gaps between them fall under a pixel and shimmer on the walk.
export const reaches=[110,40,18,8],stackReaches=[70,40,18,8];
const bands=[-4,-3,-2,-1,0,1,2,3];
const smooth=t=>t*t*(3-2*t);

export function assemble(k,band,i){
 const job=yards[i][5],part={k,b:band,job,i};
 if(job==='stack')boards(part);else logs(part);
}

// Sky access in a deck: open on the outside of the pyramid, dark in the
// valleys between the sticks and under them.
function deckShelter(job,x,y,z){
 const d=deck(job),half=1.9-.62*max(0,z-.69);
 const depth=min(half-abs(x),d.top-z);
 let ao=.93-.5*smooth(clamp((depth-.05)/.37));
 if(z<.75)ao=min(ao,.42+.75*max(0,z));
 return ao;
}

function fit(world,i){
 const [id,u,v,z,yaw,job]=yards[i],[cx,cy]=centres[id],x=cx+u,y=cy+v;
 const marks=[],notes=[];
 function build(frame){
  const k=frame.frame(0,0,0,yaw);
  for(const band of bands){
   marks.push(frame.mark());
   assemble(k,band,i);
  }
  marks.push(frame.mark());
 }
 ledger(notes);
 let part;
 try{[part]=buildSite({x,y,yaw:0,id:'sawmill'+i,build},world,2).parts}finally{ledger(null)}
 const {positions:p,rgba,uv}=part;
 // End grain is a finish of the villages' palette that the road kit does
 // not name. Set it before the charts are fitted, round sections after.
 for(const {a,b,kind} of notes)if(kind==='grain'||kind==='rings')for(let j=a;j<b;j++)rgba[4*j+3]=29;
 alignJoinery(p,uv,rgba,part.index);
 const index=part.index.constructor.from(solid(p,part.index));
 const n=p.length/3,tier=new Uint8Array(n),light=new Uint8Array(n*2),c=cos(yaw),s=sin(yaw);
 const sky=new Float32Array(n);
 for(let j=0,m=0;j<n;j++){
  while(j>=marks[m+1])m++;
  tier[j]=3-bands[m];
  const a=p[3*j],b=p[3*j+1],lx=c*a-s*b,ly=s*a+c*b;
  sky[j]=bands[m]<0?.86:job==='stack'?stackShelter(lx,ly,p[3*j+2]):deckShelter(job,lx,ly,p[3*j+2]);
 }
 for(const {a,b,kind,value,o,e,f} of notes){
  if(kind==='sky')for(let j=a;j<b;j++)sky[j]=min(sky[j],value);
  else if(kind==='lit')for(let j=a;j<b;j++)sky[j]=value;
  else if(kind==='rings')for(let j=a;j<b;j++){
   // Growth rings are centred on the pith of this one stick.
   const q=[p[3*j]-o[0],p[3*j+1]-o[1],p[3*j+2]-o[2]];
   uv[2*j]=q[0]*e[0]+q[1]*e[1]+q[2]*e[2];uv[2*j+1]=q[0]*f[0]+q[1]*f[1]+q[2]*f[2];
  }
 }
 for(let j=0;j<n;j++){
  const ao=sky[j];
  light[2*j]=round(255*ao);light[2*j+1]=round(97+128*ao);
  p[3*j]+=x;p[3*j+1]+=y;p[3*j+2]+=z;
 }
 // First index of each band. An empty band shares its neighbour's start.
 const cut=[];
 for(let j=0,m=1;m<marks.length;m++){
  while(j<index.length&&index[j]<marks[m])j+=3;
  cut.push(j);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(light,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(tier,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 // Projection, ceilings and the night survey take the true shape only.
 geometry.userData.solidStart=cut[3];
 geometry.computeBoundingSphere();
 return {geometry,cut,id,at:[cx,cy]};
}

function solid(p,index){
 const keep=[];
 for(let t=0;t<index.length;t+=3){
  const a=3*index[t],b=3*index[t+1],c=3*index[t+2];
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  if(x*x+y*y+z*z>1e-18)keep.push(index[t],index[t+1],index[t+2]);
 }
 return keep;
}

// cut[0..3] close the outlines kept to 1620, 904, 514 and 292 m from the
// square. cut[4..7] close the structure, fittings, marks and slivers.
export function drawRange(cut,weight,band){
 if(weight>=8)return null;
 if(weight>=4)return [0,cut[min(3,7-floor(weight))]];
 if(weight>3)return [0,cut[4]];
 return [cut[3],cut[4+band]-cut[3]];
}
export function sawmillWeight(d,scale,village,reach=reaches){
 let band=-1;
 for(let j=3;j>=0;j--)if(d<reach[j]*scale){band=j;break}
 if(band<0)return [4+village,-1];
 const t=clamp((d/(scale*reach[band])-.63)/.37);
 return [max(3-band+smooth(t),village>0?4+village:0),band];
}

export function createMarketSawmill({group,U,world,air,shader}){
 const defines=U.fieldPlates?{VILLAGE_STEPS:1,ROAD_DRESS:1}:{VILLAGE_STEPS:1};
 const rows=yards.map((yard,i)=>{
  const {geometry,cut,id,at}=fit(world,i);
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Roadside / Market '+id+' sawmill '+yard[5];
  mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.renderOrder=8;
  mesh.visible=false;group.add(mesh);
  return {mesh,ball:geometry.boundingSphere,cut,uniforms,at,reach:yard[5]==='stack'?stackReaches:reaches};
 });
 function show(fr,q,h,eye){
  const scale=q===0?.694:1;
  for(const {mesh,ball,cut,uniforms,at,reach} of rows){
   const range=hypot(eye.x-at[0],eye.y-at[1]),above=max(0,(eye.z??0)-120);
   const limit=2180+min(2700,above*3);
   // The same test as the settlement that stands around the timber.
   if(range>limit||(h>=0&&(h<=3||range>216))||!fr.intersectsSphere(ball)){mesh.visible=false;continue}
   const village=villageRange(hypot(range,above*.76),false,range,limit);
   const [weight,band]=sawmillWeight(ball.center.distanceTo(eye)-ball.radius,scale,village,reach);
   const span=drawRange(cut,weight,band);
   mesh.visible=!!span&&span[1]>0;
   if(!mesh.visible)continue;
   mesh.geometry.setDrawRange(span[0],span[1]);
   uniforms.villageRange.value=weight;
  }
 }
 function dispose(){
  for(const {mesh} of rows){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
  rows.length=0;
 }
 return {show,dispose};
}
