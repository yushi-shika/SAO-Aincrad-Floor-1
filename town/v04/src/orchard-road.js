// The city programme already uses most of the texture slots. A compact
// one-dimensional extract of the actual northbound centreline replaces the
// two page textures while the orchard overlaps the landscape.
export function orchardCourse(U,plain){
 const samples=new Float32Array(116);
 let s=1;
 for(let j=0;j<samples.length;j++){
  const y=324+4*j;
  while(s+1<plain.length&&plain[s][1]<y)s++;
  const [x0,y0]=plain[s-1],[x1,y1]=plain[s];
  if(y1<=y0)throw Error('Orchard station');
  samples[j]=x0+(x1-x0)*Math.min(1,Math.max(0,(y-y0)/(y1-y0)));
 }
 U.orchardLine={value:samples};
}
export const orchardStrip=`
uniform highp vec4 orchardLine[29];
float orchardX(int j){return orchardLine[j/4][j%4];}
float orchardTrack(vec2 p){
 if(p.y<324.||p.y>784.)return 4.;
 float stepAt=(p.y-324.)*.25;
 int i=clamp(int(stepAt),0,114);
 float a=orchardX(i),b=orchardX(i+1);
 float delta=(b-a)*.25;
 return min(4.,abs(p.x-mix(a,b,stepAt-float(i)))*inversesqrt(1.+delta*delta));
}
`;
