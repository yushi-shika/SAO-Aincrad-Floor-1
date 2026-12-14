// Volumetric distant-tree impostor geometry, 24-layer side+overhead crown atlas,
// and lighting-matched GLSL shaders. Zero extra samplers, uniforms or attributes.
import * as T from '../../../work/node_modules/three/build/three.module.js';

const {min,max,floor,ceil,sin,cos,sqrt,PI}=Math;

// Exact mid-crown 3D foliage lean per unit height for groves.js tree(sp, v)
// (species order: oak 0/1, spruce 0/1, birch 0/1). Baking subtracts this from
// side projections so each view stays centred on its root, and slopeVertex
// reapplies the instance's true anchor.w-rotated lean for a seamless 3D switch.
export const CROWN_LEAN=[
 [-0.1350, 0.1069],[ 0.1588,-0.0012],
 [-0.0622,-0.0180],[ 0.0362,-0.0428],
 [-0.0911, 0.0875],[-0.1487, 0.1965]
];

export const ATLAS_LAYERS=24;
export const SIDE_Z_MIN=-0.22;
export const SIDE_Z_MAX=1.10;
export const SIDE_Z_SPAN=SIDE_Z_MAX-SIDE_Z_MIN;

// Six genuinely distinct conifer habits baked from the real 3D spruce meshes.
// Varies crown fullness, top bluntness, whorl notches, skirt drop and sway so
// distant conifer hills read as organic forest rather than repeated triangles.
const SPRUCE_HABITS=[
 {bulge:0.26,tierA:0.08,tierF:11.0,tierP:0.4,asym:0.09,topW:0.24,skirt:0.14,vScale:0.96,vShift:0.00,sway:0.05,az:0.31},
 {bulge:0.08,tierA:0.15,tierF:14.8,tierP:1.9,asym:-0.14,topW:0.10,skirt:0.02,vScale:1.03,vShift:0.04,sway:-0.07,az:1.39},
 {bulge:0.34,tierA:0.09,tierF:9.2,tierP:3.2,asym:0.12,topW:0.30,skirt:0.18,vScale:0.90,vShift:-0.02,sway:0.06,az:2.47},
 {bulge:0.12,tierA:0.14,tierF:13.4,tierP:4.7,asym:-0.12,topW:0.14,skirt:-0.04,vScale:1.02,vShift:0.05,sway:-0.08,az:0.84},
 {bulge:0.29,tierA:0.12,tierF:10.4,tierP:5.4,asym:0.16,topW:0.26,skirt:0.10,vScale:0.94,vShift:0.02,sway:0.09,az:1.96},
 {bulge:0.20,tierA:0.11,tierF:12.6,tierP:2.5,asym:-0.10,topW:0.19,skirt:0.16,vScale:0.98,vShift:-0.03,sway:-0.05,az:3.04}
];

// Six-triangle distant tree mesh:
// - Vertical view-facing card (2 tris, pattern.z = 7) with -0.22 underground root foot
// - Domed 3D overhead crown cap (4 tris, pattern.z = 9) centred on the root
// Keeping pattern.z = 8 reserved for legacy groves.js distant() maintains 100%
// compatibility even before the parent connects skylineCrown() in groves.js.
export function skylineCrown(){
 const half=1.38;
 const position=new Float32Array([
  -half,0,SIDE_Z_MIN,  half,0,SIDE_Z_MIN,  half,0,SIDE_Z_MAX, -half,0,SIDE_Z_MAX,
   0,0,1,             -half,-half,0,       half,-half,0,       half,half,0, -half,half,0
 ]);
 const normal=new Float32Array([
  0,0,1, 0,0,1, 0,0,1, 0,0,1,
  0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1
 ]);
 const pattern=new Float32Array([
  0,0,7,1,  1,0,7,1,  1,1,7,1,  0,1,7,1,
  0.5,0.5,9,1,  0,0,9,1,  1,0,9,1,  1,1,9,1,  0,1,9,1
 ]);
 const index=[
  0,1,2, 0,2,3,
  4,5,6, 4,6,7, 4,7,8, 4,8,5
 ];
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(position,3));
 g.setAttribute('normal',new T.BufferAttribute(normal,3));
 g.setAttribute('pattern',new T.BufferAttribute(pattern,4));
 g.setIndex(index);
 return g;
}

