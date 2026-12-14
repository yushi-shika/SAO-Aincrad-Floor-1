// Loom edges stay on the garment chart, not in world space. Account for
// screen-space width and fade the small stitches before they alias.
export const residentStitch=`
float welt(float d,float radius,float aa){
 return (1.-smoothstep(max(0.,radius-aa),radius+aa,abs(d)))*min(1.,radius/max(.00001,aa));
}
void needlework(inout vec3 base,inout float rough,float footprint,vec2 ux,vec2 uy){
 bool scarf=mtl==309||mtl==339,coif=mtl==344,brim=mtl==336,bonnet=mtl==321;
 bool cap=mtl==374||mtl==382;
 if(!(scarf||coif||brim||bonnet||cap)||footprint>.054)return;
 vec3 h=habitRest;
 float small=1.-smoothstep(.004,.027,footprint);
 vec3 dye=residentSeed();
 vec3 flax=mix(vec3(.54,.365,.16),vec3(.54,.52,.401),dye.z);
 float aa=max(.00009,footprint*.21);
 if(scarf||bonnet){
  // A folded, doubled selvedge. Shift the jacquard by a whole number
  // of periods at the chart seam and keep both sides of the knot aligned.
  vec2 a=vec2(length(vec2(ux.x,uy.x)),length(vec2(ux.y,uy.y)));
  float edge=bonnet?1.-st.y:min(st.y,(1.-st.y)*1.78);
  float run=st.x*(bonnet?66.:42.);
  float blur=clamp(.67*a.y,.001,.3);
  float thread=welt(edge-.122,.014,blur)+welt(edge-.198,.011,blur);
  float ribbon=welt(edge-.158,.068,blur);
  float weave=1.-smoothstep(.006,.022,a.x);
  float chevron=welt(edge-.159+abs(fract(run+.5)-.5)*.114-.026,.014,blur)*weave;
  base*=1.+small*(.14-.38*ribbon+.11*cos(25.1327*st.y+.45*sin(12.56637*st.x)));
  base=mix(base,flax*mix(.78,1.03,dye.x),small*(.36*thread+.20*chevron));
  rough=max(.72,rough);
 }else{
  float turn=atan(h.x,-h.y-.022);
  if(brim){
   float line=h.z-.984+.0024*sin(turn-.2)+.0018*cos(2.*turn);
   float band=welt(line,.0086,aa),edge=welt(abs(line)-.0068,.00083,aa);
   float pin=length(vec2(.060*(turn-1.42),line));
   float tack=welt(pin-.0041,.001,aa)+.75*welt(pin,.0018,aa);
   vec3 cord=base*mix(vec3(.34,.26,.24),vec3(.25,.31,.36),dye.y);
   base=mix(base,cord,band);
   base=mix(base,flax,small*(.25*edge+.47*tack));
   rough=mix(max(.69,rough),.43,tack*small);
  }else if(coif){
   // The visor slopes down to the temples. Curve two rows of stitching
   // around the face, with a shallow crease where the band turns over.
   float front=1.-smoothstep(-.060,-.037,h.y);
   float line=h.z-.964+.333*(h.y+.10)+1.15*h.x*h.x;
   float roll=welt(line,.0038,aa);
   float braid=welt(abs(line)-.0031,.0008,aa);
   float stitch=welt(line-.0076,.00084,aa)*smoothstep(-.75,-.32,cos(65.*turn));
   base*=1.-front*.38*roll;
   base=mix(base,flax,small*front*(.40*braid+.24*stitch));
   rough=max(.74,rough);
  }else{
   float crown=smoothstep(.984,.997,h.z);
   float l=cos(8.*turn+.8);
   float seam=welt(l+1.,.076,aa*90.)*smoothstep(.010,.026,length(h.xy+vec2(0.,.022)));
   float seam2=welt(h.z-.9875+.002*cos(2.*turn),.001,aa);
   base*=1.+small*(crown*(.034*l-.24*seam)-.3*seam2);
   rough=max(.67,rough);
  }
 }
}
`;
