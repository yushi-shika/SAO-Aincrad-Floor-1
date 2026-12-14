// The listener uses the same metre coordinates and triangle contours as the
// walker. Never infer a lake from a place name or the height of the ground.
import {outdoors} from './overland.js';
import {centres} from './district-centres.js';
import {paved} from './groves-verges.js';
import {waterEdges} from './lacustrine-survey.js';

const {abs,min,max,floor,hypot}=Math;
const unit=x=>max(0,min(1,x));
export function fade(a,b,x){
  const t=unit((x-a)/(b-a));
  return t*t*(3-2*t);
}

// One small spatial index, built on the first visit outside the orchard.
// Keep references to contour segments and offsets into the reeds array.
function banks(world){
  const edges=world.littoral?.edges??(world.levels&&world.z?waterEdges(world):[]);
  const reeds=world.littoral?.reeds;
  const tiles=new Map(),size=24,code=(i,j)=>i*512+j;
  function tile(x,y){
    const k=code(floor(x/size),floor(y/size));
    let t=tiles.get(k);
    if(!t)tiles.set(k,t={banks:[],plants:[]});
    return t;
  }
  for(const e of edges)tile(e.x+.5*e.dx,e.y+.5*e.dy).banks.push(e);
  if(reeds)for(let i=0;i<reeds.length;i+=3)tile(reeds[i],reeds[i+1]).plants.push(i);

  // Each contour segment lies within a single terrain triangle. Its midpoint
  // is less than 5 m from either end, so a one-cell margin covers the search.
  return (x,y,plants=false)=>{
    const a=floor(x/size),b=floor(y/size);
    let best=plants?10*10:17*17,edge,t,index=-1;
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const bin=tiles.get(code(i,j));
      if(!bin)continue;
      if(plants){
        for(const k of bin.plants){
          const d=(x-reeds[k])**2+(y-reeds[k+1])**2;
          if(d<best){best=d;index=k}
        }
      }else for(const e of bin.banks){
        const dx=x-e.x,dy=y-e.y;
        const f=unit((dx*e.dx+dy*e.dy)/(e.l*e.l));
        const d=(dx-f*e.dx)**2+(dy-f*e.dy)**2;
        if(d<best){best=d;edge=e;t=f}
      }
    }
    if(index>=0)return [reeds[index],reeds[index+1],reeds[index+2]];
    if(!edge)return null;
    const {nx,ny,L}=edge;
    return {x:edge.x+edge.dx*t,y:edge.y+edge.dy*t,z:L,nx,ny,d:Math.sqrt(best)};
  };
}

// Read the CPU copy of the same local mulch and footpath map used by groves.
// It follows the eye in 8 m steps, independent of quality and camera direction.
function patch(U,x,y,channel){
  const c=U?.groveCentre?.value,m=U?.groveShadeMap?.value?.image;
  if(!c||!m?.data)return 0;
  const i=floor((.5+(x-c.x)/128)*m.width),j=floor((.5+(y-c.y)/128)*m.height);
  if(i<0||i>=m.width||j<0||j>=m.height)return 0;
  return m.data[4*(j*m.width+i)+channel]/255;
}

function copse(woods,U,x,y){
  if(!woods)return {cover:patch(U,x,y,1)};
  const {roots,squares,cell,key}=woods;
  let cover=0,first=-1,second=-1,best=31*31,other=31*31;
  for(let i=floor((x-31)/cell);i<=floor((x+31)/cell);i++){
    for(let j=floor((y-31)/cell);j<=floor((y+31)/cell);j++){
      const bin=squares.get(key(i,j));
      if(!bin)continue;
      for(let k=bin.a;k<bin.b;k+=8){
        if(roots[k+6]>=4)continue; // Rocks and ledges share these cells.
        const d=(x-roots[k])**2+(y-roots[k+1])**2;
        if(d>=31*31)continue;
        cover+=max(0,1-Math.sqrt(d)/25)**2*min(1.15,roots[k+5]/3);
        if(d<best){best=d;first=k}
        if(d>11*11&&d<other){other=d;second=k}
      }
    }
  }
  const crown=k=>[roots[k],roots[k+1],roots[k+2]+.61*roots[k+4]];
  return {cover:1-Math.exp(-.56*cover),tree:first>=0?crown(first):null,
          reply:second>=0&&second!==first?crown(second):null};
}

