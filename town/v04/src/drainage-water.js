// Continuous-phase hydraulic water for the 10 active wall-foot drainage outlets.
// Drop-in replacement for waterMaterial() and overflow() in wallfoot-water.js.
// Uses only 2 texture samplers (skyTex via common + wearTex), explicit world-space
// downstream flow tangent (flowDir), and a single unbroken travel clock (tau)
// from chute back -> spill lip -> gravity parabola -> impact splash -> weir step -> sump.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {common} from './deform.js';
import {wallfootDrain} from './drainage-stone.js';

const {PI,sin,cos,min,max,hypot}=Math;

export const drainageWaterVertex=`
attribute vec4 flow;
attribute vec4 flowMeta;
attribute vec3 flowDir;
varying vec3 vWorld;
varying vec3 vEye;
varying vec3 vFlowDir;
varying vec3 vNormal;
varying vec4 vFlow;
varying vec4 vMeta;
void main(){
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 vWorld=p;
 vEye=eyePoint()-p;
 vNormal=mat3(modelMatrix)*normal;
 vFlowDir=mat3(modelMatrix)*flowDir;
 vFlow=flow;
 vMeta=flowMeta;
 gl_Position=projectWorld(p);
}`;

export const drainageWaterFragment=common+`
uniform highp sampler3D wearTex;
varying vec3 vWorld;
varying vec3 vEye;
varying vec3 vFlowDir;
varying vec3 vNormal;
varying vec4 vFlow;
varying vec4 vMeta;
void main(){
 vec3 p=vWorld;
 if(mirrorHeight>=0.&&p.z<mirrorHeight-.008)discard;
 vec3 eyeVec=vEye;
 float dist=length(eyeVec);
 vec3 V=eyeVec/max(.0001,dist);
 float kind=vFlow.w;
 float tau=vFlow.x;
 float crossCoord=vFlow.y;
 float param=vFlow.z;
 float t=sceneTime;
 // Continuous hydraulic phase: wave crests born in the chute travel smoothly
 // over the lip, down the gravity arc, and into the basin & sump drawdown.
 float clock=tau-t;
 vec3 Tdir=normalize(vFlowDir+vec3(0.,0.,1.e-6));
 vec2 bayOut=normalize(vec2(Tdir.x,Tdir.y)+vec2(1.e-6,0.));
 vec3 Rdir=normalize(vec3(bayOut.y,-bayOut.x,0.));
 vec3 N=normalize(vNormal);
 if(dot(V,N)<0.)N=-N;

 // Dynamic wall-cast shadow and sky occlusion matching R07 (14 m wall behind bay).
 float sunFace=dot(vec2(sun.x,sun.y),bayOut);
 float wallClear=smoothstep(-.06,.24,sunFace+max(0.,sun.z-.18)*.42);
 float lit=wallClear*smoothstep(.01,.16,sun.z);
 float shade=.22+.78*lit;
 float skyAccess=mix(.36,.78,smoothstep(-.1,.45,N.z));
 float close=1.-smoothstep(22.,58.,dist);

 vec3 white=vec3(.31,.38,.43)+vec3(.68,.69,.65)*solar*shade;
 vec3 tint=vec3(.048,.145,.138);
 float alpha=.86;
 float foam=0.;
 float depthRead=.5;
 float specPow=220.;
 float specGain=.72;

 if(kind<.5){
  // Catch basin + weir drawdown + sump drainage.
  // vMeta = (dxImpact, dyImpact, tauImpact, weirFactor)
  vec2 fromImp=vMeta.xy;
  float rImp=length(fromImp);
  float capPhase=rImp/.54-(t-vMeta.z);
  float ringDecay=1.-smoothstep(.04,.48,rImp);
  float nA=texture(wearTex,vec3(tau*.42+crossCoord*.18,crossCoord*1.9,.21+.03*t)).r-.5;
  float nB=texture(wearTex,vec3(clock*.74,crossCoord*3.4,.63-.04*t)).r-.5;
  float rings=ringDecay*(sin(capPhase*18.5+nA*1.6)+.38*sin(capPhase*31.4-nB*1.2));
  vec2 radDir=fromImp/max(.002,rImp);
  vec3 radWorld=Rdir*radDir.x+vec3(bayOut,0.)*radDir.y;

  // Advected downstream stream ripples accelerating over the weir into the sump.
  float weir=vMeta.w;
  float streamWave=sin(clock*11.4+crossCoord*9.2+nA*3.1)+.55*cos(clock*19.1-crossCoord*14.5+nB*2.4);
  float streak=smoothstep(.16,.52,nA+.62*nB+.16*streamWave);
  N=normalize(N+radWorld*(.19*rings*close)+Tdir*(.055*streamWave*(1.+.85*weir)*close)+Rdir*(.07*(nA-nB)*close));

  // Aerated white collar around impact + subtle glassy sheen over weir drop.
  float impCore=(1.-smoothstep(.015,.105,rImp))*(.68+.32*smoothstep(-.2,.4,nB));
  float impLace=(1.-smoothstep(.08,.24,rImp))*smoothstep(.08,.36,nA+.7*nB+.32*rings);
  float weirFroth=weir*smoothstep(.14,.44,nA+.55*nB+.25*streamWave)*.55;
  foam=sat(impCore*.88+impLace*.62+weirFroth);
  // Water gets clearer/shallower at the stone wall margins and darker over the deep sump.
  float sumpFade=smoothstep(.65,1.0,weir);
  tint=mix(vec3(.052,.148,.140),vec3(.024,.068,.066),sumpFade);
  depthRead=mix(.58,.86,sumpFade);
  alpha=mix(.78,.93,sat(foam+sumpFade*.25+(1.-abs(dot(N,V)))*.35));
  // Softly darken the back under the cantilevered chute arch.
  skyAccess*=mix(.42,1.,smoothstep(-.95,-.15,fromImp.y));
  specPow=280.;specGain=.85;
 }else if(kind<1.5){
  // Sloped stone chute sheet: narrows cleanly into the spill notch with continuous phase.
  float nA=texture(wearTex,vec3(clock*.68,crossCoord*2.6,.17+.02*t)).r-.5;
  float nB=texture(wearTex,vec3(clock*1.45,crossCoord*5.2,.59-.03*t)).r-.5;
  float wave=sin(clock*11.4+nA*2.2+crossCoord*11.)+.45*sin(clock*22.8+nB*1.8);
  N=normalize(N+Tdir*(.048*wave*close)+Rdir*(.072*(nA-nB)*close));
  // Darkened inside the vaulted stone arch, brightening smoothly toward the sunlit lip.
  float archOut=smoothstep(.05,.88,param);
  skyAccess*=mix(.26,.92,archOut);
  lit*=mix(.12,1.,smoothstep(.38,.86,param));
  shade=.22+.78*lit;
  foam=smoothstep(.24,.56,nA+.5*nB+.22*wave)*archOut*.32;
  alpha=mix(.68,.88,sat(.3+foam+archOut*.25));
  specPow=240.;specGain=.74;
 }else if(kind<2.5){
  // Free-fall parabolic gravity jet: exact flight clock tau = tauLip + t_flight.
  float u=param;
  float wrap=vMeta.x;
  vec2 cs=vec2(cos(wrap),sin(wrap));
  vec3 sCoord=vec3(.52+cs.x*.08,.48+cs.y*.08,clock*.82);
  float nA=texture(wearTex,sCoord).r-.5;
  float nB=texture(wearTex,sCoord*vec3(2.2,2.2,1.9)+vec3(.3,.5,.4)).r-.5;
  float pulse=sin(clock*11.4+nA*2.8)+.48*sin(clock*22.8+nB*2.1);
  vec3 sideAxis=normalize(cross(N,Tdir)+vec3(1.e-5));
  N=normalize(N+sideAxis*(.18*(nA-nB)*close)+Tdir*(.12*pulse*close));
  // Aeration grows smoothly along the drop as air is entrained.
  foam=smoothstep(.16,.52,nA+.65*nB+.24*u+.14*pulse);
  tint=mix(vec3(.058,.168,.162),vec3(.112,.232,.236),u);
  alpha=min(.96,.62+.22*u+.26*foam+.18*pow(1.-sat(dot(N,V)),2.4));
  specPow=180.;specGain=.96;
 }else{
  // Soft aerated impact splash & capillary bubble ring centered at yImpact.
  vec2 xy=vMeta.xy;
  float r=length(xy);
  if(r>=1.)discard;
  float capPhase=r*param/.54-(t-vMeta.z);
  float nA=texture(wearTex,vec3(xy*.32,.25*capPhase)).r-.5;
  float nB=texture(wearTex,vec3(xy*.71,.48*capPhase+.4)).r-.5;
  float wave=cos(capPhase*18.5+nA*2.1);
  float core=1.-smoothstep(.0,.36+.14*nA,r);
  float halo=(1.-smoothstep(.28,.96,r))*pow(sat(.5+.5*wave),3.2)*(.42+.58*smoothstep(-.15,.35,nB));
  float edge=1.-smoothstep(.58,.99,r);
  foam=sat(.92*core+.68*halo);
  vec3 col=mix(tint*(.45+.55*shade),white*(.90+.14*nB),sat(foam*1.15));
  float a=edge*(.82*core+.46*halo)*close;
  if(a<.004)discard;
  float fog=1.-exp(-max(0.,dist-135.)*.000294*pathInAir(dist,eyeVec.z,p.z+eyeVec.z));
  gl_FragColor=vec4(mix(col,vec3(.853,.898,.985),fog),sat(a)*(1.-smoothstep(46.,65.,length(vEye))));
  return;
 }

 vec3 R=reflect(-V,N);
 vec3 env=min(vec3(2.1),skyRadiance(vec3(R.xy,abs(R.z)),1.7));
 float fres=pow(1.-sat(dot(N,V)),3.6);
 float sunFleck=pow(sat(dot(R,sun)),specPow)*lit;
 float hemi=max(0.,dot(N,sun))*lit;

 vec3 bed=tint*((.38*skyAccess)+(.64+.28*hemi)*shade*solar)*depthRead;
 vec3 reflectCol=env*(.32+.46*skyAccess)*skyAccess+vec3(.028,.038,.038);
 float fWeight=(.14+.56*fres)*mix(.55,1.,close);
 vec3 color=mix(bed,reflectCol,fWeight)+solar*(specGain*sunFleck*close);
 color=mix(color,white*(.88+.16*foam),sat(foam*.88));
 float fog=1.-exp(-max(0.,dist-135.)*.000294*pathInAir(dist,eyeVec.z,p.z+eyeVec.z));
 gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),fog),sat(alpha)*(1.-smoothstep(46.,65.,length(vEye))));
}`;

