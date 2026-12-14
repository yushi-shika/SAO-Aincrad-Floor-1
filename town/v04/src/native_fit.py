"""Fit the native Cycles set to the walk's survey.

Open 04_Cloister.blend with --disable-autoexec, then execute this file as
a Python script before photograph.py. All changes stay in memory unless an
explicit *new* NATIVE_COPY path is supplied. Do not overwrite the source.
"""
from pathlib import Path
import hashlib, json, os, time
import bpy
import bmesh
from mathutils import Euler
import numpy as np

P = Path(__file__).resolve().parent

def points(seq, key, width, dtype=np.float32):
    a = np.empty(len(seq) * width, dtype=dtype)
    seq.foreach_get(key, a)
    return a.reshape(-1, width) if width > 1 else a

def assert_near(actual, old, name, tolerance=.00006):
    error = max(abs(a-b) for a,b in zip(actual,old))
    if error > tolerance:
        raise ValueError((name, 'alignment', tuple(actual), old, error))

def channel_map(o):
    ad = o.animation_data
    if not ad or not ad.action:
        return {}
    slot = ad.action_slot
    layers = ad.action.layers
    return {(c.data_path,c.array_index):c
            for layer in layers for strip in layer.strips
            for bag in strip.channelbags if bag.slot_handle == slot.handle
            for c in bag.fcurves}

def align(o, delta):
    # A few flowers have a single animated rotation channel. Keep their
    # per-plant wind motion, including the tangents at the cycle boundary.
    curves = channel_map(o)
    for code, (old, target) in delta.items():
        attr = dict(p='location', r='rotation_euler', s='scale')[code]
        value = getattr(o, attr)
        assert_near(value, old, (o.name, attr))
        if code == 'r':
            assert o.rotation_mode == 'XYZ', (o.name, o.rotation_mode)
        for axis, x in enumerate(target):
            curve = curves.get((attr,axis))
            if curve:
                if o.animation_data.action.users > 1:
                    raise ValueError((o.name, 'shared animated placement'))
                shift = (x-old[axis])/old[axis] if code == 's' else x-old[axis]
                for key in curve.keyframe_points:
                    l,c,r = key.handle_left.y, key.co.y, key.handle_right.y
                    def shifted(v):
                        return v*(1.+shift) if code == 's' else v+shift
                    key.co.y = shifted(c)
                    key.handle_left.y = shifted(l)
                    key.handle_right.y = shifted(r)
                curve.update()
            value[axis] = x
    if 'bind' in o and 'p' in delta:
        for i,x in enumerate(delta['p'][1]):
            o['bind'][i] = x

def inlay(mesh, remap, materials):
    # Several triangles can belong to a single bevel quad.
    slots = {m.name:i for i,m in enumerate(mesh.materials)}
    indices = {int(k):slots[materials[k]] for k in np.unique(remap[:,1])}
    mesh.calc_loop_triangles()
    owner = points(mesh.loop_triangles,'polygon_index',1,np.int32)
    material = points(mesh.polygons,'material_index',1,np.int32)
    chosen = {}
    for t,k in remap:
        key = owner[t]
        assert chosen.setdefault(key, indices[k]) == indices[k]
        material[key] = indices[k]
    mesh.polygons.foreach_set('material_index', material)
    mesh.update()

def scratch(mesh, delete):
    mesh.calc_loop_triangles()
    ids = {mesh.loop_triangles[i].polygon_index for i in delete}
    assert sum(1 for t in mesh.loop_triangles if t.polygon_index in ids) == len(delete) == 96
    buf = bmesh.new()
    try:
        buf.from_mesh(mesh)
        buf.faces.ensure_lookup_table()
        bmesh.ops.delete(buf, geom=[buf.faces[int(i)] for i in ids], context='FACES')
        buf.to_mesh(mesh)
    finally:
        buf.free()
    mesh.update()

def reshape(mesh, ids, target):
    values = points(mesh.vertices,'co',3)
    shift = target-values[ids]
    if mesh.shape_keys:
        for key in mesh.shape_keys.key_blocks:
            coords = points(key.data,'co',3)
            coords[ids] += shift
            key.data.foreach_set('co',coords.ravel())
    values[ids] = target
    mesh.vertices.foreach_set('co',values.ravel())
    mesh.update()

