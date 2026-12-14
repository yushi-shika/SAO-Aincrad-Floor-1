"""Bake the walkable district in metres from the same placements as the web meshes.

Run after extract.py with NumPy, SciPy and Shapely installed. The shipped
viewer has no geometry-library dependency. The generated table in traverse.js
uses integer millimetres and loads with the module, before the first input.
The camera's body radius is applied at runtime, never baked into a route.
"""
from pathlib import Path
from functools import lru_cache
from math import sin,cos,tau,hypot,sqrt
import json
import numpy as np
import shapely as sh
from shapely import affinity as aff
from scipy.spatial.transform import Rotation
from scipy.spatial import ConvexHull

SRC=Path(__file__).resolve().parent
RAW=SRC.parents[2]/'work/v4/raw'
from layout import scene_layout,dress_counter
import termini, orchard, orchard_road
scene=scene_layout(RAW)
objects=scene['objects']
by_tag={}
for shape in objects:
    for copy in shape['places']:
        tag=copy['name'].split()[0]  # reused meshes include trees and turrets
        copy['idx']=shape['number']
        by_tag.setdefault(tag,[]).append(copy)

def instances(tags):
    return [p for tag in tags.split() for p in by_tag[tag]]

@lru_cache(20)
def data(idx):
    with np.load(RAW/f'{idx:04d}.npz') as m:
        return dress_counter(objects[idx],m['v']),m['t']

def placement(p):
    q=Rotation.from_quat(np.roll(p['q'],-1)).as_matrix()
    return np.array(p['s'])[:,None]*q.T,np.array(p['p'])

def placed(p,shape):
    a,t=placement(p)
    return aff.affine_transform(shape,[*a[:2,:2].T.ravel(),*t[:2]])

def local(p,u,v,z=0.):
    a,t=placement(p)
    return (np.array([u,v,z])@a+t)[:2]

def section(p,low=.085,high=2.06):
    """All world points needed by the convex hull of a horizontal slice.
    Include edge crossings, even for tall objects with no vertex at eye level.
    """
    v,f=data(p['idx'])
    a,t=placement(p)
    z=v@a[:,2]+t[2]
    sel=(z>=low)&(z<=high)
    points=[v[sel]]
    if not sel.all():
        for height in (low,high):
            if z.min()>=height or z.max()<=height:continue
            test=(z<height)[f]
            cut=test.any(1)&~test.all(1)
            m=test[cut]
            i,j=np.nonzero(m!=np.roll(m,-1,axis=1))
            lo=f[cut][i,j]
            hi=f[cut][i,(j+1)%3]
            along=(height-z[lo])/(z[hi]-z[lo])
            points.append(v[lo]+(v[hi]-v[lo])*along[:,None])
    return (np.concatenate(points,axis=0)@a+t)[:,:2]

def cloud(p,low=.02,high=2.03):
    """For organic meshes, project the dense stem, drape and foliage samples."""
    v,_=data(p['idx'])
    a,t=placement(p)
    z=v@a[:,2]+t[2]
    return v[(z>=low)&(z<=high)]@a[:,:2]+t[:2]

def hull(xy,slack=.012):
    a=np.unique(np.round(xy,5),axis=0)
    if len(a)<3:return sh.MultiPoint(a).buffer(slack)
    h=sh.Polygon(a[ConvexHull(a).vertices])
    return h.buffer(slack,join_style='mitre',mitre_limit=1.5).simplify(slack*.76) if slack else h

def wall_envelope(points,lo,hi,depth,base,spacing=.127):
    """The approach face of a facade, in local x,y coordinates.
    A single continuous wall behind the projecting sills closes tiny seams
    between the mesh panels. depth is the back of the wall.
    """
    num=round((hi-lo)/spacing)
    u=np.linspace(lo,hi,num+1)
    v=np.full(len(u),base)
    for b in [-1,0]:
        i=np.searchsorted(u,points[:,0])+b
        np.minimum.at(v,np.clip(i,0,num),points[:,1]-.012)
    return sh.Polygon([*zip(u,v),(hi,depth),(lo,depth)]).simplify(.018)

