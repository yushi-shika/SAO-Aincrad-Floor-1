"""Build optional distance meshes from original corners and materials.

These meshes are only used beyond a measured gap to the nearest side of a
landmark. Nearby stone, architectural joinery and foliage remain independent.
"""
from pathlib import Path
import gzip,json,math,sys
from collections import defaultdict
from clusters import O,glass,Mesh,rawmesh,pack,Light,np,cache,compressed,setts
from layout import paving
save=cache.parent/'distance'
save.mkdir(exist_ok=True,parents=True)
# Metres to the front of the bounding volume, fraction of original triangles
policy={
 'R01':(34,.178),'R03':(29,.177),'R08':(49,.195),
 'V02':(23,.107),'F06':(22,.134),'T02':(31,.118),
 'T03':(26,.17),'T04':(28,.15),'T11':(27,.113),'T01':(53,.208),
 'A01':(34,.261),'A07':(32,.221),'A08':(31,.173),'A09':(23,.174),
 'BG01':(53,.176),'BG05':(61,.172),'BG06':(43,.207),'BG08':(44,.208),
 'F01':(26,.163),'R04':(37,.235),'R05':(45,.213),'R16':(49,.196),
 'A04':(32,.080),'R10':(31,.041),'A02':(33,.085)
}
def slabs(model):
    i,k=model['number'],model['type']
    with rawmesh(i) as mesh:
        data=paving(k,{key:mesh[key] for key in ('v','t','c','m','n','u')})
    for j,(label,levels) in enumerate(setts(data,k=='R15')):
        if label!='stone':continue
        cap=levels[-1][1]
        # Adjacent corners of each octagon lie on opposite ends of a single
        # 8 mm bevel. At distance replace it with the two diagonal faces.
        face_id=cap.src//(40 if k=='R15' else 72)
        corner=cap.src%(40 if k=='R15' else 72)
        order=np.lexsort((corner,face_id))
        ids=order.reshape(-1,8)
        if not np.all(face_id[ids]==face_id[ids[:,0],None]):continue
        if not np.all(corner[ids]==np.arange(8)[None,:]+(32 if k=='R15' else 64)):continue
        keep=ids[:,::2];prev=ids[:,[7,1,3,5]]
        centre=cap.p[ids].mean(axis=1)
        # Use the midpoint, then restore the slight loss in tile width.
        cap.p[keep]=.5*(cap.p[keep]+cap.p[prev])
        cap.p[keep,:2]+=(cap.p[keep,:2]-centre[:,None,:2])*.028
        cap.u[keep]=.5*(cap.u[keep]+cap.u[prev])
        triangles=keep[:,[0,1,2,2,3,0]].reshape(-1,3)
        decimated=cap.subset(triangles)
        meta,chunk=pack(model,label,decimated,999.)
        meta['after']=30
        yield j,meta,chunk,len(cap)
def clock_details(kind, data):
    # These are narrow, disconnected parts against clear sky and enamel.
    # Simplifying with the large masonry blocks used to erase whole uprights
    # and numerals. Keep their real front and side faces at both distances.
    x,y,z = data['v'][data['t']].mean(axis=1).T
    if kind=='T04':
        keep = (z>20.12) & (z<21.66) & (y< -3.193)
        assert keep.sum()==3344
    else:
        radius = np.hypot(x,z-16.145)
        keep = (y< -3.246) & (radius>1.834) & (radius<2.274)
        assert keep.sum()==690
    return keep

def one(model,light,share):
    i=model['number'];k=model['type']
    with rawmesh(i) as blob:
        data={a:blob[a] for a in ('v','t','c','m','n','u')}
    entry=json.loads((cache/('%04d.json'%i)).read_text())
    for j,g in enumerate(entry):
        group=g['passName']
        if group!='solid':continue
        solid=~np.isin(data['m'],glass)
        fine=None
        if k in ('T02','T04'):
            keep=clock_details(k,data)
            assert solid[keep].all()
            fine=Mesh.original(data,keep)
            solid&=~keep
        a=Mesh.original(data,solid)
        previous=g['levels'][-1]['f']
        if previous<438:continue
        distance,keep=policy[k]
        count=max(147,int(keep*len(a)*share))
        idx=a.simplify(count,.019 if k[0] in 'RA' else .047,.0014,.00041)
        if not len(idx):continue
        mixed=(a.m[idx]!=a.m[idx][:,:1]).any(axis=1)
        assert mixed.sum()<max(3,len(idx)*.01)
        b=a.subset(idx[~mixed])
        if fine is not None:b=Mesh.cat([b,fine])
        if not 0<len(b)<previous*.735:continue
        ao=light.accessibility(i,b.p,b.n,n=22,radius=.382 if k.startswith('F') else .715)
        b.ao=.294+.706*np.clip(ao,0,1)**.756
        meta,chunk=pack(model,group,b,999.)
        meta['after']=distance
        yield j,meta,chunk,previous
def write(tag='v3',share=1.):
    entire=bytearray()
    index={}
    totals=defaultdict(lambda:np.zeros(4,dtype=int))
    with Light(4) as light:
        for model in O:
            if model['type'] in ('P03','R15'):stream=slabs(model)
            elif model['type'] in policy:stream=one(model,light,share)
            else:continue
            for g,meta,chunk,old in stream:
                key='%d.%d'%(model['number'],g)
                meta['o']=len(entire)
                index[key]=compressed(meta)
                entire.extend(chunk)
                n=len(model['places'])
                totals[model['type']]+=[old*n,meta['f']*n,len(chunk),len(gzip.compress(chunk,compresslevel=5))]
    for k,v in sorted(totals.items(),key=lambda a:-a[1][0]):print(k,*v)
    print('sum',np.sum(list(totals.values()),axis=0))
    (save/(tag+'.bin')).write_bytes(entire)
    (save/(tag+'.json')).write_text(json.dumps(index,separators=(',',':')))
if __name__=='__main__':write(*([sys.argv[1],float(sys.argv[2])] if len(sys.argv)>1 else []))