export function buildCrownSheet(meshes,masks,side,pocket){
 const dim=pocket?96:128,area=dim*dim;
 const rgba=new Uint8Array(area*4*ATLAS_LAYERS);
 const depth=new Float32Array(area);
 const axes=new Float32Array(area*3);
 const pad=ceil(dim*.037);
 const points=new Float32Array(5*max(...meshes.map(g=>g.attributes.position.count)));
 const relief=v=>max(-.8,min(.92,v*2.4));

 function paintSide(g,a,layer,which,habit){
  depth.fill(-3);
  const p=g.attributes.position.array,n=g.attributes.normal.array,t=g.attributes.pattern.array;
  const c=cos(a),s=sin(a),indices=g.index.array;
  const [lx,ly]=CROWN_LEAN[which];
  const leanProj=lx*c-ly*s;
  const isPine=which===2||which===3;
  const leafCut=isPine?58:74;
  for(let i=0,j=0,k=0;i<p.length;i+=3,j+=5,k+=4){
   const px=p[i],py=p[i+1],pz=p[i+2];
   const bark=t[k+2]<0;
   let u=(px*c-py*s)-leanProj*max(0,pz);
   let v=pz;
   if(habit&&!bark&&pz>0.06){
    const h=min(1,max(0,(pz-0.10)/0.86));
    const arch=sin(PI*h);
    const tier=sin(pz*habit.tierF+habit.tierP);
    const sideSign=u>=0?1:-1;
    const tipFill=habit.topW*h*h;
    const skirtFill=habit.skirt*(1-h)*(1-h);
    const scaleX=max(0.55,1+habit.bulge*arch+habit.tierA*tier+habit.asym*sideSign*arch+tipFill+skirtFill);
    u=u*scaleX+habit.sway*arch;
    v=max(0.06,pz*habit.vScale+habit.vShift*(1-h)+0.028*habit.tierA*tier*arch);
   }
   points[j]=(u/2.76+.5)*dim-.5;
   points[j+1]=(v-SIDE_Z_MIN)*dim/SIDE_Z_SPAN-.5;
   points[j+2]=px*s+py*c;
   points[j+3]=n[i]*c-n[i+1]*s;
   points[j+4]=n[i+2];
  }
  for(let f=0;f<indices.length;f+=3){
   const u=indices[f]*5,v=indices[f+1]*5,w=indices[f+2]*5;
   const i=indices[f]*4,j=indices[f+1]*4,k=indices[f+2]*4;
   const ax=points[u],ay=points[u+1],bx=points[v],by=points[v+1],cx=points[w],cy=points[w+1];
   const lo=max(2,ceil(min(ax,bx,cx))),hi=min(dim-3,floor(max(ax,bx,cx)));
   const bottom=max(1,ceil(min(ay,by,cy))),top=min(dim-3,floor(max(ay,by,cy)));
   if(lo>hi||bottom>top)continue;
   const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-dy*ex;
   if(det>-.0001&&det<.0001)continue;
   const slot=t[i+2],bark=slot<0;
   for(let y=bottom;y<=top;y++){
    const first=(y-ay)/det;
    for(let x=lo,index=y*dim+lo;x<=hi;x++,index++){
     const next=(x-ax)/det;
     const b=next*ey-first*ex,h=first*dx-next*dy,r=1.-b-h;
     if(b<0||h<0||r<0)continue;
     const z=points[u+2]*r+points[v+2]*b+points[w+2]*h;
     if(z<=depth[index])continue;
     let pigment=-1;
     if(!bark){
      const tx=floor((t[i]*r+t[j]*b+t[k]*h)*side);
      const ty=floor((t[i+1]*r+t[j+1]*b+t[k+1]*h)*side);
      const leaf=masks[ty*4*side+tx+slot*side];
      if(leaf<leafCut)continue;
      pigment=.28+.86*leaf/255;
     }
     depth[index]=z;
     axes[index*3]=r*points[u+3]+b*points[v+3]+h*points[w+3];
     axes[index*3+1]=r*points[u+4]+b*points[v+4]+h*points[w+4];
     axes[index*3+2]=pigment*(r*t[i+3]+b*t[j+3]+h*t[k+3]);
    }
   }
  }
  // Extend and reinforce the underground root collar (z in [-0.22, 0.05]) so
  // steep slopes and coarse distant terrain chords never reveal a floating gap,
  // and trunks remain visible through mip 3..4.
  const yGround=floor((0-SIDE_Z_MIN)*dim/SIDE_Z_SPAN);
  const cxRoot=floor(dim*0.5);
  const footHalf=max(2,ceil(dim*(isPine?0.025:0.031)));
  for(let y=1;y<=yGround+3;y++){
   const tFoot=min(1,max(0,(yGround+3-y)/max(1,yGround+2)));
   const hw=footHalf+floor(tFoot*1.6);
   for(let x=max(2,cxRoot-hw);x<=min(dim-3,cxRoot+hw);x++){
    const idx=y*dim+x;
    if(depth[idx]>-2)continue;
    depth[idx]=-0.04;
    axes[idx*3]=(x-cxRoot)/max(1,hw)*0.45;
    axes[idx*3+1]=-0.15;
    axes[idx*3+2]=-0.72;
   }
  }
  // Per-species foliage light offset calibrated against real 3D luminance across
  // morning, noon, afternoon, twilight and night.
  const lightLift=isPine?0.095:which>=4?0.026:0.008;
  const gap=pad*dim;
  for(let y=1;y<dim-2;y++){
   for(let x=2,l=y*dim+x;x<dim-2;x++,l++){
    const z=depth[l];
    if(z<-2)continue;
    const v=4*(l+layer*area);
    const pigment=axes[3*l+2],wood=pigment<0;
    const left=relief(z-(x<pad?-3:depth[l-pad])),right=relief(z-(x+pad>=dim?-3:depth[l+pad]));
    const under=relief(z-(y<pad?-3:depth[l-gap])),over=relief(z-(y+pad>=dim?-3:depth[l+gap]));
    const shoulder=(x/dim-.5)*2.76;
    const bough=y/dim;
    let na=axes[3*l],nc=axes[3*l+1];
    if(!wood){
     na=.56*na+.616*shoulder+.466*(right-left);
     nc=.548*nc+.354*(bough-.51)+.498*(over-under);
    }
    const forward=max(.154,.277+.283*z);
    const unit=127/sqrt(na*na+nc*nc+forward*forward);
    const opening=(left+right+under+over)*.25;
    const light=.52*pigment+.226*z+.157*opening+.215*(bough-.5)+lightLift;
    rgba[v]=128+unit*na;
    rgba[v+1]=128+unit*nc;
    rgba[v+2]=wood?34+23*max(0,nc):max(82,min(255,78+159*light));
    rgba[v+3]=255;
   }
  }
 }

 function paintTop(g,layer,which){
  depth.fill(-3);
  const p=g.attributes.position.array,n=g.attributes.normal.array,t=g.attributes.pattern.array;
  const indices=g.index.array;
  const isPine=which===2||which===3;
  const leafCut=isPine?54:68;
  for(let i=0,j=0;i<p.length;i+=3,j+=5){
   const s=isPine?1.14:1.0;
   points[j]=(p[i]*s/2.76+.5)*dim-.5;
   points[j+1]=(p[i+1]*s/2.76+.5)*dim-.5;
   points[j+2]=p[i+2];
   points[j+3]=n[i];
   points[j+4]=n[i+1];
  }
  for(let f=0;f<indices.length;f+=3){
   const u=indices[f]*5,v=indices[f+1]*5,w=indices[f+2]*5;
   const i=indices[f]*4,j=indices[f+1]*4,k=indices[f+2]*4;
   const ax=points[u],ay=points[u+1],bx=points[v],by=points[v+1],cx=points[w],cy=points[w+1];
   const lo=max(2,ceil(min(ax,bx,cx))),hi=min(dim-3,floor(max(ax,bx,cx)));
   const bottom=max(2,ceil(min(ay,by,cy))),top=min(dim-3,floor(max(ay,by,cy)));
   if(lo>hi||bottom>top)continue;
   const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-dy*ex;
   if(det>-.0001&&det<.0001)continue;
   const slot=t[i+2],bark=slot<0;
   for(let y=bottom;y<=top;y++){
    const first=(y-ay)/det;
    for(let x=lo,index=y*dim+lo;x<=hi;x++,index++){
     const next=(x-ax)/det;
     const b=next*ey-first*ex,h=first*dx-next*dy,r=1.-b-h;
     if(b<0||h<0||r<0)continue;
     const z=points[u+2]*r+points[v+2]*b+points[w+2]*h;
     if(z<=depth[index])continue;
     let pigment=-1;
     if(!bark){
      const tx=floor((t[i]*r+t[j]*b+t[k]*h)*side);
      const ty=floor((t[i+1]*r+t[j+1]*b+t[k+1]*h)*side);
      const leaf=masks[ty*4*side+tx+slot*side];
      if(leaf<leafCut)continue;
      pigment=.28+.86*leaf/255;
     }
     depth[index]=z;
     axes[index*3]=r*points[u+3]+b*points[v+3]+h*points[w+3];
     axes[index*3+1]=r*points[u+4]+b*points[v+4]+h*points[w+4];
     axes[index*3+2]=pigment*(r*t[i+3]+b*t[j+3]+h*t[k+3]);
    }
   }
  }
  const lightLift=isPine?0.022:which>=4?0.048:0.024;
  const gap=pad*dim;
  for(let y=2;y<dim-2;y++){
   for(let x=2,l=y*dim+x;x<dim-2;x++,l++){
    const z=depth[l];
    if(z<-2)continue;
    const v=4*(l+layer*area);
    const pigment=axes[3*l+2],wood=pigment<0;
    const left=relief(z-(x<pad?-3:depth[l-pad])),right=relief(z-(x+pad>=dim?-3:depth[l+pad]));
    const under=relief(z-(y<pad?-3:depth[l-gap])),over=relief(z-(y+pad>=dim?-3:depth[l+gap]));
    const sx=(x/dim-.5)*2.76,sy=(y/dim-.5)*2.76;
    let nx=axes[3*l],ny=axes[3*l+1];
    if(!wood){
     nx=.48*nx+.44*sx+.44*(right-left);
     ny=.48*ny+.44*sy+.44*(over-under);
    }
    const nz=max(.28,.56+.32*(z-.48));
    const unit=127/sqrt(nx*nx+ny*ny+nz*nz);
    const opening=(left+right+under+over)*.25;
    const light=.50*pigment+.28*(z-.30)+.15*opening+lightLift;
    rgba[v]=128+unit*nx;
    rgba[v+1]=128+unit*ny;
    rgba[v+2]=wood?34+20*max(0,nz):max(82,min(255,78+159*light));
    rgba[v+3]=255;
   }
  }
 }

 for(let i=0;i<6;i++){
  const fam=floor(i/3),asp=i%3;
  paintSide(meshes[fam],.346+2.094*asp+.476*fam,i,fam,null);
 }
 for(let i=0;i<6;i++){
  const fam=floor(i/3),which=2+fam,h=SPRUCE_HABITS[i];
  paintSide(meshes[which],h.az,6+i,which,h);
 }
 for(let i=0;i<6;i++){
  const fam=floor(i/3),asp=i%3,which=4+fam;
  paintSide(meshes[which],.412+2.094*asp+.518*fam,12+i,which,null);
 }
 for(let i=0;i<6;i++){
  paintTop(meshes[i],18+i,i);
 }

 const sheet=new T.DataArrayTexture(rgba,dim,dim,ATLAS_LAYERS);
 sheet.name='Branch light and openings';
 sheet.minFilter=T.LinearMipmapLinearFilter;
 sheet.magFilter=T.LinearFilter;
 sheet.generateMipmaps=true;
 sheet.needsUpdate=true;
 return sheet;
}

