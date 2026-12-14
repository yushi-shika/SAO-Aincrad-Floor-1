import * as T from '../../../work/node_modules/three/build/three.module.js';
import {shallows,runs,survey,flight,smooth} from './wildflight-routes.js';
import {flightVertex,flightFragment,plumage} from './wildflight-plumage.js';
import {insectMaterial} from './wildflight-scales.js';
import {insectModel} from './wildflight-insects.js';
import {meadowVisitors} from './wildflight-nectar.js';
import {createPollen} from './wildflight-pollen.js';
import {createShadows} from './wildflight-light.js';

const {sin,cos,abs,sqrt,hypot}=Math;

function fishing(site,time,p,eye){
 const {x,y,bed,span,seed,yaw}=site;
 const t=time+seed*3.47;
 // Pause, stretch towards a ripple, strike once and recover. The two
 // holds straddling the strike are unequal, and the feet never slide.
 const watch=smooth(1.-(hypot(x-eye.x,y-eye.y)-1.6)/1.55);
 const phase=(t+.53*sin(t*.27))%(15.29+seed*.47);
 const lean=.38*smooth((phase-6.)/3.85);
 const jab=smooth((phase-9.91)/.228);
 const recover=smooth((phase-10.34)/1.18);
 const bend=(lean+(.999-lean)*jab)*(1-recover)*(1.-watch);
 // Only the raised neck swivels. Feet, ankle rings and the folded wings
 // stay rooted even during the brief look towards a passing walker.
 const turn=(eye.x-x)*cos(yaw)-(eye.y-y)*sin(yaw);
 p.x=x;p.y=y;p.z=bed+.61*span;p.dx=sin(yaw);p.dy=cos(yaw);
 p.pitch=0;p.bank=0;p.scale=span;p.fan=1;p.trim=0;p.tilt=bend;
 p.arm=(.015*sin(.79*t)+.008*sin(2.16*t)+.052*watch)*(1-bend);
 p.hand=(.016*cos(.92*t)-.036*watch)*(1-bend);
 p.tip=.069*sin(.77*t)+.043*sin(1.497*t)+.273*watch*turn/hypot(turn,.5);
 p.fold=0;
 // Invert the gently varying clock at the instant of contact. The
 // outgoing wave should not follow a head that has already lifted.
 const age=phase-10.094;
 if(watch>=.034||age<=0||age>1.9)return -1;
 let impact=t-age/(1.+.1431*cos(.27*t));
 impact-=(impact-t+age+.53*(sin(.27*impact)-sin(.27*t)))/(1.+.1431*cos(.27*impact));
 p.contact=yaw+.069*sin(.77*impact)+.043*sin(1.497*impact);
 return t-impact;
}

function batch(group,kind,material,capacity,model=plumage){
 const g=model(kind),buf=new T.InstancedInterleavedBuffer(new Float32Array(20*capacity),20).setUsage(T.DynamicDrawUsage);
 for(const [i,name] of ['origin','forward','sideAxis','wing','rudder'].entries()){
  g.setAttribute(name,new T.InterleavedBufferAttribute(buf,4,i*4));
 }
 const mesh=new T.Mesh(g,material),data=buf.array;
 mesh.name='Wildflight / '+kind;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
 mesh.visible=false;mesh.renderOrder=8;group.add(mesh);
 let n=0;
 function add(p,scale,opacity=0){
  data[n++]=p.x;data[n++]=p.y;data[n++]=p.z;data[n++]=scale;
  data[n++]=p.fx;data[n++]=p.fy;data[n++]=p.fz;data[n++]=opacity;
  data[n++]=p.rx;data[n++]=p.ry;data[n++]=p.rz;data[n++]=0;
  data[n++]=p.arm;data[n++]=p.hand;data[n++]=p.tip;data[n++]=p.fold;
  data[n++]=p.fan;data[n++]=p.trim;data[n++]=p.bank;data[n++]=p.tilt;
 }
 function flush(){
  g.instanceCount=n/20;mesh.visible=n>0;
  if(n){buf.clearUpdateRanges();buf.addUpdateRange(0,n);buf.needsUpdate=true}
  n=0;
 }
 return {add,flush,dispose(){group.remove(mesh);g.dispose()}};
}
function basis(p){
 const {pitch,bank,dx,dy}=p,u=cos(pitch),v=sin(pitch),c=cos(bank),s=sin(bank);
 p.fx=dx*u;p.fy=dy*u;p.fz=v;
 p.rx=dy*c+dx*v*s;p.ry=-dx*c+dy*v*s;p.rz=-u*s;
}

