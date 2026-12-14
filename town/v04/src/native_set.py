"""Compile the shared street survey for Cycles. Run in the asset toolchain.

A Blender-only render node can apply the resulting package with native_fit.py.
This file is for preparing it on the author's machine, where the raw mesh
survey and the scipy / meshoptimizer toolchain are available.
"""
import json
import math
from pathlib import Path
import numpy as np
import layout
from potting import insert
from reduce import rawmesh, raw

SRC = Path(__file__).resolve().parent

def index(scene):
    rows = {p['name']: (o['number'], p) for o in scene['objects'] for p in o['places']}
    assert len(rows) == sum(len(o['places']) for o in scene['objects'])
    return rows

def planted(models, vase):
    places = models[164 if vase else 146]['places']
    if vase:
        return [p['name'] for p in places if p['name'].startswith('S09 ')]
    plants = np.array([p['p'] for o in models for p in o['places']
        if p['name'].startswith(('G01 ', 'G06 ', 'S03 • periwinkle'))])
    def used(p):
        d = plants - p['p']
        return np.any((np.linalg.norm(d[:, :2], axis=1) < .099) & (d[:, 2] > .12) & (d[:, 2] < .31))
    return [p['name'] for p in places if used(p)]

def sitting(models, arrays):
    from bodymotion import costume, adult
    # Re-evaluate just the seated garment channels on the original, non-
    # uniform blink timeline. Instances which shared a cycle keep sharing it.
    unique, actors = {}, []
    for model in models:
        if model['type'] != 'C01':
            continue
        for row in model['places']:
            role = row['props'].get('role')
            if role not in ('sit','read','listen','talk'):
                continue
            name = model['props']['actor']
            period = row['props'].get('beat', row['cycle'][0])
            key = (name,role,round(period,4))
            if key not in unique:
                group = str(len(unique))
                unique[key] = group
                raw = costume(name)
                z = raw['v'][:,2]
                used = np.zeros(len(z),bool)
                for piece in ('breeches','suit','body','skin','shirt'):
                    if piece in raw['ranges']:
                        used[raw['ranges'][piece]]=True
                indices = np.flatnonzero(used & (z>.217) & (z<.629))
                p = .317+((sum(map(ord,name))+31)%19)/61.
                grid = sorted({i/18 for i in range(19)} |
                              {p+x/period for x in [-.064,-.023,.006,.036,.078,.138,.179]})
                poses = []
                for v in grid:
                    t = (v-p)*period
                    blink = .94*math.exp(-((t-.013)/(.045 if t<=.013 else .068))**2)
                    poses.append(adult(name,(v%1.)*math.tau,period,role=role,blink=blink)[indices])
                poses = np.asarray(poses,np.float32)
                # Only the knee band or vertices in the support zone can
                # have changed. Exclude the rest of the original costume.
                affected = (z[indices]<=.311) | np.any(
                    (poses[:,:,2]<.294) & (poses[:,:,1]>-.225),axis=0)
                arrays['sit'+group] = indices[affected].astype('i')
                arrays['cycle'+group] = poses[:,affected]
            actors.append([row['name'],unique[key]])
    assert len(actors) == 10
    return actors

def build(dest):
    source = json.loads((raw/'set.json').read_text())
    revised = layout.scene_layout(raw)
    before, after = index(source), index(revised)
    changes = []
    for name in sorted(before.keys() & after.keys()):
        number, a = before[name]
        b = after[name][1]
        assert after[name][0] == number
        delta = {k: [a[k], b[k]] for k in 'prs' if a[k] != b[k]}
        if delta:
            changes.append([name, delta])
    removed = sorted(before.keys() - after.keys())
    new = []
    for name in sorted(after.keys() - before.keys()):
        number, row = after[name]
        origin = source['objects'][number]['places'][0]['name']
        new.append([origin, row])
    lights = source['lights']
    illumination = [[n, a['p'], b['p']] for n, (a, b) in enumerate(zip(lights, revised['lights'])) if a != b]
    extra = revised['lights'][len(lights):]
    assert all(r['type'] == 'POINT' for r in extra)
    items = dict(moves=changes, omit=removed, add=new, lamps=illumination, extras=extra,
                 materials=[m['name'] for m in source['materials']], lightCount=len(lights), fill={}, geometry=[])
    assert tuple(map(len, (changes, removed, new, illumination, extra))) == (2527, 14, 69, 16, 114)
    arrays = {}
    items['seated'] = sitting(source['objects'], arrays)
    for name, vase in [('loam', False), ('water', True)]:
        places = planted(revised['objects'], vase)
        assert len(places) == (4 if vase else 44)
        items['fill'][name] = places
        mesh = insert(vase)
        for k in 'ptmu':
            arrays[name+k] = getattr(mesh, k)
    for number in [0, 2, 3, 4, 211, 249, 265, 266, 274]:
        model = source['objects'][number]
        tag = model['type']
        names = [p['name'] for p in model['places']]
        items['geometry'].append([number, tag, names, model['v']])
        with rawmesh(number) as mesh:
            if tag == 'P01':
                # Only the old, coplanar decorative overlay. The stone chips
                # themselves are coloured in the P03 mesh below.
                arrays['delete'] = np.flatnonzero(mesh['m'] >= 2)
            elif tag == 'P03':
                m = layout.paving(tag, dict(mesh))['m']
                sel = np.flatnonzero(m != mesh['m'])
                arrays['inlay'] = np.column_stack((sel, m[sel]))
            else:
                p = mesh['v']
                result = (layout.climbing_stems(p.copy()) if tag == 'V04'
                          else layout.dress_counter(model, p.copy()))
                rows = np.flatnonzero(np.max(np.abs(result-p), axis=1) > 2.e-7)
                arrays['id'+str(number)] = rows
                arrays['xyz'+str(number)] = result[rows]
    arrays['manifest'] = np.frombuffer(json.dumps(items, ensure_ascii=False,
            separators=(',', ':')).encode(), np.uint8)
    with dest.with_suffix('.tmp').open('wb') as f:
        np.savez_compressed(f, **arrays)
    dest.with_suffix('.tmp').replace(dest)
    print(dest.name, dest.stat().st_size, 'bytes')
    print('survey', len(changes), len(removed), len(new), len(illumination), len(extra))
    print('planters', {k: len(v) for k,v in items['fill'].items()}, 'inlays', len(arrays['inlay']))

if __name__ == '__main__':
    build(SRC/'native-survey.npz')
