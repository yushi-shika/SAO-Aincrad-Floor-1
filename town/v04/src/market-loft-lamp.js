import {tradeIndex} from './market-stock.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {colors as C,lathe} from './watermarks-kit.js';

const tau=Math.PI*2;
// The two spun shells hold a tapered, eight-pane lantern. Its shade is
// separated from the oil cup by eight dark reeds and a small retaining wire.
export function pendant(k,level,x,y,z,top,scale,glass){
 const q=k.frame(x,y,z),s=scale,r=.146*s;
 if(level===0){
  glass(x,y,z,r,s);
  q.post(0,0,.269*s,top-z-.269*s,.014*s,C.iron,5);
  lathe(q,0,0,0,[
   [.148*s,0],[.148*s,r*1.25,C.tar],[.186*s,r*1.25,C.bronze],
   [.25*s,r*.42,C.iron],[.286*s,r*.42,C.brass],[.286*s,0,C.iron]
  ],8);
  lathe(q,0,0,0,[
   [-.149*s,0],[-.149*s,r*.94,C.tar],[-.183*s,r*.94,C.brass],
   [-.232*s,r*.46,C.iron],[-.232*s,0,C.bronze]
  ],8);
 }else if(level===1){
  for(let j=0;j<8;j++){
   const co=Math.cos(j*tau/8)*r,si=Math.sin(j*tau/8)*r;
   q.rod([co*.84,si*.84,-.153*s],[co*1.04,si*1.04,.16*s],.011*s,C.pitch,4);
  }
  q.post(0,0,-.266*s,.048*s,.031*s,C.rim,6,.045*s);
  q.post(0,0,.277*s,.062*s,.042*s,C.iron,6,.023*s);
 }else{
  for(const h of [-.091,.08]){
   const a=(.94+.666*h)*r;
   lathe(q,0,0,h*s,[[0,a],[.013*s,a+.001*s,C.bronze]],8);
  }
  q.post(0,0,.199*s,.019*s,.167*s,C.rim,8,.133*s);
  q.post(0,0,top-z-.075*s,.072*s,.031*s,C.bronze,6,.046*s);
 }
}
// Put a metal reflector, brass rim and crossed glazing bars on the original
// square light, keeping its luminous cuboid and its single old light source.
export function guard(k,l,x,y){
 const q=k.frame(x,y,2.073);
 if(l===0){
  q.post(0,0,.169,.111,.215,C.iron,4,.109);
  q.post(0,0,-.246,.055,.058,C.bronze,6,.115);
 }else if(l===1){
  for(const sign of [-1,1]){
   for(const side of [-1,1])q.box(sign*.106,side*.113,-.143,.028,.027,.286,C.bronze);
   q.box(0,0,sign*.145-.014,.276,.292,.021,C.brass);
  }
  q.post(0,0,-.286,.064,.013,C.rim,6,.042);
 }else{
  for(let i=0;i<4;i++){
   const p=q.frame(0,0,0,i*tau*.25),front=i%2?-.109:-.117;
   for(const sign of [-1,1])p.beam([-.098,front,sign*.126],[.098,front,-sign*.126],.009,.01,C.pitch);
  }
  q.box(0,0,.283,.126,.126,.048,C.brass);
 }
}

// The panes use the same solar clock as shop windows but remain unlit
// throughout the day. The entire square takes one draw, with no lamp
// sources detected a second time during joinery UV fitting.
const glassVertex=`
attribute vec2 panel;
varying vec2 uvp;
varying vec3 v;
void main(){
 uvp=panel;
 v=eyePoint()-position;
 gl_Position=projectWorld(position);
}`;
const glassFragment=`
uniform float twilight;
uniform float reach;
uniform float mirrorHeight;
varying vec2 uvp;
varying vec3 v;
void main(){
 float d=length(v);
 vec3 n=normalize(cross(dFdx(v),dFdy(v)));
 if(mirrorHeight>3.&&2.*mirrorHeight-cameraPosition.z-v.z<mirrorHeight-.025)discard;
 float fade=smoothstep(.66,1.,d/reach);
 if(fade>fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
 vec3 view=v/max(d,.001);
 float edge=1.-abs(dot(view,n));
 float band=1.-smoothstep(.039,.58,abs(uvp.y-.408));
 float side=1.-smoothstep(.21,.52,abs(uvp.x-.51));
 float core=band*(.72+.28*side)*(1.-.81*edge);
 vec3 off=vec3(.239,.135,.067)*(.78+.42*band)+vec3(.194,.257,.353)*edge;
 vec3 on=mix(vec3(1.21,.273,.047),vec3(4.86,2.041,.512),core);
 gl_FragColor=vec4(mix(off,on,smoothstep(.055,.65,twilight)),1.);
}`;
export function flames({group,U,air,shader},id,lamps){
 const p=[],uv=[],idx=[],ranges=[];
 for(const {x,y,z,r,scale,a,slot} of lamps){
  const begin=idx.length;
  for(let i=0;i<8;i++){
   const start=p.length/3;
   for(let j=0;j<4;j++){
    const t=(j===1||j===2?1:0),theta=tau*(i+t)/8-a;
    const rr=j<2?r*.807:r;
    p.push(x+rr*Math.cos(theta),y+rr*Math.sin(theta),z+(j<2?-.15:.15)*scale);
    uv.push(t,j<2?0:1);
   }
   idx.push(start,start+1,start+2,start,start+2,start+3);
  }
  ranges.push([begin,idx.length,1<<slot]);
 }
 const g=new T.BufferGeometry(),uniforms=Object.create(U);
 uniforms.reach={value:125};
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('panel',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 g.computeBoundingSphere();
 const m=shader(uniforms,air+glassVertex,glassFragment),mesh=new T.Mesh(g,m);
 mesh.name='Roadside / Market '+id+' oil glass';mesh.visible=false;
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=8;group.add(mesh);
 const ball=g.boundingSphere,cut=[idx.length],stock=tradeIndex(g,cut,ranges);
 function sync(mask){
  if(stock.update(mask))g.setDrawRange(0,cut[0]);
 }
 function show(fr,h,eye,reach){
  uniforms.reach.value=reach;
  mesh.visible=cut[0]>0&&(h<0||h>3.)&&ball.center.distanceTo(eye)-ball.radius<reach&&fr.intersectsSphere(ball);
 }
 function dispose(){group.remove(mesh);g.dispose();m.dispose()}
 return {show,dispose,sync,id};
}

