// East, north, height above the cloud layer in metres. The pier and the ruins
// use the same local axes and measurements as the original architectural set.
const {abs,min,max,sin,cos,hypot,floor,atan2}=Math;
const fit=(x)=>min(1,max(0,x));
const deckA=atan2(.645,.764), deckU=cos(deckA),deckV=sin(deckA);
const ru=cos(-.194), rv=sin(-.194);
const nearDeck=(x,y)=>abs(x-1038)<28&&abs(y-1335)<29;
export function onPier(x,y){
 if(!nearDeck(x,y))return false;
 const a=x-1025.945,b=y-1320.524,u=abs(a*deckU-b*deckV),v=a*deckV+b*deckU;
 return (u<1.72&&v>-.09&&v<38.16)||(u<7.49&&v>35.72&&v<38.16);
}
import {lightSteps,gateEdges} from './villages-architect-step.js';
export function raisedFloor(x,y,z){
 if(nearDeck(x,y)&&onPier(x,y)){
  const v=(x-1025.945)*deckV+(y-1320.524)*deckU;
  return max(z,4.954+.072*min(0,v/.395-6));
 }
 if(abs(x-1100)<46&&abs(y-2140)<50){
  const a=x-1100,b=y-2140;
  const u=abs(abs(ru*a+rv*b)-22.14),v=abs(-rv*a+ru*b);
  const rise=min((13.36-u)/.524,(38.109-v)/.54);
  if(rise>-.27){
   const top=20.9475+.141+.272*min(4,max(0,rise+.29));
   return max(z,z+(top-z)*fit((rise+.27)/.63)+fit((rise-4.)*2)*.111);
  }
 }
 return lightSteps(x,y,z);
}
// The quay used to be a land-only route. Swimmers must meet the two
// gunwales below the deck as well. Model the 18 bays and taper of the
// boats in boatyard.py, in the quay's own axes. Omit the overhead sails.
const moorings=(()=>{
 const rings=[],fenders=new Set(),at=[1025.945,1320.524];
 function local(u,v){return [64*(u*deckU+v*deckV),64*(v*deckU-u*deckV)]}
 for(const [x,y,dir] of [[-4.4,29,1],[4.55,26,-1]]){
  const c=cos(.12),s=dir*sin(.12),rail=[];
  for(const side of [1,-1])for(let i=0;i<=18;i++){
   const t=side*(i/9-1),r=1.448*(1-(t>0?.641:.43)*t*t-(t>0?.337:.242)*t**4);
   const u=side*(r+.068),v=t*4.344+(t>0?.351:-.251)*t**4;
   rail.push(...local(x+c*u-s*v,y+s*u+c*v));
  }
  rings.push(rail);
  // Both cork fenders hang on the quay side, outside the timber rail.
  for(const v of [-1.638,1.447]){
   const u=dir*1.474,cu=x+c*u-s*v,cv=y+s*u+c*v;
   const buffer=Array.from({length:12},(_,i)=>{
    const a=Math.PI*i/6;
    return local(cu+.156*cos(a),cv+.156*sin(a));
   }).flat();
   rings.push(buffer);fenders.add(buffer);
  }
 }
 // Projecting staff, backing timber and clamp of the water-level gauge.
 rings.push([[-2.873,14.73],[-2.72,14.68],[-1.94,14.82],[-1.94,14.982],[-2.61,15.10],[-2.88,14.934]]
  .flatMap(([u,v])=>local(u,v)));
 return {rings,at,fenders};
})();

// A stroke beside a hull can glance around a fender or the gauge.
// In the middle of the lake, beach or village this correction is off.
export function moored(x,y){
 if(!nearDeck(x,y))return false;
 const a=x-1025.945,b=y-1320.524,u=abs(a*deckU-b*deckV),v=a*deckV+b*deckU;
 return v>13.5&&v<34.71&&u>2.06&&u<6.61;
}

// When wading along the west rail, start turning a stride before the
// gauge support. Its bracket faces back towards the pier, so contact
// alone leaves a swimmer trapped between two opposing normals.
export function passQuay(x,y,dx,dy){
 const a=x-1025.945,b=y-1320.524,u=a*deckU-b*deckV,v=a*deckV+b*deckU;
 if(u>=-2.04||u<=-3.33)return null;
 const along=dx*deckV+dy*deckU, across=dx*deckU-dy*deckV;
 if(abs(across)>.30*abs(along))return null;
 // Returning to the bank from the staff, line up with the narrow
 // landing beside the fish market before reaching its square corner.
 const landing=along<0&&v>2.27&&v<3.7&&u<-2.83;
 if(!landing&&(abs(v-14.88)>1.61||u<=-3.21||(v-14.88)*along>=0))return null;
 const gap=max(.01,landing?v-2.47:abs(v-14.88)-.515),out=landing?u+2.83:u+3.21;
 if(gap>abs(out)+.31)return null;
 const stride=hypot(dx,dy),side=Math.sign(out)*min(abs(out),.92*stride,stride*abs(out)/hypot(gap,out));
 const ahead=Math.sign(along)*Math.sqrt(max(0,stride*stride-side*side));
 return [x+ahead*deckV-side*deckU,y+ahead*deckU+side*deckV];
}

