"""Export the planning model's numeric fields in a clean, unsaved Blender.

A copy of the film's point sets in raw/country provides the crown extents
needed by the planting algorithm. No film or .blend file is opened here.
Called by marches.py, using --factory-startup --disable-autoexec --offline-mode.
"""
from pathlib import Path
import json,sys
import numpy as np
import bpy

sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[3]
world=root/'work/v4'
plans=root.parents[3]/'design/south-rim/scene'
sys.path.insert(0,str(plans))
import geography as geo
import woods

def points(o):
    v=np.empty((len(o.data.vertices),3),'f')
    o.data.vertices.foreach_get('co',v.ravel())
    return v

def color(o):
    c=np.empty((len(o.data.vertices),4),'f')
    o.data.color_attributes['Ground colour'].data.foreach_get('color',c.ravel())
    return c[:,:3]

def main():
    sources=world/'raw/country'
    ids={}
    for name,info in json.loads((sources/'scatter.json').read_text()).items():
        if not name.startswith('Paysage / crown '):continue
        key=info['id']
        ids[int(name.split()[-1])]=key
        with np.load(sources/(str(key)+'.npz')) as record:
            p=record['v']
            data=bpy.data.meshes.new(name)
            data.vertices.add(len(p))
            data.vertices.foreach_set('co',np.ascontiguousarray(p,'f').ravel())
            data.update()
    assert len(ids)==12
    s=bpy.context.scene
    scene=geo._group(s.collection,'Survey')
    paths={k:geo._path(v) for k,v in geo.ROUTES.items()}
    tree=geo._tree(paths)
    land=geo._Surface(tree)
    ground=land.emit(scene)
    ground['model_role']='terrain'
    geo._trees(geo._group(scene,'Trees'),land,tree)
    geo._roads(geo._group(scene,'Roads'),land,paths)
    bpy.context.view_layer.update()
    woods.build(s,scene)
    data=dict(x=land.x,y=land.y,z=land.z,rgb=land.rgb,water=land.lake,
              wood=land.wood,level=land.level,dist=land.dist,
              N=geo.N,M=geo.M,R=geo.R,CY=geo.CY)
    groups=list(scene.all_objects)
    far=next(o for o in groups if o.get('distant_tree_count'))
    cap=points(far).reshape(-1,23,3)
    foot=cap[:,17:20,:].mean(1)
    foot[:,2]+=.72
    data['distant']=np.c_[foot,cap[:,16,2]-foot[:,2],np.linalg.norm(cap[:,:,:2]-foot[:,None,:2],axis=2).max(1)]
    data['near']=np.asarray([[ids[int(o.data.name.split()[-1])],*o.location,o.rotation_euler.z,*o.scale]
                              for o in groups if o.data.name.startswith('木立 • ')],dtype='f')
    grass=next(o for o in groups if o.name.startswith('草むら • 北街道'))
    data['tufts']=np.c_[points(grass),color(grass)].reshape(-1,40,6)
    for route in (o for o in groups if 'guide_width_m' in o):
        ribbon=points(route).reshape(-1,5,3)
        x,y=ribbon[0,2,:2]
        name='north' if y>5000 else 'west' if x<-100 else 'east' if x>100 else 'plain'
        data['road_'+name]=ribbon
    bpy.context.view_layer.update()
    dest=world/'fieldwork/first-floor.npz'
    dest.parent.mkdir(parents=True,exist_ok=True)
    np.savez(dest,**data)
    print('Geographic source',dest,[(k,v.shape) for k,v in data.items() if hasattr(v,'shape')],flush=True)

main()