export function drainageWaterMaterial(shader,U,air){
 const m=shader(U,air+drainageWaterVertex,drainageWaterFragment);
 m.name='Drainage / continuous wallfoot spill';
 m.transparent=true;
 m.depthWrite=false;
 m.side=T.FrontSide;
 return m;
}

export function drainageOverflow(b,world,z0){
 const c=cos(b.yaw),s=sin(b.yaw);
 const toLocal=(x,y)=>[c*(x+b.hole)+s*y,-s*(x+b.hole)+c*y];
 const dirLocal=(dx,dy,dz)=>{
  const wx=c*dx+s*dy,wy=-s*dx+c*dy,l=hypot(wx,wy,dz)||1;
  return [wx/l,wy/l,dz/l];
 };
 const g=(x,y)=>{const [u,v]=toLocal(x,y);return world.height(b.x+u,b.y+v)};
 const d=wallfootDrain(b,g);
 const {backY,lipY,bedBackZ,bedLipZ,lipZ,poolZ,sumpWaterZ,stepY,sumpY,
  backInnerY,frontInnerY,impactY,jet,clock,tauLip,tauImpact}=d;

 const pos=[],norm=[],flow=[],meta=[],fdir=[],index=[];
 const push=(x,y,z,n,fd,fl,mt)=>{
  const [lx,ly]=toLocal(x,y);
  pos.push(lx,ly,z-z0);
  norm.push(...n);
  fdir.push(...fd);
  flow.push(...fl);
  meta.push(...mt);
 };
 const quad=(a,b1,c1,d1)=>index.push(a,b1,c1,a,c1,d1);

 const outDir=dirLocal(0,1,0);
 const upN=[0,0,1];

 // 1. Catch basin surface (y = 5.515 .. 7.385, strictly inside +/-0.322 and front curb 7.405).
 // Subdivided along Y so the weir drawdown step (stepY -> sumpY) curves cleanly down by 1.8 cm.
 const basinYs=[
  [backInnerY,poolZ,0],
  [impactY-.35,poolZ,0],
  [impactY,poolZ,0],
  [stepY-.02,poolZ,0],
  [stepY+.015,poolZ-.007,.45],
  [sumpY,sumpWaterZ,.82],
  [7.16,sumpWaterZ-.002,.94],
  [frontInnerY-.02,sumpWaterZ-.004,1.]
 ];
 const basinXs=[-.322,-.16,0,.16,.322];
 const nx=basinXs.length;
 const bStart=pos.length/3;
 const vBasin=.42;
 for(let j=0;j<basinYs.length;j++){
  const [y,z,weir]=basinYs[j];
  const tau=tauImpact+(y-impactY)/vBasin;
  const dzDy=j>0&&j<basinYs.length-1?(basinYs[j+1][1]-basinYs[j-1][1])/max(.01,basinYs[j+1][0]-basinYs[j-1][0]):0;
  const nSlope=dirLocal(0,-dzDy,1);
  const fSlope=dirLocal(0,1,dzDy);
  for(let i=0;i<nx;i++){
   const x=basinXs[i];
   push(x,y,z,nSlope,fSlope,[tau,x,weir,0],[x,y-impactY,tauImpact,weir]);
  }
  if(j){
   for(let i=1;i<nx;i++){
    const cur=bStart+j*nx+i,prev=cur-nx;
    quad(prev-1,prev,cur,cur-1);
   }
  }
 }

 // 2. Sloped chute water film (y = 5.48 .. 6.313), narrowing cleanly inside +/-0.052 m lip notch.
 const chuteSteps=12,cStart=pos.length/3;
 const chuteSlope=(lipZ-(bedBackZ+.017))/(lipY-backY);
 const chuteN=dirLocal(0,-chuteSlope,1);
 const chuteF=dirLocal(0,1,chuteSlope);
 for(let j=0;j<=chuteSteps;j++){
  const u=j/chuteSteps;
  const y=backY+(lipY-backY)*u;
  const z=(bedBackZ+.017)+(lipZ-(bedBackZ+.017))*u;
  // Width fits strictly inside the stone cheeks (+/-0.305 back -> +/-0.052 at lip).
  const w=.304-.036*u-.216*Math.pow(u,4.2);
  const tau=clock.at(u);
  for(const x of [-w,0,w]){
   push(x,y,z,chuteN,chuteF,[tau,x,u,1],[0,0,tauLip,u]);
  }
  if(j){
   const cur=cStart+j*3,prev=cur-3;
   quad(prev,prev+1,cur+1,cur);
   quad(prev+1,prev+2,cur+2,cur+1);
  }
 }

 // 3. Free-fall parabolic gravity jet (exact flight time & volumetric flux conservation).
 const jetSteps=16,slices=12,jStart=pos.length/3;
 for(let j=0;j<=jetSteps;j++){
  const u=j/jetSteps;
  const st=jet.state(u);
  const tau=tauLip+st.t;
  // Tangent along trajectory in local frame (0, vy, vz); normal in Y-Z plane is (0, -vz, vy).
  const speed=max(.05,st.speed);
  const ty=st.vy/speed,tz=st.vz/speed;
  const ny=-tz,nz=ty; // points outward/upward from parabola spine
  const flowT=dirLocal(0,ty,tz);
  for(let i=0;i<=slices;i++){
   const a=2*PI*i/slices;
   const ca=cos(a),sa=sin(a);
   const px=ca*st.rx;
   const py=st.y+sa*st.rz*ny;
   const pz=st.z+sa*st.rz*nz;
   // Analytic outward surface normal of elliptical tube.
   const nLocal=dirLocal(ca/max(.004,st.rx),sa*ny/max(.004,st.rz),sa*nz/max(.004,st.rz));
   push(px,py,pz,nLocal,flowT,[tau,ca*st.rx,u,2],[a,st.speed,tauLip,u]);
  }
  if(j){
   const row=slices+1;
   for(let i=0;i<slices;i++){
    const cur=jStart+j*row+i,prev=cur-row;
    quad(prev,cur,cur+1,prev+1);
   }
  }
 }

 // 4. Soft transparent splash & bubble collar at exact physical landing (0, impactY, poolZ + 0.003).
 const R=.22,sStart=pos.length/3;
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(const [ux,uy] of corners){
  push(ux*R,impactY+uy*R,poolZ+.003,upN,outDir,[tauImpact,ux*R,R,3],[ux,uy,tauImpact,0]);
 }
 quad(sStart,sStart+1,sStart+2,sStart+3);

 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geom.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 geom.setAttribute('flowDir',new T.Float32BufferAttribute(fdir,3));
 geom.setAttribute('flow',new T.Float32BufferAttribute(flow,4));
 geom.setAttribute('flowMeta',new T.Float32BufferAttribute(meta,4));
 geom.setIndex(index);
 return geom;
}
