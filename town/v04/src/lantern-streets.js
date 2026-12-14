// Static survey after the old village data. R is the chart's original
// daylight. G and B are incident light on paving and 1.414 m above it.
// A measures the obscured sky at the same receiver. Glass, timber frames,
// stalls and awnings were sampled from the identical procedural meshes.
export function streetAtlas(result){
 const lights=result.lighting;
 if(!lights)return result.atlas;
 const out=new Uint8Array(result.atlas.length*4);
 for(let j=0;j<result.atlas.length;j++)out[j*4]=result.atlas[j];
 for(let map=0,src=0;map<3;map++)for(let y=0;y<512;y++){
  let i=4*(map*512+y*2048);
  for(let x=0;x<512;x++,i+=4){
   out[i+1]=lights[src++];out[i+2]=lights[src++];out[i+3]=lights[src++];
  }
 }
 if(result.swept){
  // The red channel still belongs to the tunnel, tower and harbour.
  // Six-bit signed paving distances fit in the next row's unused green.
  for(let map=0,k=0;map<3;map++)for(let y=512;y<1024;y++){
   let i=4*(map*512+y*2048)+1;
   for(let x=0;x<512;x++,i+=4)out[i]=result.swept[k++];
  }
 }
 return out;
}
export const streetChart=`
uniform highp sampler2D villageMap;
uniform float villageFires;
// The two surveys use the same square-metre chart as the daylight bake.
// A single lookup works for the ground, a moving sleeve or a shutter.
vec3 localIrradiance(vec3 p){
 if(villageFires<.5)return vec3(.0);
 int k=p.y>2400.?2:(p.x>0.?1:0);
 vec3 origin=k==2?vec3(58.,2700.,15.):k==1?vec3(786.,1060.,8.8):vec3(-905.,1170.,8.3);
 vec3 a=p-origin;
 float h=clamp((a.z-.106)/1.414,.0,1.);
 vec2 q=a.xy/272.;
 if(max(abs(q.x),abs(q.y))>.497||abs(a.z)>7.)return vec3(.0);
 vec2 pixel=(q+vec2(float(k)+.5,.5))*vec2(.25,.5);
 vec3 levels=textureLod(villageMap,pixel,.0).gba;
 vec2 lit=levels.xy*levels.xy*vec2(2.25,4.5);
 float amount=mix(lit.x,lit.y,h)*(1.-smoothstep(1.71,6.49,a.z));
 return vec3(amount,levels.z,lit.y);
}
`;

export const streetRadiance=`
// Radiance is in scene-linear units, prior to night adaptation.
vec3 litPaving(vec3 base,vec3 light,vec3 eye,float wet,float dusk){
 float under=light.x+.077*min(light.z,.73);
 float t=under/(1.+.478*under);
 float rim=pow(max(0.,1.-eye.z),3.);
 vec3 body=clamp(base,vec3(.027),vec3(.474));
 vec3 gold=vec3(1.,.386,.093);
 return t*dusk*gold*(.237+body*3.28+wet*(.096+.347*rim));
}
`;