export const skylineVertex=`
attribute vec4 pattern,anchor,scales;
uniform vec3 sun;
uniform float sceneTime;
varying vec3 crownUV;
varying vec2 profile;
varying vec3 sap,light;
varying float coverage,mist;
void main(){
 float height=scales.x,radius=scales.y,variety=scales.z;
 bool pine=variety>=1.&&variety<2.,silver=variety>=3.;
 float seed=fract(variety);
 float family=step(3.14159265,anchor.w);
 float habit=fract(.937+seed*1.496+abs(anchor.x*.1037)+abs(anchor.y*.0619));
 float habit2=fract(habit*17.31+seed*7.13);
 float turn=step(.5,habit)*2.-1.;
 float face=fract(habit*2.);
 bool isCap=pattern.z>8.5;
 bool hasCap=pattern.z<7.5||isCap;
 vec3 toEye=eyePoint()-anchor.xyz;
 float dist3=max(1.,length(toEye));
 float horizSq=dot(toEye.xy,toEye.xy);
 vec2 look=horizSq>.0001?toEye.xy*inversesqrt(horizSq):vec2(0.,1.);
 vec2 right=vec2(look.y,-look.x);
 float elev=clamp(toEye.z/dist3,0.,1.);
 // Ground-level and water-reflection passes clip the overhead cap cleanly.
 // Steep overhead views smoothly hand off from the side card to the 3D dome.
 float capW=isCap?smoothstep(.12,.36,elev):1.;
 float sideW=(hasCap&&!isCap)?1.-smoothstep(.60,.90,elev):1.;
 float partW=isCap?capW:sideW;
 coverage=scales.w*partW;
 if(coverage<=.004){
  crownUV=vec3(0.);profile=vec2(0.);sap=vec3(0.);light=vec3(0.,0.,1.);mist=0.;
  gl_Position=vec4(2.,2.,2.,1.);
  return;
 }
 // Keep exact 3D proportions at the LOD switch, then introduce gentle organic
 // width and height variety across distant hillsides to break uniform rows.
 float farMix=smoothstep(155.,360.,dist3);
 float wVar=pine?mix(1.,1.08+.28*(habit2-.5),farMix):mix(1.,1.02+.22*(habit2-.5),farMix);
 float hVar=pine?mix(1.,1.+.12*(fract(habit2*5.37)-.5),farMix):1.;
 // Match the exact 3D trunk lean vector from tree(sp, family) rotated by anchor.w.
 vec2 baseLean=pine?(family<.5?vec2(-.0622,-.0180):vec2(.0362,-.0428)):
               silver?(family<.5?vec2(-.0911,.0875):vec2(-.1487,.1965)):
                      (family<.5?vec2(-.1350,.1069):vec2(.1588,-.0012));
 float ca=cos(anchor.w),sa=sin(anchor.w);
 mat2 treeRot=mat2(ca,sa,-sa,ca);
 vec2 worldLean=treeRot*baseLean;
 float pulse=sceneTime*1.558+anchor.x*.391+anchor.y*.173;
 float zLocal;
 vec3 pos;
 float slot;
 if(isCap){
  float zRim=pine?.22:silver?.36:.42;
  float zApex=pine?.96:silver?.95:.94;
  zLocal=mix(zRim,zApex,position.z);
  float rise=max(0.,zLocal);
  float wind=.013*sin(pulse+rise*4.11);
  vec2 localXY=position.xy*(radius*wVar);
  vec2 worldXY=treeRot*localXY+vec2(1.,.44)*(wind*radius*rise);
  pos=anchor.xyz+vec3(worldXY,height*hVar*zLocal);
  slot=18.+(pine?2.:silver?4.:0.)+family;
  light=vec3(ca*sun.x+sa*sun.y,-sa*sun.x+ca*sun.y,sun.z);
 }else{
  zLocal=mix(${SIDE_Z_MIN.toFixed(4)},${SIDE_Z_MAX.toFixed(4)},pattern.y);
  float rise=max(0.,zLocal);
  float wind=.013*sin(pulse+rise*4.11);
  float extraLean=(pine?.11:.14)*(fract(21.27*habit)-.5)*farMix;
  float leanRight=dot(worldLean,right)+extraLean;
  // Keep root anchored and apply subtle crown shoulder tilt only near the top.
  float topTilt=(pine?.035:.065)*(fract(9.52*habit)-.5)*smoothstep(.30,.95,rise)*farMix;
  float lateral=radius*(turn*position.x*wVar+(leanRight+wind)*rise);
  float worldZ=anchor.z+height*(hVar*zLocal-position.x*topTilt);
  pos=vec3(anchor.xy+right*lateral,worldZ);
  float aspect=floor(face*3.);
  slot=(pine?6.:silver?12.:0.)+3.*family+aspect;
  light=vec3(turn*dot(sun.xy,right),sun.z,dot(sun.xy,look));
 }
 crownUV=vec3(pattern.xy,slot);
 profile=vec2(zLocal,variety);
 sap=pine?mix(vec3(.023,.054,.036),vec3(.084,.139,.066),seed):
     silver?mix(vec3(.094,.139,.037),vec3(.255,.302,.064),seed):
            mix(vec3(.037,.084,.031),vec3(.156,.194,.037),seed);
 mist=haze(pos);
 gl_Position=projectWorld(pos);
}`;

