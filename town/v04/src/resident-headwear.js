// The same packed rest mesh is used by colour, reflections, outlines and
// shadow casters. Fit the hair once, before the shared interleaved upload.
// Coordinates are fractions of standing height (+Z up, -Y forward).
const unit=x=>x<0?0:x>1?1:x, ease=x=>x*x*(3-2*x);
const rise=(x,d)=>6*x*(1-x)/d;

function tilt(words,i,a,b,c,d,e,f=0){
 // Inverse transpose of [a 0 b; 0 c d; 0 f e], then octahedral encoding.
 const ox=words[i]/32767.5-1,oy=words[i+1]/32767.5-1;
 let z=1-Math.abs(ox)-Math.abs(oy),w=Math.max(0,-z);
 let x=(ox+(ox>=0?-w:w))/a,y=oy+(oy>=0?-w:w);
 const det=c*e-d*f;
 z=(c*(z-b*x)-d*y)/det;y=(y-f*z)/c;
 storeNormal(words,i,x,y,z);
}
export function storeNormal(words,i,x,y,z){
 const l=Math.abs(x)+Math.abs(y)+Math.abs(z);
 x/=l;y/=l;
 if(z<0){const u=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(u))*(y<0?-1:1)}
 words[i]=Math.round((x+1)*32767.5);words[i+1]=Math.round((y+1)*32767.5);
}
export function dressHats(words,level){
 const {base:b,span:s,w,n}=level,step=w/2;
 // The final silhouette has only five or six vertices across the crown.
 const far=n<800;
 for(let j=0;j<words.length;j+=step){
  const m=words[j+3]&511;
  if(m!==334&&m!==344&&!(far&&(m===343||m===373)))continue;
  let z=b[2]+words[j+2]*s[2]/65535;
  if(z<.903)continue;
  let y=b[1]+words[j+1]*s[1]/65535;
  if(m===334){
   if(z<=.94)continue;
   const x=b[0]+words[j]*s[0]/65535;
   const span=far ? .039 : .031;
   const r=unit((z-(far ? .94 : .946))/span),w=ease(r),dr=rise(r,span);
   const width=far ? .235 : .134,lower=far ? .008 : .0034;
   const k=1-width*w;
   tilt(words,j+6,k,-width*x*dr,k,-width*(y+.024)*dr,1-lower*dr);
   words[j]=Math.round((x*k-b[0])*65535/s[0]);
   y=(y+.024)*k-.024;z-=lower*w;
  }else if(m===344){
   // Roll the edge of the linen coif up and back. Keep the ties, ears,
   // hair ribbon and crown fixed. Normal transform for a rank-one offset.
   if(z>=.981||y>=-.048)continue;
   const u=unit((z-.946)/.035),v=unit((y+.114)/.066);
   const l=1-ease(u),r=1-ease(v),hem=l*r;
   const gz=-rise(u,.035)*r,gy=-rise(v,.066)*l;
   const dy=.010,dz=.011;
   tilt(words,j+6,1,0,1+dy*gy,dy*gz,1+dz*gz,dz*gy);
   z+=dz*hem;y+=dy*hem;
  }else{
   if(z<=.973)continue;
   const r=unit((z-.973)/.026),lower=.0105;
   tilt(words,j+6,1,0,1,0,1-lower*rise(r,.026));
   z-=lower*ease(r);
  }
  words[j+1]=Math.round((y-b[1])*65535/s[1]);
  words[j+2]=Math.round((z-b[2])*65535/s[2]);
 }
}
