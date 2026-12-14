// Hemispherical visibility and contact crevices of fruit resting on a wooden
// serving dish. Combines:
//  1) Dish-floor plane occlusion and tight resting-wedge contact shading
//  2) Multi-lobe spherical sky occlusion (capturing pear & quince necks)
//  3) Exact solid-surface fruit-to-fruit crevice proximity via solid(index)
//  4) Overhead direct-sun transmission stored normalized in light[2*k+1]
// Evaluated once on construction in the stall frame, zero extra samplers.
import {solid} from './market-orchard-forms.js';

const {abs,exp,max,min,pow,round,sqrt}=Math;

// Per-sort multi-lobe sphere approximations in fruit-radius units:
// [axisOffset, radiusFactor] for broad hemispherical solid angle.
const LOBES=[
 [[0,.95]],                       // apple
 [[0,.95]],                       // orange
 [[-.08,.94],[.86,.49]],          // pear (belly + tapered neck)
 [[0,.95]],                       // pomegranate
 [[-.05,.94],[.58,.54]]           // quince (belly + upper shoulder)
];

function decodeNormal(uv,k){
 const u=uv[2*k],v=uv[2*k+1]-1536;
 if(v<-2||v>2)return [0,0,1];
 const nz=1-abs(u)-abs(v),w=max(-nz,0);
 const nx=u+(u>=0?-w:w),ny=v+(v>=0?-w:w);
 const inv=1/sqrt(nx*nx+ny*ny+nz*nz);
 return [nx*inv,ny*inv,nz*inv];
}

// Shade the base of the far mound (l === 0) so mid/far views also sit grounded.
function shadeMound(part,p,uv,rgba,light){
 const {start,end,dishZ}=part;
 if(dishZ===undefined)return;
 for(let k=start;k<end;k++){
  if(rgba[4*k+3]!==37)continue;
  const h=max(0,p[3*k+2]-dishZ);
  if(h>.055)continue;
  const [, ,nz]=decodeNormal(uv,k);
  const down=.5*(1-nz);
  const wedge=exp(-h/.016)*(.4+.6*down);
  const occ=min(1.5,.85*wedge+.35*down/(1+h/.025));
  light[2*k]=round(light[2*k]*(.24+.76/(1+occ*(1.1+1.7*occ))));
  light[2*k+1]=round(255/(1+occ*(1.3+2.2*occ)));
 }
}

