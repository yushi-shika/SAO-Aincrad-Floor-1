// Store the authored index runs once. The paging worker forwards these
// boundaries with the mesh, so closing never scans the fruit or floor.
export function inventory(frame,slot,build,glass=false){
 const start=frame.markIndex?.();
 build();
 const end=frame.markIndex?.();
 if(end>start)frame.mark({kind:'stock',slot,start,end,glass});
}

// Carry the precise counter transform through the same worker path as
// stock spans. The off-hours pieces use it without surveying the ground a
// second time or growing the daytime mesh and its sky-visibility bake.
export function counterAt(k,kind){
 if(!k.mark)return;
 const [x,y,z]=k.point(0,0,0),[a,b]=k.point(1,0,0);
 k.mark({kind:'counter',model:kind,x,y,z,angle:Math.atan2(y-b,a-x)});
}
