// Seven wains for the three squares, rebuilt on the surveyed standing of
// the old props (worldgen/wain/survey.py). Each is one mesh in absolute
// metres. The walking contours, the dirt apron and the people are untouched.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {centres} from './district-centres.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {villageRange} from './village-range.js';
import {wains} from './wain-survey.js';
import {recipes,ledger} from './wain-fittings.js';
import {bed} from './wain-bed.js';
import {runningGear} from './wain-wheels.js';
import {tilt} from './wain-tilt.js';
import {cargo} from './wain-cargo.js';
import {lashings} from './wain-lashing.js';
import {outline} from './wain-far.js';
import {standing} from './wain-standing.js';

const {hypot,min,max,abs,sin,cos,floor,round}=Math;
// Height of the dirt apron under each wain above its district datum, read
// from the mode 5 faces of the shipped stream (worldgen/wain/site.mjs).
export const aprons=[.0125,.0164,.0203,.0125,.0117,.0156,.0156];
// Fine bands leave at these distances from the bounding sphere. Band 0 then
// hands over to four coarse outlines that retire with the village itself.
export const reaches=[110,40,18,8];
const bands=[-4,-3,-2,-1,0,1,2,3];
const smooth=t=>t*t*(3-2*t),unit=t=>min(1,max(0,t));

export function assemble(k,band,i){
 const job=wains[i][5],F=recipes[job],apron=aprons[i];
 const part={k,b:band,F,job,i,apron,open:job==='boards'||job==='timber'};
 outline(part);
 runningGear(k,band,F,i,apron);
 bed(k,band,F,job);
 tilt(part);
 cargo(part);
 lashings(part);
 standing(part);
}

// Sky access, then the share of direct sun kept where no shadow map reaches.
function shelter(x,y,z,open,job){
 let ao=.93;
 const inside=abs(x)<.93&&abs(y)<1.66;
 if(z<.2)ao=min(ao,.62+1.5*z);
 if(z<1.0&&abs(x)<1.2&&abs(y)<1.85)ao=min(ao,.4+.26*unit((abs(x)-.35)/.85)+.1*unit((abs(y)-1.1)/.75));
 else if(z<1.7&&abs(x)<1.37&&abs(abs(y)-1.086)<.86)ao=min(ao,abs(x)<1.2?.62:.84);
 if(inside&&z>1.02&&z<1.62)ao=min(ao,open?.72:.5+.22*unit((abs(y)-.9)/.76));
 if(!open&&z>=1.62&&abs(y)<1.8&&!(job==='clock'&&y<-.12)){
  // Under the tilt, a hand inside the line of the bows. Lighter at the mouths.
  const t=unit((z-1.7)/1.36),half=z<1.7?1.045:1.09*(1-t**2.6)**(1/2.6);
  if(abs(x)<half-.06)ao=min(ao,.58+.2*unit((abs(y)-1.3)/.5));
 }
 return ao;
}

function fit(world,i){
 const [id,u,v,z,yaw,job]=wains[i],[cx,cy]=centres[id],x=cx+u,y=cy+v;
 const marks=[],notes=[],open=job==='boards'||job==='timber';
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
 try{[part]=buildSite({x,y,yaw:0,id:'wain'+i,build},world,2).parts}finally{ledger(null)}
 const {positions:p,rgba,uv}=part;
 // End grain is a finish of the villages' palette that the road kit does
 // not name. Set it before the charts are fitted, round sections after.
 for(const {a,b,kind} of notes)if(kind==='grain'||kind==='rings')for(let j=a;j<b;j++)rgba[4*j+3]=29;
 alignJoinery(p,uv,rgba,part.index);
 // Poles of the sacks and the closed ends of a curtain leave faces without
 // area. Drop them once the charts are fitted, so no pass has to draw them.
 const index=part.index.constructor.from(solid(p,part.index));
 const n=p.length/3,tier=new Uint8Array(n),light=new Uint8Array(n*2),c=cos(yaw),s=sin(yaw);
 const sky=new Float32Array(n);
 for(let j=0,m=0;j<n;j++){
  while(j>=marks[m+1])m++;
  tier[j]=3-bands[m];
  const a=p[3*j],b=p[3*j+1];
  sky[j]=shelter(c*a-s*b,s*a+c*b,p[3*j+2],open,job);
 }
 for(const {a,b,kind,value,o,e,f} of notes){
  // 82..86 identify only the draped linen, leaving every other
  // textile (rolls, flags, bindings) on the standard cloth chart.
  if(kind==='canvas')for(let j=a;j<b;j++)rgba[4*j+3]=80+i;
  else if(kind==='sky')for(let j=a;j<b;j++)sky[j]=min(sky[j],value);
  else if(kind==='lit')for(let j=a;j<b;j++)sky[j]=value;
  else if(kind==='rings')for(let j=a;j<b;j++){
   // Growth rings are centred on the pith of this one log or billet.
   const q=[p[3*j]-o[0],p[3*j+1]-o[1],p[3*j+2]-o[2]];
   uv[2*j]=q[0]*e[0]+q[1]*e[1]+q[2]*e[2];uv[2*j+1]=q[0]*f[0]+q[1]*f[1]+q[2]*f[2];
  }
 }
 for(let j=0;j<n;j++){
  const ao=sky[j];
  light[2*j]=round(255*ao);light[2*j+1]=round(97+128*ao);
  p[3*j]+=x;p[3*j+1]+=y;p[3*j+2]+=z;
  const t=4*j+3;
  switch(rgba[t]){
   case 22:rgba[t]=9;break;
   case 34:rgba[t]=26;break;
   case 35:rgba[t]=21;break;
   case 36:rgba[t]=8;break;
  }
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
// square. cut[4..7] close the structure, ironwork, fastenings and knots.
export function drawRange(cut,weight,band){
 if(weight>=8)return null;
 if(weight>=4)return [0,cut[min(3,7-floor(weight))]];
 if(weight>3)return [0,cut[4]];
 return [cut[3],cut[4+band]-cut[3]];
}
export function wainWeight(d,scale,village){
 let band=-1;
 for(let j=3;j>=0;j--)if(d<reaches[j]*scale){band=j;break}
 if(band<0)return [4+village,-1];
 const t=unit((d/(scale*reaches[band])-.63)/.37);
 return [max(3-band+smooth(t),village>0?4+village:0),band];
}

export function createWains({group,U,world,air,shader}){
 const defines=U.fieldPlates?{VILLAGE_STEPS:1,ROAD_DRESS:1}:{VILLAGE_STEPS:1};
 const counts={};
 const rows=wains.map((_,i)=>{
  const {geometry,cut,id,at}=fit(world,i);
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  const mesh=new T.Mesh(geometry,material);
  const order=counts[id]=(counts[id]??-1)+1;
  mesh.name='Roadside / Market '+id+' wain '+order;
  mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.renderOrder=8;
  mesh.visible=false;group.add(mesh);
  return {mesh,ball:geometry.boundingSphere,cut,uniforms,at};
 });
 function show(fr,q,h,eye){
  const scale=q===0?.694:1;
  for(const {mesh,ball,cut,uniforms,at} of rows){
   const range=hypot(eye.x-at[0],eye.y-at[1]),above=max(0,(eye.z??0)-120);
   const limit=2180+min(2700,above*3);
   // The same test as the settlement that stands around the wain.
   if(range>limit||(h>=0&&(h<=3||range>216))||!fr.intersectsSphere(ball)){mesh.visible=false;continue}
   const village=villageRange(hypot(range,above*.76),false,range,limit);
   const [weight,band]=wainWeight(ball.center.distanceTo(eye)-ball.radius,scale,village);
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
