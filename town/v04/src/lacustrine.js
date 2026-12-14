// One survey, shared by the render and sound layers. A stand is culled as
// a cell, then by actual distance to each root. Only visible instances are
// transferred, with identical transforms in the main and mirrored cameras.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {shoreSurvey} from './lacustrine-survey.js';
import {bankHorizon,shoreTrees,canopyVertex,canopyFragment} from './lacustrine-horizon.js';
import {drawForm} from './lacustrine-forms.js';
import {lakeVertex,lakeFragment,smallVertex,smallFragment} from './lacustrine-light.js';
import {drawPadBlossomForm,padBlossomVertex,padBlossomFragment} from './pad-blossom.js';
import {createLakeLeafField} from './lake-wind-leaves.js';
import {lakeHatches} from './lake-hatches.js';
import {createWake} from './lacustrine-wake.js';
export {lakeWater,lakeFloor} from './lacustrine-water.js';

const kinds=['plume','typha','sedge','flag','iris','pad','bloom','snag','litter','darter','willow','rings','motes','fry','shade','contact','twigs','woodland'];
const willow=kinds.indexOf('willow'),effect=kinds.indexOf('rings');
const shade=kinds.indexOf('shade'),contact=kinds.indexOf('contact'),twigs=kinds.indexOf('twigs');
const woods=kinds.indexOf('woodland');
// Near, middle, final cutoff and outer fade span (metres). Individual leaves
// give way to a lighter stand across a complementary dither band first.
const limits=[
 [10,39,153,32],[11,42,161,32],[10,36,148,32],[8,29,77,20],[12,37,56,18],
 [10,39,85,20],[11,54,54,18],[16,68,68,20],[7,22,22,10],[16,16,16,8],[8,46,185,32],
 [44,44,44,0],[16,16,16,0],[15,15,15,0],[29,29,29,0],[35,35,35,0],[28,28,28,0]
];
const reaches=[2.53,2.53,2.57,1.4,1.54,.34,.25,2.2,1.33,1.94,2.82,1.7,2.74,1.69];
const {floor,abs,min,sqrt}=Math;
const stride=12,tile=20;
function ramp(x,a,b){
 if(x<=a)return 0;
 if(x>=b)return 1;
 const t=(x-a)/(b-a);
 return t*t*(3-2*t);
}
function bucket(group,material,i,lod){
 const name=kinds[i],raw=drawPadBlossomForm(name,lod);
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(raw.points,3));
 g.setAttribute('pattern',new T.Float32BufferAttribute(raw.surface,3));
 g.setIndex(new T.Uint16BufferAttribute(raw.index,1));
 if(i<effect){
  g.setAttribute('tint',new T.Uint8BufferAttribute(raw.ink,3,true));
  g.computeVertexNormals();
 }
 const mesh=new T.Mesh(g,material);
 mesh.name='Littoral '+name+' '+lod;
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;
 mesh.renderOrder=i<effect||i===woods?10:i>=shade?11:12;
 group.add(mesh);
 const step=i<effect?stride+2:stride;
 let stream,written=0;
 function allocate(size){
  const old=stream;
  stream=new T.InstancedInterleavedBuffer(new Float32Array(size),step).setUsage(T.DynamicDrawUsage);
  if(old){
   stream.array.set(old.array);
   g.dispose();
  }
  g.setAttribute('root',new T.InterleavedBufferAttribute(stream,4,0));
  g.setAttribute('habit',new T.InterleavedBufferAttribute(stream,4,4));
  g.setAttribute('bank',new T.InterleavedBufferAttribute(stream,4,8));
  if(i<effect)g.setAttribute('fade',new T.InterleavedBufferAttribute(stream,2,12));
 }
 allocate(step*(i===shade?256:lod===2?512:128));
 return {
  add(src,first,lo=0,hi=1){
   if(written===stream.array.length)allocate(written*2);
   const dest=stream.array;
   for(let q=0;q<stride;q++)dest[written++]=src[first+q];
   if(i<effect){dest[written++]=lo;dest[written++]=hi}
  },
  finish(){
   g.instanceCount=written/step;
   mesh.visible=written>0;
   if(written){
    stream.clearUpdateRanges();stream.addUpdateRange(0,written);stream.needsUpdate=true;
   }
   written=0;
  },
  dispose(){group.remove(mesh);g.dispose()}
 };
}
export function createLakes({group,U,world,air,shader}){
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const hatches=lakeHatches(U),wake=createWake(group,U,world,shader,phone),leafRipples=createLakeLeafField(U);
 const rows=new Map(),stems=[];
 let reedCount=0;
 const edges=shoreSurvey(world,(name,x,y,z,angle,w,h,age,L,gx,gy,site,phase)=>{
  const i=kinds.indexOf(name);
  if(i<3&&reedCount++%5===0)stems.push(x,y,z+h*.7);
  const ix=floor(x/tile),iy=floor(y/tile),key=ix*4096+iy;
  let cell=rows.get(key);
  if(!cell){
   const cx=(ix+.5)*tile,cy=(iy+.5)*tile;
   const sphere=new T.Sphere(new T.Vector3(cx,cy,L+.68),18.2);
   rows.set(key,cell={cx,cy,L,sphere,items:[]});
  }
  cell.items.push(i,x,y,z,angle,w,h,age,L,gx,gy,site+i*3,phase);
 });
 let trees,canopy;
 const littoral={edges,reeds:new Float32Array(stems),
  shapeWater:(points,soil)=>bankHorizon(world,edges,points,soil),
  trees:survey=>{trees=shoreTrees(survey,edges)}};
 world.littoral=littoral;
 const cells=Array.from(rows.values());
 for(const cell of cells)cell.items=new Float32Array(cell.items);
 const ownScale=!U.littoralScale;
 const littoralScale=U.littoralScale||(U.littoralScale={value:1});
 const plants=shader(U,air+padBlossomVertex,padBlossomFragment);
 const detail=shader(U,air+smallVertex,smallFragment);
 plants.name='Wetland leaves, seedheads and driftwood';
 detail.name='Reed shadows, pond fry and moving water';
 detail.transparent=true;detail.depthWrite=false;detail.forceSinglePass=true;
 detail.polygonOffset=true;detail.polygonOffsetFactor=-.12;detail.polygonOffsetUnits=-1;
 const lots=[],ball=new T.Sphere();
 function place(i,lod,data,first,lo=0,hi=1){
  const code=i*3+lod;
  let dst=lots[code];
  if(!dst)lots[code]=dst=bucket(group,i===woods?canopy:i>=effect?detail:plants,i,lod);
  dst.add(data,first,lo,hi);
 }
 function drawWoodland(fr,eye,scale){
  const range2=(322*scale)**2;
  const panel=U.lakePanel?.value;
  for(let k=0;k<trees.length;k+=stride){
   const x=trees[k],y=trees[k+1],z=trees[k+2],r=trees[k+4],h=trees[k+5],L=trees[k+7];
   const dx=eye.x-x,dy=eye.y-y,D=dx*dx+dy*dy,altitude=eye.z-L;
   if(altitude<.04||altitude>42||D>range2||D<9)continue;
   const forward=dx*trees[k+8]+dy*trees[k+9];
   if(forward<trees[k+10]+.46)continue;
   ball.center.set(x,y,L-z-h*.5);
   ball.radius=1.61*r+.57*h;
   if(!fr.intersectsSphere(ball))continue;
   // Skip trees whose image would be projected entirely onto a dry
   // headland, onto the next bay, or into the active pier reflection.
   const f=(z+h*.65)/(altitude+z+h*.65);
   const a=x+dx*f,b=y+dy*f;
   if(panel?.w>=1&&((a-panel.x)**2+(b-panel.y)**2)*panel.z*panel.z<.314)continue;
   const depth=L-world.height(a,b);
   if(depth<=0||abs(world.level(a,b)-L)>.001)continue;
   // Feather at a headland and at the current tier's draw distance.
   trees[k+11]=Math.min(1,depth*4.5,forward-trees[k+10]-.46,(1-D/range2)*2.7);
   if(!canopy){
    canopy=shader(U,air+canopyVertex,canopyFragment);
    canopy.name='Reflected woodland';
    canopy.transparent=true;canopy.depthWrite=false;canopy.forceSinglePass=true;
    canopy.polygonOffset=true;canopy.polygonOffsetFactor=-.1;canopy.polygonOffsetUnits=-1;
   }
   place(woods,0,trees,k);
  }
 }
 function show(fr,q,h,eye){
  const reflected=h>=0,low=q===0;
  wake.show(reflected);
  leafRipples.update(cells,eye,reflected);
  const scale=reflected?.58:phone?(low?.6:.78):low?.75:1;
  littoralScale.value=scale;
  hatches.begin(U.sceneTime?.value??0,scale);
  const range=(185*scale+19)**2;
  for(let k=0;k<cells.length;k++){
   const cell=cells[k];
   if((eye.x-cell.cx)**2+(eye.y-cell.cy)**2>range||
     reflected&&abs(h-cell.L)>.02||!fr.intersectsSphere(cell.sphere))continue;
   const data=cell.items;
   for(let p=0;p<data.length;p+=stride+1){
    const i=data[p];
    if(reflected&&(i>7&&i!==willow||i===5))continue;
    const x=data[p+1],y=data[p+2],z=data[p+3];
    const squared=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
    const [near,mid,end,fadeSpan]=limits[i];
    const outer=scale*end;
    if(squared>=outer*outer)continue;
    ball.center.set(x,y,z+(i<5||i===willow?.61:0));
    ball.radius=reaches[i];
    if(!fr.intersectsSphere(ball))continue;
    if(i===effect){
     hatches.add(x,y,data[p+5],data[p+7],data[p+12],squared);
     continue;
    }
    if(i>effect){
     place(i,0,data,p+1);
     continue;
    }
    const dist=sqrt(squared);
    const fade=1-ramp(dist,outer-min(outer*.45,fadeSpan),outer);
    if(fade<=.001)continue;
    if(reflected){
     place(i,2,data,p+1,0,fade);
     continue;
    }
    // Keep the outer cull fixed, stagger each stand's LOD centre, and
    // crossfade neighbouring meshes with complementary dither intervals.
    const split=scale*(.906+.188*data[p+12]);
    let placed=false;
    if(near<mid){
     const c0=near*split,h0=near*.22*scale;
     if(dist<c0+h0){
      const cut=(1-ramp(dist,c0-h0,c0+h0))*fade;
      if(cut<=.001)place(i,1,data,p+1,0,fade);
      else if(fade-cut<=.001)place(i,0,data,p+1,0,fade);
      else{
       place(i,0,data,p+1,0,cut);
       place(i,1,data,p+1,cut,fade);
      }
      placed=true;
     }
    }else{
     place(i,0,data,p+1,0,fade);
     placed=true;
    }
    if(!placed){
     if(mid<end){
      const c1=mid*split,h1=mid*.16*scale;
      if(dist<c1+h1){
       const cut=(1-ramp(dist,c1-h1,c1+h1))*fade;
       if(cut<=.001)place(i,2,data,p+1,0,fade);
       else if(fade-cut<=.001)place(i,1,data,p+1,0,fade);
       else{
        place(i,1,data,p+1,0,cut);
        place(i,2,data,p+1,cut,fade);
       }
      }else{
       place(i,2,data,p+1,0,fade);
      }
     }else{
      place(i,1,data,p+1,0,fade);
     }
    }
    if((i<5||i===willow)&&squared<(29*scale)**2)place(shade,0,data,p+1);
    else if((i===5||i===6)&&squared<(35*scale)**2)place(contact,0,data,p+1);
    else if(i===7&&squared<(28*scale)**2)place(twigs,0,data,p+1);
   }
  }
  hatches.finish();
  if(trees&&!reflected)drawWoodland(fr,eye,scale);
  for(let k=0;k<lots.length;k++)lots[k]?.finish();
 }
 function dispose(){
  wake.dispose();leafRipples.dispose();hatches.dispose();
  for(const lot of lots)lot?.dispose();
  plants.dispose();detail.dispose();canopy?.dispose();trees=null;
  if(world.littoral===littoral)delete world.littoral;
  if(ownScale&&U.littoralScale===littoralScale)delete U.littoralScale;
  cells.length=0;lots.length=0;
 }
 // Low wrack and flexible stems leave a swimmer free to land on either bank.
 function blocked(x,y,r){return false}
 return {show,dispose,blocked,swimmer:wake.swimmer};
}