def wet_glaze():
    water = bpy.data.materials.new('Florist / rain water')
    if water.node_tree is None:
        water.use_nodes = True
    shader = next(n for n in water.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (.80,.944,.943,1.)
    shader.inputs['Transmission Weight'].default_value = .96
    shader.inputs['Roughness'].default_value = .056
    shader.inputs['IOR'].default_value = 1.333
    return water

def fill_pots(group, name, objects, data, mats):
    mesh = bpy.data.meshes.new('Planting / '+name)
    pos,tri = data[name+'p'],data[name+'t']
    mesh.from_pydata(pos.tolist(),[],tri.tolist())
    uv = mesh.uv_layers.new(name='Metres')
    coords = np.ascontiguousarray(data[name+'u'][tri].ravel(),np.float32)
    uv.uv.foreach_set('vector',coords)
    # All three vertices in each soil chip use the same material.
    m = data[name+'m'][tri]
    assert (m == m[:,:1]).all()
    for j,k in enumerate(np.unique(m)):
        mesh.materials.append(wet_glaze() if name=='water' else bpy.data.materials[mats[k]])
        for i in np.flatnonzero(m[:,0]==k):
            mesh.polygons[int(i)].material_index = j
    if name == 'water':
        for p in mesh.polygons:
            p.use_smooth = True
    mesh.update()
    for key in objects:
        owner = bpy.data.objects[key]
        assert not owner.parent and not owner.animation_data
        child = bpy.data.objects.new('S14 • water' if name=='water' else 'S13 • growing medium',mesh)
        group.objects.link(child)
        child.location = owner.location
        child.rotation_euler = owner.rotation_euler
        child.scale = owner.scale

def dress(data, scene):
    d = json.loads(data['manifest'].tobytes())
    lamp = [o for o in scene.objects if not o.hide_render and o.type=='LIGHT']
    assert len(lamp) == d['lightCount'], len(lamp)
    bank = bpy.data.objects
    group = bpy.data.collections.new('Survey • gardens and outer courts')
    scene.collection.children.link(group)
    for name,delta in d['moves']:
        align(bank[name], delta)
    fitted = {}
    for name,group_id in d['seated']:
        mesh = bank[name].data
        if mesh in fitted:
            assert fitted[mesh] == group_id
            continue
        fitted[mesh] = group_id
        keys = list(mesh.shape_keys.key_blocks)[1:]
        ids = data['sit'+group_id]
        poses = data['cycle'+group_id]
        assert len(keys)==len(poses)
        for j,(key,pose) in enumerate(zip(keys,poses)):
            assert key.name == 'Pause %02d'%j
            coords = points(key.data,'co',3)
            # X is unaffected by the seat correction. It identifies the
            # rig, frame, vertex indices and cycle before applying any edit.
            dx = float(np.max(np.abs(coords[ids,0]-pose[:,0])))
            assert dx<.000015,(name,j,dx)
            coords[ids,1:] = pose[:,1:]
            key.data.foreach_set('co',coords.ravel())
        mesh.update()
    print('seated',len(d['seated']),'people',len(fitted),'cycles',flush=True)
    for key in d['omit']:
        bank[key].hide_render = bank[key].hide_viewport = True
    for number, tag, names, count in d['geometry']:
        for mesh in {bank[k].data for k in names}:
            assert len(mesh.vertices) == count, (number, mesh.name, len(mesh.vertices), count)
            if tag=='P03':
                inlay(mesh, data['inlay'], d['materials'])
            elif tag=='P01':
                scratch(mesh, data['delete'])
            else:
                reshape(mesh, data['id'+str(number)], data['xyz'+str(number)])
    for n, src, goal in d['lamps']:
        obj = lamp[n]
        assert not obj.parent
        assert_near(obj.location, src, obj.name)
        obj.location = goal
    for origin, row in d['add']:
        obj = bank[origin].copy()
        obj.animation_data_clear()
        group.objects.link(obj)
        obj.name = row['name']
        obj.rotation_mode = 'XYZ'
        obj.location = row['p']
        obj.rotation_euler = row['r']
        obj.scale = row['s']
        obj.color = row['tint']
        obj.hide_render = obj.hide_viewport = False
    for row in d['extras']:
        light = bpy.data.lights.new('Courtyard / warm lamp','POINT')
        light.energy,light.color,light.shadow_soft_size = row['power'],row['c'],row['r']
        obj = bpy.data.objects.new('LX • court',light)
        group.objects.link(obj)
        obj.location = row['p']
    for name,places in d['fill'].items():
        fill_pots(group, name, places, data, d['materials'])
    scene.frame_set(1)
    for name,delta in d['moves']:
        o = bank[name]
        for code, (_, target) in delta.items():
            actual = getattr(o,dict(p='location', r='rotation_euler', s='scale')[code])
            if code == 'r':
                assert abs(Euler(target).to_quaternion().dot(actual.to_quaternion())) > .999999,(o.name,tuple(actual),target)
            else:
                assert_near(actual,target,(o.name,code))
    print('native survey', len(d['moves']), 'adjusted,',len(d['omit']),'hidden,',
        len(group.objects),'added including pots and lights,',len(d['lamps']),'lamps realigned',flush=True)

def apply():
    start = time.monotonic()
    scene = bpy.context.scene
    path = P/'native-survey.npz'
    key = hashlib.sha256(path.read_bytes()).hexdigest()
    if scene.get('walk_survey'):
        if scene['walk_survey'] != key:
            raise ValueError('Open the unmodified source to apply a different survey')
        return
    frame = scene.frame_current
    scene.frame_set(1)
    with np.load(path,allow_pickle=False) as data:
        dress(data,scene)
    scene.frame_set(frame)
    scene['walk_survey'] = key
    print('verified',key[:12],round(time.monotonic()-start,2),'s',flush=True)
    if os.environ.get('NATIVE_COPY'):
        out = Path(os.environ['NATIVE_COPY']).resolve()
        if out.suffix != '.blend' or out.exists() or out==Path(bpy.data.filepath).resolve():
            raise ValueError('A brand new .blend path is required')
        bpy.ops.wm.save_as_mainfile(filepath=str(out),copy=True,compress=True)

if __name__ == '__main__':
    apply()
