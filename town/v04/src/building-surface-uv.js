// Refine the face-local charts after LOD selection, before the first GPU
// upload. No topology, paint, positions, vertex count or lighting changes.
// The village stream is triangle soup (ABC ACD). The road kit uses isolated
// indexed fans. Never transport a tangent over a joint or a different face.
import {lampBand,clearLampBands} from './building-surface-lamps.js';
import {eveningCode,eveningOrdinate} from './evening-windows.js';
const {abs,min,max,sqrt,round}=Math;
const domesticPane={world:true},yardPane={kit:true};
// Resolve the workshop palette once. Most triangles are untouched and
// can skip both the rectangle fit and the closed-profile walk.
const PANEL=1,BAND=2;
const survey=new Uint8Array(256);
for(const k of [1,2,4,10,12,14,16,17,22,24,25,27,29])survey[k]=PANEL;
for(const k of [8,13,18,21,28,35,36])survey[k]=PANEL|BAND;
survey[26]=survey[34]=BAND;
const yard=survey.slice();
for(const k of [0,2,9,15,16])yard[k]|=BAND;
// Small turned bowls and crockery use the same IDs as carved joinery
// and the clock's marble ring. Only a closed horizontal profile qualifies.
survey[14]|=BAND;survey[27]|=BAND;
function same(p,a,b){
 return p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2];
}
// UV.y on an unmodified plot is local Z or a planar distance (< 400 m).
// On a rectangular member its sign selects the side, the fractional part
// within a 4 m slot contains the half width. A centre hash picks an offcut.
// Even at 1024 this retains better than 0.13 mm precision.
function faceSeed(p,a,c){
 return (Math.imul(round((p[a]+p[c])*11),71)^Math.imul(round((p[a+1]+p[c+1])*11),103)^
         Math.imul(round((p[a+2]+p[c+2])*13),59))&127;
}
function rectangle(p,uv,i,step,k){
 const a=3*i,b=a+3,c=a+6,d=a+3*(step-1);
 const ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2];
 const bx=p[d]-p[a],by=p[d+1]-p[a+1],bz=p[d+2]-p[a+2];
 const u=ax*ax+ay*ay+az*az,v=bx*bx+by*by+bz*bz;
 const short=min(u,v),long=max(u,v);
 if(short<.000016||long<.000625||short>=60||long>3600)return;
 // Exclude triangular fans, oblique mouldings and tapered panels. Allow
 // for the old compressed stream's 1/128 m position quantisation.
 const ex=p[c]-p[d]-ax,ey=p[c+1]-p[d+1]-ay,ez=p[c+2]-p[d+2]-az;
 const dot=ax*bx+ay*by+az*bz;
 if(ex*ex+ey*ey+ez*ez>min(.000221,.057*short)||dot*dot>.038*u*v)return;
 // Stone courses pass through multiple faces and around openings. Keep
 // their common vertical ordinate. Only individual blocks get edge UVs.
 if((k===2||k===12||k===17)&&short>.084&&long>1.54&&max(abs(az),abs(bz))>.23)return;
 const seed=faceSeed(p,a,c);
 if(k===4||k===16){
  // Only actual vertical panes carry room lights. Water, roundels, lamps,
  // and the horizontal return of a glass box never become bright windows.
  if(abs(az*by-ay*bz)+abs(ax*bz-az*bx)<.032||
     (ax*by-ay*bx)**2>.026*u*v||short<.0081||long<.056)return;
  if(k===16&&(p[a+2]<-24||p[a+2]>78||p[c+2]>78))return;
  const slot=2048+128*(seed&15)+32;
  // Keep a second upload of the same part idempotent.
  if(abs(uv[i*2+1])>=2048)return;
  // The negative half of the window chart is reserved for domestic
  // panes. The dimensions stay local to the face; the upper bits are
  // identical on both triangles and stable across worker uploads.
  const begin=i*2+1,end=(i+step)*2;
  let v0=Infinity,v1=-Infinity;
  for(let j=begin;j<end;j+=2){v0=min(v0,uv[j]);v1=max(v1,uv[j]);}
  const unit=k===4&&v0>=0&&v1<=1;
  const code=eveningCode(k,unit,v0,v1,(p[a]+p[c])*.5,(p[a+1]+p[c+1])*.5,
      (p[a+2]+p[c+2])*.5,ay*bz-az*by,az*bx-ax*bz,step===6?domesticPane:yardPane);
  for(let j=begin;j<end;j+=2)uv[j]=eveningOrdinate(slot,uv[j],code,unit);
  return;
 }
 const len=sqrt(long)*.5,w=512+4*seed+sqrt(short)*.5;
 const j=i*2,slim=u>=v;
 uv[j]=-len;uv[j+1]=-w;uv[j+2]=slim?len:-len;uv[j+3]=slim?-w:w;
 uv[j+4]=len;uv[j+5]=w;
 if(step===6){uv[j+6]=-len;uv[j+7]=-w;uv[j+8]=len;uv[j+9]=w}
 uv[j+step*2-2]=slim?-len:len;uv[j+step*2-1]=slim?w:-w;
}