export function shadeDishes(parts,p,uv,rgba,light){
 if(!parts)return;
 for(const part of parts){
  if(part.mound){shadeMound(part,p,uv,rgba,light);continue}
  const {orchard,dishZ}=part;
  if(!orchard?.length)continue;
  const n=orchard.length;
  const sortIndex=part.index??orchard[0].index??0;
  const lobeSpec=LOBES[sortIndex]||LOBES[0];
  const sol=solid(sortIndex);

  // Pack all occluder lobes once per dish: [cx, cy, cz, rr, ownerIdx]
  const lobeCount=n*lobeSpec.length;
  const lobes=new Float64Array(lobeCount*5);
  let lp=0;
  for(let j=0;j<n;j++){
   const f=orchard[j],c=f.centre,ax=f.axis,R=f.R||f.r;
   for(const [off,rf] of lobeSpec){
    const o=ax?off*R:0,rad=rf*R;
    lobes[lp++]=c[0]+(ax?ax[0]*o:0);
    lobes[lp++]=c[1]+(ax?ax[1]*o:0);
    lobes[lp++]=c[2]+(ax?ax[2]*o:0);
    lobes[lp++]=rad*rad;
    lobes[lp++]=j;
   }
  }

  for(let i=0;i<n;i++){
   const f=orchard[i],{start,end}=f;
   const fR=f.R||f.r||.066;
   for(let k=start;k<end;k++){
    const kind=rgba[4*k+3];
    if(kind<37||kind>39)continue;
    const isPeel=kind===37;
    const x=p[3*k],y=p[3*k+1],z=p[3*k+2];
    const [nx,ny,nz]=decodeNormal(uv,k);

    // 1. Dish floor plane occlusion + tight resting wedge contact.
    let dishCover=0,dishSun=0;
    if(dishZ!==undefined){
     const h=max(0,z-dishZ);
     const down=.5*(1-nz);
     const prox=1/(1+pow(h/(.34*fR),1.45));
     const wedge=exp(-h/.0115)*(.38+.62*max(0,min(1,(.25-nz)/1.25)));
     dishCover=.92*down*prox+.72*wedge;
     dishSun=.85*down*prox+1.15*wedge;
    }

    // 2. Multi-lobe hemispherical occlusion from all neighbour fruit.
    let fruitCover=0,sunCover=0;
    for(let q=0;q<lobes.length;q+=5){
     if(lobes[q+4]===i)continue;
     const dx=lobes[q]-x,dy=lobes[q+1]-y,dz=lobes[q+2]-z;
     const rr=lobes[q+3],dd=dx*dx+dy*dy+dz*dz;
     if(dd>rr*14)continue;
     const inv=1/sqrt(max(dd,rr));
     const rise=(dx*nx+dy*ny+dz*nz)*inv;
     if(rise<=-.35)continue;
     const weight=rise>=.35?rise:(rise+.35)*(rise+.35)/1.4;
     const ang=max(0,rr*inv*inv-.065);
     fruitCover+=weight*ang;
     // Direct sunlight comes from the upper hemisphere; overhead neighbours cast much deeper shadow.
     const upBlock=max(0,min(1,(dz*inv+.22)/1.22));
     sunCover+=weight*ang*(.35+.65*upBlock);
    }

    // 3. Exact solid-surface fruit-to-fruit contact crevice proximity.
    // Body never exceeds unit ball except declared neck (pear 1.85, quince 1.15).
    const maxScale=sortIndex===2?1.85:sortIndex===4?1.15:1.02;
    let crevice=0,creviceSun=0;
    for(let j=0;j<n;j++){
     if(j===i)continue;
     const g=orchard[j],gc=g.centre,gR=g.R||g.r;
     const vx=x-gc[0],vy=y-gc[1],vz=z-gc[2];
     const dd=vx*vx+vy*vy+vz*vz;
     const reachLim=maxScale*gR+.032;
     if(dd>=reachLim*reachLim)continue;
     const d=sqrt(dd);
     if(d<1e-9)continue;
     let gap;
     if(g.east&&g.north&&g.axis){
      const inv=1/d;
      const lx=(vx*g.east[0]+vy*g.east[1]+vz*g.east[2])*inv;
      const ly=(vx*g.north[0]+vy*g.north[1]+vz*g.north[2])*inv;
      const lz=(vx*g.axis[0]+vy*g.axis[1]+vz*g.axis[2])*inv;
      gap=max(0,d-gR*sol.reach(lx,ly,lz));
     }else{
      gap=max(0,d-g.r);
     }
     if(gap>=.032)continue;
     const inv=1/d;
     // Direction from vertex k toward neighbour centre gc is (-vx, -vy, -vz)*inv
     const rise=-(vx*nx+vy*ny+vz*nz)*inv;
     const facing=max(.18,min(1,(rise+.35)/1.15));
     const tight=exp(-gap/.0095);
     crevice+=.85*tight*facing;
     const upBlock=max(0,min(1,(-vz*inv+.24)/1.24));
     creviceSun+=1.15*tight*facing*(.4+.6*upBlock);
    }

    // Stalks, calyx and tucked leaves take gentler occlusion so fine silhouettes stay legible.
    const gain=isPeel?1:.62;
    const occ=min(2.2,(fruitCover+dishCover*.85+crevice*.72)*gain);
    const sunOcc=min(2.4,(sunCover+dishSun*1.05+creviceSun*.95)*gain);
    const aoScale=.16+.84/(1+occ*(1.05+1.85*occ));
    const sunScale=1/(1+sunOcc*(1.25+2.6*sunOcc));
    light[2*k]=round(light[2*k]*aoScale);
    // Stored as normalized crevice sun-transmission (255 = open cheek, 0 = deep crevice)
    // so villages-material.js can multiply live shadow map `shade * sat(light.y)`.
    light[2*k+1]=round(255*sunScale);
   }
  }
 }
}