def encode_point(p):return [round(v*1000) for v in p]
def polygon(p):
    assert isinstance(p,sh.Polygon) and p.is_valid and not p.is_empty
    vertices=[]
    for xy in list(p.exterior.coords)[:-1]:
        x=encode_point(xy)
        if not vertices or vertices[-1]!=x:vertices.append(x)
    if vertices[0]==vertices[-1]:vertices=vertices[:-1]
    assert len(vertices)>=3
    return [x for pt in vertices for x in pt]

def orchard_edge(sign):
    # The limit is for the body centre at Y740. The outline is the edge
    # of the support, so leave room for its 29 cm walking radius.
    stations=[(335.42,5.85),(335.54,7.89),(338.8,13.2),(344.,19.8),
              (349.,21.),(365.,21.),(380.,20.),(394.,20.),(403.,18.),
              (415.,16.),(425.,15.),(444.,16.),(466.,17.5),(489.,17.5),
              (511.,16.),(530.,17.),(551.,17.),(574.,16.),(593.,17.5),
              (615.,17.5),(639.,16.),(659.,17.),(684.,17.),(704.,18.),
              (724.,18.),(orchard_road.NORTH+.30,16.)]
    # Widen the eastern turn by a stride around the pair of fieldstones.
    # Without it the two tangent body circles leave an isolated map pin.
    return [(float(orchard.lane(y))+sign*w+(.75 if sign>0 and y in (466.,489.) else 0.),y)
            for y,w in stations]

@lru_cache(90)
def canopy(i,top):
    # Transform a horizontal slice through the actual trunk and low branches,
    # including the foliage envelopes for a standing visitor. Cache prototype
    # slices at 5 cm intervals, always rounding up for clearance.
    v=data(i)[0]
    q=v[(v[:,2]>=.06)&(v[:,2]<=top*.05),:2]
    if len(q)<3:raise ValueError(('Missing tree stem',i,top))
    return sh.Polygon(q[ConvexHull(q).vertices])

def field_obstacles(outer,solid,circle):
    gate=orchard.trellis().p.astype(float)
    # The fixed wings and the outward-opening leaves make a concave joint.
    # Keeping them separate lets a visitor walk around the projecting tips.
    for sign in (-1,1):
        q=gate[(gate[:,0]*sign>0)&(gate[:,2]<2.08),:2]
        leaf=abs(q[:,0])<2.525
        solid('leaf',hull(q[leaf],.012).simplify(.007))
        solid('pier',hull(q[~leaf],.012).simplify(.007))
        left,right=sorted((sign*5.75,sign*7.99))
        solid('wing',sh.box(left,334.906,right,335.402))
    for run in orchard.fences():
        body=sh.LineString(run).buffer(.112,cap_style='square',join_style='round',quad_segs=3)
        if outer.intersects(body):solid('fence',body.simplify(.008))
    for x,y in orchard.FARMS:
        shell=sh.box(x-4.53,y-3.60,x+4.53,y+3.60)
        if outer.intersects(shell):solid('farm',shell)
    for i,p in orchard.planting(orchard.earth):
        x,y,z,_,_,sn,cs,w,_,h=p[:10]
        if p[14].get('verge'):continue
        if y<334.5 or outer.distance(sh.Point(x,y))>3.25:continue
        if i in (10,11,19,20):
            q=canopy(i,int(np.ceil((orchard.earth(x,y)+1.99-z)*20./h)))
            c=(cs*cs-sn*sn)*w;s=2.*sn*cs*w
            shape=aff.affine_transform(q,[c,-s,s,c,x,y])
            shape=shape.buffer(.125,quad_segs=3).simplify(.031)
            if outer.intersects(shape):solid('tree',shape)
        elif i in (422,423,424,77):
            # The low bedding flowers are walk-through. Shrubs are not.
            radius={422:.964,423:.77,424:.78,77:.65}[i]*w+.035
            if outer.distance(sh.Point(x,y))<radius:circle('shrub',(x,y),radius)
    # The same outlines that support the village artwork are also available
    # to the map and to the swept-circle walk. Never approximate a shelter
    # by a solid box if the visitor can stand beneath its roof.
    from mileposts import obstacles
    faces,discs=obstacles()
    for pts in faces:
        shape=sh.Polygon(pts)
        if outer.intersects(shape):solid('wayside',shape)
    for x,y,r in discs:
        if outer.distance(sh.Point(x,y))<r:circle('wayside',(x,y),r)
    for p in orchard.pasture.erratics():
        x,y=p[:2]
        r=.78*max(p[7:9])
        if outer.distance(sh.Point(x,y))<r:circle('boulder',(x,y),r)

