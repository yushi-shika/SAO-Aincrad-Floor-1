import * as T from '../../../work/node_modules/three/build/three.module.js';

// Occlusion from moving feet is missing in a static irradiance bake, and
// vanishes from a screen-space estimate when one looks away. Accumulate
// projected optical thickness at the soles and in the penumbra underneath
// each body, in two nested world-space fields. Both are texel-snapped.
const vert=`
attribute vec4 footprint,axis;
varying vec2 coord;
varying float energy,bound;
void main(){
 vec2 r=position.xy;
 vec2 p=footprint.xy+mat2(axis.xy,axis.zw)*r;
 coord=r;energy=footprint.z;bound=footprint.w;
 gl_Position=vec4(p.x*2.-1.,p.y+bound-1.,0.,1.);
}`;
const frag=`
varying vec2 coord;
varying float energy,bound;
uniform float size;
void main(){
 if(gl_FragCoord.y<size*bound||gl_FragCoord.y>=size*(bound+1.))discard;
 float d=dot(coord,coord);
 float power=energy*max(0.,exp2(-5.32*d)-.025);
 gl_FragColor=vec4(power,0.,0.,1.);
}`;
const nearWidth=20.,farWidth=278.;
export function footprints(renderer,models,rig,U,horses=[]){
 const camera=new T.Camera();
 const stamps=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
 const bodies=models.people,birds=models.birds,contacts=rig.contacts;
 const rows=new T.InstancedInterleavedBuffer(new Float32Array(8*2*(7*bodies.length+3*birds.length+9*horses.length)),8).setUsage(T.DynamicDrawUsage);
 const data=rows.array;
 stamps.setAttribute('footprint',new T.InterleavedBufferAttribute(rows,4,0));
 stamps.setAttribute('axis',new T.InterleavedBufferAttribute(rows,4,4));
 const uniforms={size:{value:0}};
 const stain=new T.ShaderMaterial({uniforms,fragmentShader:frag,vertexShader:vert,
  depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 const patch=new T.Mesh(stamps,stain);patch.frustumCulled=false;
 let target=null,res=0,startX=Infinity,startY=Infinity,last=-1,n=0;
 let attendance=-1;
 const vector=U.shadeGrid.value;
 function add(x,y,dx,dy,c,s,strength,far){
  const scale=far?farWidth:nearWidth;
  if(far){
   // Integrate broad footprints at a distance, conserving area on the
   // lower-resolution grid. The sole itself is in the close field.
   const u=2.*scale/res;
   const a=Math.sqrt(dx*dx+u*u),b=Math.sqrt(dy*dy+u*u);
   strength*=dx*dy/(a*b);dx=a;dy=b;
  }else{x-=startX;y-=startY}
  if(Math.abs(x)>scale*.5+dx+dy||Math.abs(y)>scale*.5+dx+dy||strength<.0021)return;
  data[n++]=x/scale+.5;data[n++]=y/scale+.5;data[n++]=strength;data[n++]=far;
  data[n++]= c*dx/scale;data[n++]=s*dx/scale;
  data[n++]=-s*dy/scale;data[n++]=c*dy/scale;
 }
 function write(px,py,a,b,c,s,t){
  add(px,py,a,b,c,s,t,0);
  add(px,py,a,b,c,s,t,1);
 }
 function update(t,eye,tier){
  const size=Math.min([640,1024,1792,2048][tier],Math.floor(renderer.capabilities.maxTextureSize*.5));
  if(!target||size!==res){
   target?.dispose();
   target=new T.WebGLRenderTarget(size,2*size,{depthBuffer:false,format:T.RedFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
   target.texture.name='Footfall';U.shadeTex.value=target.texture;uniforms.size.value=res=size;
   last=-1;
  }
  const snap=48*nearWidth/size,x=snap*Math.round(eye.x/snap),y=snap*Math.round(eye.y/snap);
  // Time of day can change while animation time and camera do not.
  const version=models.hours?.version??0;
  if(last===t&&x===startX&&y===startY&&attendance===version)return;
  attendance=version;
  last=t;startX=x;startY=y;
  vector.set(x,y,1/nearWidth,1/farWidth);
  n=0;
  for(const item of bodies){
   if(item.away)continue;
   const a=item.pose,k=a[8],c=1-2*a[6]*a[6],s=2*a[6]*a[7],x0=a[0],y0=a[1];
   const row=Math.floor(a[11]),v=contacts[row],u=contacts[row+1],mix=a[11]-row;
   if(!v||!u)continue;
   const seated=(a[19]&3)===2;
   const offset=seated?-.104:0;
   write(x0-s*k*offset,y0+c*k*offset,.433*k,.488*k,c,s,seated?.138:.117);
   for(let i=0;i<12;i+=3){
    const dx=(v[i]+(u[i]-v[i])*mix)*.0001*k,dy=(v[i+1]+(u[i+1]-v[i+1])*mix)*.0001*k;
    const z=Math.max(0,(v[i+2]+(u[i+2]-v[i+2])*mix)*.0001*k-.007);
    const px=x0+c*dx-s*dy,py=y0+s*dx+c*dy;
    if(i%6===0)write(px,py,.158*k,.217*k,c,s,.166*Math.exp(-z*5.));
    const power=Math.exp(-z*31.)*(i%6===0?.455:.386);
    write(px,py,.063*k+.32*z,.095*k+.42*z,c,s,power);
   }
  }
  for(const item of birds){
   const a=item.pose,k=a[8],c=1-2*a[6]*a[6],s=2*a[6]*a[7],x0=a[0],y0=a[1];
   const lift=a[11];
   write(x0+.068*k*s,y0-.068*k*c,(.619+.15*lift)*k,(.88+.13*lift)*k,c,s,.166-.064*lift);
   for(let i=-1;i<=1;i+=2){
    write(x0+k*(.095*i*c+.153*s),y0+k*(.095*i*s-.153*c),k*.151,k*.247,c,s,.267*(1.-lift));
   }
  }
  for(const {x:hx,y:hy,c,s,scale:k,feet} of horses){
   // The distant tile only covers town. Filter whole animals before
   // sampling the foot, whose tip prints less than a flat shoe.
   if(Math.abs(hx-startX)>11.5||Math.abs(hy-startY)>11.5)continue;
   add(hx,hy,.44*k,.92*k,c,s,.135,0);
   for(const [fx,fy,tip] of feet){
    const w=tip?.72:1;
    add(fx,fy,.18*k,.23*k,c,s,.12*w,0);
    add(fx,fy,.095*k,.115*k*w,c,s,.38*w,0);
   }
  }
  if(n>data.length)throw Error('Footfall capacity exceeded');
  stamps.instanceCount=n/8;rows.clearUpdateRanges();rows.addUpdateRange(0,n);rows.needsUpdate=true;
  renderer.setRenderTarget(target);renderer.clear();renderer.render(patch,camera);
 }
 return {update,dispose(){stamps.dispose();stain.dispose();target?.dispose();U.shadeTex.value=null}};
}
