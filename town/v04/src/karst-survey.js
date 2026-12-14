// Each line follows the trace of an exposed bed. Stations give the centre,
// half breadth and relative height. Angular joints cut across that trace.
// A gap in a bed is actual open ground, including through the two long ribs.
import {sites} from './karst-sites.js';
import {R,CY} from './region.js';
const {abs,cos,sin,hypot,floor,min,max,round,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const fit=x=>min(1,max(0,x));
export function prng(seed){
 let k=seed|0;
 return ()=>{k=(Math.imul(1664525,k)+1013904223)|0;return (k>>>0)/4294967296};
}
function traces(kind,rand){
 // Several small isolated areas of rock with long, almost buried ends.
 if(kind==='low')return rand()<.48?[
  [[-6.4,1,.61,.33],[-3.1,.68,1.24,.74],[-.5,.16,1.56,.95],[2.7,-.45,.87,.59],[4.5,-.51,.63,.31]],
  [[-.4,-2.47,.4,.31],[1.7,-2.22,.62,.47],[3.4,-2.12,.57,.33]],
  [[5.3,-1.14,.52,.33],[7.05,-.74,.37,.33]]
 ]:[
  [[-4.7,-1.21,.81,.36],[-1.84,-.57,1.15,.66],[.01,.3,1,.48]],
  [[-.35,2.21,.74,.58],[2.25,1.81,1.14,1.1],[5.43,.71,1.06,.66],[7.67,.11,.42,.34]],
  [[4.24,-1.15,.47,.35],[6.34,-1.74,.31,.33]]
 ];
 if(kind==='fin')return rand()<.56?[
  [[-8.54,1.35,.52,.35],[-5.48,.58,1.05,1.08],[-2.92,.32,1.36,1.67],[.83,-.37,1.51,2.52],[4.17,-.52,1.03,1.16],[6.1,-.61,.58,.45]],
  [[-2.68,-2.06,.47,.51],[.31,-2.6,.71,.93],[2.51,-2.78,.58,.47]],
  [[7.14,-.23,.73,.61],[9.11,.07,.37,.3]]
 ]:[
  [[-7.9,-1.13,.62,.42],[-5.92,-1.64,1.03,.82],[-3.7,-1.94,.77,.54]],
  [[-4.24,.56,1.15,1.52],[-.53,.93,1.41,2.48],[1.95,1.07,1.08,1.95],[4.24,.82,.66,1.08]],
  [[1.44,-1.42,.73,.82],[3.66,-1.54,.91,.94],[6.58,-1.44,.62,.45],[8.6,-.92,.41,.38]]
 ];
 if(kind==='shelf')return rand()<.49?[
  [[-8.1,1.1,.83,.72],[-4.31,2.0,1.72,1.61],[.05,2.47,1.8,2.06],[2.98,2.01,1.39,1.59],[5.53,1.64,1.35,.88]],
  [[-4.73,-1.12,.64,.42],[-2.01,-1.05,1.22,1.04],[1.05,-.82,1.15,.96],[4.5,-.84,1,.74],[7.58,-.7,.56,.37]],
  [[6.77,1,.61,.67],[9.53,1.35,.72,.49]]
 ]:[
  [[-9.4,-1.62,.57,.47],[-6.78,-.72,.99,1.16],[-3.88,.64,1.27,2.37],[-.52,1.88,1.41,1.96],[2.69,2.18,1.11,1.41]],
  [[-4.74,-2.53,.68,.72],[-2.87,-1.92,1.18,1.23],[.38,-.81,1.07,1.06],[2.11,-.56,.87,.8]],
  [[4.31,.47,1.13,1.08],[6.66,.19,1.26,.79],[9.31,.01,.75,.43]]
 ];
 if(kind==='spur')return [
  [[-11.8,1.08,.53,.65],[-8.41,1.66,1.41,1.79],[-5.36,2.8,1.84,3.06],[-1.13,3.29,2.06,4.12],[3.08,2.71,1.81,4.4],[6.25,1.93,1.51,2.76],[8.55,.41,.87,1.63]],
  [[-7.31,-1.55,.64,.61],[-4.65,-1.28,1.29,1.86],[-1.06,-1.06,1.53,2.66],[2.84,-1.48,1.26,2.27],[5.57,-2.04,.84,1.24]],
  [[6.79,-2.57,1.18,1.05],[9.3,-3.17,1.42,2.15],[12.22,-3.42,.89,.97],[13.27,-3.61,.67,.57]],
  [[-3.76,-3.92,.46,.71],[-.38,-3.72,.87,1.06],[2.39,-4.18,.71,.47]]
 ];
 if(kind==='bay')return [
  [[-8.02,-4.81,.82,.71],[-8.12,-1.17,1.41,1.78],[-7.37,1.95,1.68,2.76],[-5.68,4.67,1.58,3.76],[-2.34,6.34,1.91,3.21],[1.46,6.51,1.82,2.45],[5.33,5.43,1.18,1.32]],
  [[-5.69,-.81,.64,.57],[-4.73,1.5,1.01,1.21],[-2.49,3.3,1.05,1.16],[.73,3.57,.81,.84],[2.26,3.35,.68,.47]],
  [[6.97,4.65,.77,1.23],[8.14,2.04,1.33,2.44],[8.67,-1.56,1.15,1.53],[7.75,-4.29,.67,.71]],
  [[4.36,-4.54,.63,.48],[6.32,-5.71,.56,.53]]
 ];
 // A long block on one side and shorter, lower remnants on the other.
 // Both inner edges retreat at the bend, leaving a side pocket to stand in.
 return [
  [[-6.42,-11.73,.65,.56],[-4.92,-9.32,1.33,1.67],[-3.91,-5.63,1.79,2.73],[-3.58,-1.53,2.29,3.88],[-4.05,2.19,1.94,4.21],[-4.77,5.67,1.48,3.21],[-4.13,9.36,1.28,1.44],[-3.4,12.02,.81,.62]],
  [[2.41,-9.14,.63,.76],[3.11,-6.4,1.44,1.67],[3.34,-2.96,1.83,2.51],[3.88,.53,1.55,2.93],[4.38,2.13,1.13,1.51]],
  [[4.58,4.13,1.53,1.46],[3.64,6.76,1.8,2.42],[2.84,10.53,1.38,1.77],[3.31,12.65,.65,.69]],
  [[-1.89,1.64,.49,.81],[-2.07,4.23,.76,1.24],[-2.56,6.88,.57,.65]],
  [[-8.88,-5.11,.78,.84],[-7.55,-2.22,1.23,1.57],[-7.59,1.28,.83,.67]],
  [[6.8,-3.73,.62,.74],[7.59,.09,1.09,1.17],[8.51,2.97,.79,.47]]
 ];
}
// Trim each corner a different amount, then cut the occasional runnel
// across a long edge. Keep the polygon star-shaped around the bed centre.
function outline(quad,rand,x,y){
 const ring=[];
 for(let j=0;j<4;j++){
  const p=quad[j],a=quad[(j+3)%4],b=quad[(j+1)%4];
  const len=hypot(b[0]-p[0],b[1]-p[1]);
  const point=(q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)];
  const l=.029+.283*rand(),r=.041+.269*rand();
  ring.push(point(a,l));
  if(rand()>.62)ring.push([p[0]+(a[0]-p[0])*l*.22+(b[0]-p[0])*r*.24,p[1]+(a[1]-p[1])*l*.22+(b[1]-p[1])*r*.24]);
  ring.push(point(b,r));
  if(len>1.21&&rand()<.82){
   const t=.389+.222*rand(),q=point(b,t);
   const d=.063+.236*rand();
   if(len>1.8)ring.push(point(b,t-(.027+.134*d)));
   ring.push([mix(q[0],x,d),mix(q[1],y,d)]);
   if(len>1.8)ring.push(point(b,t+.029+.131*d));
  }
 }
 return ring;
}
// Thicker resistant members alternate with thinner, more recessive beds.
// All slabs in one exposure share the same sequence, even across a bend.
export function bedHeight(q,datum,n){
 return datum+q.bed*(n+(n&1)*q.alternation);
}
const key=(i,j)=>i*1024+j;
export function surveyKarst({world,forest,villages,boundary,signs,craft}){
 const bins=new Map(),clusters=[],barriers=[forest,villages,boundary,signs,craft].filter(Boolean);
 const cell=16;
 for(const [x,y,r,kind,strike,s,accent,variant=0] of sites){
  if(hypot(x,y-CY)>R-r-38||world.water(x,y)||world.road(x,y)<r+8)continue;
  const seed=Math.imul(x,15485863)^Math.imul(y,2747636419)^Math.imul(variant,122949829),rand=prng(seed);
  const z=world.height(x,y),az=strike*PI/180,c=cos(az),b=sin(az);
  const sign=rand()<.5?-1:1,stretch=.866+.244*rand(),rise=.87+.266*rand();
  const bed=.741+.395*rand(),phase=rand();
  const gx=(world.height(x+5,y)-world.height(x-5,y))*.1;
  const gy=(world.height(x,y+5)-world.height(x,y-5))*.1;
  const slope=hypot(gx,gy),tilt=min(.57,.131/max(.01,slope)),dip=.029+.065*rand();
  const dx=gx*tilt-b*dip,dy=gy*tilt+c*dip;
  const stone={x,y,z,r,kind,az,seed,accent,bed,phase,dx,dy,blocks:[],high:0,low:0,sign,stretch,s};
  const plan=traces(kind,rand);
  const crooked=(rand()-.5)*.029;
  // Recession advances along one part of a ledge. Below a broken shoulder
  // the bed can run out nearly flush before re-emerging on the other side.
  // A second sequence leaves the accepted plan and its walking gaps intact.
  const retreat=prng(seed^0x59e59b33);
  stone.alternation=(seed&1?-1:1)*(.169+.211*phase);
  const direction=retreat()*PI*2,run=.143+.218*retreat(),fracture=retreat()*PI*2;
  const loss=kind==='low'?.22:kind==='fin'?.31:.27+.36*retreat();
  // Strike follows the parent ledge. The cross joints are less regular.
  for(let k=0;k<plan.length;k++){
   const row=plan[k],sections=[];
   for(let i=0;i<row.length;i++){
    const [u,v,w,h]=row[i],a=row[max(0,i-1)],d=row[min(i+1,row.length-1)];
    const l=hypot(d[0]-a[0],d[1]-a[1]),tx=(d[0]-a[0])/l,ty=(d[1]-a[1])/l;
    const width=w*(.883+.236*rand()),skew=(rand()-.5)*.54;
    const n=(rand()-.5)*.442,t=(rand()-.5)*.646;
    sections.push({x:u+tx*t-ty*n,y:v+ty*t+tx*n,ux:(-ty+skew*tx)*width,uy:(tx+skew*ty)*width,tx,ty,h});
   }
   for(let i=1;i<sections.length;i++){
    const a=sections[i-1],d=sections[i],gap=.022+.115*rand();
    function bank(q,direction,side){
     let u=(q.x+direction*gap*q.tx+side*q.ux)*sign,v=q.y+direction*gap*q.ty+side*q.uy;
     v+=crooked*u*u;
     u*=stretch;
     return [x+s*(u*c-v*b),y+s*(u*b+v*c)];
    }
    const corners=[bank(a,1,-1),bank(d,-1,-1),bank(d,-1,1),bank(a,1,1)];
    if(sign<0)corners.reverse();
    const px=(corners[0][0]+corners[1][0]+corners[2][0]+corners[3][0])*.25;
    const py=(corners[0][1]+corners[1][1]+corners[2][1]+corners[3][1])*.25;
    const ring=outline(corners,rand,px,py);
    const tx=corners[1][0]+corners[2][0]-corners[0][0]-corners[3][0];
    const ty=corners[1][1]+corners[2][1]-corners[0][1]-corners[3][1];
    const pitch=min(.81,max(-.81,(d.h-a.h)*s*.72))*2/max(1,tx*tx+ty*ty);
    const seed2=rand()*4294967296|0;
    const along=(a.x+d.x)*.5*cos(direction)+(a.y+d.y)*.5*sin(direction);
    const collapsed=max(0,cos(fracture+along*run));
    const erosion=1.03-loss*collapsed*collapsed*(.81+.19*retreat());
    const height=erosion*s*rise*(.43*(a.h+d.h)+.14*max(a.h,d.h))*(.826+.344*rand());
    let radius=0;
    for(const [u,v] of ring)radius=max(radius,hypot(u-px,v-py));
    if(hypot(px-x,py-y)+radius>r||world.water(px,py)||world.verge?.(px,py)<radius+1.5||
       barriers.some(p=>p.blocked(px,py,radius+.46)))continue;
    const foot=world.height(px,py);
    let highest=-Infinity,lowest=foot,deep=0,lift=0,wet=false,lx=Infinity,ly=Infinity,hx=-Infinity,hy=-Infinity;
    // Sample *between* the cut corners too. A polar triangle edge can cross
    // the middle of a slab. Seat the skirt below the convexity on both sides.
    for(const p of ring){
     const [u,v]=p;
     if(world.water(u,v))wet=true;
     p[2]=world.height(u,v);lowest=min(lowest,p[2]);
     highest=max(highest,p[2]-(u-px)*dx-(v-py)*dy);
     lx=min(lx,u);ly=min(ly,v);hx=max(hx,u);hy=max(hy,v);
    }
    if(wet)continue;
    for(let j=0;j<ring.length;j++){
     const p=ring[j],q=ring[(j+1)%ring.length];
     const n=Math.ceil(hypot(q[0]-p[0],q[1]-p[1])/.16);
     for(let k=1;k<n;k++){
      const t=k/n,h=world.height(mix(p[0],q[0],t),mix(p[1],q[1],t))-mix(p[2],q[2],t);
      deep=min(deep,h);lift=max(lift,h);
     }
    }
    const datum=z+dx*(px-x)+dy*(py-y)-phase*bed;
    const ideal=foot+height;
    const n=round((ideal-datum)/bed),near=bedHeight(stone,datum,n);
    const neighbour=bedHeight(stone,datum,n+(ideal>near?1:-1));
    const nearest=abs(ideal-near)<abs(ideal-neighbour)?near:neighbour;
    const top=max(highest+lift+.23,mix(ideal,nearest,fit((height-.44)*1.47)*.64));
    stone.high=max(stone.high,top-z+radius*hypot(dx+pitch*tx,dy+pitch*ty)+.154);
    stone.low=min(stone.low,lowest-z+deep-.28);
    const block={x:px,y:py,foot,ring,radius,top,datum,rakeX:pitch*tx,rakeY:pitch*ty,lift:lift+.03,skirt:deep-.28,lx,ly,hx,hy,seed:seed2,row:k,at:i};
    stone.blocks.push(block);
    for(let u=floor(lx/cell);u<=floor(hx/cell);u++)for(let v=floor(ly/cell);v<=floor(hy/cell);v++){
     const id=key(u,v);
     let list=bins.get(id);if(!list)bins.set(id,list=[]);
     list.push(block);
    }
   }
  }
  if(!stone.blocks.length)continue;
  if(accent){
   // Find a low slab on the sheltered side, in reach from the grassy floor.
   let best=Infinity;
   const row=kind==='cleft'?3:kind==='spur'?3:1;
   for(const p of stone.blocks){
    const score=abs(p.top-p.foot-.96)+(p.row===row?0:3)+abs(p.at-2)*.16;
    if(score<best){best=score;stone.feature=p}
   }
  }
  clusters.push(stone);
 }
 function blocked(x,y,r=.29){
  for(let i=floor((x-r)/cell);i<=floor((x+r)/cell);i++)for(let j=floor((y-r)/cell);j<=floor((y+r)/cell);j++){
   const blocks=bins.get(key(i,j));if(!blocks)continue;
   for(let k=0;k<blocks.length;k++){
    const p=blocks[k];
    if(x<p.lx-r||x>p.hx+r||y<p.ly-r||y>p.hy+r)continue;
    const ring=p.ring;
    let inside=false;
    for(let l=ring.length-1,m=0;m<ring.length;l=m++){
     const a=ring[l],d=ring[m],u=x-a[0],v=y-a[1],tx=d[0]-a[0],ty=d[1]-a[1];
     if((a[1]>y)!==(d[1]>y)&&u<v*tx/ty)inside=!inside;
     const t=fit((u*tx+v*ty)/max(.00000001,tx*tx+ty*ty));
     if((u-t*tx)**2+(v-t*ty)**2<=r*r)return true;
    }
    if(inside)return true;
   }
  }
  return false;
 }
 return {clusters,blocked};
}
