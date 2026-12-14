// Woven cloth for the market tents and the shop-window canopies.
//
// The cloth is drawn in its own frame: across the loom width and along the
// warp, in metres. Every line is integrated over the pixel that covers it
// and every repeating weave settles on its mean before it can alias, so a
// distant roof keeps one steady colour.
//
// Only the surveyed roofs, valances and scalloped fronts are dressed. Yarn,
// rope, sacks, sails and the goods under a tent keep the shared finish.
import {awningSites} from './awning-weave-sites.js';
import {awningLoom} from './awning-weave-loom.js';

// Applied bands on a market valance, in metres above the stall floor. The
// frames in market-loft-frames.js sew their ribbons at these heights, and
// the cloth behind them is two layers thick where the sun comes through.
export const valance={
 tip:2.046,rise:.148,top:2.566,
 // [height at the point, width] of the two front chevrons and the rear one.
 front:[[2.052,.041],[2.099,.018]],
 rear:[2.055,.033],
 // The two straight bands under the eave.
 heads:[[2.494,.049],[2.464,.015]],
 // Half width and height range of the strip over each seam.
 lap:[.013,2.204,2.559]
};
const n=v=>{const t=String(+v.toFixed(4));return t.includes('.')?t:t+'.'};
const V=valance;

export const awningWeave=awningSites+awningLoom+`
// Height of a shop canopy's scalloped hem across one stripe (0..1).
float awningScallop(float g){
 if(g<.19)return mix(-.563,-.626,g/.19);
 if(g<.5)return mix(-.626,-.653,(g-.19)/.31);
 if(g<.81)return mix(-.653,-.623,(g-.5)/.31);
 return mix(-.623,-.559,(g-.81)/.19);
}
// Light that passes through. Two layers pass less than half of one and a
// loose pick a little more. The lobe brightens the cloth around the sun.
vec3 awningGlow(vec3 base,float layers,vec3 face,vec3 view,float shade,float fade){
 vec3 thin=.33*pow(clamp(base,0.,1.),vec3(1.42));
 vec3 pass=thin*exp2(-1.18*(layers-1.));
 float far=sat(-dot(face,sun));
 float around=sat(-dot(view,sun));
 float lobe=.74+1.05*sq(sq(around))*around;
 // Sky reaches the far side as well. The old constant stays as its floor.
 vec3 sky=vec3(.491,.547,.648)*(.34+.3*sat(-face.z));
 return mix(base*(.053+.112*far*shade),pass*(sky+solar*(shade*far*lobe))+.02*base,fade);
}
// f arrives from the shared finish with the linen scan applied. toEye is
// the interpolated eye vector, face the flat normal turned to the viewer.
// The return value is the transmitted light, added where the single
// back-light term used to be.
vec3 awningCloth(inout Finish f,vec3 toEye,vec3 face,vec3 dx,vec3 dy,float fade,float shade){
 vec3 old=f.base*(.053+.112*max(0.,-dot(f.normal,sun))*shade);
 vec4 a,b;vec3 dye;
 vec2 world=cameraPosition.xy-toEye.xy;
 if(mirrorHeight>=0.||fade<=0.||!awningSite(world,a,b,dye))return old;
 float co=cos(a.w),si=sin(a.w);
 // Subtract the origin from the camera first. The frame keeps a tenth of
 // a millimetre three kilometres from the first square.
 vec3 r=vec3(cameraPosition.xy-a.xy,cameraPosition.z-a.z)-toEye;
 vec3 q=vec3(co*r.x-si*r.y,si*r.x+co*r.y,r.z);
 vec3 Dx=vec3(co*dx.x-si*dx.y,si*dx.x+co*dx.y,dx.z);
 vec3 Dy=vec3(co*dy.x-si*dy.y,si*dy.x+co*dy.y,dy.z);
 vec3 px=abs(Dx)+abs(Dy);
 vec3 nl=vec3(co*face.x-si*face.y,si*face.x+co*face.y,face.z);
 vec3 view=normalize(toEye);
 float code=b.w;
 float family=mod(code,8.);
 float stripe=mod(floor(code/8.),4.);
 float border=mod(floor(code/32.),4.);
 float odd=floor(code/128.);
 float seed=fract(a.x*.1371+a.y*.2913);
 // Reveal the cloth over the last stretch of the shared material range.
 float show=smoothstep(0.,.35,fade);
 float layers=1.,tone=1.;
 vec3 thread=vec3(0.);float lines=0.,sewn=0.,ground=.724;
 vec2 loom,foot;
 if(b.z<.5){
  // ---- Market tent: a ridge, two slopes of five loom widths, a pointed valance.
  float W=b.x,eave=.54*b.y;
  if(abs(q.x)>.5*W+.012||q.z<1.99||q.z>3.45)return old;
  float span=.2*W;
  float k=clamp(floor(q.x/span+2.5),0.,4.);
  float gu=q.x-(k-2.)*span;
  float seamAt=.5*span-abs(gu);
  bool natural=mod(k,2.)>.5;
  bool inner=abs(q.x)<.5*W-span||gu*q.x<0.;
  bool roof=abs(nl.z)>.6&&q.z>2.53&&abs(q.y)<eave+.012;
  bool drop=abs(nl.z)<.3&&abs(abs(q.y)-eave)<.03&&q.z<${n(V.top+.01)};
  if(!roof&&!drop)return old;
  vec3 ivory=vec3(.86,.735,.45);
  // Yarn-dyed selvedge: the dyer's colour on natural cloth, ivory or the
  // neighbouring stall's second colour on the dyed widths.
  vec3 second=odd>.5?ivory:mix(ivory,dye.gbr,.55);
  thread=natural?dye:second;
  if(!natural)ground=max(dye.r,max(dye.g,dye.b));
  float hemAt=.5*W-abs(q.x);
  if(roof){
   float len=length(vec2(eave,.859)),run=len/eave;
   float down=abs(q.y)*run,up=len-down;
   loom=vec2(q.x,down);foot=vec2(px.x,px.y*run);
   // Felled seam, 42 mm of doubled cloth under the ridge of each lap.
   float seam=inner?awningBand(seamAt-.0105,.0105,foot.x):0.;
   layers+=seam;tone*=1.-.05*seam;
   // The outer selvedge is turned twice and the ridge sleeve is doubled.
   layers+=awningBand(hemAt-.016,.016,foot.x)+awningBand(down-.035,.035,foot.y);
   float hem=awningBand(up-.017,.017,foot.y);
   layers+=hem;tone*=1.-.04*hem;
   lines=awningSelvedge(seamAt,foot.x,stripe);
   lines=max(lines,awningBorder(up,q.x,foot,border));
   if(inner)sewn=awningStitch(seamAt-.0045,down,foot)+awningStitch(seamAt-.0175,down,foot);
   sewn+=awningStitch(up-.0305,q.x,foot.yx);
   // A hand's width of sag between ridge and eave, a little more between
   // the seams. Only the shading moves, never the cloth.
   float along=cos(3.14159*down/len);
   vec3 fall=vec3(0.,sign(q.y)*eave,-.859)/len;
   vec3 tilt=fall*(.052*along)-vec3(1.,0.,0.)*(.03*sin(6.28318*gu/span));
   tilt*=show*sign(nl.z);
   f.normal=normalize(f.normal+vec3(co*tilt.x+si*tilt.y,-si*tilt.x+co*tilt.y,tilt.z));
  }else{
   loom=vec2(q.x,q.z);foot=px.xz;
   float rr=abs(gu)/(.5*span);
   float above=q.z-(${n(V.tip)}+${n(V.rise)}*rr);
   // The pointed hem is turned once. The ribbons sewn to the far side
   // show from within as darker bands while the sun is behind them.
   float cut=${n(V.rise)}/(.5*span);
   float edge=foot.y+cut*foot.x;
   float hem=awningBand(above-.007,.007,edge);
   layers+=hem;tone*=1.-.045*hem;
   sewn=awningStitch(above-.0125,q.x,vec2(edge,foot.x));
   if(q.y<0.){
    layers+=awningBand(above-${n(V.front[0][0]-V.tip+V.front[0][1]/2)},${n(V.front[0][1]/2)},edge)
           +awningBand(above-${n(V.front[1][0]-V.tip+V.front[1][1]/2)},${n(V.front[1][1]/2)},edge)
           +awningBand(q.z-${n(V.heads[0][0]+V.heads[0][1]/2)},${n(V.heads[0][1]/2)},foot.y)
           +awningBand(q.z-${n(V.heads[1][0]+V.heads[1][1]/2)},${n(V.heads[1][1]/2)},foot.y);
    if(inner)layers+=awningBand(seamAt-${n(V.lap[0]/2)},${n(V.lap[0]/2)},foot.x)*step(${n(V.lap[1])},q.z)*step(q.z,${n(V.lap[2])});
   }else layers+=awningBand(above-${n(V.rear[0]-V.tip+V.rear[1]/2)},${n(V.rear[1]/2)},edge);
   layers=min(layers,3.);
  }
 }else{
  // ---- Shop canopy: stripes sewn down three folds to a scalloped front.
  float W=b.x,D=b.y,count=b.z,depth=-q.y;
  if(abs(q.x)>.5*W+.006||q.z>.03||q.z<-.69||depth<.06||depth>D+.06)return old;
  float span=W/count;
  float k=clamp(floor(q.x/span+.5*count),0.,count-1.);
  float gu=q.x-(k+.5-.5*count)*span;
  float seamAt=.5*span-abs(gu);
  bool natural=mod(k,2.)>.5;
  bool inner=abs(q.x)<.5*W-span||gu*q.x<0.;
  thread=natural?dye:vec3(.86,.735,.45);
  ground=natural?.786:max(dye.r,max(dye.g,dye.b));
  bool top=abs(nl.z)>.5&&depth<D+.008;
  bool skirt=abs(nl.z)<.35&&depth>D+.004&&depth<D+.03;
  if(!top&&!skirt)return old;
  if(top){
   // Arc length over the three folds, so a weft band never jumps at a crease.
   float y1=.42*D,y2=.79*D;
   float l1=length(vec2(y1-.081,.226)),l2=length(vec2(y2-y1,.128)),l3=length(vec2(D-y2,.042));
   float down,run;
   if(depth<y1){run=l1/(y1-.081);down=(depth-.081)*run;}
   else if(depth<y2){run=l2/(y2-y1);down=l1+(depth-y1)*run;}
   else{run=l3/(D-y2);down=l1+l2+(depth-y2)*run;}
   float up=l1+l2+l3-down;
   loom=vec2(q.x,down);foot=vec2(px.x,px.y*run);
   float seam=inner?awningBand(seamAt-.007,.007,foot.x):0.;
   layers+=seam;tone*=1.-.05*seam;
   if(inner)sewn=awningStitch(seamAt-.011,down,foot);
   layers+=awningBand(.5*W-abs(q.x)-.012,.012,foot.x)+awningBand(up-.014,.014,foot.y);
   // One or two pin-lines beside each seam, and on some a weft band above the front.
   lines=awningPin(seamAt,foot.x,stripe);
   if(border>1.5)lines=max(lines,awningBand(up-.071,.009,foot.y));
  }else{
   loom=vec2(q.x,q.z);foot=px.xz;
   float g=clamp(gu/span+.5,0.,1.);
   float above=q.z-awningScallop(g);
   // Bias binding round each scallop, in the colour of the other stripe.
   float bind=awningBand(above-.008,.008,foot.y+.35*foot.x);
   layers+=bind;lines=.82*bind;
  }
 }
 vec2 weave=awningLoom(loom,foot,family,seed,show);
 tone*=weave.x;layers+=weave.y;
 lines*=show;
 // A dyed yarn replaces the ground colour and keeps the shading the
 // shared scan and the weather have already given this piece of cloth.
 float worn=clamp(max(f.base.r,max(f.base.g,f.base.b))/ground,.4,1.35);
 f.base=mix(f.base,thread*worn,lines*.8);
 f.base*=mix(1.,tone*(1.-.42*min(1.,sewn)),show);
 layers+=.3*lines;
 return awningGlow(f.base,max(.55,layers),face,view,shade,show);
}
`;