export function countrySurvey(engine){
  const {walker,uniforms:U}=engine||{},world=walker?.world;
  if(!world?.height||!world.level||!world.road)return null;
  const {height,road,water}=world;
  const deck=walker.villages?.deck;
  const towns=[centres.horunka,centres.medai,centres.town];
  let nearest,here=null;
  function listen(x,y){
    if(here&&(here.x-x)**2+(here.y-y)**2<.26**2)return here;
    let mix=max(fade(172,242,abs(x)),fade(754,803,y));
    if(!mix||!outdoors(x,y))return here=null;
    // Preserve the existing mix through the original village streets.
    for(const [a,b] of towns)mix*=fade(49,78,hypot(x-a,y-b));
    if(!mix)return here=null;
    if(!nearest)nearest=banks(world);
    const forest=copse(walker.forest?.woods,U,x,y),shore=nearest(x,y);
    const onWater=!!(deck?.(x,y)&&water?.(x,y));
    const z=height(x,y);
    // A wind shadow immediately behind a rise. Elevation on its own cannot
    // distinguish the lee of a hill from its crest.
    const up=max((height(x-16,y-6)-z)/17,(height(x-49,y-19)-z)/53);
    const crest=fade(11,46,z),lee=fade(.016,.194,up);
    const air=(.65+.35*crest)*(1-.69*lee)*(1-.65*forest.cover);
    const reed=shore&&nearest(x,y,true);
    return here={x,y,z,mix,air,shore,onWater,reed,...forest};
  }
  function surface(x,y){
    if(deck?.(x,y))return {kind:'boards'};
    const track=road(x,y),p=U?.court?.value,c=U?.yardCentre?.value;
    if(c?.w>0&&p?.z&&paved({x:c.x,y:c.y,c:p.x,s:p.y,shape:p.z,radius:p.w},x,y,track,0))return {kind:'stone'};
    const z=height(x,y);
    if((walker.villages?.floor?.(x,y,z)??z)>z+.04)return {kind:'stone'};
    if(here?.shore&&here.shore.d<4){
      const edge=nearest(x,y);
      if(edge&&edge.d<2.65&&z-edge.z<.237){
        // On a low shelf the drying line is wide. At a high lip even a
        // shoe close to the contour can still land on dry gravel.
        return {kind:'shingle',damp:fade(2.65,.36,edge.d)*fade(.237,.045,z-edge.z)};
      }
    }
    return {kind:track<2.82||patch(U,x,y,2)>.49?'track':'grass'};
  }
  // Estimate open water available to the incoming wave. A short inlet or
  // a nearby island breaks its run. Only sample at a wave's onset.
  function reach(s){
    if(s.onWater)return .46;
    const {x,y,nx,ny}=s.shore;
    let open=0;
    for(const d of [9,38,96,182,285]){
      if(!water?.(x+nx*d,y+ny*d))break;
      open+=.2;
    }
    const incoming=.5-.469*nx-.174*ny;
    return (.28+.72*open)*(.51+.49*incoming)*(s.reed?.86:1)*(1-.32*s.cover);
  }
  function ripple(s,along){
    // Out on the jetty a small lap reaches a piling over real water.
    if(s.onWater){
      const a=s.x+.77*along,b=s.y-.64*along;
      if(water(a,b))return [a,b,world.level(a,b)];
    }
    if(!s.shore)return null;
    const {x,y,nx,ny}=s.shore;
    const e=nearest(x-along*ny,y+along*nx);
    return e?[e.x,e.y,e.z]:null;
  }
  function grass(x,y){
    if(road(x,y)<3.3||water?.(x,y)||deck?.(x,y)||patch(U,x,y,2)>.3)return null;
    if(walker.villages?.blocked?.(x,y,.28))return null;
    return [x,y,height(x,y)+.43];
  }
  return {listen,surface,ripple,reach,grass,height};
}
