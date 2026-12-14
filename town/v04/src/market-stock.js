// Stall fixtures, produce and portable lamps share one indexed mesh per
// short row. At closing time only the index changes. The shadow geometry
// and the colour pass retain the same BufferAttribute throughout.
export function tradeIndex(geometry,cut,ranges){
 const index=geometry.index;
 const spans=[];
 let cursor=0,n=0;
 for(let level=0;level<cut.length;level++){
  const end=cut[level];
  while(n<ranges.length&&ranges[n][0]<end){
   const [a,b,closedBit]=ranges[n++];
   if(a<cursor||b<a||b>end||a%3||b%3)throw Error('Overlapping market stock');
   if(a>cursor)spans.push([cursor,a,0,level]);
   if(a<b)spans.push([a,b,closedBit,level]);
   cursor=b;
  }
  if(end>cursor)spans.push([cursor,end,0,level]);
  cursor=end;
 }
 if(n!==ranges.length||cursor!==index.count)throw Error('Incomplete market inventory');
 let original=null,mask=0;
 function update(next){
  if(mask===next)return false;
  mask=next;
  original??=index.array.slice();
  let used=0;
  cut.fill(0);
  for(const [a,b,bit,level] of spans){
   if(mask&bit)continue;
   index.array.set(original.subarray(a,b),used);
   used+=b-a;cut[level]+=b-a;
  }
  for(let i=1;i<cut.length;i++)cut[i]+=cut[i-1];
  // An existing full-resolution caster may draw past the current view's
  // range. The unused tail contains only degenerate triangles.
  index.array.fill(0,used);
  index.needsUpdate=true;
  geometry.userData.stockCount=used;
  return true;
 }
 return {update,get mask(){return mask}};
}

