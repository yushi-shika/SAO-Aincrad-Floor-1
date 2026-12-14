// Open ground under the four yard tiles. A shadow can only fall where the
// sun's view of the plot holds a caster, on any slope and at any hour, so
// the ground follows that rectangle of the tile to its end. A fixed circle
// about the plot cut long evening shadows on an arc. The sky term keeps to
// the plan of the casters. No texture unit is added: two vec4 per tile.
const {min,max,floor,abs,hypot}=Math;

// Needs yardLight (craft-material.js) ahead of it in the same shader.
// Returns the sun cover in x and the sky cover in y.
export const yardGround=`
uniform vec4 yardSpan[4],yardFoot[4];
vec2 yardGround(vec3 p){
 vec2 cover=vec2(1.);
 for(int i=0;i<4;++i){
  vec4 plot=yardPlots[i];
  if(plot.w<=.0001)continue;
  vec3 rel=p-plot.xyz;
  vec4 foot=yardFoot[i];
  // The top view ends 32 m below the plot. Deeper ground would read its
  // empty texels as a roof, so the term is let go over the last 5 m.
  if(rel.x>foot.x&&rel.y>foot.y&&rel.x<foot.z&&rel.y<foot.w&&rel.z>-32.)
   cover.y=min(cover.y,mix(1.,yardOcclusion(p,vec3(0.,0.,1.),i),smoothstep(-32.,-27.,rel.z)));
  vec3 q=(yardProject[i]*vec4(p,1.)).xyz*.5+.5;
  vec4 span=yardSpan[i];
  vec2 inner=min(q.xy-span.xy,span.zw-q.xy);
  float edge=min(inner.x,inner.y);
  if(edge>0.&&q.z<.992){
   // Nothing is cast in the outer margin. The far plane of the tile would
   // end a shadow on a line, so its last metres thin out first.
   float keep=smoothstep(0.,.0125,edge)*(1.-smoothstep(.93,.992,q.z));
   cover.x=min(cover.x,mix(1.,yardDay(p,.00049,i),keep));
  }
 }
 return cover;
}
`;

// 2 m columns over the 64 m tile: lowest and highest vertex in each.
const CELLS=32,SIDE=2,HALF=32;
function columns(slot){
 const lo=new Float32Array(CELLS*CELLS).fill(Infinity),hi=new Float32Array(CELLS*CELLS).fill(-Infinity);
 const {x:sx,y:sy}=slot.site;
 let open=false,moving=false;
 const put=(x,y,a,b)=>{
  const i=floor((x+HALF)/SIDE),j=floor((y+HALF)/SIDE);
  if(i<0||j<0||i>=CELLS||j>=CELLS){open=true;return}
  const k=j*CELLS+i;
  if(a<lo[k])lo[k]=a;if(b>hi[k])hi[k]=b;
 };
 for(const part of slot.parts){
  const pos=part.mesh.geometry.getAttribute('position');
  const a=pos?.array;
  if(!a||pos.isInterleavedBufferAttribute||pos.itemSize!==3||pos.normalized){open=true;continue}
  if(part.bend)moving=true;
  if(part.wheel){
   // A turning part stays inside the sphere about its pivot.
   const {pivot,origin}=part.wheel;
   let r=0;
   for(let i=0;i<a.length;i+=3)r=max(r,hypot(a[i]-pivot.x,a[i+1]-pivot.y,a[i+2]-pivot.z));
   const cx=origin.x+pivot.x-sx,cy=origin.y+pivot.y-sy,cz=origin.z+pivot.z;
   for(let y=cy-r;y<cy+r+SIDE;y+=SIDE)for(let x=cx-r;x<cx+r+SIDE;x+=SIDE)put(min(x,cx+r),min(y,cy+r),cz-r,cz+r);
   continue;
  }
  const o=part.mesh.position,ox=o.x-sx+HALF,oy=o.y-sy+HALF,oz=o.z;
  for(let i=0;i<a.length;i+=3){
   const u=floor((a[i]+ox)/SIDE),v=floor((a[i+1]+oy)/SIDE);
   if(u<0||v<0||u>=CELLS||v>=CELLS){open=true;continue}
   const k=v*CELLS+u,z=a[i+2]+oz;
   if(z<lo[k])lo[k]=z;if(z>hi[k])hi[k]=z;
  }
 }
 // Keep only the occupied columns, with their plan in plot coordinates.
 const cells=[];
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(let k=0;k<lo.length;k++)if(hi[k]>=lo[k]){
  const x=(k%CELLS)*SIDE-HALF,y=floor(k/CELLS)*SIDE-HALF;
  cells.push(x,y,lo[k],hi[k]);
  x0=min(x0,x);y0=min(y0,y);x1=max(x1,x+SIDE);y1=max(y1,y+SIDE);
 }
 return {cells,open,moving,plan:[x0,y0,x1,y1]};
}

