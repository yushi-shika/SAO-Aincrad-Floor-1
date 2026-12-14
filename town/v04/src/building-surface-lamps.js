// Geometry is local to a plot in the road kit and in world space in the
// village stream. Keep the light list for exactly the lifetime of that LOD.
import {postLamp} from './market-lights.js';
const sources=new WeakMap();
const {min,max,sqrt}=Math;
export function clearLampBands(p){sources.delete(p)}
// Positions change identity when their ArrayBuffer crosses a worker
// boundary. Transfer the exact surveyed list, including repeated lamps.
export function collectLampBands(p){return sources.get(p)}
export function installLampBands(p,values){
 if(values?.length)sources.set(p,values);else sources.delete(p);
}

// The lamp glass is one consecutive run of amber faces. Collect it once
// during chart construction. The same paint is also used for candle tips,
// honey and the jewels on the dovecote. Only keep lantern-sized volumes.
export function lampBand(p,uv,paint,index,start,count){
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 let end=start;
 while(end<count){
  const i=index?index[end]:end;
  if(paint[4*i+3]!==7)break;
  const x=p[i*3],y=p[i*3+1],z=p[i*3+2];
  x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z);
  end++;
 }
 const h=z1-z0,w=x1-x0,l=y1-y0;
 const first=4*(index?index[start]:start);
 // apiary-kit uses the amber ID for honeycomb centres and drops of wax.
 // Give them a glaze, with no self-emission or illumination on the wood.
 if(index&&paint[first]===255&&paint[first+1]===182&&paint[first+2]===60){
  for(let j=start;j<end;j++)uv[2*index[j]+1]=4097;
  return end;
 }
 // The headland beacon alternates ruby and amber facets. A single lit
 // cage owns all four of its isolated amber panes.
 const beacon=index&&paint[first]===255&&paint[first+1]===183&&paint[first+2]===89&&end-start===6;
 if(h>=.145&&h<2.6&&(beacon||min(w,l)>.102&&max(w,l)<h*1.87&&end-start>=12)){
  let list=sources.get(p);
  if(!list){list=[];sources.set(p,list)}
  if(beacon){
   if(!list.length)list.push(0,0,(z0+z1)*.5,1.65);
   list[0]+=(x0+x1)*.125;list[1]+=(y0+y1)*.125;
  }else list.push((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,min(1.65,sqrt(h*(w+l)*4.45)));
  const bay=index?-1:postLamp((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
  for(let j=start;j<end;j++){
   const i=index?index[j]:j;
   uv[2*i]=(p[3*i+2]-z0)/h;
   uv[2*i+1]=bay<0?4096:4100+bay;
  }
 }
 return end;
}

// Four local lights. The fifth-nearest distance feathers selection when
// two lamps exchange places. Never select by camera direction or frame.
const keys=new Float32Array(5);
export function facadeLamps(U,group,eye,pendants){
 const closed=U.closedBays?.value||0;
 const result=(U.facadeLamps??={value:new Float32Array(16)}).value;
 result.fill(0);
 keys.fill(18*18);
 function append(x,y,z,power,weight){
   const d=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
   if(d>=keys[4])return;
   // A shared fixture occupies just one of the four slots. The tolerance
   // admits small differences in the centres of simplified glass cages.
   if(weight<1)for(let i=0;i<16&&result[i+3]>0;i+=4){
    if((result[i]-x)**2+(result[i+1]-y)**2+(result[i+2]-z)**2<.01){
     result[i+3]+=power;
     return;
    }
   }
   let k=4;
   while(k>0&&keys[k-1]>d){keys[k]=keys[k-1];k--}
   keys[k]=d;
   if(k===4)return;
   const i=k*4;
   if(k<3)result.copyWithin(i+4,i,12);
   result[i]=x;result[i+1]=y;result[i+2]=z;result[i+3]=power;
 }
 // Market lanterns hang from fixed points in the awnings. Their glass
 // is a distinct mesh, with one radiance source across all detail tiers.
 if(pendants)for(const p of pendants)append(p.x,p.y,p.z,p.power,1);
 for(const mesh of group.children){
  const a=mesh.geometry?.attributes;
  if(!a?.position||!(a.original||a.finish))continue;
  const list=sources.get(a.position.array);
  if(!list)continue;
  // The road kit can keep a zero-weight shadow caster and draw two
  // complementary LODs at once. Ignore casters even outside the frustum.
  const weight=mesh.userData?.yardWeight??1;
  if(weight<=0)continue;
  const t=mesh.matrix.elements;
  for(let j=0;j<list.length;j+=4){
   const u=list[j],v=list[j+1],w=list[j+2];
   const x=t[0]*u+t[4]*v+t[8]*w+t[12],y=t[1]*u+t[5]*v+t[9]*w+t[13];
   const z=t[2]*u+t[6]*v+t[10]*w+t[14];
   if(closed&&a.original){
    const bit=postLamp(x,y,z);
    if(bit>=0&&(closed&(1<<bit)))continue;
   }
   append(x,y,z,list[j+3]*weight,weight);
  }
 }
 const edge=sqrt(keys[4]);
 for(let k=0;k<4;k++)result[k*4+3]*=min(1.,max(.0,(edge-sqrt(keys[k]))*.39));
}

