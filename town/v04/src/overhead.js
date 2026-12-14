import {Quaternion,Vector3} from '../../../work/node_modules/three/build/three.module.js';
import {block,townIndex} from './overhead-town.js';

// The camera travels along world +Z. Reject groups of adjacent triangles
// first, then intersect the actual triangles, including one-sided awnings.
// A box is never used as a height. Both sides of an opening stay open.
const {min,max,abs}=Math;
function bounds({p,index,step,offsets},reuse){
 const n=index?index.length:p.length/3;
 const out=reuse?.boxes??new Float32Array(Math.ceil(n/block)*4);
 for(let i=0,k=0;i<n;i+=block){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  const end=min(n,i+block),origin=offsets?offsets[k/4]:0;
  if(index)for(let j=i;j<end;j++){
   const a=step*(index[j]+origin),x=p[a],y=p[a+1];
   l=min(x,l);r=max(x,r);b=min(y,b);t=max(y,t);
  }
  else for(let a=i*3;a<end*3;a+=3){
   const x=p[a],y=p[a+1];
   l=min(x,l);r=max(x,r);b=min(y,b);t=max(y,t);
  }
  out[k++]=l;out[k++]=r;out[k++]=b;out[k++]=t;
 }
 // The largest settlement has ~690k triangles. Skip whole streets
 // at once before checking the 32-triangle blocks inside a building.
 const coarse=reuse?.coarse??new Float32Array(Math.ceil(out.length/128)*4);
 for(let j=0,k=0;j<out.length;j+=128){
  const end=min(out.length,j+128);
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(let i=j;i<end;i+=4){
   l=min(l,out[i]);r=max(r,out[i+1]);b=min(b,out[i+2]);t=max(t,out[i+3]);
  }
  coarse[k++]=l;coarse[k++]=r;coarse[k++]=b;coarse[k++]=t;
 }
 return reuse??{boxes:out,coarse};
}

function realFace(shape,a){
 // Each source has its own palette. The road, flower cutouts, water,
 // moss, parapet planting, paving inlays and karst fronds are not solids.
 const {original,finish,stone,trace,motions}=shape;
 if(original){
  const id=original[4*a+3];
  return id!==5&&id!==19&&id!==20;
 }
 if(finish){
  const id=finish[4*a+3];
  if(id===16||id===32)return false;
  if(motions)for(let i=0;i<motions.length;i++){
   const m=motions[i];
   if(a>=m.start&&a<m.end&&(m.kind==='animal'||m.kind==='sheep'||m.kind==='bed'))return false;
  }
 }
 if(stone){
  const id=stone[2*a];return id<200&&(id<15||id>24);
 }
 if(trace)return trace[3*a]<3.66;
 return true;
}
function intersect(shape,x,y,z,top,best,base,unit){
 const {p,index,offsets,step}=shape,n=index?index.length:p.length/3;
 const {boxes,coarse}=shape.blocks??=bounds(shape);
 for(let j=0;j<coarse.length;j+=4){
  if(x<coarse[j]||x>coarse[j+1]||y<coarse[j+2]||y>coarse[j+3])continue;
  const last=min(j*32+128,boxes.length);
  for(let k=j*32;k<last;k+=4){
   if(x<boxes[k]||x>boxes[k+1]||y<boxes[k+2]||y>boxes[k+3])continue;
   const start=k/4*block,origin=offsets?offsets[k/4]:0;
   const end=min(n,start+block);
   for(let i=start;i<end;i+=3){
    const a=step*(index?index[i]+origin:i),b=step*(index?index[i+1]+origin:i+1),c=step*(index?index[i+2]+origin:i+2);
    const ax=p[a],bx=p[b],cx=p[c],ay=p[a+1],by=p[b+1],cy=p[c+1];
    if(x<min(ax,bx,cx)||x>max(ax,bx,cx)||y<min(ay,by,cy)||y>max(ay,by,cy))continue;
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,d=ux*vy-uy*vx;
    if(!d)continue;
    const u=((x-ax)*vy-(y-ay)*vx)/d,v=((y-ay)*ux-(x-ax)*uy)/d;
    if(u< -1e-9||v< -1e-9||u+v>1.000000001)continue;
    const h=base+unit*(p[a+2]+u*(p[b+2]-p[a+2])+v*(p[c+2]-p[a+2]));
    if((top?h>best:h>z&&h<best)&&(!shape.filter||realFace(shape,a/step)))best=h;
   }
  }
 }
 return best;
}

// Only the sails, wheel and turntable have a non-stationary orientation.
// Project the moving part alone, leaving the shared draw buffers untouched.
function rotating(){
 const q=new Quaternion(),v=new Vector3();
 return (shape,turn,pose,base,span)=>{
  const p=shape.p,out=shape.turned??={...shape,p:new Float32Array(p.length),blocks:null};
  if(pose)q.fromArray(pose,4);else q.copy(turn);
  if(out.last?.equals(q)&&pose===out.pose)return out;
  out.pose=pose;
  (out.last??=new Quaternion()).copy(q);
  for(let i=0;i<p.length;i+=shape.step){
   if(pose)v.set((base[0]+span[0]*p[i]/65535)*pose[8],
    (base[1]+span[1]*p[i+1]/65535)*pose[9],(base[2]+span[2]*p[i+2]/65535)*pose[10]);
   else v.fromArray(p,i);
   v.applyQuaternion(q).toArray(out.p,i);
  }
  out.blocks=bounds(out,out.blocks);
  return out;
 };
}

