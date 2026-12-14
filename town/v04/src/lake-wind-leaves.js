// Zero-sampler camera-local floating-leaf tracker for lacustrine water ripples.
// Collects up to LAKE_LEAF_NODES nearest lily pads and water-lily blooms around
// the active eye so shore() can render exact meniscus ripples and lee calming
// without allocating any extra texture sampler slot.
import {LAKE_LEAF_NODES} from './lake-wind.js';

const {min,max,hypot}=Math;
const PAD_KIND=5,BLOOM_KIND=6;
const PAD_RADIUS=0.185,BLOOM_RADIUS=0.123;
const STRIDE=13;

export function createLakeLeafField(U,options={}){
 const limit=options.maxNodes??LAKE_LEAF_NODES;
 const maxRange=options.maxRange??23.5;
 const maxRange2=maxRange*maxRange;
 const cellRange2=(maxRange+15)*(maxRange+15);
 const field=new Float32Array(4);
 const nodes=new Float32Array(limit*4);
 U.lakeLeafField={value:field};
 U.lakeLeafNodes={value:nodes};

 const dists=new Float32Array(limit);
 let count=0,worst=0,worstD2=-1;

 function begin(){
  count=0;worst=0;worstD2=-1;
 }

 function add(x,y,radius,phase,d2){
  if(d2>maxRange2)return;
  if(count<limit){
   const k=count++;
   dists[k]=d2;
   nodes[k*4]=x;nodes[k*4+1]=y;nodes[k*4+2]=radius;nodes[k*4+3]=phase;
   if(d2>worstD2){worstD2=d2;worst=k}
   return;
  }
  if(d2>=worstD2)return;
  dists[worst]=d2;
  nodes[worst*4]=x;nodes[worst*4+1]=y;nodes[worst*4+2]=radius;nodes[worst*4+3]=phase;
  worstD2=dists[0];worst=0;
  for(let i=1;i<limit;i++){
   if(dists[i]>worstD2){worstD2=dists[i];worst=i}
  }
 }

 function finish(){
  if(count===0){field[3]=0;return}
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<count;i++){
   const x=nodes[i*4],y=nodes[i*4+1],r=nodes[i*4+2]+.62;
   x0=min(x0,x-r);x1=max(x1,x+r);
   y0=min(y0,y-r);y1=max(y1,y+r);
  }
  const cx=.5*(x0+x1),cy=.5*(y0+y1);
  const rad=.5*hypot(x1-x0,y1-y0);
  field[0]=cx;field[1]=cy;field[2]=rad*rad;field[3]=count;
 }

 // Direct single-call sync from lacustrine.js cell array inside show().
 // Skips work on reflected passes since the Water mesh only draws when h < 0.
 function update(cells,eye,reflected=false){
  if(reflected||!cells||!eye){field[3]=0;return 0}
  const ex=eye.x,ey=eye.y;
  begin();
  for(let c=0;c<cells.length;c++){
   const cell=cells[c];
   const cdx=ex-cell.cx,cdy=ey-cell.cy;
   if(cdx*cdx+cdy*cdy>cellRange2)continue;
   const data=cell.items;
   for(let p=0;p<data.length;p+=STRIDE){
    const kind=data[p];
    if(kind!==PAD_KIND&&kind!==BLOOM_KIND)continue;
    const x=data[p+1],y=data[p+2];
    const dx=x-ex,dy=y-ey,d2=dx*dx+dy*dy;
    if(d2>maxRange2)continue;
    const radius=(kind===PAD_KIND?PAD_RADIUS:BLOOM_RADIUS)*data[p+5];
    add(x,y,radius,data[p+12],d2);
   }
  }
  finish();
  return count;
 }

 function clear(){
  count=0;field.fill(0);
 }

 function dispose(){
  clear();
  delete U.lakeLeafField;
  delete U.lakeLeafNodes;
 }

 return {begin,add,finish,update,clear,dispose,field,nodes,get count(){return count}};
}
