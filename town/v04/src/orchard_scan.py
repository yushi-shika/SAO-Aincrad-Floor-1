"""Measure the selected north-road study, then merge the cached outer survey.
From the play directory, run:
blender --background --factory-startup --disable-autoexec --offline-mode \
  ../../../../design/south-rim/第一層_雲海.blend --python-exit-code 1 \
  --python town/v04/src/orchard_scan.py
Refresh the 405 m extension alone from the local fieldwork cache:
    work/v4/py/bin/python -B town/v04/src/orchard_scan.py --outer
"""
from pathlib import Path
import json
import sys
sys.dont_write_bytecode=True
import numpy as np

def coords(o):
    assert o.matrix_world.is_identity
    p=np.empty((len(o.data.vertices),3),'f')
    o.data.vertices.foreach_get('co',p.ravel())
    return p

def measure():
    import bpy
    scene=bpy.context.scene
    earth=next(o for o in scene.objects if o.get('model_role')=='terrain')
    path=next(o for o in scene.objects if o.name.startswith('街道案 • 北門からラータ平原'))
    vertices=coords(earth)
    ring=np.rint(np.hypot(vertices[:,0],4805.-vertices[:,1])*352./5000.).astype(int)
    sector=np.rint(np.arctan2(vertices[:,0],4805.-vertices[:,1])*1536./(2.*np.pi)).astype(int)
    mask=(ring>=299)&(ring<=333)&(abs(sector)<=9)
    # The patch does not need the other 99.9 percent of the floor.
    window=np.full((35,19,3),np.nan)
    window[ring[mask]-299,sector[mask]+9]=vertices[mask]
    assert np.isfinite(window).all()
    selected=coords(path).reshape(-1,5,3)
    selected=selected[(selected[:,2,1]>=335.) & (selected[:,2,1]<475.)]
    assert selected[0,2,1]==335. and selected[-1,2,1]>467.
    x,z=[np.interp(415.,selected[:,2,1],selected[:,2,i]) for i in (0,2)]
    assert abs(x-15.474)<.001 and abs(z-2.519)<.001,(x,z)
    gates=[]
    for o in scene.objects:
        if o.get('model_role')!='orchard_leaf':continue
        p=np.empty((len(o.data.vertices),3),'f')
        o.data.vertices.foreach_get('co',p.ravel())
        mat=np.array(o.matrix_world)
        p=p@mat[:3,:3].T+mat[:3,3]
        gates.append([round(float(n),6) for n in (*o.location,o.rotation_euler.z,abs(p[:,0]).min(),p[:,1].max())])
    assert len(gates)==2
    print('North road',path.name,len(selected),'stations. At y415',x,z,'hinges',gates)
    print('Coverage',window[...,0].min(),window[...,0].max(),window[...,1].min(),window[...,1].max())
    profile=dict(units='m',source=Path(bpy.data.filepath).name,n=1536,m=352,r=5000.,cy=4805.,
                 startRing=299,startSector=-9,earth=window[:,:,2].astype(float).round(6).tolist(),
                 road=selected.astype(float).round(6).tolist(),hinges=sorted(gates))
    return profile

def extend(profile):
    # The locally adjusted orchard meets the full Blender road near Y439.
    # Keep the hand-authored stations up to there. Reuse all five actual
    # vertices per station and the corresponding small polar height window.
    src=Path(__file__).resolve().parents[3]/'work/v4/fieldwork/first-floor.npz'
    with np.load(src) as f:
        assert (int(f['N']),int(f['M']),int(f['R']),float(f['CY']))==(
                profile['n'],profile['m'],profile['r'],profile['cy'])
        a=f['road_plain']
        b=np.asarray(profile['road'])
        outer=a[(a[:,2,1]>438.8)&(a[:,2,1]<820.)]
        inner=b[b[:,2,1]<438.8]
        assert np.max(abs(b[b[:,2,1]>438.8][0]-outer[0]))<.001
        assert np.min(np.diff(outer[:,2,1]))>1.
        points=np.concatenate([inner,outer.astype(float)],axis=0)
        low=278
        sector=np.arange(-9,10)
        z=f['z'][1:].reshape(-1,profile['n'])[low-1:333,sector]
        previous=np.asarray(profile['earth'])
        assert np.max(abs(z[-len(previous):]-previous))<.000002
        profile.update(earth=z.astype(float).round(6).tolist(),startRing=low,
                       outerSource=src.name,road=points.round(6).tolist())
    return profile

if __name__=='__main__':
    out=Path(__file__).with_name('orchard-profile.json')
    base=json.loads(out.read_text()) if '--outer' in sys.argv else measure()
    profile=extend(base)
    out.write_text(json.dumps(profile,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n',encoding='utf-8')
    print(out,out.stat().st_size,'bytes,',len(profile['road']),'stations')