// Name checks are done only once per mesh. The stationary wall and
// field spans use world coordinates and have no bounding sphere.
function identify(m){
 const name=m.name,wall=name.startsWith('Cloudwall ');
 if(wall||name.startsWith('Barley sheaves ')||name.startsWith('Flax gate ')||name.startsWith('Trellis and ties ')){
  const p=m.geometry.attributes.position.array;
  return {x:p[0],y:p[1],id:wall?name.split(' | ')[0]:null};
 }
 return name.startsWith('Roadside ')||name==='Karst limestone'||name==='Painted wayposts'||
  (name.startsWith('wallfoot_')&&!!m.geometry.attributes.finish);
}

// Many flight substeps can share a single draw. Keep only child indices
// between queries, so walking away cannot pin an evicted village or plot.
// The parapet caches up to three meshes for each span. Only the finest
// resident version counts, even when its last draw was a reflection.
function liveMeshes(engine,children){
 const indices=[],walls=new Map(),info=new WeakMap();
 const reach=8;
 let last=-1,length=-1,cx,cy;
 return (x,y)=>{
  const frame=engine.stats?.frame;
  if(frame!=null&&frame===last&&length===children.length&&abs(x-cx)<=reach&&abs(y-cy)<=reach)return indices;
  last=frame;length=children.length;cx=x;cy=y;indices.length=0;walls.clear();
  for(let i=0;i<children.length;i++){
   const m=children[i];
   let entry=info.get(m);
   if(entry===undefined){entry=identify(m);info.set(m,entry)}
   if(!entry)continue;
   if(entry===true){
    const b=m.geometry.boundingSphere,q=m.quaternion;
    if(b&&!q.x&&!q.y&&!q.z&&
      (abs(x-m.position.x-b.center.x)>b.radius+reach||abs(y-m.position.y-b.center.y)>b.radius+reach))continue;
   }else{
    // Eight bays span <60 m, with room for end posts and turrets.
    if(abs(x-entry.x)>88+reach||abs(y-entry.y)>88+reach)continue;
    if(entry.id){
     const j=walls.get(entry.id);
     if(j!==undefined){
      if(m.name>children[indices[j]].name)indices[j]=i;
      continue;
     }
     walls.set(entry.id,indices.length);
    }
   }
   indices.push(i);
  }
  return indices;
 };
}

// Call once after makeView and before its first draw. No update hook,
// additional asset, network read or work on ordinary walking frames.
export function createOverhead(engine){
 const town=townIndex(engine.batch),rotate=rotating();
 const {children}=engine.scene.getObjectByName('Hinterland')??engine.scene;
 const active=liveMeshes(engine,children),cache=new WeakMap();
 function height(x,y,z,top){
  let best=top?-Infinity:Infinity;
  if(top)best=Math.max(best,engine.batch?.atticHeight?.(x,y)??-Infinity);
  if(!Number.isFinite(x+y))return best;
  const list=town(x,y);
  if(list)for(let i=0;i<list.length;i++){
   const {pose,shape,c,s,base,span,rotor}=list[i],dx=x-pose[0],dy=y-pose[1];
   if(rotor){
    best=intersect(rotate(shape,null,pose,base,span),dx,dy,z,top,best,pose[2],1);
    continue;
   }
   const u=((c*dx+s*dy)/pose[8]-base[0])*65535/span[0];
   const v=((c*dy-s*dx)/pose[9]-base[1])*65535/span[1];
   if(u<0||u>65535||v<0||v>65535)continue;
   best=intersect(shape,u,v,z,top,best,pose[2]+pose[10]*base[2],pose[10]*span[2]/65535);
  }
  // Use the live mesh even when hidden by the camera frustum. Replacing
  // a streamed LOD changes the geometry key and releases its old boxes.
  const meshes=active(x,y);
  for(let i=0;i<meshes.length;i++){
   const m=children[meshes[i]],g=m.geometry,a=g.attributes,b=g.boundingSphere;
   const u=x-m.position.x,v=y-m.position.y,q=m.quaternion;
   const spun=q.x!==0||q.y!==0||q.z!==0;
   if(b){
    // A rotating wheel may have its centre off the axle.
    if(spun?u*u+v*v>2*(b.center.lengthSq()+b.radius*b.radius):
      (u-b.center.x)**2+(v-b.center.y)**2>b.radius*b.radius)continue;
   }
   let shape=cache.get(g);
   if(!shape){
    shape={p:a.position.array,index:g.userData.solidStart?g.index.array.subarray(g.userData.solidStart):g.index?.array,step:3,blocks:null,filter:true,
     original:a.original?.array,finish:a.finish?.array,stone:a.stone?.array,
     trace:a.trace?.array,motions:g.userData.motions};
    cache.set(g,shape);
   }
   best=intersect(spun?rotate(shape,q):shape,u,v,z,top,best,m.position.z,1);
  }
  return best;
 }
 function ceiling(x,y,z){return height(x,y,z+1e-7,false)}
 // Each flight substep starts at the end of the preceding one.
 // Reuse that sample only while the same scene frame is current.
 let lastFrame,lastX,lastY,lastCount,lastRoof;
 function roof(x,y){
  const frame=engine.stats?.frame;
  if(frame!=null&&frame===lastFrame&&x===lastX&&y===lastY&&lastCount===children.length)return lastRoof;
  const h=height(x,y,-Infinity,true);
  lastFrame=frame;lastX=x;lastY=y;lastCount=children.length;
  // Walkable surfaces (stairs, decks and thresholds) can sit a few
  // centimetres above the smoothed foot contact used by navigation.
  lastRoof=h>-Infinity&&h>engine.walker.ground(x,y)+.15?h:-Infinity;
  return lastRoof;
 }
 return {ceiling,roof};
}
