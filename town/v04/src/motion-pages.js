// A motion row contains 23 affine bone transforms, three texels per bone.
// Keep the CPU timeline linear. In the GPU copy, subsequent pages sit to
// the right of the first. The last scanline of each page duplicates the
// first of the next so hardware interpolation works through every seam.
import {DataTexture,RGBAFormat,HalfFloatType,LinearFilter} from '../../../work/node_modules/three/build/three.module.js';
export const boneSpan=23*3;
const limit=2048;
export function pageLayout(rows,width=boneSpan){
 const pages=Math.ceil(rows/(limit-1));
 if(pages<1||pages*width>limit||width!==boneSpan)throw Error('Unsupported pose bank dimensions');
 const stride=Math.ceil(rows/pages);
 return {pages,stride,width:pages*width,height:stride+1};
}
export function pageMotions(source){
 const {data,width:w,height:h}=source.image;
 const {stride,width,height}=pageLayout(h,w);
 const span=w*4,out=new Uint16Array(width*height*4);
 for(let x=0;x<width;x+=w){
  const base=x/w*stride;
  for(let y=0;y<height;y++){
   const start=Math.min(h-1,base+y)*span;
   out.set(data.subarray(start,start+span),(x+y*width)*4);
  }
 }
 const tex=new DataTexture(out,width,height,RGBAFormat,HalfFloatType);
 tex.minFilter=tex.magFilter=LinearFilter;tex.generateMipmaps=false;
 tex.name='Local motion pages';tex.needsUpdate=true;
 // No per-frame upload. The source palette stays available for contacts,
 // gaze, and reinitialisation after a context loss.
 tex.onUpdate=()=>{tex.image.data=null;tex.onUpdate=null};
 return tex;
}

