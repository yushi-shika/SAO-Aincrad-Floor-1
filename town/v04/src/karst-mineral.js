// Shared triplanar samples from the live district texture arrays. Use the
// material, not a layer number: compact and full pages have different order.
// #78 is worn_rock_natural_01, #169 is rock_surface. Both have their colour
// and their OpenGL normal/roughness map in the main bank on both devices.
// The caller passes a proportionally scaled world point and unit normal.
// Define ROCK_ARRAYS_DECLARED if the shader already imports deform.common.
export const rockPlates=`
#ifndef ROCK_ARRAYS_DECLARED
uniform highp sampler2D paramTable;
uniform highp sampler2DArray pigment,detail;
#endif
vec3 chalkWeights(vec3 n){
 vec3 w=n*n;w*=w;
 return w/max(.00001,w.x+w.y+w.z);
}
vec3 chalkAlbedo(vec3 p,vec3 w,float layer){
 return w.x*texture(pigment,vec3(p.yz,layer)).rgb
       +w.y*texture(pigment,vec3(p.xz,layer)).rgb
       +w.z*texture(pigment,vec3(p.xy,layer)).rgb;
}
// Single sampler variant, 1-based live colour layer. Returns raw sRGB.
vec3 chalkPigment(vec3 p,vec3 n,float layer){
 return chalkAlbedo(p,chalkWeights(n),layer-1.);
}
// Subtract each scan's mean ochre cast while preserving local colour.
// A neutral sample returns .5. Preserve its scale across quality changes.
vec3 chalkMean(int id){
 return id==78?vec3(.660,.560,.413):vec3(.434,.378,.319);
}
vec3 chalkBalance(vec3 scan,int id){
 return clamp(.5+(scan-chalkMean(id))*1.68,.096,.962);
}
// Where two projections meet on an oblique face the lighter, raised grains
// of each reading win, so the scans interlock instead of cross-fading into
// a soft double exposure. An axis-aligned face is unchanged.
vec3 chalkRelief(vec3 w,vec3 cx,vec3 cy,vec3 cz){
 const vec3 luma=vec3(.285,.565,.15);
 vec3 h=vec3(dot(cx,luma),dot(cy,luma),dot(cz,luma));
 vec3 k=w*(.05+h*h);
 return k/max(.00001,k.x+k.y+k.z);
}
vec3 chalkTint(vec3 p,vec3 n,int id){
 float layer=texelFetch(paramTable,ivec2(id,2),0).x-1.;
 vec3 w=chalkWeights(n);
 vec3 cx=texture(pigment,vec3(p.yz,layer)).rgb;
 vec3 cy=texture(pigment,vec3(p.xz,layer)).rgb;
 vec3 cz=texture(pigment,vec3(p.xy,layer)).rgb;
 vec3 k=chalkRelief(w,cx,cy,cz);
 return chalkBalance(k.x*cx+k.y*cy+k.z*cz,id);
}
// Return balanced colour, roughness and the change to a world normal.
// Add the latter before normalisation. No tangent basis is required.
// A second, finer reading of the same plate is taken along the leading
// axis only. It is centred on the plate's own mean and is dropped well
// before its texels blur into that mean, so it adds grain where the first
// reading is magnified or soft and never changes the value of a face.
vec4 chalkSample(vec3 p,vec3 n,int id,out vec3 pores){
 vec2 layers=texelFetch(paramTable,ivec2(id,2),0).xy-1.;
 vec3 w=chalkWeights(n);
 vec3 cx=texture(pigment,vec3(p.yz,layers.x),-.3).rgb;
 vec3 cy=texture(pigment,vec3(p.xz,layers.x),-.3).rgb;
 vec3 cz=texture(pigment,vec3(p.xy,layers.x),-.3).rgb;
 vec3 k=chalkRelief(w,cx,cy,cz);
 vec3 scan=k.x*cx+k.y*cy+k.z*cz;
 vec3 x=texture(detail,vec3(p.yz,layers.y),-.3).rgb;
 vec3 y=texture(detail,vec3(p.xz,layers.y),-.3).rgb;
 vec3 z=texture(detail,vec3(p.xy,layers.y),-.3).rgb;
 vec2 a=(x.xy*2.-1.)*k.x,b=(y.xy*2.-1.)*k.y,c=(z.xy*2.-1.)*k.z;
 vec3 delta=vec3(b.x+c.x,a.x+c.y,a.y+b.y);
 float rough=dot(k,vec3(x.b,y.b,z.b));
 float lead=max(w.x,max(w.y,w.z));
 int side=w.x>=lead?0:w.y>=lead?1:2;
 vec2 uv=(side==0?p.yz:side==1?p.xz:p.xy)*3.17+vec2(.371,.613);
 vec2 ux=dFdx(uv),uy=dFdy(uv);
 vec2 span=(abs(ux)+abs(uy))*float(textureSize(pigment,0).x);
 float keep=smoothstep(.5,.78,lead)*(1.-smoothstep(1.4,6.5,max(span.x,span.y)));
 if(keep>.004){
  vec3 g=textureGrad(pigment,vec3(uv,layers.x),ux,uy).rgb;
  vec3 m=textureGrad(detail,vec3(uv,layers.y),ux,uy).rgb;
  vec2 t=(m.xy*2.-1.)*(.62*keep);
  delta+=side==0?vec3(0.,t):side==1?vec3(t.x,0.,t.y):vec3(t,0.);
  scan+=.58*keep*(g-chalkMean(id));
  rough=mix(rough,m.b,.35*keep);
 }
 pores=delta-n*dot(delta,n);
 return vec4(chalkBalance(scan,id),rough);
}`;
