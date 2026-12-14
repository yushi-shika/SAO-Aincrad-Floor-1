// A small fish takes an insect at the surface. Only live, nearby wave
// packets are sent to the water shader. They turn the surface normal, so
// the same ripple carries through a reflected hull, sky and shadow.
export const maxHatches=8;
const {floor,sin,min,max,sqrt}=Math;
function ease(s){
 s=min(1,max(s,0));
 return s*s*(3-2*s);
}

export function hatchAge(t,x,y,tempo,phase){
 const period=8.2+5.6*tempo;
 const u=t+phase*period,cycle=floor(u/period);
 // The random delay stays inside the quiet part of the previous cycle.
 return u-period*cycle-1.95*(.5+.48*sin(cycle*2.399963+x*1.77-y*.63));
}
export function lakeHatches(U){
 const nodes=new Float32Array(4*maxHatches),length={value:0};
 U.hatchNodes={value:nodes};U.hatchCount=length;
 let count=0,t,extent,weak,cut;
 function begin(time,scale){
  count=0;cut=0;t=time;extent=23*scale;
 }
 function add(x,y,w,tempo,phase,distance2){
  if(distance2>=extent*extent)return;
  const time=hatchAge(t,x,y,tempo,phase);
  if(time<=0||time>=3.24)return;
  const power=(.61+.257*w)*ease(time/.225)*ease((3.24-time)/1.61)*
   ease((extent-sqrt(distance2))/(.52*extent))/(1+.65*time);
  if(power<.0001)return;
  let j=4*count;
  if(count<maxHatches)count++;
  else{
   // Gain tends to zero on both sides of the last-place tie. In normal
   // play we see only one or two at a time, even along the landing.
   if(power<=nodes[weak+3]){cut=max(cut,power);return}
   j=weak;cut=max(cut,nodes[j+3]);
  }
  nodes[j]=x;nodes[j+1]=y;nodes[j+2]=time;nodes[j+3]=power;
  if(count===maxHatches){
   weak=0;
   for(let i=4;i<nodes.length;i+=4)if(nodes[i+3]<nodes[weak+3])weak=i;
  }
 }
 function finish(){
  if(cut)for(let i=3;i<4*count;i+=4)nodes[i]*=ease((nodes[i]-cut)/(.36*cut));
  length.value=count;
 }
 function dispose(){delete U.hatchCount;delete U.hatchNodes}
 return {begin,add,finish,dispose};
}

export const hatchSurface=`
uniform vec4 hatchNodes[${maxHatches}];
uniform int hatchCount;
vec2 feedingRipples(vec2 p,float width,float t,vec2 chop){
 if(hatchCount==0||width>=.086)return vec2(0.);
 vec2 normal=vec2(0.);
 for(int i=0;i<${maxHatches};i++){
  if(i>=hatchCount)break;
  vec4 q=hatchNodes[i];
  vec2 delta=p-q.xy;
  if(dot(delta,delta)>1.24)continue;
  float age=q.z;
  delta-=vec2(.027,.011)*age;
  float r=length(delta);
  vec2 N=delta/max(.026,r);
  // Two deep-water packets at wavelengths 132 and 79 mm. Their
  // envelopes move at group speed, slower than the individual crests.
  float b=dot(delta,vec2(11.311,-7.082))+.816*t;
  float f=dot(delta,vec2(8.41,16.461))-1.13*t;
  float bend=sin(b)+.65*sin(f);
  float x=r+.013*dot(chop,N)+(.0025+.0094*r)*bend;
  float leading=(x-.236*age)/(.061+.036*age);
  float tail=(x-.188*age)/(.048+.029*age);
  float m=cos(x*47.6-age*21.79)*exp(-leading*leading)*(1.-smoothstep(.027,.086,width));
  float n=cos(x*79.53-age*28.58)*exp(-tail*tail)*(1.-smoothstep(.013,.052,width));
  float weight=.061+.026*sin(b+1.18*f)+.009*bend;
  normal+=N*q.w*(weight*m+.036*n)*(1.-smoothstep(.878,1.,r));
 }
 return normal;
}
`;