// Project movement along the real timber edge, even where both sides
// have legal horizontal coordinates but the decking is higher than water.
export function quayTangent(x,y,dx,dy){
 if(!nearDeck(x,y))return null;
 const a=x-1025.945,b=y-1320.524,u=abs(a*deckU-b*deckV),v=a*deckV+b*deckU;
 const cross=v>35.49&&u>1.6&&abs(7.49-u)>min(abs(v-35.72),abs(v-38.16));
 const dot=cross?dx*deckU-dy*deckV:dx*deckV+dy*deckU;
 return cross?[x+dot*deckU,y-dot*deckV]:[x+dot*deckV,y+dot*deckU];
}
const size=8,key=(x,y)=>x*2048+y;
export function boundary(areas){
 const cells=new Map();
 for(const {rings,at} of [...areas,moorings]){
  for(const row of rings){
   const xy=new Float32Array(row.length);
   let lx=Infinity,ly=Infinity,hx=-Infinity,hy=-Infinity;
   for(let i=0;i<row.length;i+=2){
    let x=xy[i]=at[0]+row[i]/64,y=xy[i+1]=at[1]+row[i+1]/64;
    lx=min(lx,x);ly=min(ly,y);hx=max(hx,x);hy=max(hy,y);
   }
   const rec={xy,lx,ly,hx,hy,cork:moorings.fenders.has(row)};
   for(let a=floor((lx-1)/size);a<=floor((hx+1)/size);a++){
    for(let b=floor((ly-1)/size);b<=floor((hy+1)/size);b++){
     const k=key(a,b);
     let bucket=cells.get(k);
     if(!bucket)cells.set(k,bucket=[]);
     bucket.push(rec);
    }
   }
  }
 }
 return (x,y,r=.29)=>{
  if(gateEdges(x,y,r))return true;
  // The tower is an exterior. End the walk exactly at the solid oak doors,
  // or at the circular basalt foot if approaching from the other side.
  if(y>2968&&abs(x)<152){
   if(hypot(x,y-3120)<149.34+r)return true;
   if(abs(x)<12.59+r&&y>2969.986-r&&y<2974.)return true;
   // The central brass handle stands 12 cm proud of the oak.
   if(abs(x+5.2)<.244+r&&y>2969.861-r&&y<2970.19+r)return true;
  }
  // The dry bank continues below the overhanging timber planks. Preserve
  // the sloped stair approach and stop entry beneath their two side rails.
  if(nearDeck(x,y)&&!onPier(x,y)){
   const a=x-1025.945,b=y-1320.524,u=abs(a*deckU-b*deckV),v=a*deckV+b*deckU;
   if(u<2.042+r&&v>.72-r&&v<38.23+r)return true;
  }
  const list=cells.get(key(floor(x/size),floor(y/size)));
  if(!list)return false;
  for(const {xy,lx,ly,hx,hy,cork} of list){
   if(x<lx-r||x>hx+r||y<ly-r||y>hy+r)continue;
   // The fenders hang loose on the gunwale. Let the swimmer turn a
   // shoulder by up to 10 cm here, retaining the full cork outline and
   // full body clearance at rigid surfaces on both sides of the channel.
   const padding=cork?max(r-.10,min(.19,r)):r;
   let inside=false;
   for(let j=0,i=xy.length-2;j<xy.length;i=j,j+=2){
    const ax=xy[i],ay=xy[i+1],bx=xy[j],by=xy[j+1];
    const vx=bx-ax,vy=by-ay,dx=x-ax,dy=y-ay;
    if((ay>y)!==(by>y)&&dx<vx*dy/vy)inside=!inside;
    const t=fit((vx*dx+vy*dy)/max(1e-8,vx*vx+vy*vy));
    if((dx-t*vx)**2+(dy-t*vy)**2<=padding*padding)return true;
   }
   if(inside)return true;
  }
  return false;
 };
}
import {relocated} from './district-centres.js';
const entrances={
 horunka:{x:-2380.42,y:2598.82,yaw:-.23,pitch:.11},
 medai:{x:2308.35,y:2228.75,yaw:.19,pitch:.12},
 town:{x:166.96,y:8106.32,yaw:-.35,pitch:.16},
 join:{x:-229.7,y:7276.62,yaw:-.72,pitch:.17},
 pass:{x:-2670.95,y:5441.37,yaw:.176,pitch:.17},
 ruin:{x:3046.34,y:5548.26,yaw:.225,pitch:.18},
 tower:{x:24.,y:9243.,yaw:-.165,pitch:.28},
 lake:{x:2544.7,y:2536.36,yaw:.707,pitch:-.015},
};


export const sites=Object.fromEntries(Object.entries(entrances).map(([key,z])=>[key,relocated(key==='lake'?'medai':key,z)]));
