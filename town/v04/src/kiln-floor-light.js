// Porous cut stone with a base darkened by use, a film of slip, and
// smaller, mostly dry droplets spun out by the wheel. All three share
// one metric chart on the actual faces of the flags.
export const kilnFloorLight=`
void potterStone(inout Finish f,vec3 p,vec2 v,float d,float width){
 float r=length(v),close=1.-smoothstep(8.,29.,d);
 float fine=grain(p*vec3(7.9,7.9,2.3)),fleck=grain(p*vec3(1.97,1.97,1.54));
 float shade=smoothstep(.289,.427,r+.025*fleck);
 float run=grain(p*vec3(.927,.927,.45));
 float stain=1.-smoothstep(.495,.784,r+.42*(run-.48)+.211*(fleck-.48));
 float slip=smoothstep(.484,.681,run*.47+.36*fleck+.212*fine)*stain;
 float splatter=0.;
 if(close>.0){
  vec2 q=v*14.,id=floor(q);
  vec3 h=fract(vec3(id.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yxz+19.19);
  h=fract((h.xxy+h.yxx)*h.zyx);
  vec2 offset=fract(q)-.27-.46*h.xy;
  float l=length(vec2(dot(v,offset),dot(vec2(v.y,-v.x),offset)*1.34))/max(.1,r);
  float size=.059+.191*h.y*h.y;
  float aa=.012+width*7.;
  splatter=(1.-smoothstep(size-aa,size+aa,l))*(1.-smoothstep(.0037,.018,width))
   *smoothstep(.64,.75,h.z)*close*(1.-smoothstep(.36,.913,r));
 }
 float wet=stain*(.28+.47*run+.14*fleck)+.22*slip;
 f.base*=vec3(1.04,1.,.958)*(.644+.291*fleck+.182*fine)*mix(.48,1.,shade);
 f.base*=1.-.31*wet;
 f.base=mix(f.base,vec3(.373,.149,.077)*(.69+.47*fine),sat(.77*slip+.89*splatter));
 f.rough=.34*f.rough+.546-.072*fine-.196*wet;
 f.coat=.52*f.coat+.31*wet;
}
`;

