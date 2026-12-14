// The broad sheets use the loom's spaced double thread. The sightline
// along a stall runs through the wrap seam of a radial chart, so index
// the border on the unrotated cloth and reserve its length chart for yarn.
export const foldLinen=`
#if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
void linenCover(inout vec3 base,inout vec3 n,inout float rough,vec2 ux,vec2 uy,vec3 px,vec3 py,float footprint){
 vec3 p=vec3(plank.xy,-1.-plank.z);
 float nearLinen=1.-smoothstep(.006,.021,footprint);
 float lod=max(0.,log2(footprint*411.));
 float slub=textureLod(wearTex,p*vec3(13.,2.3,4.2),lod).r-.5;
 float warp=textureLod(wearTex,p*vec3(1.43,9.,11.),lod).r-.5;
 float fleck=textureLod(wearTex,p*vec3(2.3,2.4,2.9),max(1.,lod-1.95)).r-.5;
 vec2 du=vec2(length(vec2(ux.x,uy.x)),length(vec2(ux.y,uy.y)));
 vec2 grain=(1.-smoothstep(vec2(.00057),vec2(.00182),du))*sin(st*vec2(2891.3,3012.6)+vec2(warp,slub)*.63);
 base*=mix(vec3(1.),vec3(.984,.969,.921),nearLinen)*(1.+nearLinen*(.325*slub+.212*warp+.165*fleck+.103*grain.x+.124*grain.y));
 rough=mix(rough,max(.795,rough),nearLinen);
 n=mapNormal(n,ux,uy,px,py,vec3(nearLinen*(vec2(slub,warp)*.167+grain*.122),1.));
 if(mtl==268){
  // Threads bend towards the two shoulders where the sheet is gathered.
  float fall=p.z-.823;
  float x=p.x+fall*(.039*sin(13.1*p.y+.41)+.022*sin(27.9*p.x))+.0025*sin(18.*p.y+5.*fall);
  float a=abs(x< -1.77?abs(x+2.346)-.276:abs(x)-1.431);
  float aa=max(.00036,.32*footprint);
  float stripe=.76*(1.-smoothstep(.007-aa,.007+aa,a))+.84*(1.-smoothstep(.0015-aa,.0015+aa,abs(a-.014)));
  float detail=1.-smoothstep(.004,.011,aa);
  vec3 dye=mix(vec3(.435,.238,.178),vec3(.192,.334,.357),step(.42,homeKey));
  base*=mix(vec3(1.),dye,min(.96,stripe*detail));
 }
}
#endif
`;