// The potter, founder and glassblower all revolve horizontal profile rings.
// Recover the true radial normals from a complete closed band. Keep the
// sharp creases of turned lips. Adjacent shallow curves share their normal.
// Octahedral coordinates occupy the same two floats as a planar chart.
function turned(p,uv,i,step,count,k){
 const a=i*3,stride=step*3;
 if(p[a+2]===p[a+8])return 0;
 // Two winding orders are used by the different workshops.
 const lower=p[a+2]===p[a+5]?3:stride-3,upper=stride-lower;
 if(p[a+2]!==p[a+lower+2]||p[a+8]!==p[a+upper+2]||
    !same(p,a+lower,a+stride)||!same(p,a+6,a+stride+upper))return 0;
 let end=a,x=0,y=0,n=0;
 do{
  x+=p[end];y+=p[end+1];n++;
  if(same(p,end+lower,a)&&same(p,end+6,a+upper))break;
  if(n>=64||end+stride*2>p.length||!same(p,end+lower,end+stride)||!same(p,end+6,end+stride+upper))return 0;
  end+=stride;
 }while(true);
 if(n<6||n*6>count)return 0;
 x/=n;y/=n;
 const r0=sqrt((p[a]-x)**2+(p[a+1]-y)**2);
 const r1=sqrt((p[a+upper]-x)**2+(p[a+upper+1]-y)**2);
 const limit=(k===14||k===27) ? .272 : (k===0||k===9||k===15) ? .691 : 1.85;
 if(min(r0,r1)<.013||max(r0,r1)>limit)return 0;
 const slope=(r0-r1)/(p[a+8]-p[a+2]);
 // Reuse the same crease test at both ends of the next span. A separate
 // lid, cylinder cap or decorative ring must not blur the shoulder.
 const blend=(j,r,z)=>{
  const dr=r-sqrt((p[j]-x)**2+(p[j+1]-y)**2),dz=p[j+2]-z;
  if(!dz)return slope;
  const other=dr/dz,f=1/sqrt(1+other*other),g=1/sqrt(1+slope*slope);
  return (1+slope*other)*f*g>.59?(slope*g+other*f)/(g+f):slope;
 };
 const prev=a-n*stride,next=a+n*stride;
 const low=prev>=0&&same(p,prev+upper,a)&&same(p,prev+6,a+lower)?
     blend(prev,r0,p[a+2]):slope;
 const high=next+stride<=p.length&&same(p,next,a+upper)&&same(p,next+lower,a+6)?
     blend(next+upper,r1,p[a+8]):slope;
 for(let j=i;j<i+n*step;j++){
  const t=j*3,dx=p[t]-x,dy=p[t+1]-y;
  const zz=sqrt(dx*dx+dy*dy)*(p[t+2]===p[a+2]?low:high);
  const inv=1/max(.000001,abs(dx)+abs(dy)+abs(zz));
  uv[j*2]=zz<0?(1-abs(dy)*inv)*(dx<0?-1:1):dx*inv;
  uv[j*2+1]=1536+(zz<0?(1-abs(dx)*inv)*(dy<0?-1:1):dy*inv);
 }
 return n;
}

export function alignJoinery(p,uv,paint,index=null,stage=0){
 // Beyond the second village mesh all material detail is already filtered.
 if(!index&&stage>1)return;
 clearLampBands(p);
 const count=index?index.length:p.length/3,step=index?4:6,rules=index?yard:survey;
 for(let f=0;f+5<count;f+=3){
  const i=index?index[f]:f,k=paint[i*4+3];
  if(k===7){
   f=lampBand(p,uv,paint,index,f,count)-3;
   continue;
  }
  if(index&&uv[2*i+1]>1534.&&uv[2*i+1]<1538.)continue; // bespoke normal
  const rule=rules[k];
  if(!rule)continue;
  if(index){
   if(index[f+1]!==i+1||index[f+2]!==i+2||index[f+3]!==i||
      index[f+5]!==i+3||index[f+6]===i)continue;
  }else if(paint[i*4+15]!==k||!same(p,3*i,3*i+9)||!same(p,3*i+6,3*i+12))continue;
  if((rule&BAND)&&f+35<count){
   const n=turned(p,uv,i,step,count-f,k);
   if(n){f+=6*n-3;continue}
  }
  if(rule&PANEL)rectangle(p,uv,i,step,k);
  f+=3;
 }
}
