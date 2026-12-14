// Equine coat optics, skin-locked grain coordinates, and smooth normal
// recovery for stockhorse-shade.js. Zero extra texture samplers: uses only
// the existing wearTex (via grain()) and, when YARD_FINISH is active, the
// host's curved normal varying (chart), twilight/dayArc, and skyRadiance().
export const stockhorseCoat=`
vec3 horseRestDir(vec3 n){
 #ifdef YARD_FINISH
 return curved()?normalize(chart.xyz+vec3(1.e-7)):n;
 #else
 return n;
 #endif
}
vec3 horseSmoothNormal(vec3 n,vec3 face,vec3 eye){
 #ifdef YARD_FINISH
 if(curved()){
  vec3 q=normalize(chart.xyz+vec3(1.e-7));
  // Keep authored outward SDF normals intact across grazing silhouettes and
  // twisted seam triangles; flip only inward-authored sheet geometry (hooves,
  // ears) or the back side of open hair strips.
  if(dot(q,eye)<-.12&&dot(q,face)<-.35)q=-q;
  return q;
 }
 #endif
 return n;
}
float horseNight(vec3 solarLight){
 #ifdef YARD_FINISH
 return sat(twilight);
 #else
 return 1.-smoothstep(.16,.52,dot(solarLight,vec3(.3,.58,.12)));
 #endif
}
float horseDusk(){
 #ifdef YARD_FINISH
 return sat(dayArc.w);
 #else
 return 0.;
 #endif
}
// Pole-free downward coat tangent lying in the tangent plane of N.
vec3 horseCoatTangent(vec3 N){
 vec3 fall=vec3(0.,0.,-1.)+N*N.z;
 float fl=dot(fall,fall);
 vec3 tDown=fl>.001?fall*inversesqrt(fl):vec3(1.,0.,0.);
 vec3 top=vec3(1.,0.,0.)-N*N.x;
 vec3 tTop=top*inversesqrt(max(1.e-6,dot(top,top)));
 return normalize(mix(tDown,tTop,smoothstep(.78,.97,abs(N.z))));
}
// Hemisphere fill matched to streetSky on open flanks while grounding the
// belly underside with earthy pasture bounce and sun-to-shadow colour contrast.
vec3 horseHemisphere(vec3 N,vec3 sunDir,float ao,float night,float dusk){
 vec3 skyTop=mix(vec3(.50,.56,.67),vec3(.54,.48,.56),dusk*.55);
 vec3 ground=mix(vec3(.24,.215,.15),vec3(.25,.185,.135),dusk*.6);
 float up=smoothstep(-.82,.78,N.z);
 vec3 amb=mix(ground,skyTop,up);
 float side=dot(N.xy,sunDir.xy);
 amb+=mix(vec3(.075,.055,.028),vec3(.13,.068,.032),dusk)*max(0.,side)*ao*(1.-night);
 amb*=1.+.13*min(0.,side);
 float belly=.72+.28*smoothstep(-.92,.08,N.z);
 return amb*belly;
}
// Calibrate hyper-saturated terracotta-orange bay/chestnut inputs into
// natural equine mahogany/chestnut pigment, and give chalky grey/white coats
// subtle dappled silver-ivory depth without touching white socks or blazes.
vec3 horseCoatPalette(vec3 color,vec3 N,float dapple,float lie,float hair,float near,float fade,out float dark,out float pale){
 float luma=dot(color,vec3(.299,.587,.114));
 float chroma=(color.r-min(color.g,color.b))/max(.03,color.r);
 float rg=color.r/max(.012,color.g);
 // Target over-saturated orange-rust coats (bay #a4512c, chestnut #8e4931)
 // without over-darkening already deep brown (#553328) or touching white/grey.
 float orange=smoothstep(2.25,3.55,rg)*smoothstep(.58,.84,chroma);
 float hiRed=smoothstep(.16,.36,color.r);
 float bayTone=orange*(.42+.58*hiRed);
 vec3 naturalBay=vec3(
  color.r*mix(.78,.60,hiRed),
  color.g*mix(.92,.82,hiRed)+color.r*.052,
  color.b*1.04+color.g*.155
 );
 vec3 base=mix(color,naturalBay,bayTone*.84);
 // Subtle distinction for pale grey/white coats (luma 0.26..0.68, low chroma),
 // leaving crisp white socks/blaze (luma > 0.72) bright.
 pale=smoothstep(.24,.42,luma)*(1.-smoothstep(.42,.62,chroma));
 float greyBody=pale*(1.-smoothstep(.65,.76,luma));
 // Ground chalky white coats slightly so highlights keep midtone form in AgX.
 base*=1.-greyBody*mix(.05,.12,smoothstep(.40,.58,luma));
 // Anatomical dorsal-to-flank shading & coat whorls (all skin-locked via q).
 float dorsal=smoothstep(.35,.95,N.z);
 float flank=1.-abs(N.z);
 float dap=dapple-.5;
 float lw=lie-.5;
 float hr=hair-.5;
 // Richer pigment along back/crest and deeper hair whorls on bay/chestnut/brown.
 float warmCoat=smoothstep(.42,.74,chroma)*(1.-pale);
 vec3 umberShift=mix(vec3(.82,.84,.88),vec3(1.12,.97,.86),sat(.5+1.35*dap));
 base*=mix(vec3(1.),umberShift,warmCoat*(.38+.36*fade));
 base*=1.-warmCoat*dorsal*.14*fade;
 // Subtle silver-dapple / warm-ivory weave on grey/white horses.
 vec3 greyDapple=mix(vec3(.87,.895,.935),vec3(1.045,1.01,.955),sat(.5+1.45*dap+.55*lw));
 base*=mix(vec3(1.),greyDapple,greyBody*(.48+.42*fade));
 base*=1.-greyBody*dorsal*.045*fade;
 // Fine short-hair fibre value texture (skin-locked, distance-filtered).
 float grainAmp=mix(.11,.075,pale);
 base*=1.+near*(grainAmp*hr+.085*lw)+fade*(.075*dap+.04*flank*lw);
 float newLuma=dot(base,vec3(.299,.587,.114));
 dark=1.-smoothstep(.025,.30,newLuma);
 return max(base,vec3(.004));
}
vec3 horseCorneaSky(vec3 R,float ao,float dayVis,float dusk){
 #ifdef YARD_FINISH
 vec3 env=min(skyRadiance(R,3.2),vec3(1.15));
 vec3 gnd=mix(vec3(.075,.064,.045),vec3(.09,.06,.04),dusk)*(.15+.85*dayVis);
 return mix(gnd,env,smoothstep(-.12,.28,R.z))*(.24+.76*ao)*(.08+.92*dayVis);
 #else
 vec3 gnd=vec3(.075,.064,.045)*(.15+.85*dayVis);
 vec3 sky=vec3(.56,.64,.78)*(.12+.88*dayVis);
 return mix(gnd,sky,smoothstep(-.12,.28,R.z))*(.24+.76*ao);
 #endif
}
`;
