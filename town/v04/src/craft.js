// Metric construction kit. The rendered geometry, site survey, collision
// shapes and cast shadows all come from this single description.
const {PI,sin,cos,sqrt,hypot,min,max,abs,floor}=Math;
const tau=PI*2;
const dye={
 churn:[63,0xadb5b2],cheese:[64,0xd09541],throwingBat:[65,0xa66d51],
 fishScale:[66,0x6c8e94],seaGlass:[67,0x2d6e68],kilnFloor:[68,0xb49a81],
 orchardBark:[71,0x806043],appleChip:[72,0xc9824b],iceFlake:[73,0xb4cdd7],fishFin:[74,0x8c9384],wetOak:[75,0x996f48],makerMark:[76,0xb28b4e],
 gardenLeaf:[69,0x557837],gardenPetal:[70,0xf49573],
 throat:[57,0x222625],alabaster:[58,0xefe8d5],meadowHay:[59,0xb5aa63],loam:[60,0x5d4633],homespun:[61,0xbfa67e],laidCord:[62,0xaa804b],
 peel:[37,0xbd3824],crumb:[38,0xcca16e],petal:[39,0xe98e81],packing:[40,0x967040],
 stoneware:[51,0x2c7583], faience:[52,0xe8dec8], slip:[53,0xab744d],
 swath:[54,0xb78d48], loaf:[55,0x8d5229], damson:[56,0x632840],
 jewel:[34,0x20657b],gilt:[35,0xd0a756],cast:[36,0x916032],
 wood:[1,0x997052], oak:[1,0x855639], walnut:[14,0x603d2b], cedar:[24,0xa16846], shingle:[11,0x625b52],
 lime:[0,0xdbcca7], plaster:[15,0xdbc5a2], basalt:[2,0x756e67], limestone:[12,0xc4af90], slate:[11,0x465663],
 sandstone:[2,0xbe9971], brass:[8,0xb99555], iron:[18,0x474749], copper:[8,0xa96941], verdigris:[13,0x3a776b],
 glass:[16,0x365063], amber:[7,0xd78d3f], linen:[9,0xdccba8], red:[9,0xa63b2a], teal:[9,0x2b6c71],
 green:[9,0x597450], leaves:[32,0x64853c], gold:[21,0xe4b04f], roof:[3,0x9d4833], brick:[23,0xa36147],
 clay:[2,0xb3674b], water:[41,0x337a80], runnel:[42,0x396f75], vat:[45,0x465d5e],
 hide:[46,0x8a5a3c], horsehair:[47,0x2e2420], hoofhorn:[48,0x3d352e], muzzle:[49,0x2b2320], eyewet:[50,0x17120f], rope:[22,0xb39260],
 marble:[27,0xdfcfb5], stone:[2,0xb29e88], timber:[1,0x865335], tile:[3,0xa14631], moss:[32,0x7c853c]
};
const paintCache=new Map();
export function paint(a){
 const pair=Array.isArray(a),label=pair?a[0]:a,hex=pair?a[1]:typeof label==='string'&&label[0]==='#'?label:null;
 if(!pair&&paintCache.has(label))return paintCache.get(label);
 const item=dye[label];
 if(!item&&!hex)throw Error('Unrecognised material '+a);
 let tone=hex?parseInt(hex.length===4?hex.slice(1).split('').map(c=>c+c).join(''):hex.slice(1),16):item[1];
 if(!Number.isFinite(tone))throw Error('Unrecognised colour '+hex);
 const out=[(tone>>16)&255,(tone>>8)&255,tone&255,item?item[0]:33];
 if(!pair)paintCache.set(label,out);return out;
}
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const unit=a=>{const k=1/(hypot(...a)||1);return [a[0]*k,a[1]*k,a[2]*k]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const spread=(o,u,x,v,y)=>[o[0]+u[0]*x+v[0]*y,o[1]+u[1]*x+v[1]*y,o[2]+u[2]*x+v[2]*y];
const zAxis=[0,0,1];
function batch(){
 // Store articulation boundaries in vertex units, before the final trim.
 let motions;
 function mark(data){if(data)(motions??=[]).push(data);return n}
 let positions=new Float32Array(3072),rgba=new Uint8Array(4096),uv=new Float32Array(2048),index=new Uint32Array(2048),n=0,m=0;
 function double(old,needs){let size=old.length;while(size<needs)size*=2;const a=new old.constructor(size);a.set(old);return a}
 function face(points,color,normals,triangles,tones){
  if(tones&&tones.length!==3*points.length)throw Error('Mismatched vertex pigments');
  const count=points.length;
  if(count<3)return;
  const a=points[0],b=points[1],c=points[count-1];
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,span=sqrt(nx*nx+ny*ny);
  if(!triangles&&span+abs(nz)<1e-11)return;
  const sign=ny<0?-1:1;
  let tx=ny,ty=-nx;
  if(span<1e-6){tx=1;ty=0}
  else{tx*=sign/span;ty*=sign/span}
  const flat=abs(nz)>span*2.5;
  if((n+count)*3>positions.length){
   positions=double(positions,(n+count)*3);rgba=double(rgba,(n+count)*4);uv=double(uv,(n+count)*2);
  }
  const end=m+(triangles?triangles.length:3*(count-2));
  if(end>index.length)index=double(index,end);
  if(triangles){
   for(let i=0;i<triangles.length;i++)index[m++]=n+triangles[i];
  }else for(let j=2;j<count;j++){index[m++]=n;index[m++]=n+j-1;index[m++]=n+j}
  for(let j=0;j<count;j++,n++){
   const p=points[j],x=p[0],y=p[1],z=p[2];
   positions[n*3]=x;positions[n*3+1]=y;positions[n*3+2]=z;
   const offset=tones?j*3:0,rgb=tones||color;
   rgba[n*4]=rgb[offset];rgba[n*4+1]=rgb[offset+1];rgba[n*4+2]=rgb[offset+2];rgba[n*4+3]=color[3];
   if(normals?.[j].length===2){
    uv[n*2]=normals[j][0];uv[n*2+1]=normals[j][1];
   }else if(normals){
    // Encode an authored normal in the existing curved-surface chart.
    // This is the same octahedral encoding used by the baluster fitter.
    const [u,v,w]=normals[j],h=1/max(1e-9,abs(u)+abs(v)+abs(w));
    uv[n*2]=w<0?(1-abs(v)*h)*(u<0?-1:1):u*h;
    uv[n*2+1]=1536+(w<0?(1-abs(u)*h)*(v<0?-1:1):v*h);
   }else{
    uv[n*2]=tx*x+ty*y;uv[n*2+1]=flat?ty*x-tx*y:z;
   }
  }
 }
 return {face,mark,markIndex:()=>m,finish(){return {motions,positions:positions.slice(0,n*3),rgba:rgba.slice(0,n*4),uv:uv.slice(0,n*2),index:n<65536?new Uint16Array(index.subarray(0,m)):index.slice(0,m)}}};
}
export function place(site,u=0,v=0,turn=0,pitch=0){
 const {x,y,yaw}=site,c=cos(yaw),s=sin(yaw);
 return {x:x+u*c+v*s,y:y-u*s+v*c,yaw:yaw+turn,pitch};
}
export function buildSite(site,world,detail=0,blocksOnly=false) {
 const {x:cx,y:cy,yaw}=site,z0=world.height(cx,cy);
 let seed=127;
 for(let i=0;i<site.id.length;i++)seed=Math.imul(seed,37)+site.id.charCodeAt(i);
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const solids=[],parts=[],courses=[],livestock=[];
 const mainBatch=blocksOnly?null:batch();
 if(mainBatch)parts.push({batch:mainBatch});
 function kit(ox,oy,oz,rot,drawable){
  const c=cos(rot),s=sin(rot);
  const point=(x,y,z)=>[ox+c*x+s*y,oy-s*x+c*y,oz+z];
  const at=(x,y)=>[ox+cx+c*x+s*y,oy+cy-s*x+c*y];
  function frame(x,y,z=0,turn=0){return kit(...point(x,y,z),rot+turn,drawable)}
  function spin(x,y,z,axis,speed=.25){
   if(!drawable)return frame(x,y,z);
   const pivot=point(x,y,z),v=axis==='z'?[0,0,1]:axis==='x'?[c,-s,0]:[s,c,0];
   const part={pivot,axis:v,speed,batch:batch()};parts.push(part);
   return kit(...pivot,rot,part.batch);
  }
  function face(p,mat,normals){
   if(!drawable)return;
   const normal=normals?.[0].length===2?normals:normals?.map(([u,v,w])=>[c*u+s*v,-s*u+c*v,w]);
   drawable.face(p.map(q=>point(...q)),paint(mat),normal);
  }
  // A closed smooth patch comes with its own normals and triangulation.
  function indexed(p,mat,normals,triangles,tones){
   if(!drawable)return;
   const normal=normals[0]?.length===2?normals:normals.map(([u,v,w])=>[c*u+s*v,-s*u+c*v,w]);
   drawable.face(p.map(a=>point(a[0],a[1],a[2])),paint(mat),normal,triangles,tones);
  }
  function extrusion(lo,hi,d){
   const n=lo.length;drawable.face(lo,d);
   if(hi.length===1){for(let i=0;i<n;i++)drawable.face([lo[i],lo[(i+1)%n],hi[0]],d);return}
   drawable.face(hi,d);
   for(let i=0;i<n;i++){const j=(i+1)%n;drawable.face([lo[i],lo[j],hi[j],hi[i]],d)}
  }
  function box(x,y,z,w,d,h,mat,turn=0){
   if(!drawable)return;
   const a=rot+turn,u=[cos(a),-sin(a),0],v=[-u[1],u[0],0],o=point(x,y,z);
   const p=[spread(o,u,-w*.5,v,-d*.5),spread(o,u,w*.5,v,-d*.5),spread(o,u,w*.5,v,d*.5),spread(o,u,-w*.5,v,d*.5)];
   extrusion(p,p.map(q=>[q[0],q[1],q[2]+h]),paint(mat));
  }
  function beam(a,b,w,h,mat){
   if(!drawable)return;
   const f=point(...a),t=point(...b),axis=unit(minus(t,f)),u=abs(axis[2])>.99999?[c,-s,0]:unit(cross(axis,zAxis)),v=cross(u,axis);
   const ends=o=>[spread(o,u,-w*.5,v,-h*.5),spread(o,u,w*.5,v,-h*.5),spread(o,u,w*.5,v,h*.5),spread(o,u,-w*.5,v,h*.5)];
   extrusion(ends(f),ends(t),paint(mat));
  }
  function rod(a,b,r,mat,n=8,top=r){
   if(!drawable)return;
   const f=point(...a),t=point(...b),axis=unit(minus(t,f)),u=abs(axis[2])>.99999?[c,-s,0]:unit(cross(axis,zAxis)),v=cross(axis,u);
   const lo=[],hi=[];n=max(3,Math.round(n));
   for(let j=0;j<n;j++){
    const co=cos(tau*j/n),si=sin(tau*j/n);
    if(r>0)lo.push(spread(f,u,r*co,v,r*si));if(top>0)hi.push(spread(t,u,top*co,v,top*si));
   }
   if(r<=0){if(top>0)extrusion(hi,[f],paint(mat))}
   else extrusion(lo,top>0?hi:[t],paint(mat));
  }
  function post(x,y,z,h,r,mat,n=10,top=r){if(drawable)rod([x,y,z],[x,y,z+h],r,mat,n,top)}
  function ellipsoid(x,y,z,rx,ry,rz,mat,n=8,m=5,turn=0){
   if(!drawable)return;
   const a=rot+turn,u=[cos(a),-sin(a),0],v=[-u[1],u[0],0],o=point(x,y,z),painted=paint(mat);
   n=max(3,Math.round(n));m=max(2,Math.round(m));
   let prev;
   for(let i=0;i<=m;i++){
    const phi=(i/m-.5)*PI,rad=cos(phi),p=[o[0],o[1],o[2]+rz*sin(phi)],ring=[];
    for(let j=0;j<n;j++)ring.push(spread(p,u,rad*rx*cos(tau*j/n),v,rad*ry*sin(tau*j/n)));
    if(prev)for(let j=0;j<n;j++){const l=(j+1)%n;
     drawable.face(i===1?[prev[j],ring[l],ring[j]]:i===m?[prev[j],prev[l],ring[l]]:[prev[j],prev[l],ring[l],ring[j]],painted)}
    prev=ring;
   }
  }
  function block(x,y,w,d,angle=0,round=false){
   const [a,b]=at(x,y),yaw=rot+angle;
   solids.push({id:site.id,x:a,y:b,w:abs(w),d:abs(d),yaw,round,c:cos(yaw),s:sin(yaw)});
  }
  // Survey outlets once, in their actual nested construction frames.
  // Their water never belongs to either half of an architectural LOD fade.
  function course(form,...params){
   if(blocksOnly)courses.push({site:site.id,form,params,x:cx+ox,y:cy+oy,z:z0+oz,c,s});
  }
  // Keep the posed contacts on the same transforms as the animal.
  // The survey can run without allocating the skin or its geometry.
  function hoofprints(scale,feet){
   livestock.push({x:cx+ox,y:cy+oy,c,s:-s,scale,feet:feet.map(([x,y,tip])=>[...at(x*scale,y*scale),tip])});
  }
  return {detail,rng,frame,spin,course,hoofprints:blocksOnly?hoofprints:null,point,indexed,mark:drawable?.mark,markIndex:drawable?.markIndex,box,post,beam,rod,face,ellipsoid,block,circle:(x,y,r)=>block(x,y,2*r,2*r,0,true),
   g:(x,y)=>world.height(...at(x,y))-z0-oz,road:(x,y)=>world.road(...at(x,y)),
   wet:(x,y)=>world.water(...at(x,y)),water:(x,y)=>world.level(...at(x,y))-z0-oz};
 }
 site.build(kit(0,0,0,yaw,mainBatch));
 return {x:cx,y:cy,z:z0,solids,courses,livestock,parts:parts.map(({batch,...part})=>({...part,...batch.finish()}))};
}
export function footprints(sites,world){
 const cells=new Map(),all=[],waterways=[],horses=[];
 const cell=(x,y)=>floor(x/12)*1024+floor(y/12);
 for(const site of sites){
  const {solids,courses,livestock}=buildSite(site,world,0,true);
  horses.push(...livestock);
  waterways.push(...courses);
  for(const item of solids){
   all.push(item);
   const {x,y,w,d}=item,r=.5*hypot(w,d)+2;
   for(let a=floor((x-r)/12);a<=floor((x+r)/12);a++){
    for(let b=floor((y-r)/12);b<=floor((y+r)/12);b++){
     const k=a*1024+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item);
    }
   }
  }
 }
 function blocked(x,y,r=.28){
  const list=cells.get(cell(x,y));if(!list)return false;
  for(const i of list){
   const u=x-i.x,v=y-i.y;
   if(i.round){if(u*u+v*v<=(r+.5*i.w)**2)return true;continue}
   const a=max(0,abs(u*i.c-v*i.s)-i.w*.5),b=max(0,abs(u*i.s+v*i.c)-i.d*.5);
   if(a*a+b*b<=r*r)return true;
  }
  return false;
 }
 return {all,blocked,waterways,horses};
}


// Verify that baked light is for this exact mesh, even while its author
// is revising a neighbouring plot. The reduced meshes are lit at runtime.
export function shapeKey(p){
 let h=2166136261;
 for(let i=0;i<p.length;i++)h=Math.imul(h^Math.round(p[i]*1000),16777619);
 return h>>>0;
}