def build():
    solids=[]; circles=[];thresholds=[]
    def solid(tag,geom):solids.append((tag,geom))
    def circle(tag,p,r):circles.append((tag,float(p[0]),float(p[1]),float(r)))
    # Each shop's back wall is measured at its actual offset and scale. The
    # district is bounded by built fronts, with real fan-shaped street mouths.
    disc=sh.Point(0,0).buffer(66.86,quad_segs=88)
    north=sh.Polygon([(-12.,57.),(12.,57.),(12.,64.),(15.24,69.82),(15.24,216.4),
                      (5.85,218.),*orchard_edge(1),*reversed(orchard_edge(-1)),(-5.85,218.),
                      (-15.24,216.4),(-15.24,69.82),(-12.,64.)])
    south=sh.box(-11.88,-72.5,11.88,-58.)
    ends=[]
    for p in instances('R09'):
        x,y,_=p['p']
        if abs(y)>.01:continue
        s=1 if x>0 else -1
        assert x in (termini.EAST,termini.WEST)
        r=3.75*p['s'][0]+.235
        gate=termini.SCREEN+.305
        width=sqrt(r*r-gate*gate)
        cap=[(x-s*sqrt(r*r-j*j),j) for j in np.linspace(-width,width,37)]
        pts=[(s*55.,-6.1),(s*66.,-6.1),(s*70.24,-8.946),(x-s*gate,-8.946),
             *cap,(x-s*gate,8.946),(s*70.24,8.946),(s*66.,6.1),(s*55.,6.1)]
        jamb=sh.Polygon([(x+s*v,-s*u) for u,v in termini.FACE])
        ends.append(sh.Polygon(pts).difference(jamb.buffer(.028)))
    assert len(ends)==2
    support=sh.union_all([disc,north,south,*ends])
    cuts=[]
    for p in instances('H01'):
        cuts.append(placed(p,sh.box(-3.575,5.723,3.575,12.)))
    for p in instances('H03'):
        # Some casements have open timber shutters projecting over the walk.
        q=section(p)
        a,t=placement(p)
        q=(q-t[:2])@np.linalg.inv(a[:2,:2])
        q=q[q[:,1]<5.718]
        if len(q):cuts.append(placed(p,wall_envelope(q,-3.5,3.5,6.4,5.733,.092)))
    for p in instances('R03'):
        x,y,z=p['p']
        if x< -190. or y>218.:continue
        cuts.append(placed(p,sh.box(-5.91,-4.963,5.91,.4)))
        # Sidewalk -> raised stone landing at the individual shop entrance.
        # record axis, signed inner limit, longitudinal centre, half width, top.
        eastwest=abs(p['r'][2])<.01 or abs(abs(p['r'][2])-tau*.5)<.01
        side,along=(y,x) if eastwest else (x,y)
        sx,sy,sz=p['s']
        threshold=side-np.sign(side)*5.662*sy
        thresholds.append([int(eastwest),*encode_point((threshold,along,4.981*sx,z+.288*sz))])
    for p in instances('R10'):
        if p['p'][0]< -190.:continue
        for j in (-4.617,-1.611,4.684):
            circle('lamp',local(p,j,-5.453),.208*max(p['s'][:2]))
    # Recessed hall doors between the columns, notice boards, side railings.
    face=np.concatenate([section(p,.193,2.44) for p in instances('BG08 BG09 BG11 BG12')])
    front=wall_envelope(face*np.array([1,-1])-np.array([0,72.46]),-12.2,12.2,1.,-.086,.076)
    front=front.buffer(.102,join_style="mitre").buffer(-.102,join_style="mitre")
    cuts.append(aff.affine_transform(front,[1,0,0,-1,0,-72.46]))
    allowed=support.difference(sh.union_all(cuts))
    if allowed.geom_type=='MultiPolygon':
        allowed=max(allowed.geoms,key=lambda p:p.area)
    # Remove redundant collinear points. At millimetre precision there is
    # no reason to retain the individual stone bevels on an outer wall.
    outer=sh.Polygon(allowed.exterior).simplify(.006)
    assert outer.is_valid
    for p in instances('BG14'):
        q=section(p)
        for sign in (-1,1):
            solid('rail',hull(q[q[:,0]*sign>0],.025).simplify(.049))
    # Town gates have passages. A single convex hull would close the arches.
    for p in instances('R04'):
        q=section(p)
        a,t=placement(p)
        loc=(q-t[:2])@np.linalg.inv(a[:2,:2])
        for side in (-1,1):
            solid('gate',hull(q[loc[:,0]*side>0],.014).simplify(.05))
    for p in instances('R05'):
        r=(3.75 if p['p'][1]>100 else 3.321)*max(p['s'][:2])
        circle('gate',p['p'],r+.012)
    for p in instances('R18'):
        circle('lamp',p['p'],.698*p['s'][0]+.009)
    # Shrubs are solid through the lower offset of their branches. Treat a
    # planted row as a continuous bed and don't invite stepping into its gaps.
    hedges={}
    for p in instances('R19'):
        x,y,z=p['p']
        if 'Shrubs' not in p['name']:continue
        q=cloud(p,.28,1.91)
        if not len(q):continue
        axis=abs(x)>50
        key=(axis,np.sign(x),np.sign(y))
        hedges.setdefault(key,[]).append(q)
    for key,groups in hedges.items():
        axis=key[0]
        q=np.concatenate(groups)
        coord=q[:,0 if axis else 1]
        # A restrained envelope follows the planted edge in arc-length order.
        span=np.linspace(coord.min(),coord.max(),round(np.ptp(coord)/2.)+1)
        strip=[]
        for u in span:
            near=q[abs(coord-u)<1.36,1 if axis else 0]
            strip.append(np.array([u,near.min()-.034,near.max()+.034]))
        # Test the interpolated sides too. A high leaf halfway between
        # samples must not end up on the walking side of the envelope.
        strip=np.array(strip)
        j=np.clip(np.searchsorted(span,coord)-1,0,len(strip)-2)
        for col,sign in ((1,-1),(2,1)):
            v=strip[:,col]
            outside=(q[:,1 if axis else 0]-np.interp(coord,span,v))*sign+.035
            extend=np.zeros(len(strip))
            for idx in (j,j+1):np.maximum.at(extend,idx,outside)
            v+=extend*sign
        pts=[(u,l) for u,l,h in strip]+[(u,h) for u,l,h in reversed(strip)]
        if axis:
            # The narrow side avenues have no continuous walkway behind
            # the planting strip. Close the pockets behind the shrubs.
            side=key[2]
            pts=[(u,l if side>0 else h) for u,l,h in strip]
            pts+=[(span[-1],side*8.97),(span[0],side*8.97)]
        else:pts=[(v,u) for u,v in pts]
        solid('hedge',sh.Polygon(pts).simplify(.034))
    for p in instances('R19 V01 BG04'):
        if 'Shrubs' in p['name']:continue
        x,y,_=p['p']
        if not outer.buffer(3.6).contains(sh.Point(x,y)):continue
        points=cloud(p,.017,1.976)
        if not len(points):continue
        radius=np.hypot(*(points-np.array([x,y])).T).max()
        if radius>.96:
            # Low overhanging canopies on the 98 m blocks reach the kerb.
            solid('tree',hull(points,.031).simplify(.105))
        else:circle('tree',p['p'],max(.192,radius+.021))
    # The plaza and inner arcade.
    for tag,kind,r in [('V02','garden',2.556),('V03','pot',.426),('T03','basin',1.704),
                      ('F01','lamp',.298),('A09','pipe',.185)]:
        for p in instances(tag):circle(kind,p['p'],r)
    # A handful of jacarandas trail low leaves beyond their limestone
    # copings. Protect the camera's near plane on just the affected side,
    # leaving the rest of each flower bed approachable.
    for p in instances('V06'):
        origin=np.array(p['p'][:2])
        q=cloud(p,.55,1.92)
        q=q[np.linalg.norm(q-origin,axis=1)>2.55]
        if len(q)<3 or np.max(np.linalg.norm(q-origin,axis=1))<2.63:continue
        shade=hull(np.vstack([origin,q]),.015)
        edge=shade.difference(sh.Point(*origin).buffer(2.50,quad_segs=48))
        if edge.area>.008:solid('tree',edge.simplify(.027))
    for p in instances('A02 F02'):
        points=section(p,.054,2.)
        a,t=placement(p)
        v=(points-t[:2])@np.linalg.inv(a[:2,:2])
        rect=sh.box(*v.min(0),*v.max(0)).buffer(.005,join_style='mitre')
        solid('pillar' if p['name'].startswith('A02') else 'bench',placed(p,rect))
    for p in instances('T01'):
        # Keep the tower face perfectly planar instead of approximating
        # the millimetre bevel with a slanted, drifting wall.
        q=section(p,.71,2.55)
        solid('tower',sh.box(*(q.min(0)-.005),*(q.max(0)+.005)))
    # Include actual cart shafts, crates, canvas sides, lamps and hanging
    # fruit. No invisible axis-aligned square across the display frontage.
    for owner,goods,kind,limit in [('F04','S02 S03 S04 S05 S06 S08 S09 S11 S12','stall',3.1),
                                    ('C03','C04','cart',2.73)]:
        shops=instances(owner)
        centers=np.array([p['p'][:2] for p in shops])
        sections=[[section(p,.057,1.992)] for p in shops]
        for p in instances(goods):
            ds=np.linalg.norm(centers-np.array(p['p'][:2]),axis=1)
            j=int(ds.argmin())
            if ds[j]>limit:continue
            if p['name'].startswith('S08') and p['p'][2]<.05:
                # Freestanding stock, if any, keeps its own edge.
                regions=section(p,.052,2.)
                if len(regions):
                    stand=sh.Point(*centers[j])
                    if stand.distance(sh.Point(*p['p'][:2]))>2.25:
                        solid('stock',hull(regions,.013));continue
            q=section(p,.057,1.992)
            if len(q):sections[j].append(q)
        for p,points in zip(shops,sections):
            v=np.concatenate(points)
            solid(kind,hull(v,.017).simplify(.031))
    for p in instances('C01'):
        role=p['props'].get('role')
        if role in ('walk','counter'):continue
        if role in ('sit','talk','listen'):
            circle('person',local(p,0,-.179),.36)
        else:
            # The shoulders and arms are a few cm wider than the hips.
            circle('person',p['p'],max(.292,p['s'][0]*.199))
    field_obstacles(outer,solid,circle)
    return outer,solids,circles,thresholds


