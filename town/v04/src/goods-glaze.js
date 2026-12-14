// Smooth colour inside a single indexed skin. Material identifiers stay
// constant per triangle, so the same mesh remains valid for all passes.
export function paletteEntry(mat){
 const hex=parseInt(mat[1].slice(1),16);
 return [hex>>16&255,hex>>8&255,hex&255];
}
export function glazeMix(a,b,t){
 const s=1-t;
 return [s*a[0]+t*b[0],s*a[1]+t*b[1],s*a[2]+t*b[2]];
}
export function glazeTone(dst,i,color){
 for(let c=0;c<3;c++)dst[3*i+c]=Math.max(0,Math.min(255,Math.round(color[c])));
}
export function glazeEase(lo,hi,x){
 const f=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
 return f*f*(3-2*f);
}
export function glazedMesh(k,points,material,normals,faces,colors){
 if(k.indexed)return k.indexed(points,material,normals,faces,colors);
 for(let j=0;j<faces.length;j+=3){
  const a=faces[j],b=faces[j+1],c=faces[j+2];
  k.face([points[a],points[b],points[c]],material,[normals[a],normals[b],normals[c]]);
 }
}

