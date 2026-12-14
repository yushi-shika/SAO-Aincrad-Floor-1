// Cut clothing in rest space. Bone matrices then carry both the motifs and
// the extra width through the animation, including the depth pass.
export const cutGarments=`
flat out highp vec3 tailor;
void silhouette(inout vec3 p,inout vec3 n,vec3 tint,float height){
 vec3 lot=floor(tint*100.+.37);
 float size=floor(height*1000.+.5);
 // These never read a footfall, clip, pose row, camera position or time.
 tailor=fract(vec3(dot(lot,vec3(.9218,.197,.1617)),dot(lot,vec3(.8498,.3189,.1784)),dot(lot,vec3(.6143,.329,.9074)))+size*vec3(.09147,.15372,.07206));
 vec3 s=tailor-.5;
 float head=smoothstep(.835,.909,p.z);
 float fit=smoothstep(.46,.682,p.z)*(1.-smoothstep(.806,.872,p.z))*(1.-smoothstep(.092,.182,abs(p.x)));
 // Shape only the upper body. Held goods, palms, feet, eyelid height,
 // and all fitted leg lengths remain in their surveyed coordinates.
 vec2 scale=vec2(1.)+fit*vec2(.155*s.y,.125*s.y)+head*vec2(.107*s.x,.071*s.z);
 p.xy*=scale;n.xy/=scale;
}
`;
export const seamstress=`
flat in highp vec3 tailor;
vec3 residentSeed(){return tailor;}
const vec3 weightRGB=vec3(.299,.587,.114);
vec3 sameValue(vec3 pigment){
 return pigment/max(.015,dot(pigment,weightRGB));
}
void residentDye(float kind,float metal,float dyed,vec3 dye,inout vec3 base){
 vec3 id=residentSeed();
 if(kind==9.&&metal<.3){
  // Concentrate the dyed wool without changing the original pattern,
  // fibre shading or cut. The lining and the vest use a related dye.
  vec3 bath=clamp(sameValue(tintAO.rgb),.5,1.67);
  vec3 yarn=sameValue(bath*bath*bath*bath);
  float grey=dot(base,weightRGB);
  if(dyed>.65){
   base=mix(base,grey*yarn,.79)*mix(1.07,1.68,id.x);
  }else{
   vec3 wool=sameValue(mix(bath.gbr*bath.gbr,bath.brg*bath.brg,id.z));
   float undyed=smoothstep(.24,.58,dot(dye,weightRGB));
   float dry=mix(.97,1.76,id.y);
   base=mix(base,grey*wool,mix(.77,.12,undyed))*mix(dry,1.,undyed);
  }
 }else if(kind==8.&&mtl!=303){
  // Dark peppered hair, chestnut, and sun-bleached tips. Use the same
  // shade for the brows, hairline, plait and beards on the same figure.
  float grey=dot(base,weightRGB);
  vec3 lock=mix(base*.68+.32*grey,base*vec3(1.19,.974,.72),id.y);
  base=lock*exp2(mix(-.83,1.39,id.x));
  float silver=smoothstep(.85,1.,id.z);
  base=mix(base,(grey+vec3(.043,.039,.037))*1.26,.80*silver);
 }else if(kind==7.){
  base*=mix(.726,1.065,id.z)*vec3(1.015,mix(.965,1.02,id.y),mix(.94,1.02,id.y));
 }
}
// Re-cut waistcoat and bodice boundaries in rest space so the armholes,
// V-neck and tucked waist hem follow smooth tailored curves rather than
// coarse per-triangle material edges.
int vestPartner(int m){
 if(m==307)return 312;if(m==312)return 307;
 if(m==319)return 325;if(m==325)return 319;
 if(m==329)return 331;if(m==331)return 329;
 if(m==337)return 340;if(m==340)return 337;
 if(m==354)return 357;if(m==357)return 354;
 if(m==375)return 377;if(m==377)return 375;
 return 0;
}
bool isWeskitMtl(int m){return m==312||m==325||m==331||m==340||m==357||m==377;}
float vestCut(vec3 q,int m){
 bool female=m==319||m==325||m==329||m==331||m==354||m==357;
 float ax=abs(q.x),y=q.y,z=q.z;
 float s=smoothstep(.735,.805,z);
 float front=1.-smoothstep(-.045,.030,y);
 float top=smoothstep(.805,.855,z);
 float xArm=female?(.095-s*mix(.017*top,.027,front)):(.098-s*mix(.002+.015*top,.027,front));
 float dArm=xArm-ax;
 float zV=(m==354||m==357)?.670:(female?.664:.693);
 float yFront=female?-.026:-.024;
 float dVneck=max((ax-.367*(z-zV))*.939,(y-yFront)*1.6);
 float h=max(.004-abs(dArm-dVneck),0.)/.004;
 float upper=min(dArm,dVneck)-h*h*.001;
 float zHem=female?.604:.620;
 return min(upper,z-zHem);
}
void tailorVest(inout vec3 base,inout vec3 n,inout float rough,vec3 g,
                vec2 ux,vec2 uy,vec3 px,vec3 py,float footprint){
 int pair=vestPartner(mtl);
 if(pair==0)return;
 float d=vestCut(habitRest,mtl);
 float aa=clamp(footprint*.39,.00045,.009);
 float vest=smoothstep(-aa,aa,d);
 float swap=isWeskitMtl(mtl)?(1.-vest):vest;
 if(swap>.002){
  vec4 pa=matValue(pair,0),pb=matValue(pair,1),pm=matValue(pair,2);
  vec4 ps=matValue(pair,3),pw=matValue(pair,4),pf=matValue(pair,5);
  vec3 ob=pa.rgb*mix(vec3(1.),tintAO.xyz,pw.w);
  if(pm.x!=0.)ob*=mix(vec3(1.),sRGBtoScene(pigmentValue(pm.x,st,ux,uy).rgb),ps.x);
  residentDye(ps.w,pa.w,pf.y,pa.rgb,ob);
  base=mix(base,ob,swap);
  vec3 baseN=dot(g,n)<0.?-g:g;
  vec3 on=baseN;float orough=pb.w;
  if(pm.y!=0.&&tier>.5){
   vec3 d0=normalValue(pm.y,st,ux,uy);
   vec2 t=(d0.xy*2.-1.)*pm.z;
   on=mapNormal(baseN,ux,uy,px,py,vec3(t,sqrt(max(.156,1.-dot(t,t)))));
   orough=mix(orough,d0.z,pm.w);
  }
  n=normalize(mix(n,on,swap));
  rough=mix(rough,orough,swap);
 }
 if(mirrorHeight<0.&&footprint<.032&&abs(d)<.007){
  float run=1.-smoothstep(.012,.032,footprint);
  float under=(1.-vest)*exp(-sq(min(d,0.)/.0024));
  float stitch=vest*(1.-smoothstep(.0006,.0014+aa,abs(d-.0024)));
  base*=1.-run*(.18*under+.08*stitch);
 }
}
// A pair of narrow woven selvages encloses a small repeating hop or
// lozenge. On a coarse pixel footprint the thread colours average into
// one border. At rest the stripe follows the corrugations of each fold.
void brocade(inout vec3 base,float footprint){
 if(mirrorHeight>=0.||footprint>.038)return;
 vec3 q=habitRest,id=tailor;
 float z=q.z,ax=abs(q.x);
 bool skirt=mtl==308||mtl==320||mtl==330||mtl==346||mtl==355||mtl==368;
 bool apron=mtl==311||mtl==324||mtl==356||mtl==385;
 bool paired=vestPartner(mtl)!=0;
 bool bodice=paired?(vestCut(q,mtl)>0.):(mtl==312||mtl==325||mtl==331||mtl==340||mtl==357||mtl==377);
 bool shirt=paired?!bodice:(mtl==307||mtl==319||mtl==329||mtl==337||mtl==345||mtl==354||mtl==367||mtl==375||mtl==383);
 if(!(skirt||shirt||apron||bodice))return;
 float centre=.126+id.y*.044;
 float band=0.,u=0.,span=.015;
 if(skirt){
  // Parametrize in whole turns so the rear of the skirt has no seam.
  u=(atan(q.x,q.y+.017)/TAU+.5)*floor(22.+id.y*13.);
  band=z-centre+.0014*sin(TAU*(u+id.x));
  span=.01+.009*id.x;
 }else if(apron){
  centre=mtl==311?.374:mtl==385?.276:.189;
  band=z-centre;u=q.x*29.;span=.012;
 }else if(shirt){
  if(ax<.179)return;
  band=length(vec3(ax-.194,q.y+.022,z-.693))-.104;
  u=(ax+q.y)*32.;span=.009;
 }else{
  if(q.y>-.025||ax>.035||z<.636||z>.78)return;
  band=ax-.015;u=z*56.;span=.004;
 }
 float aa=clamp(footprint*.39,.00056,.017);
 float run=max(0.,1.-smoothstep(.014,.038,footprint));
 if(abs(band)>span+aa)return;
 float edge=1.-smoothstep(span-aa,span+aa,abs(band));
 float rail=1.-smoothstep(.00069,.0013+aa,abs(abs(band)-.79*span));
 float inside=abs(band)/span;
 float hoop=abs(fract(u+id.y)-.5)*2.;
 float border=abs(inside*1.6+hoop-.754);
 float yarn=1.-smoothstep(.106,.229+min(.4,aa/span),border);
 if(id.z<.27)yarn=1.-smoothstep(.034,.16+aa/span,abs(inside-.20));
 vec3 ink=.53*base+vec3(.012,.007,.005);
 vec3 floss=mix(vec3(.526,.294,.079),vec3(.666,.574,.392),id.x);
 vec3 edgeColor=mix(ink,floss,mix(max(rail,yarn*.84),.235,smoothstep(.0018,.011,aa)));
 base=mix(base,edgeColor,edge*run*mix(.63,.9,id.z));
}
`;