export const skylineFragment=`
uniform highp sampler2DArray branchLight;
uniform float sampleMask,twilight,mirrorHeight;
uniform vec3 solar;
varying vec3 crownUV;
varying vec2 profile;
varying vec3 sap,light;
varying float coverage,mist;
void main(){
 // Premultiplied RGBA keeps fine openings neutral across mip levels.
 vec4 photo=texture(branchLight,crownUV,-.813);
 if(mirrorHeight>=0.&&profile.x<-.02)discard;
 if(coverage<1.){
  // Exact same screen-space hash as groves.js canopyFragment for gap-free
  // complementary crossfade across the 3D <-> billboard interval.
  vec3 hash=fract(floor(gl_FragCoord.xyx)*vec3(.1031,.103,.0973));
  hash+=dot(hash,hash.yzx+33.33);
  float dither=fract((hash.x+hash.y)*hash.z);
  if(coverage<=1.-dither)discard;
 }
 if(photo.a<(sampleMask>.5?.109:.329))discard;
 float alpha=sampleMask>.5?smoothstep(.084,.662,photo.a):1.;
 vec3 sheet=photo.rgb/photo.a;
 vec2 arch=2.*sheet.rg-1.;
 vec3 normal=vec3(arch,sqrt(max(.045,1.-dot(arch,arch))));
 bool isCap=crownUV.z>17.5;
 float worldNz=isCap?normal.z:arch.y;
 float lightward=max(0.,dot(normal,light));
 float tips=smoothstep(.26,.94,sheet.b);
 float foliage=smoothstep(.184,.31,sheet.b);
 float height=smoothstep(.14,.86,profile.x);
 float seed=fract(profile.y);
 bool pine=profile.y>=1.&&profile.y<2.;
 vec3 bark=profile.y>=3.?mix(vec3(.29,.281,.23),vec3(.436,.426,.343),seed):
           mix(vec3(.07,.042,.024),vec3(.15,.093,.055),seed);
 if(pine)bark*=vec3(.68,.66,.64);
 vec3 pigment=mix(bark,sap,foliage);
 // Match groves.js canopyVertex sky + linear solar diffuse + twilight tint so
 // switching from 3D trees to distant billboards has zero darkening jump.
 vec3 nightSky=mix(vec3(1.),vec3(.38,.43,.66),twilight);
 vec3 sky=vec3(.456,.508,.597)*(.889+.39*worldNz)*nightSky;
 float ray=mix(lightward,lightward*lightward,.18);
 float translucent=isCap?.22*max(0.,1.-light.z):max(0.,-light.z);
 float back=translucent*translucent*translucent;
 vec3 direct=solar*(.036+.485*ray*(.74+.48*tips)+vec3(.42,.34,.12)*back*(.14+.72*tips)*(1.-twilight));
 // Grounding AO near the root foot marries the billboard base to groveRange.
 float footAO=mix(.68,1.,smoothstep(-.06,.16,profile.x));
 float crown=(.54+.51*height+.24*tips)*(.84+.28*tips)*(isCap?.82:1.);
 vec3 leaf=sky+direct;
 vec3 colour=pigment*leaf*mix(.88*footAO,crown,foliage);
 vec3 warm=vec3(.036,.046,.012)*tips*tips*(.20+ray+.72*back)*(1.-.92*twilight);
 colour+=solar*warm*foliage;
 gl_FragColor=vec4(mix(colour,vec3(.853,.898,.985),mist),.993*alpha);
}`;
