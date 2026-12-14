// Angles and sensor width match the physical cameras. Camera moves in
// metres, the projection shift is in pixels (positive down in setViewOffset).
const radians=Math.PI/180;
const diagonal=(x,y)=>Math.sqrt(x*x+y*y);
export function vertical(focal,width,height){
 return 2*Math.atan(.018*height/(width*focal))/radians;
}
export function lensSettings(p,w,h){
 const fov=p.fov||Math.min(79,2*Math.atan(Math.tan(53.8*radians*.5)*Math.max(1,1.37/(w/h)))/radians);
 const px=h/(2*Math.tan(.5*radians*fov));
 const focal=.036*px/w;
 // A default on-axis hiking lens. The artist's stopped-down camera for
 // each cinematic position can override the focus distance and aperture.
 const focus=Math.max(p.focus||9.7, .07+focal);
 const stop=Math.max(1.2,p.stop||7.1),r=focal*.5/stop;
 return {focus,stop,r,focal,px,fov,blur:px*r/focus};
}
function reverseBits(input){
 let x=input>>>0;
 x=(x>>>16)|(x<<16);
 x=((x&0x00ff00ff)<<8)|((x>>>8)&0x00ff00ff);
 x=((x&0x0f0f0f0f)<<4)|((x>>>4)&0x0f0f0f0f);
 x=((x&0x33333333)<<2)|((x>>>2)&0x33333333);
 x=((x&0x55555555)<<1)|((x>>>1)&0x55555555);
 return (x>>>0)*2.3283064365386963e-10;
}
function iris(n){
 // Uniform area samples in the nine triangles of the physical diaphragm.
 // Successive frames cover a new region even when accumulation is stopped early.
 const angle=n*2.399963229728653+.298;
 const x=angle*9./(2*Math.PI),t=x-Math.floor(x);
 const a=(x-t)*2*Math.PI/9,b=a+2*Math.PI/9;
 const r=Math.sqrt(reverseBits(n));
 return [r*((1-t)*Math.cos(a)+t*Math.cos(b)),r*((1-t)*Math.sin(a)+t*Math.sin(b))];
}
export function position(camera,p,w,h,n,scale,physical,offset=null){
 const {x,y,pitch,yaw,eye}=p;
 const lens=lensSettings(p,w,h);
 const sy=Math.sin(yaw),cy=Math.cos(yaw),st=Math.sin(pitch),ct=Math.cos(pitch);
 const mx=offset?offset[0]:n===0?0:((n*.7548776662466927)%1-.5)*scale;
 const my=offset?offset[1]:n===0?0:((n*.5698402909980532)%1-.5)*scale;
 let sx=0,sy2=0;
 if(physical&&n>0){
  let [a,b]=iris(n);
  sx=a*lens.r;sy2=b*lens.r;
 }
 const u=x+cy*sx-sy*st*sy2,v=y-sy*sx-cy*st*sy2,z=eye+ct*sy2;
 camera.position.set(u,v,z);
 camera.lookAt(u+sy*ct,v+cy*ct,z+st);camera.updateMatrixWorld();
 camera.fov=lens.fov;
 const shiftX=mx-sx*lens.px/lens.focus-(p.shiftX||0.)*w;
 const shiftY=my+sy2*lens.px/lens.focus-(p.shift||0.)*w;
 camera.setViewOffset(w,h,shiftX,shiftY,w,h);
 return lens;
}
