// The loom: filters and six weaves shared by every awning.
//
// awningBand and awningTrain are exact box integrals over the pixel. A
// 4 mm line fifty metres away contributes its true share of that pixel and
// no more, and it never switches on and off as the walker moves.
export const awningLoom=`
// Share of the pixel inside |a| < w. px is the footprint of a in metres.
float awningBand(float a,float w,float px){
 float h=max(.5*px,.00002);
 return clamp((min(a+h,w)-max(a-h,-w))/(2.*h),0.,1.);
}
// The same for a repeating pulse: x and px in periods, mean = duty.
float awningTrain(float x,float duty,float px){
 float h=max(.5*px,.00002),a=x-h,b=x+h;
 return clamp(((floor(b)-floor(a))*duty+min(fract(b),duty)-min(fract(a),duty))/(2.*h),0.,1.);
}
// A weave is drawn while a pixel resolves it, and is its mean afterwards.
float awningFine(float px,float period){return 1.-smoothstep(.3,.74,px/period);}
// Slubs in the yarn, with an explicit level so that a loom width seen
// from across the square reads the mean of the noise.
float awningSlub(vec3 at,float footprint){
 float lod=log2(max(1.,footprint*float(textureSize(wearTex,0).x)));
 return textureLod(wearTex,at,lod).r-.5;
}
// Running stitch: a dark thread, three picks down and two up.
float awningStitch(float across,float along,vec2 px){
 return awningBand(across,.0008,px.x)*awningTrain(along/.0085,.62,px.y/.0085);
}
// Selvedge of a loom width, by the distance e from its edge. Four hands.
// Neighbouring lines never overlap, so their shares of a pixel add.
float awningSelvedge(float e,float px,float style){
 if(style<.5)return awningBand(e-.062,.007,px);
 if(style<1.5)return min(1.,awningBand(e-.05,.003,px)+awningBand(e-.068,.003,px));
 if(style<2.5)return min(1.,awningBand(e-.078,.011,px)+awningBand(e-.047,.0016,px));
 return min(1.,awningBand(e-.046,.002,px)+awningBand(e-.06,.002,px)+awningBand(e-.074,.002,px));
}
// Pin-lines on the narrow stripes of a shop canopy.
float awningPin(float e,float px,float style){
 if(style<.5)return 0.;
 if(style<1.5)return awningBand(e-.03,.0025,px);
 if(style<2.5)return min(1.,awningBand(e-.026,.0018,px)+awningBand(e-.039,.0018,px));
 return awningBand(e-.042,.004,px);
}
// Weft bands woven a hand above the eave. up runs from the hem, x along it.
float awningBorder(float up,float x,vec2 px,float style){
 if(style<.5)return 0.;
 if(style<1.5)return min(1.,awningBand(up-.086,.0035,px.y)+awningBand(up-.106,.0035,px.y));
 if(style<2.5)return min(1.,awningBand(up-.112,.013,px.y)+awningBand(up-.076,.002,px.y)+awningBand(up-.148,.002,px.y));
 // A row of lozenges between two hairlines. Far away it is the band's
 // mean cover, about a third.
 float cell=abs(fract(x/.07)-.5)*.07/.022+abs(up-.104)/.015;
 float w=max(.5*(px.x/.022+px.y/.015),.0001);
 float sharp=clamp(.5+(1.-cell)/w,0.,1.);
 float drawn=awningFine(max(px.x,px.y),.02);
 float row=mix(.31*awningBand(up-.104,.015,px.y),sharp,drawn);
 return min(1.,row+awningBand(up-.074,.0018,px.y)+awningBand(up-.134,.0018,px.y));
}
// c: across the loom and along the warp, in metres. px: their footprints.
// Returns the reflected tone (mean 1) and the change in layers of cloth
// (0 = one even layer, negative where light finds the gaps).
vec2 awningLoom(vec2 c,vec2 px,float family,float seed,float show){
 float m=max(px.x,px.y);
 float tone=1.,layers=0.;
 // Warp at 3.1 mm and weft at 2.7 mm, a hand-woven canvas.
 float near=awningFine(m,.0029)*show;
 if(near>0.){
  float warp=cos(2026.83*c.x),weft=cos(2327.11*c.y);
  tone+=near*(.07*warp*weft+.034*weft);
  layers-=near*.17*warp*weft;
 }
 if(family<.5){
  // Tabby linen: nothing but the yarn. The slubs below are stronger.
 }else if(family<1.5){
  // 2/2 twill, the wale climbing to the right.
  tone+=.075*awningFine(m,.0046)*show*cos(1365.91*(c.x+c.y));
 }else if(family<2.5){
  // Herringbone: the wale turns every 46 mm. The two directions take
  // the light a little differently, which is what shows across a square.
  float turn=c.x/.046;
  float dir=2.*mod(floor(turn),2.)-1.;
  tone+=.075*awningFine(m,.0046)*show*cos(1365.91*(c.x*dir+c.y));
  tone+=.036*show*(2.*awningTrain(.5*turn,.5,.5*px.x/.046)-1.);
 }else if(family<3.5){
  // Bird's-eye: nested diamonds on a 36 mm repeat, like a net mesh.
  vec2 g=abs(fract(c/.036)-.5);
  float ring=cos(18.8496*(g.x+g.y));
  float fine=awningFine(m,.0075)*show;
  tone+=.055*fine*ring;layers-=.1*fine*ring;
 }else if(family<4.5){
  // Rep: weft ribs, with a heavier pick every 85 mm.
  tone+=.06*awningFine(px.y,.0068)*show*cos(924.*c.y);
  float heavy=awningTrain(c.y/.085,.13,px.y/.085)-.13;
  tone-=.07*show*heavy;layers+=.5*show*heavy;
 }else{
  // Tone-on-tone check: two yarns of the same dye lot, 52 mm.
  float u=awningTrain(c.x/.052,.5,px.x/.052),v=awningTrain(c.y/.052,.5,px.y/.052);
  tone+=.042*show*(u+v-1.);layers+=.16*show*(u+v-1.);
 }
 // Thick and thin places: long in the weft, short and fine in the warp.
 float strength=family<.5?1.55:1.;
 float weft=awningSlub(vec3(c.x*.13+seed,c.y*7.9,c.y*.83+seed*.37),max(px.x*.13,px.y*7.9));
 float warp=awningSlub(vec3(c.x*9.7,c.y*.21+seed,c.x*.71),max(px.x*9.7,px.y*.21));
 tone+=show*strength*(.21*weft+.13*warp);
 layers+=show*strength*(.62*weft+.4*warp);
 return vec2(tone,layers);
}
`;
