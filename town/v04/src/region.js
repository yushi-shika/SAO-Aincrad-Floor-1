// One polar survey in metres for the terrain, shore, paths and foot contact.
// Keep this module DOM-free. The same queries are exercised in the route tests.
const {sin,cos,hypot,min,max,floor,atan2,PI}=Math;
import {littlePaths} from './drove-paths.js';
import {outerPaths,outerFork} from './perimeter-paths.js';
import {outerAprons} from './perimeter-aprons.js';
import {radius,latitude} from './district-centres.js';
export const CY=latitude,R=radius,N=1536,M=352;
const angle=2*PI/N,sHalf=cos(angle*.5),sOne=sin(angle),ringUnits=M/R;
const cell=64;
const slot=(a,b)=>a*256+b;
export function roadSurvey(roads) {
 const cells=new Map(),segments=[];
 for(const [name,line] of Object.entries(roads)){
  for(let k=1;k<line.length;k++){
   const [x,y]=line[k-1],[u,v]=line[k], a=u-x,b=v-y;
   const len=a*a+b*b;
   if(len<.00001)continue;
   const edge={x,y,u,v,a,b,len:1/len,name,k};
   segments.push(edge);
   for(let i=floor(min(x,u)/cell)-1;i<=floor(max(x,u)/cell)+1;i++){
    for(let j=floor(min(y,v)/cell)-1;j<=floor(max(y,v)/cell)+1;j++){
     const key=slot(i,j);
     let c=cells.get(key);
     if(!c)cells.set(key,c=[]);
     c.push(edge);
    }
   }
  }
 }
 function nearest(x,y,info=null){
  const list=cells.get(slot(floor(x/cell),floor(y/cell)));
  if(!list)return Infinity;
  let best=Infinity;
  for(let i=0;i<list.length;i++){
   const s=list[i],px=x-s.x,py=y-s.y;
   const f=min(1,max(0,(px*s.a+py*s.b)*s.len));
   const dx=px-s.a*f,dy=py-s.b*f,d=dx*dx+dy*dy;
   if(d<best){
    best=d;
    if(info){info.name=s.name;info.k=s.k;info.x=s.x+f*s.a;info.y=s.y+f*s.b;info.yaw=atan2(s.a,s.b)}
   }
  }
  return Math.sqrt(best);
 }
 return {segments,road:nearest};
}

// Opening older landscape surveys remains useful for checking revisions.
function workshops(bytes){
 const map=new Map();
 if(!bytes.length)return map;
 const line=bytes.indexOf(10);
 if(line<1||line>65536)throw Error('Workshop light header');
 const table=JSON.parse(new TextDecoder().decode(bytes.subarray(0,line)));
 let start=line+1;
 for(const row of table){
  if(!Number.isInteger(row.count)||row.count<1||row.count>2000000||map.has(row.id))throw Error('Workshop vertices');
  const end=start+((row.count+1)>>1);
  map.set(row.id,{...row,data:bytes.subarray(start,end)});
  start=end;
 }
 if(start!==bytes.length)throw Error('Workshop light data');
 return map;
}
export function region(buffer){
 const [tag,n,m,size]=new Uint32Array(buffer,0,4),count=n*m+1;
 const base=16+size+count*4+480;
 if(tag!==0x57414c4b||n!==N||m!==M||size>750000||(buffer.byteLength!==base&&(buffer.byteLength<base+count||buffer.byteLength>base+count+5000000)))throw Error('First floor data');
 const roads=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,16,size)));
 const corridors={...roads,rimSouth:outerPaths.rimSunrise.slice(0,outerFork+1)};
 for(const [name,path] of Object.entries(outerPaths)){
  corridors[name]=['rimSunrise','rimCloud','rimBridge'].includes(name)?path.slice(outerFork):path;
  if(outerAprons[name])corridors[name]=corridors[name].concat(outerAprons[name]);
 }
 const {segments,road}=roadSurvey(corridors);
 const {segments:paths,road:verge}=roadSurvey(littlePaths);
 for(const s of paths)s.foot=true;
 const packed=new Uint8Array(buffer,16+size);
 const z=new Float32Array(count),levels=new Float32Array(count);
 const pigments=packed.subarray(count*3,count*3+480),tint=packed.subarray(count*3+480,count*4+480);
 const cover=packed.length>=count*5+480?packed.subarray(count*4+480,count*5+480):new Uint8Array(count).fill(100);
 const access=workshops(packed.subarray(count*5+480));
 const stages=[-96,-.62,4.3,8.7];
 let h=0;
 for(let j=0;j<count;j++){
  const k=packed[j]+256*packed[j+count];h+=(k>>>1)^-(k&1);
  z[j]=h/512;levels[j]=stages[packed[j+2*count]];
 }
 function sample(values,x,y){
  let phi=atan2(x,CY-y);
  if(phi<0)phi+=PI*2;
  const i=min(n-1,floor(phi/angle)),alpha=phi-i*angle;
  const r=hypot(x,y-CY)*ringUnits,rr=min(m,r*cos(alpha-angle*.5)/sHalf);
  const j=min(m-1,floor(rr)),u=rr-j,t=r*sin(alpha)/sOne;
  const b=j*n+i+1,c=j*n+(i+1)%n+1,a=max(0,b-n),d=max(0,c-n);
  const wc=min(t/(j+1),u),wd=max(0,(t-u*(j+1))/max(j,1));
  return values[a]*(1-u-wd)+values[b]*(u-wc)+values[c]*wc+values[d]*wd;
 }
 const height=(x,y)=>sample(z,x,y);
 const level=(x,y)=>sample(levels,x,y);
 const water=(x,y)=>level(x,y)>=height(x,y)-.004;
 return {roads,road,segments,paths,verge,z,tint,pigments,cover,access,levels,height,level,water};
}

