import * as T from '../../../work/node_modules/three/build/three.module.js';

// The field is rebuilt from the placements in the loaded catalogue. One
// texel per metre is enough for contact shade and the extent of backyards.
const width=928,height=484,left=464,south=173;
const clamp=x=>Math.max(0,Math.min(x,1));
// Propagate the skyline down a scanline in the dominant sun direction.
// Alpha stores the height of the shadow just BEFORE each building. The
// next cell uses the greater of ground obstruction and incoming shadow.
// This avoids projecting a dotted row of tree crowns onto the piazza.
export function lightField(texture,sun){
 const a=texture.image.data,stepX=sun.x>0?1:-1,stepY=sun.y>0?1:-1;
 const dx=Math.abs(sun.x),dy=Math.abs(sun.y),across=dx>=dy;
 const dominant=Math.max(.0001,dx,dy),ratio=Math.min(dx,dy)/dominant;
 const drop=6.71*Math.max(.078,sun.z)/dominant;
 const off=4*(across?stepX:stepY*width),side=4*(across?stepY*width:stepX);
 for(let j=0;j<height;j++){
  const y=stepY>0?height-j-1:j;
  let i=4*(y*width+(stepX>0?width-1:0));
  for(let x=0;x<width;x++,i-=stepX*4){
   if((across?x:j)===0){a[i+3]=0;continue}
   const p=i+off,q=p+side;
   const z=Math.max(a[p+1],a[p+3]);
   const edge=(across?j:x)>0?Math.max(a[q+1],a[q+3]):0;
   a[i+3]=Math.max(0,z+ratio*(edge-z)-drop+.5);
  }
 }
 texture.needsUpdate=true;
}
export function roofField(clusters){
 const houses=[],plots=[],trees=[],bytes=new Uint8Array(width*height*4);
 for(let j=0;j<bytes.length;j+=4)bytes[j]=255;
 for(const cl of clusters){
  if(!['R01','R02','R03'].includes(cl.k)||cl.tag!=='solid')continue;
  const profile=cl.program.aerial?.uniforms.profile?.value;
  for(const {obj:{pose:a}} of cl.instances){
   const x=a[0],y=a[1],c=1-2*a[6]*a[6],s=2*a[7]*a[6],w=5.07*a[8],l=4.53*a[9];
   const z=a[2]+a[10]*(profile?.x??cl.ctr.z*1.67);
   const roof=profile?.y??cl.ctr.z*1.91;
   houses.push({x,y,c,s,a,w,l,profile,roof,z});
   for(let v=Math.max(0,Math.floor(y+south-24));v<Math.min(height,y+south+24);v++){
    const dy=v+.5-south-y;
    for(let u=Math.max(0,Math.floor(x+left-24));u<Math.min(width,x+left+24);u++){
     const dx=u+.5-left-x;
     const dv=Math.abs(dy*c-dx*s)-l,du=Math.abs(dx*c+dy*s)-w;
     const d=Math.sqrt(Math.max(0,dv)**2+Math.max(0,du)**2),j=4*(v*width+u);
     if(d<15)bytes[j]=Math.min(bytes[j],d*17);
     if(d<.85)bytes[j+1]=Math.max(bytes[j+1],Math.min(255,z*6.7*clamp(1.27-d*1.36)));
    }
   }
  }
 }
 // Archive trees have sculpted branches at street level. Retain their
 // true position and species height after those branches become subpixel.
 function disk(x,y,r,z,near){
  const extent=Math.ceil(r+near),cx=Math.floor(x+left),cy=Math.floor(y+south);
  for(let v=Math.max(0,cy-extent);v<=Math.min(height-1,cy+extent);v++){
   const dy=v+.5-south-y;
   for(let u=Math.max(0,cx-extent);u<=Math.min(width-1,cx+extent);u++){
    const dx=u+.5-left-x,j=4*(v*width+u),d=Math.sqrt(dx*dx+dy*dy)-r;
    bytes[j]=Math.min(bytes[j],255*clamp(d/near));
    if(d<.85)bytes[j+1]=Math.max(bytes[j+1],255*clamp(z/38)*clamp(1.26-d));
   }
  }
 }
 for(const cl of clusters){
  const tree=cl.k==='V06'||cl.k==='BG04';
  if(!tree&&cl.k!=='R08'&&cl.k!=='R05'&&cl.k!=='T01'&&cl.k!=='BG01'&&cl.k!=='BG05')continue;
  for(const {obj:{pose:a}} of cl.instances){
   const x=a[0],y=a[1];
   if(x*x+(y+154)**2>465**2||y< -167)continue;
   if(tree){
    const h=2*cl.ctr.z*a[10],plaza=x*x+y*y<57*57;
    const size=Math.min(5.54,h*(plaza?.314:cl.k==='V06'?.271:.196));
    const along=1-2*(a[5]*a[5]+a[6]*a[6]),across=2*(a[4]*a[5]+a[7]*a[6]);
    const inv=1/Math.max(.001,Math.hypot(along,across)),c=along*inv,s=across*inv;
    trees.push({x,y,z:a[2],c,s,size,h,plaza,avenue:cl.k==='BG04'});
    disk(x,y,size*.51,h,size+2.16);
   }else{
    const radius=cl.k==='BG01'?19.4:cl.k==='BG05'?7.1:3.48;
    disk(x,y,radius*a[8],2*cl.ctr.z*a[10],8.7);
   }
  }
 }
 function available(x,y,r){
  if(y< -159+r||Math.abs(x)<14+r||Math.abs(y)<10+r||
     x*x+y*y<(120+r)**2||x*x+(y+154)**2>(449-r)**2)return false;
  const j=4*(Math.floor(y+south)*width+Math.floor(x+left));
  return bytes[j]>17*(r+1.1)&&bytes[j+3]===0;
 }
 // The far side of a real house gives both the direction of the kitchen
 // garden and a clear area at the door. Leave the ring lanes unplanted.
 let state=26001;
 const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)>>>8)/16777216;
 for(const h of houses){
  if(!h.profile)continue;
  const {c,s,w,l}=h,r=Math.hypot(h.x,h.y);
  const first=r<181?1.08:r<221?1.48:2.02;
  const size=first*(.78+.51*rng()),shift=(rng()-.5)*w*1.31;
  const front=rng()<.18?-1:1;
  const offset=front*(l+size+1.44+rng()*(first-.49));
  const x=h.x+c*shift-s*offset,y=h.y+s*shift+c*offset;
  if(rng()<.13||!available(x,y,size))continue;
  const broad=size>1.67,tree=rng()<.79,type=rng();
  const span=available(x+size*c*1.2,y+size*s*1.2,size*.94)&&
    available(x-size*c*1.2,y-size*s*1.2,size*.94)?size*1.64:size;
  const rise=size*(2.13+rng()*1.93),shade=Math.min(255,rise*7);
  const extent=Math.ceil(span+size+2);
  for(let j=-extent;j<=extent;j++)for(let i=-extent;i<=extent;i++){
   const u=Math.floor(x+left)+i,v=Math.floor(y+south)+j;
   const dx=u+.5-left-x,dy=v+.5-south-y,ix=4*(u+v*width);
   const d=Math.max(Math.abs(c*dx+s*dy)-span,Math.abs(c*dy-s*dx)-size);
   if(d<2.6)bytes[ix+3]=Math.max(bytes[ix+3],255*clamp(1-d/2.6));
   if(d<.71)bytes[ix+2]=Math.max(bytes[ix+2],255*clamp(.78-d*.73));
   const f=(dx*dx+dy*dy)/(size*size);
   if(f<1.5&&tree)bytes[ix+1]=Math.max(bytes[ix+1],shade*clamp(1.7-1.1*f));
  }
  plots.push({x,y,c,s,size,span,tree,rise,type,broad});
 }
 const texture=new T.DataTexture(bytes,width,height,T.RGBAFormat,T.UnsignedByteType);
 texture.name='Courtyards and heights';texture.generateMipmaps=true;
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 return {texture,houses,plots,trees};
}
