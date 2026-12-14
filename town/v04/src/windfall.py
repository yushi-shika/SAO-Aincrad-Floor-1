"""The scraps under the arcade sit on the tops of individual cut stones.

The movie assembled 54 sprigs in each of five clumps. Keep those locations
and directions, but instance the blades separately so they can come to rest
at different heights. The petiole and the curl survive at walking distance.
"""
from math import cos,sin,atan2,hypot,tau,pi,floor
from collections import defaultdict
import numpy as np
import shapely as sh
from reduce import Mesh,normals,rawmesh

def blade(seed,mt,close):
    # Origin at the centre of the leaf, +X towards the tip. Scale is the
    # blade length in metres. The petiole is cut from the same geometry.
    g=np.random.default_rng(7248+seed)
    w=g.uniform(.202,.284)
    curl=g.uniform(.027,.054)
    bow=g.uniform(-.067,.067)
    lean=g.uniform(-.31,.34)
    bend=g.uniform(-.095,.095)
    p=[];uv=[];t=[]
    rows=([-.142,-.042,0]+[k/11 for k in range(1,12)]) if close else [0,.28,.64,1.]
    span=[-1.,-.51,0.,.51,1.] if close else [-1.,0.,1.]
    m=len(span)
    for j,u in enumerate(rows):
        f=max(0.,u)
        lobe=1.+.088*sin(f*18.+seed)
        width=.012 if u<=0 else .001+w*max(sin(pi*f),0.)**.704*(1.24-.56*f)*lobe
        for k,v in enumerate(span):
            side=v*width*(1.+lean*(.5-f)*v)
            x=u-.5+side*bend+.041*abs(v)*sin(pi*f)
            y=side+bow*sin(pi*u)
            fall=(.051+.014*cos(seed))*max(sin(pi*f),0.)**.89
            z=curl*(1.54*f-1.)**2+.021*f**4+fall*(1.-.76*abs(v))
            z+=lean*side*.26+.011*abs(v)*sin(14.*f+seed)*sin(pi*f)
            p.append([x,y,z]);uv.append([.5+.5*v,max(u,0.)])
            if k and j:
                i=j*m+k;t.extend([(i-m-1,i-m,i),(i-m-1,i,i-1)])
    p=np.array(p,'f');p[:,2]-=p[:,2].min()
    t=np.array(t,'u4')
    a=Mesh(p,normals(p,t),np.array(uv,'f'),np.full(len(p),mt,'i'),t)
    a.ao=np.minimum(.994,.663+5.7*p[:,2]).astype('f')
    return a.tidy()

def meshes(i,materials):
    names=['Ivy • 1','Ivy • 0','Ivy • 2','Ivy • 3','Ivy • 4']
    mt=next(j for j,m in enumerate(materials) if m['name']==names[i%len(names)])
    return [(5.45,blade(i,mt,True)),(19.6,blade(i,mt,False))]

def supports(paving):
    with rawmesh(paving) as d:
        top=d['v'][d['t'].reshape(-1,38,3)[:,-6:]].reshape(-1,18,3)
    top=top[np.linalg.norm(top[:,:,:2].mean(1),axis=1)>56.8]
    polys=sh.convex_hull(sh.multipoints(top[:,:,:2]))
    # The running bond may extend to the previous or next sector.
    rings=[]
    for a in (-tau/32.,0.,tau/32.):
        rings.extend(sh.transform(polys,lambda v:v@np.array([[cos(a),sin(a)],[-sin(a),cos(a)]])))
    return sh.STRtree(rings),np.tile(top[:,:,2].max(1),3)

def distribute(models):
    from footplan import build
    boundary,parts,discs,_=build()
    occupied=sh.STRtree([v for _,v in parts]+[sh.Point(x,y).buffer(r) for _,x,y,r in discs])
    tree,heights=supports(next(o['number'] for o in models if o['type']=='P03'))
    out={};cells=defaultdict(list)
    for ob in models:
        if ob['type']!='V05':continue
        i=ob['number']
        with rawmesh(i) as d:
            quads=d['v'].reshape(-1,12,4,3)
            a=quads[:,0,3,:2];b=quads[:,-1,1,:2]
        patches=out[i]=[]
        for src in ob['places']:
            theta=src['r'][2]
            transform=np.array([[cos(theta),sin(theta)],[-sin(theta),cos(theta)]])
            centers=(.5*(a+b))@transform+src['p'][:2]
            for (x,y),(u,v) in zip(centers,(b-a)@transform):
                length=hypot(u,v)
                r=.68*length+.002
                angle=atan2(v,u)
                cell=(floor(x*3),floor(y*3))
                if any((q-x)**2+(s-y)**2<(r+d)**2 for h in range(cell[0]-1,cell[0]+2)
                       for k in range(cell[1]-1,cell[1]+2) for q,s,d in cells.get((h,k),())):continue
                c=sh.Point(x,y)
                if not boundary.contains(c) or len(occupied.query(c,predicate='dwithin',distance=r)):continue
                arc=atan2(y,x)%(tau/32.)
                R=hypot(x,y)
                local=sh.Point(R*cos(arc),R*sin(arc))
                hit=tree.query(local,predicate='within')
                if not len(hit):continue
                ix=hit[0]
                if sh.distance(local,tree.geometries[ix].boundary)<r:continue
                z=float(heights[ix])+.00037
                cells[cell].append((x,y,r))
                patches.append([round(float(x),6),round(float(y),6),round(z,6),
                    0,0,round(sin(.5*angle),7),round(cos(.5*angle),7),*[round(length,6)]*3,1,1,1,1,{}])
        assert patches,i
    print('Windfall on stone',sum(map(len,out.values())),flush=True)
    return out

