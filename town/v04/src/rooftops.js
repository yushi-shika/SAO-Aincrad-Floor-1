import * as T from '../../../work/node_modules/three/build/three.module.js';
import {addOrnaments} from './rooftops-courts.js';
import {roofField,lightField} from './rooftops-map.js';
import {roofVertex,roofFragment,streetFragment,pavingTransition} from './rooftops-surface.js';

// Keep the film placements and the street culler intact. The overhead
// view reuses the compact bank for its facades and upper cloister.
const visibleFromAir=new Set(['A01','A02','A04','A07','A11','H01','H02',
 'R00','R01','R02','R03','R04','R05','R06','R07','R08','R16','R17',
 'W01','T01','T02','T03','T04','T05','BG01','BG05','BG06','BG07','BG08',
 'P01','P04','O01','O02']);
export function roofReach(k){return visibleFromAir.has(k)?6280:0}

export function profileOfRoof(geom,level){
 // Read each of the native house types once, before a handheld releases
 // the interleaved CPU copy. Stone corners end at the eave. The ceramic
 // and slate faces above them also give the direction and length of the ridge.
 const a=geom.attributes.pointKey,raw=a.data.array;
 const {base:o,span:e}=level;
 let cornice=0,ridge=0,finish=0,alongX=0,alongY=0;
 const peaks=[],caps=new Map();
 let slope=.81,crest=0;
 for(let i=0;i<raw.length;i+=a.data.stride){
  const x=Math.abs(o[0]+raw[i]*e[0]/65535),y=Math.abs(o[1]+raw[i+1]*e[1]/65535),z=o[2]+raw[i+2]*e[2]/65535;
  if(x>4.957&&x<5.016&&y>4.403&&y<4.445)cornice=Math.max(cornice,z);
  const k=raw[i+3]&511;
  if(k===69){
   const px=o[0]+raw[i]*e[0]/65535,py=o[1]+raw[i+1]*e[1]/65535;
   const key=px*py>0||Math.abs(px)<1.95?0:Math.sign(px);
   let cap=caps.get(key);
   if(!cap)caps.set(key,cap={x:0,y:0,z:-1,count:0});
   cap.x+=px;cap.y+=py;cap.z=Math.max(cap.z,z);cap.count++;
  }
  if(k===75||k===80||k===83||k===92||k===93||k===94){
   peaks.push([x,y,z,k]);if(z>ridge){ridge=z;finish=k}
  }
 }
 for(const [x,y,z,id] of peaks)if(z>ridge-.196&&id===finish){
  alongX=Math.max(alongX,x);alongY=Math.max(alongY,y);
 }
 if(ridge<12)ridge=e[2]+o[2];
 if(cornice<8||cornice>ridge-.85)cornice=ridge-4.1;
 const profile=new T.Vector4(cornice,ridge,alongY>alongX?-alongY:alongX,finish);
 const pitch=profile.z<0?0:1;
 const low=peaks[0],high=peaks[2];
 if(low&&high&&low[pitch]>2&&high[2]>low[2]){
  slope=(high[2]-low[2])/low[pitch];crest=high[2];
 }
 profile.pitch=slope;profile.crest=crest||ridge-.16;
 profile.stacks=Array.from(caps.values(),p=>[p.x/p.count,p.y/p.count,p.z]);
 return profile;
}

const bounds=new T.Box3(new T.Vector3(-464,-172,-.1),new T.Vector3(464,310,55));
function surface(U,fragment,extra={}){
 return new T.ShaderMaterial({uniforms:{...U,...extra},vertexShader:roofVertex,
  fragmentShader:fragment,side:T.DoubleSide});
}
function upperStreet(m){
 // Keep the film's painted glass and all stone carvings. Below the north
 // causeway a second strip of grass lies only 8 cm below the paving. Give
 // the town ground sole ownership of that strip even in a long projection.
 return new T.ShaderMaterial({name:'Town from above',uniforms:m.uniforms,side:m.side,
  vertexShader:m.vertexShader,defines:m.defines,
  fragmentShader:'#define main drawStreet\n'+m.fragmentShader+`
#undef main
void main(){
 if(mtl==99&&wp.y<309.5&&length(wp.xy+vec2(0.,154.))<463.57)discard;
 drawStreet();
 // The lower arcade and the inland side of the curtain are outside the
 // baked street probes. Keep their stonework out of absolute black.
 if(mtl!=99){
  vec3 bounce=vec3(.081,.089,.103)*matValue(mtl,0).rgb;
  float air=smoothstep(20.,46.,cameraPosition.z);
  float shade=1.-smoothstep(.019,.126,dot(gl_FragColor.rgb,vec3(.26,.60,.14)));
  float grain=.63+.64*texture(wearTex,wp*.151).r;
  float relief=.34+min(1.,tintAO.w)*.61;
  gl_FragColor.rgb+=bounce*(air*shade*grain*relief);
 }
 if((mtl==68||mtl==79||mtl==89)&&wp.z>3.3){
  float lit=smoothstep(21.,36.,cameraPosition.z)*twilight;
  gl_FragColor.rgb+=lit*vec3(2.17,.615,.125);
 }
}
`});
}
export function createRoofs(scene,clusters){
 const U=clusters[0].program.color.uniforms;
 U.roofMap={value:null};
 let ornaments=null,inner=null,stone=null;
 const light=new T.Vector3(99,99,99);
 for(const cl of clusters){
  if(cl.k==='R00'){
   const m=surface(U,streetFragment);
   m.name='Paved courts';
   cl.program={...cl.program,aerial:m};
  }else if(cl.flags==='PAVING'){
   const src=cl.program.color;
   stone??=new T.ShaderMaterial({name:'Rain over the piazza',uniforms:U,defines:{...src.defines,ABOVE_COURT:1},
    side:src.side,vertexShader:src.vertexShader,fragmentShader:pavingTransition(src.fragmentShader)});
   cl.program={...cl.program,aerial:stone};
  }else if(cl.k==='O03'||cl.k==='R01'||cl.k==='R03'||cl.k==='R07'||cl.k==='R08'){
   inner??=upperStreet(cl.program.color);
   cl.program={...cl.program,aerial:inner};
  }else if(cl.k==='R02'){
   const m=surface(U,roofFragment,{profile:{value:new T.Vector4()}});
   m.name='Outer ward';cl.program={...cl.program,aerial:m};
  }
 }
 function ensure(){
  if(ornaments)return;
  const field=roofField(clusters);
  U.roofMap.value=field.texture;
  ornaments=addOrnaments(scene,U,field);
 }
 return {height(x,y){
  if(x*x+y*y<118*118||y< -169||y>309||Math.abs(x)>460)return -Infinity;
  ensure();return ornaments.height(x,y);
 },show(fr,eye,sky,quality){
  const visible=sky&&fr.intersectsBox(bounds);
  if(visible)ensure();
  if(visible&&light.distanceToSquared(U.sun.value)>.00054){
   light.copy(U.sun.value);lightField(U.roofMap.value,light);
  }
  ornaments?.show(fr,eye,visible,quality);
 }};
}

