// Both meshes use the same metric verge through the last orchard rows.
// Everything in this function is anchored in world space, including ruts.
export const meadow=`
float pastureNoise(vec3 p,float scale){return texture(wearTex,p*scale*.125).r;}
vec3 meadowColour(vec3 p,float track){
 float broad=pastureNoise(p,.039)*.71+pastureNoise(p,.611)*.29;
 float grain=pastureNoise(p,3.364);
 float warmth=smoothstep(.10,.80,normalize(p-cameraPosition).x);
 vec3 leaves=mix(vec3(.049,.077,.021),vec3(.171,.169,.053),smoothstep(.188,.833,broad));
 vec3 grass=leaves*(.735+.47*grain);
 grass+=vec3(.063,.048,.034)*warmth*(1.-smoothstep(779.,949.,p.y));
 if(track>3.)return grass;
 float ripple=pastureNoise(p*vec3(2.8,.64,1.),.87);
 float grit=pastureNoise(p,2.16);
 float wet=1.-smoothstep(.07,.396,abs(track-1.03+(ripple-.5)*.318));
 float puddle=wet*smoothstep(.403,.677,broad+.365*(ripple-.5)+.133*(grain-.5));
 float edge=track+.945*(ripple-.5)+.68*(grit-.5)+.413*(grain-.5);
 float verge=max(smoothstep(1.55,2.455,edge),smoothstep(2.235,2.629,track));
 float middle=1.-smoothstep(.053,.48,track+.153*(ripple-.5));
 vec3 soil=mix(vec3(.099,.081,.063),vec3(.235,.177,.123),
               smoothstep(.268,.746,.6*grit+.4*grain));
 soil=soil*(1.-.197*wet-.123*puddle)+vec3(.030,.037,.050)*wet+vec3(.038,.052,.063)*puddle;
 return mix(soil,grass,max(verge,(.225+.618*broad)*middle));
}
`;
