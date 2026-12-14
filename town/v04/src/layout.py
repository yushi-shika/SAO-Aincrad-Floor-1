"""Survey corrections for the walk, keyed to the artist's untouched scene.

All consumers read the same placements before grouping shared meshes. A
stale survey must fail a build rather than moving the wrong mesh silently.
"""
from pathlib import Path
import json,math
import numpy as np

SRC=Path(__file__).resolve().parent
def climbing_stems(p):
    """Follow the taper of the stone drums below each carved capital."""
    z=p[:,2];r=np.linalg.norm(p[:,:2],axis=1)
    shaft=np.interp(z,[2.6,3.55,4.4,5.55,5.95,6.24,6.4,6.58],[.569,.527,.496,.479,.534,.624,.815,.902])
    margin=r-shaft
    displace=.5*(np.sqrt(margin*margin+.0025)-margin)
    p[:,:2]*=(1.+displace/r)[:,None]
    return p

def dress_counter(model,p):
    """Tension the linen on the boards, leaving the free folds and fringe intact."""
    name=model['id']
    if name.startswith('Exchange / coarse cloth '):
        z=p[:,2]
        t=np.clip((z+.041)/.041,0,1)
        z+=(.00028+.038*np.clip(z,0,.018)-z)*(t*t*(3-2*t))
    elif name=='Exchange / worktop':
        # The outer board formerly crossed the corner stile by 9 mm.
        x=p[:,0]
        x-=.017*np.clip((x-.432)/.03,0,1)
    return p

def arrange_stock(models):
    # Datum heights measured on the finished bevels, in metres. Move a
    # whole stack or basket at once to keep the settled fruit in place.
    for model in models.values():
        for row in model['places']:
            tag=row['name'].split()[0]
            if tag not in ('S03','S04','S05','S09','S12'):continue
            p=row['p'];z=round(p[2],5)
            if tag in ('S04','S05','S12'):
                p[2]+=.00125
            elif tag=='S03' and z==1.463:
                # Leave clearance to the underside of the shelf above.
                if model['number']==95:row['s'][2]*=.965
            elif tag=='S03' and 1.04<z<1.16:
                p[2]=1.04625+max(0,z-1.044) if z>1.05 else 1.04625
            elif model['id'].startswith('Exchange / coarse cloth '):
                p[2]=.83645 if z<1 else 1.04495
            elif tag=='S09' and z in (1.052,1.053):
                p[2]=1.04625
            elif tag=='S09' and (model['number'] in (149,153,156,158,267)):
                p[2]-=.01655
            elif tag=='S09' and z in (.852,.853,.854):
                p[2]=.83795
            elif tag=='S09' and z==1.212:
                p[2]=1.19795
            else:
                for board in (1.278,1.904,2.501):
                    if abs(z-board)<.004:
                        p[2]=board+.00025
                        break
    # Maintain clearance at the outer limits of the wind animation.
    # Rotation about the existing hook keeps the knot tied to the cord.
    for i,j,z,degrees in [(260,2,2.52705,51),(261,1,2.47049,-20),
                          (261,6,2.68216,110),(261,7,2.58102,-50),
                          (261,9,2.68711,-30),(261,10,2.58265,10),
                          (261,12,2.49392,-15),(261,14,2.60413,154),
                          (261,17,2.47451,-35),(261,18,2.64846,10),
                          (261,20,2.68740,21),(261,21,2.64092,-5)]:
        row=models[i]['places'][j]
        assert row['name'].startswith('S11 ') and abs(row['p'][2]-z)<.00001
        angle=math.radians(degrees)
        row['r'][2]+=angle
        w,x,y,a=row['q']
        c,s=math.cos(angle/2),math.sin(angle/2)
        row['q']=[w*c-a*s,x*c-y*s,y*c+x*s,a*c+w*s]
    # Pot stems have to clear the lip, even in the most reduced mesh.
    # The placement survey uses xyzw, whereas the artist file has w first.
    from scipy.spatial.transform import Rotation
    for i,j,expected,position,q,scale in json.loads((SRC/'flower-stands.json').read_text()):
        row=models[i]['places'][j]
        assert np.allclose(row['p'],expected,rtol=0,atol=.000002),(i,j)
        row.update(p=position,q=[q[3],*q[:3]],s=scale,r=Rotation.from_quat(q).as_euler('xyz').tolist())

def scene_layout(raw):
    scene=json.loads((raw/'set.json').read_text())
    models={o['number']:o for o in scene['objects']}
    changes=json.loads((SRC/'placements.json').read_text())
    seen=set()
    for edit in changes:
        key=(edit['number'],edit['index'])
        assert key not in seen,key
        seen.add(key)
        row=models[key[0]]['places'][key[1]]
        assert row['name']==edit['name'] and np.allclose(row['p'],edit['p'],atol=2e-5,rtol=0),key
        update=edit['to']
        if update is None:
            row['skip']=True
            continue
        for part in ('p','q','r','s'):
            if part in update:row[part]=update[part]
        if 'bind' in row['props']:
            row['props']['bind'][:3]=row['p']
    for o in models.values():
        o['places']=[p for p in o['places'] if not p.get('skip')]
        assert o['places'],o['id']
    # Stop the broad street at the first abutment. The following ten
    # modules otherwise poke out from beneath the narrower arched deck.
    road=models[218]
    assert road['type']=='R06' and len(road['places'])==23
    road['places']=[p for p in road['places'] if p['p'][1]<218.]
    last=road['places'][-1]
    assert abs(last['p'][1]-209.857)<.001
    last['s'][1]=(218.005-last['p'][1])/11.92
    arrange_stock(models)
    import termini
    termini.extend(models,scene['lights'])
    for edit in json.loads((SRC/'lamps.json').read_text()):
        lamp=scene['lights'][edit['index']]
        assert np.allclose(lamp['p'],edit['p'],atol=.00002,rtol=0)
        lamp['p']=edit['to']['p']
    return scene

def paving(name,data):
    """Set the compass points into the stone courses instead of laying
    untextured triangles over 60,000 individual blocks and their joints."""
    if name=='P01':
        keep=data['m']<2
        assert keep.sum()>0 and (~keep).sum()==96
        for k in ('t','c','m'):data[k]=data[k][keep]
    if name=='P03':
        rows=data['t'].reshape(-1,38,3)
        xy=data['v'][rows[:,-6:]].mean((1,2))[:,:2]
        radius=np.hypot(*xy.T)
        # Equal alternating rays of pale and dark cut stone. Keep the existing
        # bevels, rain, normal maps, joint material and per-block falls.
        alpha=math.tau/32.
        chord=np.arctan2(xy[:,1],xy[:,0])
        across=(chord+alpha*.5)%alpha-alpha*.5
        distance=radius*np.abs(across)
        width=np.minimum((radius-12.43)*.59,(24.95-radius)*.112)
        ray=(distance<width)&(radius>=12.56)&(radius<24.94)
        ray|=(distance<.173)&(radius>25.92)&(radius<45.77)
        face=data['m'].reshape(-1,38)
        for i in np.where(ray)[0]:
            chip=face[i]!=1
            # Lithotypes 10 and 11 are smoked basalt, 2 and 3 limestone.
            face[i,chip]=((212,213) if across[i]<0 else (214,218))[int((i*137%71)>34)]
    return data
