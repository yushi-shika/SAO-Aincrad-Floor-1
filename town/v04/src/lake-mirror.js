// The eastern lake is one 4.3 m water plane. Use a single reflected pass
// at a time. A close swimmer and a walker on shore see the same extent.
// X,Y,Z: centre and reciprocal patch radius, W: camera weight. Suppress
// approximate reflected trees and stems by precisely the same amount.
const docks=[1044,1340,112,108,68],falls=[920.633,1936.892,81,96,55];
export function chooseLakeMirror(panel,eye,enabled){
 const [x,y,radius,limit,full]=eye.y>1650?falls:docks;
 const d2=(eye.x-x)**2+(eye.y-y)**2;
 if(!enabled||d2>=limit*limit||eye.eye>=142){
  panel.set(0,0,0,0);return false;
 }
 const v=Math.min(1,(limit-Math.sqrt(d2))/(limit-full));
 const z=Math.min(1,(142-eye.eye)/37);
 panel.set(x,y,1/radius,v*v*(3-2*v)*z*z*(3-2*z));
 return true;
}
export const lakeGlass=`
 uniform vec4 lakePanel;
 float lakeImage(vec2 p){
  return lakePanel.w*(1.-smoothstep(.57142857,1.,length(p-lakePanel.xy)*lakePanel.z));
 }
`;

