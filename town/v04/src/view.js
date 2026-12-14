import * as T from '../../../work/node_modules/three/build/three.module.js';
import {loadSet} from './view-load.js';
import {pageMotions} from './motion-pages.js';
import {catalogue,imageMap,indirect,transform,surfaceTable,selectSurfaceSet,paint,movement,nextPaint,rainField,rainLight,showTransfers} from './plates.js';
import {wallFloor} from './rampart.js';
import {position} from './optics.js';
import {restSequence} from './settling.js';
import {makeWaybill} from './waybill.js';
import {footprints} from './contact.js';
import {lampAir} from './vapour.js';
import {loadCountry} from './relief.js';
import {sunlight,climate} from './sunlight.js';
import {buildBatches} from './batches.js';
import {populateVillages} from './villages-residents.js';
import {vertex,shadow} from './deform.js';
import {fragment} from './materials.js';
import {temporal} from './temporal.js';
import * as finish from './finish.js';

const vec=(...a)=>new T.Vector3(...a),mat4=()=>new T.Matrix4();
const uni=a=>({value:a}),V2=(x=0,y=0)=>new T.Vector2(x,y);
const mobile=matchMedia('(pointer:coarse)').matches;
const shaders=(vs,fs,uniforms,settings={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,...settings});
function plane(uniforms,shader){
 let m=new T.Mesh(new T.PlaneGeometry(2,2),shaders(finish.flat,shader,uniforms,{depthTest:false,depthWrite:false}));
 m.frustumCulled=false;return m;
}
import {solarClock} from './solar-clock.js';
import {chooseLakeMirror} from './lake-mirror.js';
function paletteUniforms(){
 const U={};
 for(const id of ['paramTable','pigment','detail','smallPigment','smallDetail','skyTex','landscape','indirect','poses','splash','shapeTable',
  'floorTex','mirrorTex','transmitted','wearTex','cityDepth','streetDepth','peopleDepth'])U[id]=uni(null);
 for(const id of ['cityLight','streetLight','peopleLight','projectEye','ray'])U[id]=uni(mat4());
 for(const id of ['sceneTime','cityShut','twilight','dither','tier','underwater','useReflection','reflectionWidth','sampleMask','wetView'])U[id]=uni(0);
 U.sprayThreshold=uni(.355);
 U.restMask=uni(0);
 for(const id of ['ambientScale','exposureSun','surfaceBias'])U[id]=uni(1.);
 U.mirrorHeight=uni(-1);
 U.waterline=uni(.018);
 U.lakePanel=uni(new T.Vector4());
 U.shadeGrid=uni(new T.Vector4());U.shadeTex=uni(null);U.contactScale=uni(1.);
 U.rainTex=uni(null);U.rainBias=uni(.0);U.wetLight=uni(null);
 for(const id of ['sun','solar','texelMetres','cascade'])U[id]=uni(vec());
 U.dayArc=uni(new T.Vector4(.9176599,.2203445,.3306791,0));
 U.skyTime=uni(new T.Vector4(0,0,1,0));
 U.sunPhase=uni(.875);
 U.viewport=uni(V2());
 return U;
}
function palette(U){
 const processed=new Map();
 return key=>{
  if(processed.has(key))return processed.get(key);
  const pane=key==='PANE';
  let defines={[key]:1};
  if(key==='CANOPY')defines.BREEZE=1;
  if(key==='KINETIC')defines.HARD=1;
  const color=shaders(vertex,fragment,U,{defines,side:T.DoubleSide,transparent:pane,depthWrite:!pane,forceSinglePass:true,alphaToCoverage:key==='CANOPY'});
  const depth=shaders(vertex,shadow,U,{defines,side:T.DoubleSide,colorWrite:false});
  color.name=key+' / appearance';depth.name=key+' / sun';
  // The real-time planar mirror and the mobile incident field are
  // mutually exclusive. Keep each program within 16 texture units.
  const light=key==='PAVING'?{...defines,FIELD_REFLECTION:1}:defines;
  const street=key==='PAVING'?shaders(vertex,fragment,U,{defines:light,side:T.DoubleSide}):null;
  if(street)street.name='PAVING / street';
  // No cutouts on opaque masonry. A shader without discard permits
  // hidden-surface removal on tile-based mobile GPUs before PBR work.
  // In the flower beds each petal is actual geometry and can use early
  // depth rejection too. Keep the cutout shader for the distant fade.
  const sealed=key==='HARD'||key==='PAVING'||key==='BREEZE'?
   shaders(vertex,fragment,U,{defines:{...light,SEALED:1},side:T.DoubleSide}):null;
  const pair={color,depth,sealed,street};processed.set(key,pair);return pair;
 };
}
function frameBuffer(type,depthBuffer=false,mip=false){
 const rt=new T.WebGLRenderTarget(2,2,{type,depthBuffer,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter});
 return rt;
}
const copyFrag='uniform sampler2D pic;varying vec2 coord;void main(){gl_FragColor=texture2D(pic,coord);}';
function film(renderer,linear,display,compact){
 const main=frameBuffer(linear,true,true),mirror=frameBuffer(linear,true,true),through=frameBuffer(linear,false,true);
 // The colour transform has already mapped these images into display
 // range. Keep HDR at the lighting stage and pack only the final buffers.
 const displayType=compact?T.UnsignedByteType:linear;
 const current=frameBuffer(displayType),aa=[frameBuffer(displayType),frameBuffer(displayType)];
 const anchor=frameBuffer(T.UnsignedByteType),settled=frameBuffer(T.UnsignedByteType);
 main.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 const frame={depthPic:uni(main.depthTexture),toPrevious:uni(mat4()),continuity:uni(0),optic:uni(.51),retention:uni(1.16),crisp:uni(.924),fringe:uni(.94),stationary:uni(0),px:uni(V2()),current:uni(current.texture),history:uni(null)};
 const grade={depthPic:frame.depthPic,phase:uni(0),scale:uni(V2()),lensOffset:uni(V2()),pic:uni(main.texture),px:frame.px,displayCurve:uni(display),tier:uni(0),exposure:uni(1.),contact:uni(1.),bloom:uni(.9)};
 const touch={img:uni(null),px:frame.px,enhance:uni(.186),sumOffset:uni(V2())};
 const extent=uni(new T.Vector2(1,1));
 const radiance=frameBuffer(T.UnsignedByteType);
 const lighting=plane(grade,finish.post);
 lighting.material.defines.LIGHT_FIELD=1;
 grade.radiance=uni(radiance.texture);grade.reuseLight=uni(0);
 Object.assign(frame,{extent,anchorPic:uni(null),settledPic:uni(null),restFrame:uni(0)});
 grade.extent=touch.extent=extent;grade.load=uni(0);grade.upEye=uni(vec());
 const post=plane(grade,finish.post),compose=plane(frame,temporal),out=plane(touch,finish.output);
 post.material.vertexShader=compose.material.vertexShader=finish.activeRect;
 out.material.vertexShader=finish.present;
 const copy=plane({pic:uni(main.texture),extent},copyFrag);
 copy.material.vertexShader=finish.activeRect;
 return {main,mirror,through,current,aa,frame,grade,touch,post,compose,out,copy,anchor,settled,radiance,lighting};
}
function sunPosition(data,U){
 const source=data.lights.find(x=>x.type==='SUN');
 U.sun.value.set(...data.sky.solar).normalize();
 U.solar.value.set(...source.c).multiplyScalar(source.power/Math.PI);
}
export async function makeView(canvas,notify=()=>{},opts={}){
 const boot=loadSet(opts.signal);
 try{return await buildView(canvas,notify,opts,boot)}
 catch(error){boot.close();throw error}
 finally{showTransfers(null)}
}
async function buildView(canvas,notify,opts,boot){
 const renderer=boot.hold(new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false,stencil:false}));
 renderer.autoClear=false;renderer.info.autoReset=false;
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
 const driver=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'WebGL 2';
 const soft=/swiftshader|llvmpipe|software renderer/i.test(driver);
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const fits=renderer.capabilities.maxTextureSize>=8192;
 const handheld=opts.handheld??mobile;
 const compact=opts.compact??handheld;
 const useWet=handheld&&compact&&hdr&&!opts.lite&&!opts.reduced&&opts.wetLight!==false;
 const initial=opts.quality??(handheld?3:soft?0:2);
 let quality=initial,alive=true,loaded=-1,top=-1;
 let valid=false,frameNumber=0,index=0,lastTime=0,mirrorValid=false,mirrorVersion=-1,width,height;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53.8,1,.126,22672);
 camera.up.set(0,0,1);
 const aniso=Math.min(initial===3?16:8,renderer.capabilities.getMaxAnisotropy());
 const U=paletteUniforms();
 const small=compact||initial===0||!fits||opts.progressive,postfix=small?'-s':'';
 let high=!small;
 const material=palette(U);
 // Only the initial scene is metered. Audio and the illustrated map
 // are requested on demand and are not included in this total.
 const totals=typeof __TOWN_SIZES__!=='undefined'?__TOWN_SIZES__:null;
 const meter=totals&&!window.walkFiles&&(!opts.progressive||compact);
 let sent=0,lastPercent=0,phase='街の形を読み込んでいます';
 if(meter){
  const first=opts.progressive?0:initial;
  const bytes=totals.common+totals[small?'small':'large']+totals[initial&&!compact?'full':'lite']+(first>0?totals.street:0)+(first>1?totals.garden:0)+(useWet?totals.wet:0);
  const accounted=new Map();
  showTransfers((name,n)=>{
   const old=accounted.get(name)||0;
   if(n<=old)return;
   sent+=n-old;accounted.set(name,n);
   const k=Math.min(94,Math.round(94*sent/bytes));
   if(k>lastPercent){lastPercent=k;notify(phase+'　'+k+'%')}
  });
 }
 function announce(s){phase=s;notify(s+(meter?'　'+lastPercent+'%':''))}
 announce(phase);
 // Give the driver each decoded backdrop as soon as it is ready. Waiting
 // for all three plus the geometry keeps 10.96 million source pixels alive
 // while the phone also prepares the material arrays and drawing buffers.
 const initialSignal=boot.signal;
 const backdrop=(name,wrap=true,aniso=1)=>imageMap(name,wrap,aniso,initialSignal).then(boot.hold).then(transfer);
 const [data,rig,relief,display,properties,sky,far,field,stone,rain,wet]=await Promise.all([
  catalogue(initialSignal),movement(initialSignal),loadCountry(U,initialSignal).then(boot.hold),
  transform(initialSignal).then(boot.hold),surfaceTable(initialSignal).then(boot.hold),backdrop('sky'+postfix),
  backdrop('land'+postfix,true,2),indirect(postfix,initialSignal).then(boot.hold).then(transfer),
  backdrop('stone-light'+postfix,false,aniso),rainField(postfix,Math.min(4,aniso),initialSignal).then(boot.hold),
  useWet?rainLight(initialSignal).then(boot.hold).then(transfer).catch(()=>null):null
 ]);
 sunPosition(data,U);
 const skyClock=solarClock(U);skyClock(16.5);
 U.splash.value=rig.splash;
 U.wearTex.value=climate();U.paramTable.value=properties;
 U.skyTex.value=sky;U.indirect.value=field;U.floorTex.value=stone;U.landscape.value=far;
 U.rainTex.value=rain;U.wetLight.value=wet;
 // These image and array textures are immutable. Only release the source
 // after texImage and mip generation. A lost context reloads the scene.
 // Wet footsteps still need the rainfall samples on the CPU.
 function transfer(tx){
  if(tx.name==='Rainfall')return tx;
  const image=tx.image;
  if(image?.close)tx.onUpdate=()=>{image.close();tx.onUpdate=null};
  else if(image?.data?.byteLength>2**20)tx.onUpdate=()=>{image.data=null;tx.onUpdate=null};
  else return tx;
  renderer.initTexture(tx);
  return tx;
 }
 const residentsAlongRoad=populateVillages(data,relief.walker);
 relief.walker.forest.visitors?.(residentsAlongRoad);
 const batch=buildBatches(data,rig,scene,material,compact,U.sun.value);
 relief.artisans(batch.models.people);
 relief.trading(batch.models.hours);
 U.poses.value=pageMotions(rig.people);
 const foot=boot.hold(footprints(renderer,batch.models,rig,U,relief.horses));
 // Fill only the remaining clear-depth samples with the sky. The plane
 // sits at z = w, including in the reflection camera. The hills still
 // write depth before the sky or any transparent window.
 const slopes=relief.group,dome=plane(U,finish.sky);
 const evening=lampAir(slopes,U,data);
 dome.material.depthTest=true;dome.material.depthFunc=T.LessEqualDepth;
 dome.renderOrder=10;scene.add(slopes,dome,relief.avenueSun,relief.citySun);
 U.shapeTable.value=batch.shapeTable;
 U.counterShade=uni(batch.counter);
 const shadows=boot.hold(sunlight(renderer,scene,U,batch,handheld));
 const pipeline=film(renderer,hdr?T.HalfFloatType:T.UnsignedByteType,display,compact);
 const {main,mirror,through,current,aa,frame,grade,touch,post,compose,out,copy,radiance,lighting}=pipeline;
 grade.twilight=U.twilight;grade.dayArc=U.dayArc;grade.skyTime=U.skyTime;
 grade.wetView=U.wetView;
 if(compact&&!opts.msaa)compose.material.defines.COMPACT_AA=1;
 const still=restSequence();
 const waybill=makeWaybill(scene,()=>{valid=false;still.reset()},compact);
 function invalidate(){valid=false;mirrorValid=false;shadows.reset();still.reset()}
 const messages=[['石畳と建物','庭と店先'],['石と金属の質感','人と草花の質感'],['花びらと装飾','街路樹と人影']];
 function progress(stage,j){return x=>{
  if(loaded<0){if(!meter)notify(messages[stage][j]+'　'+Math.min(100,Math.round(x*100))+'%')}
  else opts.progress?.(stage,j,x);
 }}
 let textures=-1,updating,request=null;
 // An upgrade can finish in any order. Publish the bindings together
 // only after their matching geometry, palette and backdrop are ready.
 async function fabrics(q,load,bindings){
  const want=compact?0:q===3&&opts.ultra&&!handheld?2:q>0?1:0;
  if(want<=textures)return textures;
  const prefix=want===0?'-s':want===2?'-x':'';
  const [a,b]=await Promise.all([
   paint(0,prefix,aniso,progress(Math.min(want,2),0),load.signal).then(load.hold),
   textures===1&&want===2?null:paint(1,want>0?'':'-s',Math.min(8,aniso),progress(Math.min(want,2),1),load.signal).then(load.hold)
  ]);
  [bindings.pigment,bindings.detail]=a;
  if(b)[bindings.smallPigment,bindings.smallDetail]=b;
  return want;
 }
 async function expand(load,bindings){
  if(compact||!small||!fits||high)return;
  const {signal,hold}=load;
  [bindings.skyTex,bindings.landscape,bindings.indirect,bindings.floorTex,bindings.rainTex]=await Promise.all([
   imageMap('sky',true,1,signal).then(hold),imageMap('land',true,2,signal).then(hold),indirect('',signal).then(hold),
   imageMap('stone-light',false,aniso,signal).then(hold),rainField('',Math.min(4,aniso),signal).then(hold)
  ]);
 }
 async function stage(want,load){
  const {signal}=load,bindings={};
  let palette=textures;
  if(batch.bank<0){
   announce('広場の建物と質感を読み込んでいます');
   if(compact){
    palette=await fabrics(want,load,bindings);await nextPaint();await batch.stream(0,null,signal);
   }else [palette]=await Promise.all([fabrics(want,load,bindings),batch.stream(0,null,signal)]);
  }
  if(want>0){
   if(loaded<0)announce('街路と人の姿を読み込んでいます');
   const surfaces=palette===textures?fabrics(want,load,bindings):palette;
   [palette]=await Promise.all([surfaces,batch.stream(1,progress(1,0),signal),expand(load,bindings)]);
   if(want>1){
    if(loaded<0)announce('草花と時計塔の装飾を読み込んでいます');
    await batch.stream(2,progress(2,1),signal);
   }
  }
  if(!alive||signal.aborted)throw new DOMException('Cancelled','AbortError');
  for(const tx of Object.values(bindings))transfer(tx);
  load.finish();
  for(const [id,tx] of Object.entries(bindings)){
   const old=U[id].value;U[id].value=tx;old?.dispose();
  }
  if(palette!==textures){selectSurfaceSet(properties,palette===0);textures=palette}
  if(bindings.skyTex)high=true;
  loaded=Math.max(loaded,want);invalidate();
 }
 function refine(target=quality){
  top=target;
  if(request&&request.level>top)request.load.close();
  if(compact&&loaded>top){
   batch.trim(top);loaded=top;invalidate();
   if(!top){
    U.mirrorTex.value=U.transmitted.value=null;
    mirror.dispose();through.dispose();
   }
  }
  if(updating)return updating;
  updating=(async()=>{
   while(loaded<top&&alive){
    const next=loaded<0&&!opts.progressive?top:Math.min(top,loaded+1);
    const load=loadSet(opts.signal);
    request={level:next,load};
    try{
     await stage(next,load);
    }catch(e){
     const cancelled=load.signal.aborted;
     load.close();
     if(!alive||opts.signal?.aborted)throw e;
     if(cancelled)continue;
     top=loaded;throw e;
    }finally{request=null}
    opts.stage?.(next);if(loaded<top)await nextPaint();
   }
  })().finally(()=>{updating=null});
  return updating;
 }
 boot.finish();
 try{await refine(opts.progressive?0:quality)}catch(error){dispose();throw error}
 const prevMatrix=mat4(),vp=mat4(),inv=mat4(),rot=mat4(),lastEye=vec(),lastDir=vec(),dir=vec();
 const stats={};
 let renderWidth=0,renderHeight=0,minimumScale=1,baseSharpness=0;
 const fountains=batch.models.objects.filter(o=>o.k==='T03');
 const tests={};
 function resize(q=quality,photo=false){
  quality=q;
  relief.prepare(q);
  const [cw,ch]=opts.screenSize?.()||[innerWidth,innerHeight];
  const cssW=Math.max(1,opts.width||cw),cssH=Math.max(1,opts.height||ch);
  const emergency=handheld&&opts.lite&&q===0;
  const retry=handheld&&opts.reduced&&q===0;
  const maxEdge=emergency?1350:retry?1940:(handheld?[2688,2736,2960,3328]:[1180,1900,3328,4096])[q];
  const density=emergency?1.35:retry?2:handheld?4:[1,1.4,2,2.5][q];
  const limit=handheld?Math.sqrt((emergency?.88e6:[3.25e6,3.35e6,3.65e6,4.6e6][q])/(cssW*cssH)):Infinity;
  // Keep the display grid and allocations stable during movement. Only
  // the part of each offscreen target used for rendering may vary.
  const display=handheld?Math.max(2,devicePixelRatio):devicePixelRatio;
  const d=Math.min(density,display*(q===0&&!handheld?.836:1),maxEdge/Math.max(cssW,cssH),limit);
  const ratio=typeof photo==='object'?photo:null;
  width=photo?(ratio?.width||3840):Math.max(2,Math.round(cssW*d));
  height=photo?(ratio?.height||2160):Math.max(2,Math.round(cssH*d));
  minimumScale=photo?1:Math.min(1,2/d);
  renderWidth=renderHeight=0;
  camera.aspect=width/height;
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  const samples=photo?.noMSAA?0:Math.min(renderer.capabilities.maxSamples,opts.msaa??(compact||soft||q<2?0:4));
  if(samples!==main.samples){main.dispose();main.samples=samples}
  main.setSize(width,height);current.setSize(width,height);aa.forEach(t=>t.setSize(width,height));
  radiance.setSize(Math.ceil(width/2),Math.ceil(height/2));
  const refineStill=q===3||(handheld&&!emergency);
  for(const rt of [pipeline.anchor,pipeline.settled])rt.setSize(refineStill?width:2,refineStill?height:2);
  const m=(compact?[.25,.285,.39,.49]:[.25,.395,.587,.795])[q];
  mirror.setSize(Math.ceil(width*m),Math.ceil(height*m));
  const transmit=compact?.56:q>1?1:.579;
  through.setSize(Math.ceil(width*transmit),Math.ceil(height*transmit));
  U.reflectionWidth.value=mirror.width;
  U.viewport.value.set(width,height);frame.px.value.set(1/width,1/height);
  grade.tier.value=U.tier.value=handheld&&!emergency?Math.max(1,q):q;
  touch.enhance.value=photo?.enhance??(q===0?.066:q===1?.157:.187);
  baseSharpness=touch.enhance.value;
  invalidate();
 }
 function variations(){
  const all=opts.tuning||{};
  for(const k of ['ambientScale','exposureSun','surfaceBias','sprayThreshold'])if(k in all)U[k].value=all[k];
  for(const k of ['contact','exposure','bloom'])if(k in all)grade[k].value=all[k];
  if('enhance' in all)touch.enhance.value=all.enhance;
 }
 function activeRect(load){
  // Only change the viewport within already resident textures. No canvas
  // resize, program rebuild, allocation spike or previous-frame stretching.
  const ratio=Math.max(minimumScale,load>=3?.745:load>=2?.861:1);
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  grade.load.value=stats.load=load;
  if(w===renderWidth&&h===renderHeight)return;
  renderWidth=stats.width=w;renderHeight=stats.height=h;
  for(const rt of [main,current,...aa]){
   rt.viewport.set(0,0,w,h);rt.scissor.set(0,0,w,h);
   rt.scissorTest=w!==width||h!==height;
  }
  const hw=Math.ceil(w*.5),hh=Math.ceil(h*.5);
  radiance.viewport.set(0,0,hw,hh);radiance.scissor.set(0,0,hw,hh);
  radiance.scissorTest=w!==width||h!==height;
  U.viewport.value.set(w,h);
  frame.extent.value.set(w/width,h/height);
  touch.enhance.value=opts.tuning?.enhance??(ratio<1?Math.max(baseSharpness,.169+(1-ratio)*.451):baseSharpness);
  valid=false;still.reset();
 }
 function pass(reflect,level,liquid=false){
  const rt=reflect?mirror:main;
  U.mirrorHeight.value=reflect?level:-1;
  U.sampleMask.value=!reflect&&main.samples>=2?1.:0.;
  U.mirrorTex.value=reflect?null:mirror.texture;
  // The bridge's puddles occupy less than one pixel in the high aerial
  // view. Finish fading their real mirror before stopping its pass.
  const clarity=Math.min(1,Math.max(0,(142-camera.position.z)/37));
  U.useReflection.value=!reflect&&mirrorValid?clarity*clarity*(3.-2.*clarity):0;
  U.transmitted.value=null;U.underwater.value=0;
  relief.show(U.projectEye.value,quality,U.mirrorHeight.value,
   reflect?null:batch.visibility(camera.position),data.groveSight,camera.position);
  const m=reflect?'mirror':'view';
  evening(camera.position,reflect);
  waybill.show(camera.position,reflect);
  const s=batch.cull(camera,camera.position,quality,m,level,stats.load);stats[m]=s;
  renderer.setRenderTarget(rt);renderer.clear();camera.layers.set(0);
  if(liquid)camera.layers.enable(1);
  renderer.render(scene,camera);
  camera.layers.set(0);
 }
 function hold(rt,source){
  copy.material.uniforms.pic.value=source;
  renderer.setRenderTarget(rt);renderer.render(copy,camera);
  copy.material.uniforms.pic.value=main.texture;
 }
 function draw(p,sample=0,mode={}){
  batch.flight?.(p.fly);
  renderer.info.reset();
  const load=handheld&&mode.walk?(mode.load??opts.tuning?.load??0):0;
  activeRect(load);
  const t=mode.time??0;
  const timeCut=skyClock(mode.hour);
  const dynamic=Boolean(mode.movement||mode.animate),n=dynamic?1+(frameNumber%32):sample;
  const now=performance.now(),eye=camera.position;
  const sub=dynamic?(opts.tuning?.sub??0):1.;
  const step=still.advance(p,!load&&dynamic&&mode.walk&&pipeline.anchor.width>2&&valid&&!mode.cut&&!timeCut&&mode.refine!==false&&opts.tuning?.sub==null);
  const jitter=step?still.point(step):null;
  const lens=position(camera,p,renderWidth,renderHeight,n,sub,!dynamic&&mode.optical!==false&&!!(p.stop||mode.optical),jitter);
  stats.settled=frame.restFrame.value=step;
  U.restMask.value=step?1:0;
  if(step&&!(step%2))touch.sumOffset.value.set(-jitter[0]/(step*width),jitter[1]/(step*height));
  else touch.sumOffset.value.set(0,0);
  stats.lens=lens;camera.getWorldDirection(dir);
  grade.upEye.value.setFromMatrixColumn(camera.matrixWorldInverse,2);
  U.wetView.value=wet&&quality===0&&!main.samples&&mode.walk?1.:0.;
  const link=valid&&!mode.cut&&!timeCut&&eye.distanceToSquared(lastEye)<1.78&&lastDir.dot(dir)>.968&&Math.abs(lastTime-t)<.26;
  U.sceneTime.value=t;relief.wake.update(mode.walk?p:null,t);U.dither.value=dynamic?(opts.tuning?.noise?n%32:0):n%32;grade.phase.value=dynamic?(opts.tuning?.aoPhase?n%32:0):n%32;
  if(step>=2&&step<=9)grade.phase.value=step-1;
  const attendance=batch.models.hours;
  attendance.viewport(camera.aspect,camera.fov,U.twilight.value);
  batch.models.advance(t,mode.walk?p:null,mode.hour);
  if(attendance.version!==mirrorVersion){mirrorValid=false;mirrorVersion=attendance.version}
  const closures=batch.models.stock.mask;
  if(U.cityShut.value!==closures){
   U.cityShut.value=closures;
   relief.citySun.visible=!!closures;
   shadows.reset();mirrorValid=false;
  }
  if(mode.walk)relief.walker.lakes?.swimmer?.(p,t);
  foot.update(t,eye,quality);
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  U.projectEye.value.copy(vp);rot.extractRotation(camera.matrixWorld);
  U.ray.value.multiplyMatrices(rot,camera.projectionMatrixInverse);
  U.mirrorHeight.value=-1;
  slopes.visible=false;dome.visible=false;
  waybill.prepare(eye);
  stats.maps=shadows.update(eye,quality,t);
  relief.light(renderer,eye,quality,t,handheld);
  slopes.visible=true;dome.visible=true;
  let pool=1.e3;
  for(const o of fountains){
   const a=o.pose,dx=a[0]-p.x,dy=a[1]-p.y;
   pool=Math.min(pool,Math.hypot(dx,dy,p.eye-.714));
  }
  const blend=Math.max(0,Math.min(1,(4.13-pool)/1.43));
  const above=Math.max(0,Math.min(1,(p.eye-.72)/.10));
  // A single reflection target serves the fountain, eastern lake or nearest wet
  // terrace. Never add a third pass; the road surface masks sloping edges.
  const atLake=chooseLakeMirror(U.lakePanel.value,p,!opts.lite&&!opts.reduced&&opts.reflection!==false);
  const court=U.yardCentre.value;
  const inVillage=(p.x+885)**2+(p.y-1170)**2<84**2||(p.x-806)**2+(p.y-1060)**2<84**2||
   (p.x-94)**2+(p.y-2700)**2<98**2||(p.x+90)**2+(p.y-2460)**2<39**2||p.x*p.x+(p.y-3120)**2<172**2;
  const nearCourt=U.court.value.z>.5&&court.w>.5&&(p.x-court.x)**2+(p.y-court.y)**2<51**2;
  const gate=p.y>2935&&Math.abs(p.x)<172;
  const rain=!atLake&&!opts.lite&&!opts.reduced&&quality>=1&&(nearCourt||inVillage)&&(p.eye>4.86||gate);
  const bridge=p.y>217.65&&p.y<335.46&&Math.abs(p.x)<6.14;
  const wall=p.y< -162&&p.y> -177&&Math.abs(p.x)<175&&p.eye>18.803;
  const h=atLake?relief.walker.world.level(1049,1347):wall?wallFloor(p.x,p.y)+.006:
   rain||bridge?Math.max(.004,relief.walker.ground(p.x,p.y)+.008):.018+.696*blend*blend*(3.-2.*blend)*above;
  U.waterline.value=h;
  const reflectionEnabled=opts.reflection!==false&&p.eye<142&&(atLake||rain||quality>=1&&Math.abs(p.x)<215&&p.y<380);
  if(reflectionEnabled&&(!mirrorValid||dynamic||!link||sample%4===0)){
   pass(true,h);mirrorValid=true;
  }else if(!reflectionEnabled)mirrorValid=false;
  // In the absence of refraction, render the water with the rest of the
  // scene. The second scene traversal and a full HDR mip chain disappear.
  const refraction=pool<18.&&quality>0;
  // Pool and jet clusters already have independent 150/175 m visibility
  // ranges. A second, shorter gate cut all four fountains in a single step.
  pass(false,h,!refraction);
  if(refraction){
   renderer.setRenderTarget(through);renderer.render(copy,camera);
   U.transmitted.value=through.texture;U.underwater.value=1.;
   renderer.setRenderTarget(main);camera.layers.set(1);
   renderer.render(scene,camera);camera.layers.set(0);
  }
  const m=camera.projectionMatrix.elements;
  grade.scale.value.set(1/m[0],1/m[5]);grade.lensOffset.value.set(m[8],m[9]);
  inv.copy(vp).invert();
  frame.toPrevious.value.multiplyMatrices(prevMatrix,inv);
  const temporalWeight=quality===0?(soft?0:.568):quality===1?.657:.721;
  frame.continuity.value=link&&dynamic?(opts.tuning?.feedback??temporalWeight):0.;
  frame.stationary.value=link&&!dynamic&&lastTime===t?sample/(sample+1):0.;
  // Compact colour targets and the still references are both RGBA8.
  // Draw the centre observation and the nine-sample resolve straight
  // into their final buffers. The resolved image is also the history
  // for the very next frame, even if a finger has already moved.
  const observation=compact&&step===1?pipeline.anchor:current;
  const blended=compact&&step===9?pipeline.settled:aa[index];
  frame.history.value=compact?touch.img.value:aa[1-index].texture;
  frame.current.value=observation.texture;
  const broad=compact&&dynamic&&quality===0&&grade.tier.value>.5&&!step;
  grade.reuseLight.value=broad?1:0;
  if(broad){renderer.setRenderTarget(radiance);renderer.render(lighting,camera)}
  renderer.setRenderTarget(observation);renderer.render(post,camera);
  if(!compact&&step===1)hold(pipeline.anchor,current.texture);
  frame.anchorPic.value=step>1?pipeline.anchor.texture:null;
  frame.settledPic.value=step===10?pipeline.settled.texture:null;
  renderer.setRenderTarget(blended);renderer.render(compose,camera);
  if(!compact&&step===9)hold(pipeline.settled,blended.texture);
  touch.img.value=blended.texture;
  renderer.setRenderTarget(null);renderer.render(out,camera);
  prevMatrix.copy(vp);lastDir.copy(dir);lastEye.copy(eye);lastTime=t;
  valid=true;frameNumber++;index=1-index;
  stats.time=performance.now()-now;stats.frame=frameNumber;stats.t=t;
 }
 function dispose(){
  if(!alive)return;
  alive=false;request?.load.close();waybill.dispose();shadows.dispose();foot.dispose();relief.dispose();
  const seen=new Set();
  for(const c of batch.clusters){
   for(const m of Object.values(c.program))if(m&&!seen.has(m)){seen.add(m);m.dispose()}
  }
  for(const mesh of [...scene.children,...slopes.children,post,compose,out,copy,lighting]){
   if(!mesh.isMesh&&!mesh.isPoints&&!mesh.isLine)continue;
   mesh.geometry.dispose();
   for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(m&&!seen.has(m)){seen.add(m);m.dispose()}
  }
  for(const a of [main,mirror,through,current,...aa,display,pipeline.anchor,pipeline.settled,radiance])a.dispose();
  for(const u of Object.values(U))if(u.value?.isTexture)u.value.dispose();
  renderer.dispose();
 }
 // A saved high preset can still be waiting for the extra scene banks.
 // Make only the targets for the first frame, without forgetting the preset.
 try{
 resize(Math.min(initial,loaded));variations();
 if(compact&&handheld&&!opts.lite){
  // The entrance sees continuous paving. Its fading street counterpart
  // may otherwise compile for the first time during a turn by the garden.
  // Link that program under the opening screen, using the same colour
  // target as the walk. No extra scene draw or geometry upload.
  const paving=batch.clusters.find(c=>c.flags==='PAVING');
  const geom=paving?.tiers[paving.base]?.g;
  if(geom){
   const proxy=new T.Mesh(geom,paving.program.street);
   const target=renderer.getRenderTarget();
   renderer.setRenderTarget(main);
   try{renderer.compile(proxy,camera,scene)}
   finally{renderer.setRenderTarget(target)}
  }
 }
 }catch(error){dispose();throw error}
 return {draw,resize,refine,walker:relief.walker,quality:initial,defaultQuality:soft?0:2,models:batch.models,driver,soft,hdr,renderer,stats,camera,
  get loaded(){return loaded},dispose,invalidate,uniforms:U,grade,touch,scene,batch,pipeline,shadows};
}
