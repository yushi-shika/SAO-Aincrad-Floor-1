import * as T from '../../../work/node_modules/three/build/three.module.js';
import {courts} from './forecourts.js';

const {min,max,floor}=Math;
function layer(size,compare){
 const side=size*2;
 const map=new T.DepthTexture(side,side,T.UnsignedIntType);
 if(compare){map.compareFunction=T.LessEqualCompare;map.magFilter=map.minFilter=T.LinearFilter}
 return new T.WebGLRenderTarget(side,side,{depthTexture:map,format:T.RedFormat,type:T.UnsignedByteType,
  magFilter:T.NearestFilter,minFilter:T.NearestFilter,generateMipmaps:false,stencilBuffer:false});
}
function paint(renderer,rt,i,cast,camera){
 const half=rt.width>>1;
 rt.viewport.set((i&1)*half,(i>>1)*half,half,half);
 rt.scissor.copy(rt.viewport);rt.scissorTest=true;
 renderer.setRenderTarget(rt);renderer.clear();renderer.render(cast,camera);
}
function apron(tile,site){
 const a=site.yaw,b=courts[site.id];
 if(b)tile.set(Math.cos(a),Math.sin(a),b[0],b[1]);
 else tile.set(1,0,0,0);
}
// A fixed four-cell atlas keeps separately modelled plots lit when the
// nearest work yard changes. No other texture unit and no composite pass.
// A static plot retains its cell across a change of order or viewing angle.
export function shadowYards(U){
 const tiles=Array.from({length:4},(_,i)=>({
  i,row:null,cast:new T.Scene(),matrix:new T.Matrix4(),tick:-1,
  sun:new T.Vector3(),plot:new T.Vector4(0,0,0,0),paving:new T.Vector4()
 }));
 U.yardSun={value:null};U.yardTop={value:null};
 U.yardCentre={value:new T.Vector4(0,0,0,0)};
 U.yardMatrix={value:new T.Matrix4()};
 U.court={value:new T.Vector4(1,0,0,0)};
 U.yardPlots={value:tiles.map(a=>a.plot)};
 U.yardPaving={value:tiles.map(a=>a.paving)};
 U.yardProject={value:tiles.map(a=>a.matrix)};
 const focus=new T.Vector3(),sunCamera=new T.OrthographicCamera(-32,32,32,-32,.1,160);
 const top=new T.OrthographicCamera(-32,32,32,-32,0,96);
 top.up.set(0,1,0);sunCamera.up.set(0,0,1);
 let sunTarget,topTarget,lastQuality=-1,idle=0;
 const near=[];
 function use(slot,range){
  slot.range=range;
  near.push(slot);
 }
 function draw(renderer,q,t,handheld){
  near.sort((a,b)=>a.range-b.range);
  const closest=near[0],cut=Math.min(100,(near[4]?.range??118)-.00001);
  if(near.length>4)near.length=4;
  const old=renderer.getRenderTarget();
  let changed=false;
  // Do not keep two full shadow atlases after leaving the workshops.
  // Wait through brief gaps and turns to avoid repeated reallocation.
  idle=closest?0:idle+1;
  if(!sunTarget||(closest&&lastQuality!==q)||(!closest&&lastQuality!==-1&&idle>120)){
   sunTarget?.dispose();topTarget?.dispose();
   const cap=renderer.capabilities.maxTextureSize>>1;
   const n=!closest?2:handheld?[608,768,896,1024][q]:[832,1024,1344,1536][q];
   sunTarget=layer(min(cap,n),true);
   topTarget=layer(min(cap,!closest?2:handheld?312:512),false);
   U.yardSun.value=sunTarget.depthTexture;U.yardTop.value=topTarget.depthTexture;
   lastQuality=closest?q:-1;
   // Bind valid comparison samplers even on an empty start in the city.
   renderer.setRenderTarget(sunTarget);renderer.clear();
   renderer.setRenderTarget(topTarget);renderer.clear();
   changed=true;
   for(const tile of tiles){tile.row=null;tile.cast.clear()}
  }
  U.yardCentre.value.w=0;U.court.value.set(1,0,0,0);
  for(const tile of tiles)if(!near.includes(tile.row)){
   tile.row=null;tile.plot.w=0;tile.paving.z=0;
   if(tile.cast.children.length)tile.cast.clear();
  }
  for(const row of near){
   const site=row.site,{x,y}=site,z=row.z;
   let tile=tiles.find(a=>a.row===row);
   const fresh=!tile||tile.covers!==row.covers;
   if(fresh){
    tile??=tiles.find(a=>!a.row);
    tile.cast.clear();tile.row=row;tile.covers=row.covers;tile.cast.userData.plot=site.id;
    for(const {copy} of row.parts)tile.cast.add(copy);
    if(row.covers)for(const cover of row.covers)tile.cast.add(cover);
    apron(tile.paving,site);
    top.position.set(x,y,z+64);top.lookAt(x,y,z);top.updateMatrixWorld();
    paint(renderer,topTarget,tile.i,tile.cast,top);changed=true;
   }
   const f=max(0,min(1,(cut-row.range)/26)),w=f*f*(3.-2.*f);
   tile.plot.set(x,y,z,w);
   const tick=floor(t*(handheld?12:21));
   const newSun=fresh||tile.sun.distanceToSquared(U.sun.value)>.0000024;
   if(newSun||row.animated&&tile.tick!==tick){
    if(newSun)tile.sun.copy(U.sun.value);
    focus.set(x,y,z+5);
    sunCamera.position.copy(focus).addScaledVector(tile.sun,76);
    sunCamera.lookAt(focus);sunCamera.updateMatrixWorld();
    tile.matrix.multiplyMatrices(sunCamera.projectionMatrix,sunCamera.matrixWorldInverse);
    paint(renderer,sunTarget,tile.i,tile.cast,sunCamera);tile.tick=tick;changed=true;
   }
   if(row===closest){
    U.yardCentre.value.copy(tile.plot);U.court.value.copy(tile.paving);
    U.yardMatrix.value.copy(tile.matrix);
   }
  }
  if(changed)renderer.setRenderTarget(old);
  near.length=0;
 }
 function dispose(){
  sunTarget?.dispose();topTarget?.dispose();
  for(const cell of tiles){cell.row=null;cell.cast.clear()}
 }
 return {use,draw,dispose};
}
