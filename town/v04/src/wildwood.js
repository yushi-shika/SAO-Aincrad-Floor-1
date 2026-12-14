import * as T from '../../../work/node_modules/three/build/three.module.js';
import {forms,newHare,follow,ease} from './wildwood-track.js';
import {hareCoat} from './wildwood-coat.js';
import {skeleton} from './wildwood-rig.js';
import {furVertex,furFragment,shade} from './wildwood-light.js';

// The closest two clearings are over 97 m apart. Their 38 m display
// ranges cannot overlap even at opposite ends of a 15 m escape line.
// Reuse the same skin, small joint palette and contact patch throughout.
export function createWildwood(ctx){
 const {group,U,air,shader}=ctx;
 const hares=forms.map((form,i)=>newHare(ctx,form,i));
 const pose=skeleton(),form=new T.Vector3(),bounds=new T.Sphere(),coat=hareCoat();
 const rangeFade={value:1},warmth={value:0};
 const material=shader({...U,form:{value:form},joints:{value:pose.joint},warmth,rangeFade},air+furVertex,furFragment);
 material.name='Hare / brindled coat and amber eyes';
 const animal=new T.Mesh(coat,material),shadow=shade(ctx,form);
 animal.name='Wildwood / hare';animal.frustumCulled=false;animal.matrixAutoUpdate=false;
 animal.visible=false;animal.renderOrder=8;group.add(animal);
 function show(fr,q,h,eye){
  animal.visible=shadow.mesh.visible=false;
  if(h>=0)return;
  const time=U.sceneTime.value;
  for(const hare of hares){
   const a=eye.x-hare.cx,b=eye.y-hare.cy;
   if(a*a+b*b>46**2){
    // Reset a deserted form only beyond the range of both the animal
    // and its retreat, never just because the visitor looked away.
    if(hare.bouts&&time-hare.last>18){
     hare.last=Infinity;
    }
    continue;
   }
   follow(ctx,hare,time,eye);
   const {x,y,z,size}=hare;
   form.set(x,y,z);
   bounds.center.set(x,y,z+.246);
   const d=bounds.center.distanceTo(eye);
   if(d>=38.)return;
   bounds.radius=d<21?3.36:.76;
   if(!fr.intersectsSphere(bounds))return;
   pose.pose(hare,time);
   if(d<21)shadow.cast(hare,pose,d);
   bounds.radius=.731*size;
   if(fr.intersectsSphere(bounds)){
    warmth.value=hare.coat;
    rangeFade.value=ease((38-d)/13);
    const radius=d/size*(q===0?1.34:1);
    const range=coat.userData.ranges[radius<8.8?0:radius<16.5?1:2];
    coat.setDrawRange(range[0],range[1]);
    animal.visible=true;
   }
   return;
  }
 }
 function dispose(){
  group.remove(animal);coat.dispose();material.dispose();shadow.dispose();
 }
 return {show,dispose};
}
