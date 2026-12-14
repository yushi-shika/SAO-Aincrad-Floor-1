// The travelling window covers eight metres. Its samples are fixed to the
// landscape, so a wake bends around a turn and is left behind on stopping.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {onPier} from './villages-foot.js';
import {createSpray} from './lacustrine-spray.js';

const {min,max,abs,round,ceil,floor,exp,hypot,sin}=Math;
const clamp=x=>min(1,max(0,x));
const step=1/60;
function rippleField(world,patch,texture,reduced){
 const density=reduced?15:20,n=density*8,cells=n*n;
 let h=new Float32Array(cells),old=new Float32Array(cells);
 const bubbles=new Float32Array(cells),water=new Uint8Array(cells),retention=new Float32Array(cells);
 const surface=new Float32Array(cells);
 const channels=[h,old,bubbles,water],pixels=new Uint8Array(cells*4);
 for(let i=0;i<cells;i++)pixels[4*i]=pixels[4*i+1]=pixels[4*i+3]=128;
 const field=new T.DataTexture(pixels,n,n,T.RGBAFormat,T.UnsignedByteType);
 field.minFilter=field.magFilter=T.LinearFilter;
 field.name='Lake surface underfoot';
 texture.value=field;
 let ix=0,iy=0,basin=NaN;
 const wet=(x,y)=>world.height(x,y)<basin&&!onPier(x,y);
 // The 2-D damped wave equation at a fixed time step. The fastest
 // propagation is 1.64 m/s. Its Courant number stays below .55.
 const k=(1.64*step*density)**2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=min(x,y,n-1-x,n-1-y)/density;
  retention[x+n*y]=.967-.64*(1-clamp(d/.61))**2;
 }
 function centre(x,y,L,restart){
  const a=round(x*density)-n/2,b=round(y*density)-n/2;
  const dx=a-ix,dy=b-iy;
  // Keep the surveyed bank when the swimmer pauses and sets off again.
  const reset=basin!==L||abs(dx)>=n||abs(dy)>=n;
  if(restart&&!reset){h.fill(0);old.fill(0);bubbles.fill(0)}
  if(!reset&&!dx&&!dy)return;
  ix=a;iy=b;basin=L;
  patch.set((ix-.5)/density,(iy-.5)/density,L,1);
  // One contiguous memmove per channel. The wrapped cells are exactly
  // the newly exposed rows and columns; only those need a fresh bed test.
  const shift=dx+dy*n;
  if(!reset)for(const c of channels)c.copyWithin(max(0,-shift),max(0,shift));
  const left=max(0,-dx),right=min(n,n-dx);
  for(let j=0;j<n;j++){
   const full=reset||j+dy<0||j+dy>=n||left>=right;
   for(let i=0;i<n;){
    if(!full&&i===left){i=right;continue}
    const at=i+n*j,x=(ix+i)/density,y=(iy+j)/density;
    h[at]=old[at]=bubbles[at]=0;
    water[at]=Number(wet(x,y));
    i++;
   }
   for(let k=j*n;k<(j+1)*n;k+=n-1)h[k]=old[k]=bubbles[k]=0;
  }
  for(let i=0;i<3;i++){
   channels[i].fill(0,0,n);channels[i].fill(0,cells-n);
  }
 }
 function tick(){
  for(let row=n;row<cells-n;row+=n)for(let i=row+1;i<row+n-1;i++){
   const u=h[i];
   const lap=h[i-1]+h[i+1]+h[i+n]+h[i-n]-4*u;
   old[i]=(u+(u-old[i])*retention[i]+lap*k)*water[i];
   bubbles[i]*=.974;
  }
  const swap=h;h=old;old=swap;
 }
 // A circular depression and its raised rim have zero net volume.
 // Superposition of the moving sources makes the diverging wavefronts.
 function disturb(x,y,radius,push,froth){
  x=x*density-ix;y=y*density-iy;
  const r=radius*density,inv=1/(r*r);
  const a=max(1,ceil(x-r)),b=min(n-2,floor(x+r)),end=min(n-2,floor(y+r));
  for(let j=max(1,ceil(y-r));j<=end;j++){
   const dy=(j-y)**2;
   for(let i=a;i<=b;i++){
    const q=(dy+(i-x)**2)*inv,at=i+n*j;
    if(q>=1||!water[at])continue;
    const w=(1-q)**2;
    h[at]+=push*(1-4*q)*w;
    bubbles[at]=min(1,bubbles[at]+w*froth);
   }
  }
 }
 function upload(fade,fraction){
  patch.w=fade;
  // Between fixed steps, interpolate towards the freely propagating
  // next height. Keep the simulation and the stroke clock untouched.
  let map=h;
  if(fraction>.001){
   for(let row=n;row<cells-n;row+=n)for(let i=row+1;i<row+n-1;i++){
    const u=h[i],lap=h[i-1]+h[i+1]+h[i+n]+h[i-n]-4*u;
    surface[i]=(u+fraction*((u-old[i])*retention[i]+lap*k))*water[i];
   }
   map=surface;
  }
  // Two signed slopes, suspended air and signed height. A neutral texel
  // has exactly zero effect even after repeated movement of the window.
  const scale=127*density;
  for(let i=n+1,j=4*(n+1);i<cells-n-1;i++,j+=4){
   pixels[j]=min(255,max(1,128.5+scale*(map[i-1]-map[i+1])));
   pixels[j+1]=min(255,max(1,128.5+scale*(map[i-n]-map[i+n])));
   pixels[j+2]=255*bubbles[i];
   pixels[j+3]=min(255,max(1,128.5+1270*map[i]));
  }
  field.needsUpdate=true;
 }
 return {tick,centre,disturb,upload,wet,reduced,dispose:()=>{texture.value=null;field.dispose()}};
}

