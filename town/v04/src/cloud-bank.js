// The marine layer outside the wall, from the paving up to the altitude
// ceiling and straight down. It reads only what the sky plane already
// binds: the cloud probe and the tileable volume. No sampler is added.
//
// Four things change with height, none of them for a walker:
//  - the parallax of the probe starts with zero slope at eye level, so
//    the bank no longer folds along the horizon;
//  - the vapour sheet, whose repeat becomes a lattice from the air, gives
//    way to cumulus relief anchored to the deck itself;
//  - the probe's deep blue hollows, which read as open water from above,
//    stay as grey shade;
//  - distance dissolves the far deck into lit vapour before eye level.
// worldgen/cloud-bank/numeric.mjs evaluates the same arithmetic in Node.
export const cloudBank=`
// A plane at an irrational tilt through the periodic volume. An axial
// slice repeats every period; this one has no repeat distance on the deck.
float deckVapour(vec2 p,float lod){
 return textureLod(wearTex,vec3(.8261*p.x+.42355*p.y,.6209*p.y-.56352*p.x,-.65961*p.y),lod).r;
}
// Domes: the higher of two unrelated fields. They meet in creases only
// where one cloud mass overtakes another, as cumulus heads do.
float deckMass(vec2 p,float lod){
 float a=deckVapour(p,lod);
 if(tier<1.5)return a;
 return max(a,deckVapour(1.9*vec2(p.y,-p.x)+vec2(.61,.23),lod+.93)+.02);
}
vec3 cloudSea(vec3 R,vec3 sky,float cone,out float bank){
 vec3 eye=eyePosition();
 vec3 shift=eye-vec3(-107.748,-171.61,20.482);
 // A complete marine layer, including the northern and eastern bearings.
 // Keep the horizon fixed as the foreground billows move below the wall.
 float nearby=1.-smoothstep(35.,130.,length(shift.xy));
 float drop=max(0.,-R.z);
 bank=smoothstep(.034,.25,drop);
 vec2 wind=vec2(122.,39.)*sin(sceneTime*vec2(.0045,.0032));
 vec2 flow=mix(37.*sin(shift.xy/47.)+13.*sin(shift.yx/106.),shift.xy,nearby);
 vec3 offset=vec3(flow-wind*bank,clamp(shift.z,-23.,120.));
 float rise=smoothstep(30.,220.,shift.z);
 // The displacement leaves eye level with no slope and nears the former
 // straight line below it. Its rate never exceeds the old one, so the
 // probe is nowhere stretched more than before. From the air it eases in
 // over a wider angle, where the old onset hung like a curtain.
 float warp=drop*drop/(drop+mix(.045,.3,rise));
 vec3 q=normalize(R+offset*(warp/249.));
 vec2 uv=vec2(.5-atan(q.y,q.x)/TAU,(.03-asin(clamp(q.z,-1.,1.))/TAU)/.28);
 vec3 clouds=2.25*sq(textureLod(landscape,uv,.12).rgb);
 clouds=max(vec3(.08),clouds*1.055-vec3(.101,.088,.061));
 // A thinner layer of sunlit vapour is closer than the main cloud bank.
 // Its independent wind is sampled from a periodic volume, not screen UVs.
 // The compact walking preset keeps the single existing radiance lookup.
 // From the air a period of it shrinks to a few pixels and shows as a
 // lattice over the shaded hollows: it belongs to the walker's view.
 float aloft=smoothstep(24.,120.,shift.z);
 if(tier>1.5&&bank>.001&&aloft<.999){
  float reach=(142.+shift.z)/max(.025,drop);
  vec2 passage=shift.xy+R.xy*reach;
  vec2 front=passage-sceneTime*vec2(.707,.076);
  float grain=reach*cone;
  float w=textureLod(wearTex,vec3(front/311.,.356),max(.47,log2(grain/4.86))).r;
  w=.68*w+.32*textureLod(wearTex,vec3(front/107.,.716),max(.91,log2(grain/1.67))).r;
  w=mix(w,.5,max(aloft,smoothstep(1400.,3600.,reach)));
  float veil=smoothstep(.388,.686,w)*.163*bank;
  clouds=mix(clouds,max(clouds,vec3(1.357,1.263,1.187)),veil);
 }
 // Seen steeply from above, the probe's soft lower half is only a broad
 // tone. Give the deck its own heads where the ray meets it, 249 m below
 // the probe. They are fixed to the world: they pass beneath the flyer and
 // shrink with height, and the probe's tone stays as the large masses.
 float steep=rise*smoothstep(.22,.6,drop);
 vec3 relief=vec3(1.);
 if(steep>.001){
  float range=(249.+shift.z)/drop;
  vec2 deck=(eye.xy+R.xy*range-sceneTime*vec2(2.3,.7))/7000.;
  // One cell of the volume is 7000/64 m of deck. The footprint is taken
  // along the line of sight, so far heads soften instead of rippling.
  float lod=log2(range*cone/drop/109.375);
  float sunUp=smoothstep(-.05,.06,dayArc.z);
  float moonUp=.55*smoothstep(.07,.2,-dayArc.z);
  // Both lights are out across the handover, where the bearing reverses.
  vec2 toward=normalize(dayArc.xy)*(dayArc.z<-.06?-1.:1.);
  float key=max(sunUp,moonUp)*(1.-.4*smoothstep(.1,.6,abs(dayArc.z)));
  float span=max(260.,2.*range*cone)/7000.;
  float h=deckMass(deck,lod);
  float ahead=deckMass(deck+toward*span,lod);
  float tuft=0.;
  if(tier>1.5)tuft=(deckVapour(deck*3.37+vec2(.37+2.*(h-.5),.11),lod+1.75)-.5)*(1.-smoothstep(2.6,4.4,lod+1.75));
  float facing=clamp(.5-2.4*(ahead-h)+3.5*.2*tuft,0.,1.);
  float body=smoothstep(.42,.72,h+.2*tuft);
  float light=(.84+.24*body)*mix(1.,.7+.6*facing,key);
  // Shade takes a little of the sky's colour, not a grey.
  vec3 hollow=mix(mix(vec3(.9,.94,1.03),vec3(.92,.83,.95),dayArc.w),vec3(.9,.94,1.02),skyTime.y);
  relief=light*mix(hollow,vec3(1.),smoothstep(.7,1.02,light));
  relief=mix(vec3(1.),relief,steep*(1.-smoothstep(1.2,3.2,lod)));
 }
 // The probe's deep hollows are a saturated blue by day. Keep them as
 // shade: greyed, and lifted part of the way to the shaded tone.
 float over=smoothstep(30.,140.,shift.z)*smoothstep(0.,.04,drop);
 if(over>.001){
  float luma=dot(clouds,vec3(.259,.635,.106));
  // The grey leans to the warm white of the probe's own lit cloud.
  clouds=mix(clouds,luma*vec3(1.08,1.,.9),.85*over*(1.-smoothstep(.45,.95,luma)));
  clouds*=1.+.55*over*max(0.,.66/max(luma,.08)-1.);
 }
 vec3 c=weatherLight(clouds,R)*relief;
 // Kilometres of air stand between a high eye and the far deck. The same
 // optical depth at every height: thin straight down, opaque at eye
 // level. The colour is lit vapour on that bearing. The upper panorama
 // holds a mirrored strip below 4 degrees and must not show through.
 float air=smoothstep(120.,1500.,shift.z);
 if(air>.001){
  vec3 level=vec3(R.xy*(.99955/max(length(R.xy),.00001)),.03);
  c=mix(c,weatherLight(vec3(1.3,1.24,1.19),level),air*(1.-exp(-.05/max(drop,.0001))));
 }
 return mix(c,sky,smoothstep(.069756,.156435,R.z));
}
`;
