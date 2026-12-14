import * as T from '../../../work/node_modules/three/build/three.module.js';
// Small page table and half-metre distance tiles. Render the earth and the
// road in the same fragment so even pitched sections cannot z-fight or float.
// Each sparse tile has a one-texel overlap to make bilinear sampling seamless.
export function trailAtlas(U,segments){
 const scale=2,offsetX=5120,offsetY=256,side=32,px=side*scale,sz=px+2,map=320;
 const lookup=new Uint8Array(map*map*2),cells=new Map();
 for(const s of segments){
  if(s.name==='lakeWay')continue; // surveyed village path and pier
  const a=Math.floor((Math.min(s.x,s.u)-5+offsetX)/side),b=Math.floor((Math.max(s.x,s.u)+5+offsetX)/side);
  const c=Math.floor((Math.min(s.y,s.v)-5+offsetY)/side),d=Math.floor((Math.max(s.y,s.v)+5+offsetY)/side);
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
   const k=i+j*map;
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(s);
  }
 }
 const count=cells.size,across=Math.ceil(Math.sqrt(count)),down=Math.ceil(count/across);
 if(across*sz>4096)throw Error('Road mask too large');
 // Red holds the surveyed roads. Green is an independent, narrower mark
 // from passing feet, sharing the page table and texture lookup on phones.
 // The last rows store the integer page lookup. Keep a one-pixel gutter on
 // every tile, so linear filtering never fetches from this index. One RG8
 // resource also leaves a unit for the moving shadows at the village edge.
 const width=across*sz,indexStart=width*down*sz,height=down*sz+Math.ceil(map*map/width);
 if(height>4096)throw Error('Road index too large');
 const field=new Uint8Array(2*width*height);
 field.fill(255);
 let idx=0;
 for(const [k,lines] of cells){
  const i=k%map,j=Math.floor(k/map);
  const tx=idx%across,ty=Math.floor(idx/across);idx++;
  lookup[k*2]=tx+1;lookup[k*2+1]=ty+1;
  const left=tx*sz+ty*sz*width;
  const x0=i*side-offsetX-.25,y0=j*side-offsetY-.25;
  for(const {x,y,u,v,a,b,len,name,foot} of lines){
   const density=foot?114.75:name.startsWith("rim")?134.5:63.75;
   const xl=Math.max(0,Math.floor((Math.min(x,u)-x0-4)*scale));
   const xr=Math.min(sz-1,Math.ceil((Math.max(x,u)-x0+4)*scale));
   const yl=Math.max(0,Math.floor((Math.min(y,v)-y0-4)*scale));
   const yr=Math.min(sz-1,Math.ceil((Math.max(y,v)-y0+4)*scale));
   for(let r=yl;r<=yr;r++){
    const py=y0-y+r*.5;
    let m=2*(left+r*width+xl)+(foot?1:0);
    for(let l=xl;l<=xr;l++,m+=2){
     const px=x0-x+l*.5,t=Math.max(0,Math.min(1,(px*a+py*b)*len));
     const dx=px-a*t,dy=py-b*t;
     const val=Math.round(density*Math.sqrt(dx*dx+dy*dy));
     if(val<field[m])field[m]=val;
    }
   }
  }
 }
 field.set(lookup,indexStart*2);
 const mask=new T.DataTexture(field,width,height,T.RGFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;
 mask.needsUpdate=true;
 mask.onUpdate=()=>{mask.image.data=null;mask.onUpdate=null};
 U.routeIndex={value:indexStart};U.routeTiles={value:mask};
 U.routeTexel={value:new T.Vector2(1/width,1/height)};
}
export const trailSample=`
uniform sampler2D routeTiles;
uniform highp int routeIndex;
uniform vec2 routeTexel;
vec2 laneDistance(vec2 p) {
 vec2 cell=(p+vec2(5120.,256.))*(1./32.);
 ivec2 tile=ivec2(clamp(floor(cell),0.,319.));
 int n=routeIndex+tile.y*320+tile.x,w=textureSize(routeTiles,0).x;
 vec2 page=floor(.5+texelFetch(routeTiles,ivec2(n%w,n/w),0).rg*255.);
 if(page.x<.5)return vec2(4.,2.22222);
 vec2 pixel=(page-1.)*66.+1.+fract(cell)*64.;
 return vec2(4.,2.22222)*texture2D(routeTiles,pixel*routeTexel).rg;
}
`;
