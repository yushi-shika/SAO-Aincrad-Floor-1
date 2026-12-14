// Randomised stem segments in the local cut-grain coordinates. Do not
// derive normals through the UV discontinuities between separate bundles.
export const swathShade=`
vec3 strawSeed(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.xxy+q.yzz)*q.zyx);
}
// One tier of the stack. The cylindrical cross section and hollow joint
// are analytic, including a narrow shadow on the straw underneath.
vec3 stalks(vec3 old,vec2 uv,float pix,float width,float tilt,float phase,float amount){
 float lateral=uv.x+tilt*uv.y+.0033*sin(24.*uv.y+phase*8.+4.2*uv.x)+.0061*cos(10.*uv.y+19.*uv.x-phase);
 vec2 q=vec2(lateral/width,(uv.y-tilt*uv.x)*3.38)+vec2(phase,0.);
 float col=floor(q.x);
 q.y+=fract(col*.618034+phase*.321);
 vec3 rnd=strawSeed(vec2(col+phase*12.,floor(q.y)));
 vec2 cell=fract(q)-.5;
 float aa=clamp(.81*pix/width,.026,.5);
 float edge=abs(cell.y)-.277-.21*rnd.g;
 float ends=1.-smoothstep(-.0056,.003+3.*pix,edge);
 float x=cell.x+.23*(rnd.x-.5)+.59*(rnd.y-.5)*cell.y+.065*sin(rnd.b*4.53+cell.y*3.6);
 float r=.148+.17*rnd.z;
 float stem=ends*(1.-smoothstep(r-aa,r+aa,abs(x)));
 float shadedSide=ends*(1.-smoothstep(.28,.56,abs(cell.x-.135)));
 float node=1.-smoothstep(.003,.013+3.*pix,abs(cell.y-.5*rnd.x+.26));
 float expose=1.-smoothstep(-.04,-.006,edge);
 float arc=sqrt(sat(1.-sq(x/r)));
 float spec=sq(sat(arc-.29*x/r));
 float dye=.63+.74*rnd.x;
 vec3 fibre=mix(vec3(1.,.848,.521),vec3(1.,1.023,1.15),rnd.z);
 fibre*=dye*(.411+.588*arc+.277*spec+.36*node-.25*expose);
 float strength=amount*(1.-smoothstep(.49,1.76,pix/width));
 return mix(old,mix(old*(1.-.49*shadedSide),fibre,stem),strength);
}
vec3 swathLight(vec3 p,vec3 n,vec3 v,vec2 uv,vec2 dx,vec2 dy,vec3 hue,float ao,float illumination,float d){
 float pixel=max(length(dx),length(dy));
 float detail=1.-smoothstep(.006,.026,pixel);
 float mid=1.-smoothstep(.01,.055,pixel);
 vec2 u=uv;
 float curl=grain(vec3(uv*vec2(.511,.159),.627))-.5;
 float arc=sin(4.8*u.y+3.23*u.x+.7*sin(10.2*u.x));
 u.x+=.017*arc+.018*curl;
 float bunch=grain(vec3(u*vec2(.482,.14),.133));
 float fan=grain(vec3(u*vec2(1.317,.226),.788));
 float band=.49*bunch+.51*fan;
 float gap=1.-smoothstep(.13,.58,band);
 vec3 layer=vec3(.97+mid*(.73*(band-.5)-.64*gap));
 if(mid>.0001){
  layer=stalks(layer,u,pixel,.024,.102,8.125,mid*.68);
  layer=stalks(layer,u,pixel,.016,-.165,6.781,mid*.67);
 }
 if(detail>.0001){
  layer=stalks(layer,u,pixel,.0097,.044,3.29,detail);
  layer=stalks(layer,u,pixel,.0091,-.236,12.45,detail*.51);
  layer=stalks(layer,u,pixel,.0072,-.047,1.571,detail);
  layer=stalks(layer,u,pixel,.0091,.136,4.17,detail*.81);
  layer=stalks(layer,u,pixel,.0116,-.122,2.64,detail*.66);
  float slip=grain(vec3(u*vec2(.81,.57),.192));
  layer=stalks(layer,u,pixel,.0161,.342,9.47,detail*smoothstep(.46,.79,slip));
  layer=stalks(layer,u,pixel,.0156,-.443,3.15,detail*(1.-smoothstep(.25,.433,slip)));
 }
 vec3 base=hue*mix(vec3(.902,.81,.631),vec3(1.21,1.24,1.238),sat(.73*bunch+.27*fan));
 vec3 sky=mix(vec3(.32,.261,.184),vec3(.518,.557,.63),sat(n.z*.38+.61));
 float wrap=sat((dot(n,sun)+.31)/1.31);
 vec3 direct=solar*(.041+1.04*wrap*illumination);
 float rim=sq(1.-sat(dot(n,v)))*.117*illumination;
 return base*clamp(layer,vec3(.125),vec3(1.96))*(sky*ao+direct)+vec3(1.,.758,.354)*rim*solar*sat(band);
}
`;