MARKER='// Survey from footplan.py. All lengths below are in millimetres.'

def write():
    outer,parts,rounds,steps=build()
    encode=lambda a:json.dumps(a,separators=(',',':'))
    source=SRC/'traverse.js'
    previous=source.read_text().partition(MARKER)[0].rstrip()
    data=[MARKER,'function survey() {','  return {',
          '    bounds: '+encode(encode_point(outer.bounds))+',','    outline: [']
    outline=polygon(outer)
    for i in range(0,len(outline),18):
        data.append('      '+encode(outline[i:i+18])[1:-1]+',')
    data.extend(['    ],','    bodies: ['])
    for kind,shape in parts:
        data.append('      '+encode([kind,*polygon(shape)])+',')
    data.extend(['    ],','    discs: ['])
    for kind,x,y,r in rounds:
        data.append('      '+encode([kind,*encode_point((x,y,r))])+',')
    data.extend(['    ],','    thresholds: ['])
    for row in steps:data.append('      '+encode(row)+',')
    data.extend(['    ],','    orchard: ['])
    for row in orchard_road.survey():
        data.append('      '+encode(encode_point(row))+',')
    data.extend(['    ]','  }','}'])
    source.write_text(previous+'\n\n'+'\n'.join(data)+'\n')
    print(f'{source.name} — {len(outline)//2} perimeter vertices, {len(parts)} polygons, '
          f'{len(rounds)} discs, {len(steps)} doorsteps.')

if __name__=='__main__':write()