export function createWildflight(ctx){
 const {group,U,world,air,shader,forest,craft,villages}=ctx;
 const groups=runs(),p={},sphere=new T.Sphere();
 const material=shader(U,air+flightVertex,flightFragment);
 material.name='Sun and skylight on feathers';
 const swallows=batch(group,'swallow',material,12),egrets=batch(group,'egret',material,10);
 const fishers=batch(group,'fishing',material,6);
 const chitin=insectMaterial(ctx),visitors=meadowVisitors(world);
 const silk=batch(group,'butterfly',chitin,16,insectModel);
 const flies=batch(group,'hoverfly',chitin,8,insectModel);
 const grass=batch(group,'grasshopper',chitin,6,insectModel);
 const pollen=createPollen(ctx);
 let view,observer,day;
 function drawVisitor(p,opacity,type,site){
  if(type!==5){
   if(!site.rose)pollen?.add(site,p,observer,view,day);
   opacity*=day;
   if(opacity<=0)return;
  }
  sphere.center.set(p.x,p.y,p.z);
  sphere.radius=1.52*p.scale;
  if(!view.intersectsSphere(sphere))return;
  basis(p);
  if(type===5)shadows.leaper(p,opacity);
  (type===4?flies:type===5?grass:silk).add(p,p.scale,opacity);
 }
 const shadows=createShadows(ctx);
 const still=[];
 for(const [i,[x,y,yaw]] of shallows.entries()){
  const bed=world.height(x,y),water=world.level(x,y);
  if(!world.water(x,y)||water-bed<.104||water-bed>.205||villages.deck(x,y)||villages.blocked(x,y,1.8)||craft.blocked(x,y,1.8))continue;
  still.push({x,y,yaw,bed,water,seed:i*1.372+.59,span:.843+.039*sin(i*2.375)});
 }

 function show(fr,q,h,eye){
  const t=U.sceneTime.value,mirror=h>=0.;
  const dockMirror=mirror&&abs(h-world.level(1049,1347))<.05&&(eye.x-1044)**2+(eye.y-1340)**2<110**2;
  const field=q===0?49:67,lake=mirror?112:q===0?148:193;
  for(const run of groups){
   const big=run.lake,far=big?lake:field;
   if(mirror&&(!dockMirror||!big))continue;
   if((eye.x-run.x)**2+(eye.y-run.y)**2>(far+run.extent)**2)continue;
   if(run.path===undefined)run.path=survey(ctx,run.points,big,run.fence);
   if(!run.path)continue;
   for(const bird of run.members){
    flight(run,bird,t,eye,p);
    const d2=(p.x-eye.x)**2+(p.y-eye.y)**2+(p.z-eye.z)**2;
    if(d2>far*far)continue;
    const ground=big?world.level(p.x,p.y):world.height(p.x,p.y);
    if(big){
     // Hold the primaries level on a skim. A separated tip must still
     // clear the lake at the bottom of a stroke or on the inside of a turn.
     const safe=smooth((p.z-ground-.93)/.62);
     p.arm=.19+(p.arm-.19)*safe;p.hand=.083+(p.hand-.083)*safe;
     p.tip=-.058+(p.tip+.058)*safe;p.fold*=safe;
    }
    const d=sqrt(d2);
    basis(p);
    sphere.center.set(p.x,p.y,p.z);sphere.radius=1.23*p.scale;
    if(fr.intersectsSphere(sphere)){
     const range=smooth((1.-d/far)*3.11);
     (big?egrets:swallows).add(p,p.scale*range);
    }
    if(!mirror&&d<(big?56:24))shadows.cast(p,ground,big,false,d,fr);
   }
  }
  if(!mirror||dockMirror)for(const site of still){
   const d2=(eye.x-site.x)**2+(eye.y-site.y)**2;
   if(d2>92**2)continue;
   const ripple=fishing(site,t,p,eye),d=sqrt(d2);
   basis(p);sphere.center.set(p.x,p.y,p.z);sphere.radius=1.19;
   if(fr.intersectsSphere(sphere)){
    const scale=p.scale*smooth((92-d)/24);
    p.z=site.water+(p.z-site.water)*scale/p.scale;
    fishers.add(p,scale);
   }
   if(!mirror&&d<51){
    shadows.cast(p,site.water,true,true,d,fr);
    shadows.feet(p,site,eye,d,fr);
    if(ripple>0&&ripple<1.65)shadows.wake(p,site.water,ripple,fr);
   }
  }
  if(!mirror){
   view=fr;observer=eye;
   day=1.-smooth(((U.twilight?.value??0)-.16)/.638);
   visitors(t,eye,drawVisitor);
  }
  pollen?.flush();
  silk.flush();flies.flush();grass.flush();
  swallows.flush();egrets.flush();fishers.flush();shadows.flush();
 }
 function dispose(){
  swallows.dispose();egrets.dispose();fishers.dispose();
  silk.dispose();flies.dispose();grass.dispose();chitin.dispose();
  pollen?.dispose();shadows.dispose();material.dispose();
 }
 return {show,dispose};
}
