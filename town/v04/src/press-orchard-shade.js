// Bark (71) and dried apple rings (72) reuse the yard's 3D wear texture.
export const orchardSkinShade=`
// Anisotropic vertical-helical bark fibres & flaking scales for aged apple wood.
// Evaluates strictly in world-space with screen-footprint filtering so bark
// ridges continue smoothly across shared rings and never shimmer at mid-range.
vec3 orchardBarkLight(vec3 p,vec3 n,vec3 eye,vec3 color,float ao,float sunlit,float d,float px){
 float nearDetail=1.-smoothstep(.0022,.015,px);
 float midDetail=1.-smoothstep(.008,.045,px);
 // Gentle helical twist matching orchard trunk & scaffold grain flow.
 vec3 q=vec3(p.x*1.15+.14*sin(p.z*2.3),p.y*1.15+.14*cos(p.z*2.3),p.z*.38);
 float broad=grain(q*2.15)-.5;
 float strip=grain(vec3(p.xy*9.4+vec2(broad*.35,-broad*.25),p.z*1.75))-.5;
 float flake=grain(vec3(p.xy*24.5,p.z*6.8))-.5;
 float crack=1.-smoothstep(.04,.24,abs(strip+.26*broad));
 // Subtle bark normal perturbation tangent to vertical grain without breaking smoothness.
 vec3 tang=normalize(vec3(-n.y,n.x,.0001));
 vec3 b=normalize(n+nearDetail*(tang*(strip*.34+flake*.14)+vec3(0.,0.,flake*.08)));
 float shade=1.+midDetail*(.34*broad+.38*strip-.32*crack)+nearDetail*(.22*flake);
 vec3 base=color*clamp(shade,.46,1.42);
 float nd=dot(b,sun);
 float diffuse=sat((nd+.18)/1.18);
 vec3 sky=vec3(.41,.465,.545)*(.92+.38*b.z);
 float rim=sq(1.-sat(dot(b,eye)))*.058;
 float spec=pow(sat(dot(b,normalize(eye+sun+vec3(1.e-6)))),14.)*.028*(1.-.55*crack);
 return base*(sky*ao+solar*(1.08*diffuse*sunlit+.05))+solar*spec*sunlit+rim*sky*ao;
}

// Translucent leathery flesh & curled skin margin for thin sun-dried apple rings.
vec3 driedAppleLight(vec3 p,vec3 n,vec3 eye,vec3 color,float ao,float sunlit,float d,float px){
 float fine=1.-smoothstep(.0016,.009,px);
 float cell=grain(p*19.4)-.5;
 float pore=grain(p*52.0)-.5;
 float dryTone=.92+.24*cell+.18*fine*pore;
 vec3 base=color*clamp(dryTone,.65,1.32);
 float facing=sat(dot(n,eye));
 float nd=dot(n,sun);
 float diffuse=sat((nd+.26)/1.26);
 // Warm honey-amber subsurface glow when backlit under the cider shed eave.
 float edge=1.-facing;
 float back=sat(-nd)*sunlit;
 vec3 trans=mix(vec3(.92,.54,.16),base*1.35,.48)*(.56*back+.14*edge*edge*sat(sun.z));
 vec3 sky=vec3(.43,.48,.55)*(.94+.38*n.z);
 // Soft dried-pectin matte sheen (never plastic).
 float sheen=pow(sat(dot(n,normalize(eye+sun+vec3(1.e-6)))),19.)*.045*(.75+.45*cell);
 return base*(sky*ao+solar*(1.08*diffuse*sunlit+.06))+trans*solar+solar*sheen*sunlit+.048*edge*edge*sky*ao;
}
`;
