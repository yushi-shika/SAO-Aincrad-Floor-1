// Analytic weave under the screen footprint. The chart stays in metres
// through each bend, including the part of the cloth facing away.
export const restTextiles=`
vec3 stripeLight(vec2 cloth,vec2 chartX,vec2 chartY,vec3 p,vec3 n,vec3 eye,vec3 color,float ao,float sunlit){
  // A woven border follows one continuous piece over the edge of
  // the timber. Integrate the narrow threads away before they shimmer.
  float pitch=max(length(chartX),length(chartY));
  float selvage=min(cloth.x,.324-cloth.x);
  float fineThread=1.-smoothstep(.00051,.00214,pitch);
  float band=cloth.y;
  float end=abs(band-.036);
  float line=.00051+.54*pitch;
  float sel=1.-smoothstep(.0021-line,.0021+line,abs(selvage-.014));
  float stripe=1.-smoothstep(.011-line,.011+line,end);
  float rails=1.-smoothstep(.0016-line,.0016+line,abs(end-.0185));
  float needle=sin(cloth.x*2860.)*sin(band*2588.);
  vec2 q=abs(fract(vec2(cloth.x/.018,1.*(band-.036)/.019)+vec2(0.,.5))-.5);
  float pattern=1.-smoothstep(.078-line*38.,.078+line*38.,abs(q.x+q.y-.35));
  float wear=grain(p*6.2);
  float dye=max(sel*.92,stripe*(1.-.88*pattern)+rails*.68)*(1.-smoothstep(.0018,.025,pitch));
  vec3 clothBase=mix(color*.76,vec3(.028,.114,.181),sat(dye));
  float lock=1.-smoothstep(.0025-line,.0025+line,abs(selvage-.003));
  clothBase=mix(clothBase,vec3(.365,.131,.061),lock*(1.-smoothstep(.002,.01,pitch)));
  clothBase*=.87+.19*wear+fineThread*.106*needle;
  vec3 lit=clothBase*(vec3(.49,.541,.58)*ao+solar*(.082+.91*sat(dot(n,sun))*sunlit));
  lit+=.073*pow(1.-sat(dot(n,eye)),4.)*ao;
  return lit;
}

// The three lays change their apparent slope as they run down the side
// of the log. At a distance their valleys merge into the mean colour.
vec3 strandLight(vec2 uv,vec2 ab,vec2 cd,vec3 pigment,vec3 n,vec3 eye,float occlusion,float direct){
 vec2 turns=vec2(3.,-3./.054);
 float phase=6.2831853*dot(uv,turns);
 float stepSize=length(vec2(dot(turns,ab),dot(turns,cd)));
 float resolve=1.-smoothstep(.19,.65,stepSize);
 float ridge=.5+.5*cos(phase);
 float cavity=pow(1.-ridge,2.25);
 float lint=sin(6.2831853*dot(uv,vec2(16.,64.)));
 float tint=1.+resolve*(.207-.638*cavity+.137*sin(phase)+.086*lint);
 float glow=pow(1.-sat(dot(n,eye)),2.);
 float facing=sat(dot(n,sun)+.20*sin(phase)*resolve);
 return pigment*tint*(occlusion*vec3(.62,.637,.628)+solar*(.063+1.02*facing*direct))+.057*glow*occlusion;
}
`;
