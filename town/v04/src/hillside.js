// Reuse the three-dimensional wear field at four nonparallel scales. A
// slowly changing third coordinate keeps distant pastures from tiling.
// The lighting is evaluated in the same linear space as the survey colours.
export const hillSurface=`
varying vec3 groundSlope;
float wildLand(vec2 p){
 float a=min(length(p-vec2(-885.,1170.)),length(p-vec2(806.,1060.)));
 float b=length((p-vec2(94.,2700.))*vec2(1.,.868));
 float c=length(p-vec2(0.,3120.)),e=length(p-vec2(-90.,2460.));
 return smoothstep(64.,88.,a)*smoothstep(88.,114.,b)*smoothstep(145.,181.,c)*smoothstep(23.,42.,e);
}
vec3 hillLight(vec3 n){
 float ref=max(0.,dot(n,vec3(.91766,.22034,.33068)));
 float angle=max(0.,dot(n,dayArc.xyz))*smoothstep(-.06,.04,dayArc.z)/(1.+.72*max(0.,dayArc.z-.331));
 return vec3(.48,.525,.63)+vec3(1.27,1.11,.807)*mix(angle,ref,skyTime.z)
        +vec3(.065,.09,.135)*twilight*(1.-skyTime.z);
}
float hillLevel(float footprint,float rate){
 return clamp(log2(max(.0001,footprint*64.*rate)),0.,3.);
}
vec3 hillside(vec3 base,vec3 p,vec3 n,float ground,float cover,float detail,float pixel){
 // A domain-warped patch is metres across, so the ground between the
 // individual trees stays readable on the approach from above.
 vec3 a=vec3(mat2(.9455,-.3256,.3256,.9455)*p.xy*.00232,.17+dot(p,vec3(.00113,-.00171,.003)));
 float field=textureLod(wearTex,a,hillLevel(pixel,.00232)).r-.491;
 vec3 b=vec3(mat2(.6018,.7986,-.7986,.6018)*p.xy*.00598+field*vec2(.62,-.54),.43+dot(p,vec3(.00317,.00229,.005)));
 float slope=textureLod(wearTex,b,hillLevel(pixel,.00598)).r-.491;
 vec3 f=vec3(mat2(.3256,-.9455,.9455,.3256)*p.xy*.0189+slope*vec2(.75,.42)+field*vec2(.45,-.68),.61+dot(p,vec3(.0079,-.0053,.011)));
 float patchValue=textureLod(wearTex,f,hillLevel(pixel,.0189)).r-.491;
 vec3 q=vec3(mat2(.8746,.4848,-.4848,.8746)*p.xy*.0541+patchValue*vec2(.72,.35)+slope*vec2(-.38,.66),.29+dot(p,vec3(.0173,.0241,.019)));
 float lod=hillLevel(pixel,.0541);
 float tuft=textureLod(wearTex,q,lod).r-.491;
 vec3 weather=clamp(vec3((.58*field+.42*slope)*5.8,patchValue*5.2,tuft*5.6),-1.,1.);
 float micro=clamp((detail-.491)*4.2,-1.,1.)*(1.-smoothstep(.45,2.2,pixel));
 float m=weather.x,r=weather.y,c=weather.z;
 float fine=1.-smoothstep(2.9,9.,pixel);
 float value=1.+.094*m+.132*r+.145*c+.094*micro;
 float dry=smoothstep(-.30,.55,.52*m+.48*r+.28*c+1.28*(1.-n.z));
 float green=smoothstep(-.22,.62,-.55*m-.35*r+.22*c);
 vec3 dye=mix(vec3(1.),vec3(1.18,1.05,.74),dry*.62);
 dye=mix(dye,vec3(.76,.98,.74),green*.54);
 vec3 grass=mix(base,earth*dye*value,ground);
 vec3 solarSlope=hillLight(n);
 float exposed=dot(weather,vec3(.32,.46,.44))+.26*micro+.4*(1.-smoothstep(.84,.975,n.z));
 float opening=smoothstep(.24,.72,exposed)*ground;
 vec3 loam=mix(vec3(.265,.205,.138),vec3(.345,.282,.206),smoothstep(-.55,.55,c+.35*m));
 const vec3 albedo=vec3(.748,.867,.765);
 grass=mix(grass,loam*solarSlope*albedo*(.89+.21*c+.14*micro),.46*opening);
 float loose=smoothstep(.10,.28,exposed)*(1.-smoothstep(.28,.50,exposed));
 grass*=1.-.097*loose*ground;
 float rock=1.-smoothstep(.42,.82,n.z+.085*r+.065*c);
 float scree=smoothstep(12.,24.,p.z)*(1.-smoothstep(.78,.94,n.z+.05*c))*smoothstep(-.15,.55,r+.6*c);
 float mount=max(.90*rock,.48*scree)*cover;
 vec2 bump=vec2(0.);
 if(fine>.004){
  bump=vec2(textureLod(wearTex,q+vec3(.016,0.,0.),lod).r,textureLod(wearTex,q+vec3(0.,.016,0.),lod).r)-(.491+tuft);
  bump=clamp(bump*9.2,-.62,.62)*fine;
  vec3 ng=normalize(n+vec3(.24*ground*bump,0.));
  grass*=clamp(hillLight(ng)/solarSlope,vec3(.72),vec3(1.31));
 }
 if(mount>.001){
  float layer=p.z*.105+1.9*m+.85*r+.35*c;
  float grain=textureLod(wearTex,vec3(layer*.18,b.x*1.4,.43+.007*p.z),hillLevel(pixel,.015)).r;
  float band=clamp((grain-.491)*5.2,-1.,1.);
  float fissure=textureLod(wearTex,vec3(q.xy*1.35,q.z+p.z*.018),lod).r;
  float crack=smoothstep(.28,.60,-(fissure-.491)*5.2+.32*abs(band))*fine;
  vec3 limestone=mix(vec3(.252,.246,.232),vec3(.330,.268,.198),smoothstep(-.5,.6,.6*band+.4*m));
  limestone=mix(limestone,vec3(.132,.128,.120),crack*.58);
  vec3 nr=normalize(vec3(n.xy+.48*bump,max(.09,n.z+.22*band)));
  vec3 mineral=limestone*hillLight(nr)*albedo*(.91+.18*band+.16*c+.12*micro);
  grass=mix(grass,mineral,mount);
 }
 return grass;
}
`;