export function createWake(group,U,world,shader,phone){
 const patch=new T.Vector4(0,0,0,0);
 U.wakePatch={value:patch};U.wakeField={value:null};
 let field,spray;
 let lastTime=NaN,lastX=0,lastY=0,lastEye=0,lastStroke=0,wet=false,jumping=false;
 let cx=0,cy=0,level=0,carry=0,foot=0,lastContact=-Infinity,lastEntry=-Infinity;
 let active=false,arm=-1;
 function clear(){
  active=false;patch.w=0;carry=0;foot=0;arm=-1;
  lastContact=lastEntry=-Infinity;
  spray?.clear();
 }
 function swimmer(p,t){
  const {x,y,eye}=p;
  if(p.fly||onPier(x,y)||!Number.isFinite(x+y+eye+t)){
   if(active)clear();
   lastTime=NaN;
   return;
  }
  const dt=t-lastTime,dx=x-lastX,dy=y-lastY;
  const distance=hypot(dx,dy),speed=distance/max(.0001,dt);
  const depth=p.wade>0?p.wade:0,swim=clamp(p.swim||0);
  const L=depth?world.level(x,y):level;
  const contact=depth>0&&L> -1&&eye>L&&!p.airborne;
  const stroke=Number.isFinite(p.stroke)?p.stroke:lastStroke+distance*swim*.37;
  // Still-frame captures can repeat t. A map move, rewind, basin change
  // or return from flight must never connect two positions with a streak.
  if(dt===0&&distance<.0001&&contact===wet)return;
  const cut=!(dt>0&&dt<=.28)||distance>.12+dt*18||active&&contact&&abs(L-level)>.005;
  if(cut){
   if(active)clear();
  }else{
   const moving=contact&&speed>.055;
   const landing=contact&&!wet&&t-lastEntry>.28;
   if(moving||landing){
    lastContact=t;
    if(!active){
     const reduced=phone||U.tier?.value===0;
     if(!field||field.reduced!==reduced){
      field?.dispose();spray?.dispose();
      field=rippleField(world,patch,U.wakeField,reduced);
      spray=createSpray(group,U,shader,reduced,field.wet);
     }
     cx=x;cy=y;level=L;
     field.centre(x,y,L,true);
     active=true;
    }
   }
   if(active&&t-lastContact>=3.12)clear();
   if(active){
    // Let the centre lag a little behind at speed to retain the longer
    // trail, without moving an old ripple as the swimmer turns.
    if(contact){
     const offset=hypot(x-cx,y-cy);
     const f=1-min(exp(-dt/.287),2.03/max(.001,offset));
     cx+=(x-cx)*f;cy+=(y-cy)*f;
     field.centre(cx,cy,level,false);
    }
    const {disturb}=field;
    const vx=dx/dt,vy=dy/dt,fx=dx/max(distance,.00001),fy=dy/max(distance,.00001);
    const drive=clamp(speed/3.6),fast=clamp((speed-3.6)/2.9);
    const strength=clamp(speed/1.29)*(.46+.35*drive+.19*fast)*(.48+.52*clamp(depth/.22));
    // As travel speed approaches the wave speed, successive impulses
    // pile up. Soften the continuous pressure near this resonance.
    const force=strength*(.21+.57*clamp(abs(speed-1.64)/1.96));
    // Interpolate the actual measured travel and stroke, not the camera
    // heading. A single slow frame can contain several simulation steps.
    const stride=min(speed/.446,3.62,1.066+.55*min(2.35,speed)+.292*max(0,speed-2.35))+.65*clamp((speed-5.32)/6.68);
    const delta=stroke>=lastStroke&&stroke-lastStroke<1.5?stroke-lastStroke:0;
    for(carry+=dt;carry>=step-1.e-9;carry-=step){
     field.tick();
     if(!moving||!wet)continue;
     const since=carry-step,at=t-since;
     const px=x-vx*since,py=y-vy*since;
     const phase=stroke-delta*since/dt;
     const cycle=floor(phase+.000001),u=phase-cycle,side=cycle%2?1:-1;
     const reach=.25+(.48+.06*sin(phase*6.28318))*swim;
     // The head piles up a short bow wave. The lower pressure just
     // behind it and two shoulders open the wave towards either side.
     disturb(px+fx*reach,py+fy*reach,.32+.17*swim,(.0043+.0046*drive+.006*fast)*force,.021*strength);
     disturb(px,py,.32+.12*swim,-.0042*force,.072*strength);
     if(swim>.02){
      const s=swim*strength;
      const pull=clamp(u/.64),front=1.11-1.59*pull;
      const out=(.332+.247*sin(pull*3.14159))*side;
      const a=px+fx*front+fy*out,b=py+fy*front-fx*out;
      if(swim>.35&&arm!==cycle){
       if(at-lastEntry>.19){
        disturb(a,b,.347,-.013*s,.79*s);
        spray.cast(a,b,.79*vx+fy*side*.47+fx*.76,.79*vy-fx*side*.47+fy*.76,.10,.65*s,34+17*fast,at);
       }
       arm=cycle;
      }
      if(pull<1){
       const weight=(1-pull)*s;
       disturb(a,b,.251+.043*pull,-.0027*weight,.09*weight);
      }
      for(let sign=-1;sign<=1;sign+=2){
       const lane=.26*sign;
       disturb(px+fy*lane,py-fx*lane,.221,.0038*force*swim,.046*s);
      }
      const kick=.117*sin(phase*9.42478);
      disturb(px-1.21*fx+fy*kick,py-1.21*fy-fx*kick,.337,-.0048*force*swim,.182*s);
     }
     if(swim<.35){
      const before=floor(foot);foot+=stride*step;
      if(floor(foot)!==before){
       const side=before%2?-.164:.164,a=px+.36*fx+side*fy,b=py+.36*fy-side*fx;
       const weight=(1-swim)*strength;
       disturb(a,b,.347,-.016*weight,.44*weight);
       spray.cast(a,b,vx*.47,vy*.47,.087,.43*weight,8+13*drive,at);
      }
     }
    }
    // The first reported contact occurs at t. Advancing that impulse
    // through the preceding airborne interval would lead the droplets.
    if(landing){
     const drop=clamp((lastEye-eye)/dt*.21);
     const power=clamp(.13+.24*drive+.22*clamp(depth/.72)+.29*drop+(jumping?.38:0));
     disturb(x,y,.31+.41*power,-.022*power,.88*power);
     const ahead=field.wet(x+fx*.17,y+fy*.17)?.17:0;
     spray.cast(x+fx*ahead,y+fy*ahead,vx*.91,vy*.91,.19+.25*power,power,14+94*power,t);
     lastEntry=t;foot=0;
    }
    spray.advance(t,level,disturb);
    field.upload(clamp((lastContact+3.12-t)/.72),landing?0:carry/step);
   }
  }
  lastTime=t;lastX=x;lastY=y;lastEye=eye;lastStroke=stroke;
  wet=contact;jumping=p.hops>0;
  if(!contact||swim<.02)arm=-1;
 }
 function show(reflected){spray?.show(reflected)}
 function dispose(){
  clear();field?.dispose();spray?.dispose();
  delete U.wakeField;delete U.wakePatch;
 }
 return {swimmer,show,dispose};
}