// Called by craft-view once per frame, after the tiles have been assigned.
export function groundSpans(U,T){
 U.yardSpan={value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))};
 U.yardFoot={value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))};
 const hulls=new WeakMap(),near=[];
 const kept=Array.from({length:4},()=>({hull:null,m:new Float64Array(8).fill(NaN)}));
 function hullOf(slot){
  const shape=slot.parts[0]?.mesh.geometry??null;
  let a=hulls.get(slot);
  if(!a||a.shape!==shape||a.count!==slot.parts.length){
   a={shape,count:slot.parts.length,...columns(slot)};
   hulls.set(slot,a);
  }
  return a;
 }
 function use(slot){near.push(slot)}
 function update(){
  const plots=U.yardPlots.value,mats=U.yardProject.value;
  for(let i=0;i<4;i++){
   const plot=plots[i],span=U.yardSpan.value[i],foot=U.yardFoot.value[i],old=kept[i];
   if(plot.w<=0){old.hull=null;continue}
   const slot=near.find(a=>a.site.x===plot.x&&a.site.y===plot.y);
   const hull=slot?hullOf(slot):null;
   if(!hull||hull.open){
    // Unknown extent: the whole tile, as wide as the two terms can reach.
    old.hull=null;span.set(0,0,1,1);foot.set(-31,-31,31,31);continue;
   }
   const e=mats[i].elements,m=old.m;
   if(old.hull===hull&&m[0]===e[0]&&m[1]===e[1]&&m[2]===e[4]&&m[3]===e[5]&&m[4]===e[8]&&m[5]===e[9]&&m[6]===e[12]&&m[7]===e[13])continue;
   old.hull=hull;m[0]=e[0];m[1]=e[1];m[2]=e[4];m[3]=e[5];m[4]=e[8];m[5]=e[9];m[6]=e[12];m[7]=e[13];
   const c=hull.cells;
   if(!c.length){span.set(0,0,0,0);foot.set(0,0,0,0);continue}
   let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
   for(let k=0;k<c.length;k+=4){
    const x=plot.x+c[k],y=plot.y+c[k+1],a=c[k+2],b=c[k+3];
    // The map is affine: each axis adds its own least and greatest.
    const ux=e[0]*x,uX=ux+e[0]*SIDE,uy=e[4]*y,uY=uy+e[4]*SIDE,ua=e[8]*a,ub=e[8]*b;
    const vx=e[1]*x,vX=vx+e[1]*SIDE,vy=e[5]*y,vY=vy+e[5]*SIDE,va=e[9]*a,vb=e[9]*b;
    u0=min(u0,min(ux,uX)+min(uy,uY)+min(ua,ub));u1=max(u1,max(ux,uX)+max(uy,uY)+max(ua,ub));
    v0=min(v0,min(vx,vX)+min(vy,vY)+min(va,vb));v1=max(v1,max(vx,vX)+max(vy,vY)+max(va,vb));
   }
   // Room for the filter taps and for limbs that move on the spot, then
   // the 0.8 m over which the shader lets the tile in.
   const pad=(hull.moving?1.6:.45)/64+.0125;
   span.set(.5+.5*(u0+e[12])-pad,.5+.5*(v0+e[13])-pad,.5+.5*(u1+e[12])+pad,.5+.5*(v1+e[13])+pad);
   // The sky term reads the top view up to 1.3 m to the side.
   const side=hull.moving?3.1:1.5,p=hull.plan;
   foot.set(p[0]-side,p[1]-side,p[2]+side,p[3]+side);
  }
  near.length=0;
 }
 return {use,update};
}
