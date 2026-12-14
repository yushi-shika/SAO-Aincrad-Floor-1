// In a beam chart +X follows the actual member, including diagonal braces.
// Positive cross-grain distances are in metres. Wood on the pier and gable
// boards can also supply a shared surface chart across separate polygons.
export const grainFinish=`
void grainSurface(inout Finish f,out vec2 tilt,vec2 uv,vec2 tx,vec2 ty,
                  vec2 spans,float seed,float k,bool straw,bool panel,
                  float fine,float fade,float wet,float foot,float fleck){
 vec2 px=abs(tx)+abs(ty);
 vec2 salt=panel?fract(seed*vec2(.61803399,.373151)):vec2(.394,.647);
 tilt=vec2(0.);
 #ifdef YARD_FINISH
 if(straw){
  // Reed bundles, loose straw and the cut ends at the drip edge share a
  // fibrous structure. Thin cords have a second, oblique winding.
  bool rope=panel&&spans.y<.037;
  vec2 q=panel?uv:uv.yx;
  float across=panel?px.y:px.x;
  float curl=grain(vec3(q*vec2(.31,.836),.711))-.5;
  q.y+=.022*curl;
  vec3 v=vec3(q*vec2(.361,5.238),.167+salt.x);
  float core=grain(v)-.5;
  float reed=grain(v*vec3(2.14,3.57,1.))-.5;
  float guard=(1.-smoothstep(.003,.015,across))*fine;
  float strawShade=.976+1.42*core+.574*curl+reed*(.51+.738*guard);
  vec2 slope=vec2(.146*curl,.745*core+.593*reed*guard);
  if(rope){
   float turns=(q.x+q.y*.832)/max(.016,spans.y*1.45);
   float ply=cos(TAU*turns)*(1.-smoothstep(.155,.614,fwidth(turns)));
   strawShade+=.187*ply; slope.x+=.162*ply;
  }
  f.base*=mix(1.,clamp(strawShade,.44,1.65),fade)*(1.-fade*(wet*.21+foot*.11));
  f.rough=.858-wet*.182;tilt=panel?slope:slope.yx;
  return;
 }
 #endif
 bool endGrain=k==29.||(panel&&spans.x<.177&&spans.y>.79*spans.x&&k!=14.);
 bool broad=k==10.||k==22.||(panel&&spans.y>.295);
 bool fineWood=k==14.;
 bool flip=!panel&&(k==24.||k==22.||k==10.);
 vec2 q=flip?uv.yx:uv;
 vec2 du=flip?tx.yx:tx,dv=flip?ty.yx:ty;
 // The thirteen horizontal planks of plate 41 have their first joint at
 // 37/1024. Fit one scanned length *between* the seams on a single beam.
 // The seven vertical boards of 65 are used on shutters and door leaves.
 float cut=panel?min(.735,.032/max(.001,spans.y)):.384;
 vec2 scale=vec2(.289+.131*salt.y,cut);
 vec2 offset=vec2(salt.x,.0755+mod(seed,13.)/13.);
 if(!panel)offset=vec2(.168,.392);
 vec3 v=vec3(q*vec2(.351,2.061),salt.y);
 float ray=grain(v)-.5;
 float curve=grain(v*vec3(.518,.406,1.))-.5;
 vec2 tex=q*scale+offset;
 tex.y+=curve*.009;
 Plate a;
 if(broad){
  vec2 size=vec2(.717,.396);
  a=scanFace(65,vec3(.124,.093,.064),q.yx*size+salt,du.yx*size,dv.yx*size,.137);
  a.relief=a.relief.yx;
 }else if(fineWood){
  vec2 size=vec2(.612,.823);
  a=scanFace(42,vec3(.089,.0286,.0064),q*size+salt,du*size,dv*size,.063);
 }else{
  a=scanFace(41,vec3(.122,.075,.044),tex,du*scale,dv*scale,.162);
 }
 vec3 tone=mix(vec3(1.),a.tone,fineWood?.584:.845);
 tilt=a.relief*(fineWood?1.83:1.17);
 float dry=smoothstep(-.14,.209,ray+.71*curve);
 float weather=(.193+.68*dry)*(fineWood?.24:1.);
 float age=weather*(.522+.547*salt.y);
 tone*=1.+.346*ray+.297*curve+.083*(salt.y-.5);
 float fibre=grain(vec3(q.x*.625,(q.y+.014*curve)*5.041,salt.y))-.5;
 tone*=1.+.81*fibre;
 tilt.y+=.411*fibre;
 // Silvered raised fibres leave the heartwood visible lower in the grain.
 float grey=dot(f.base,vec3(.418,.481,.101));
 f.base=mix(f.base,vec3(grey)*vec3(1.19,1.12,1.061),fade*age*.293);
 if(fine>.001){
  float line=grain(vec3(q.x*.864,q.y*13.657+curve*.124,salt.x))-.5;
  float fineRay=grain(vec3(q.x*2.076,q.y*31.573+ray*.228,salt.y))-.5;
  tone*=1.+fine*(1.23*line+.642*fineRay);
  tilt.y+=fine*(.778*line+.475*fineRay);
  if(endGrain){
   vec2 centre=q+(salt-.5)*.166;
   float ring=length(centre*vec2(.966,1.16))*83.+.61*ray+.147*line;
   float rings=cos(ring*TAU)*(1.-smoothstep(.153,.619,fwidth(ring)));
   tone=mix(tone,vec3(1.06,.985,.867)*(.997+.216*rings+.627*ray+.41*line),fine*.88);
   tilt=mix(tilt,centre*.479*rings,fine);
  }else if(panel&&!broad&&spans.x>.22&&spans.y>.039&&salt.x>.194){
   // A split can begin only at a real cut end. Wander with the local
   // fibres, taper into the beam and integrate the line over the pixel.
   float fromEnd=spans.x+q.x*(salt.x>.60?1.:-1.);
   float span=min(spans.x*1.42,.088+.686*salt.x*salt.y);
   float gap=1.-smoothstep(.0,span,fromEnd);
   float check=q.y-(salt.y-.5)*spans.y*1.38-.027*curve-.008*ray-.0019*line;
   float width=(.0012+.0027*salt.x)*gap;
   float split=filteredLine(check,width,px.y+.11*px.x)*fine;
   tone*=1.-.706*split;
   tilt.y-=sign(check)*.391*split;
  }
 }
 if(panel){
  vec2 edge=roundEdge(uv,spans,px,(fineWood?.0036:.0063)+.0036*fleck);
  float polish=max(abs(edge.x),abs(edge.y));
  tone*=1.+.214*polish-.153*(1.-smoothstep(.0,.039,spans.x-abs(uv.x)));
  tilt+=edge*.689;
 }
 if(flip)tilt=tilt.yx;
 float damp=min(1.,wet+.37*foot*(.74-.42*curve));
 f.base*=mix(vec3(1.),clamp(tone,vec3(.156),vec3(2.13)),fade)*(1.-.264*damp*fade);
 f.rough=clamp((fineWood?.437:.594)+.144*weather+.319*(a.rough-.655)-.223*damp,.281,.918);
 f.coat=(fineWood?.173:.04)+.538*wet;
}`;
