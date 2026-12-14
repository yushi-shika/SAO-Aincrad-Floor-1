"""Insert shaded growing media into the planted pots and water in the vases."""
import numpy as np
from math import cos,sin,tau
from orchard import Model
from reduce import rawmesh,normals

def lip(number,height,n):
    # Intersect the actual two-sided ceramic wall. A constant-radius disc
    # is visible on the exterior of the hand-thrown clay pots.
    with rawmesh(number) as f:tri=f['v'][f['t']]
    following=np.roll(tri,-1,axis=1)
    cross=(tri[:,:,2]<height)!=(following[:,:,2]<height)
    v,w=tri[cross],following[cross]
    pairs=(v+(w-v)*((height-v[:,2])/(w[:,2]-v[:,2]))[:,None])[:,:2].reshape(-1,2,2)
    contour=[]
    for angle in np.arange(n)*(tau/n):
        axis=np.array([cos(angle),sin(angle)])
        y=pairs@[-axis[1],axis[0]]
        along=pairs[(y[:,0]<0)!=(y[:,1]<0)]
        y=along@[-axis[1],axis[0]]
        u=along[:,0]+(along[:,1]-along[:,0])*(y[:,0]/(y[:,0]-y[:,1]))[:,None]
        r=u@axis;r=r[r>0]
        assert len(r)==2 and .001<np.ptp(r)<.033
        contour.append(axis*r.mean())
    return np.asarray(contour)

def insert(vase):
    n=72;h=.412 if vase else .202
    border=lip(164 if vase else 146,h,n)
    q=Model(696);rng=q.rng
    if vase:
        # A shallow meniscus catches a thin reflection inside the shaded rim.
        ring=np.vstack([border*.26,border*.919,border*.953,border])
        p=np.vstack([[0.,0.,h],np.column_stack([ring,h+np.repeat([0.,0.,.00044,.0041],n)])])
        t=[(0,i+1,(i+1)%n+1) for i in range(n)]
        for i in range(3):
            off=1+n*i
            for j in range(n):
                a,b=off+j,off+(j+1)%n
                t.extend(((a,a+n,b+n),(a,b+n,b)))
        t=np.asarray(t)
        q.add(p,normals(p,t),p[:,:2],193,t,np.r_[.58,np.repeat([.56,.33,.4,.22],n)])
        return q.finish()
    # An unstructured bed avoids visible radial seams. Scatter little chips
    # along its actual surface, keeping their feet embedded in the loam.
    from scipy.spatial import Delaunay
    gen=np.random.default_rng(127)
    r=np.sqrt(gen.uniform(0.,1.,480))
    phi=gen.uniform(0.,tau,len(r))
    inside=np.column_stack([r*np.cos(phi),r*np.sin(phi)])*.111
    z=h+.024*(1.-.837*r*r)+gen.normal(0.,.0014,len(r))
    soil=np.vstack([np.column_stack([inside,z]),np.column_stack([border,np.full(n,h)])])
    t=Delaunay(soil[:,:2]).simplices
    t=t[np.any(t<len(r),axis=1)]
    ao=np.r_[.62-.29*r*r+gen.uniform(-.075,.075,len(r)),np.full(n,.223)]
    q.add(soil,normals(soil,t),soil[:,:2]*6.47+.697,134,t,ao)
    for i in gen.choice(len(r),66,replace=False):
        rad=rng.uniform(.0013,.0049)
        width=rng.uniform(.42,.96)
        angle=rng.uniform(0,tau)
        x,y,h0=soil[i]
        ring=[]
        for j in range(5):
            d=rad*rng.uniform(.76,1.23)
            a=d*cos(j*tau/5)
            b=width*d*sin(j*tau/5)
            ring.append((x+cos(angle)*a-sin(angle)*b,y+sin(angle)*a+cos(angle)*b,h0-rad*.53))
        tip=(x,y,h0+rng.uniform(.46,.91)*rad)
        mat=rng.choice([139,137,135,138,136])
        for j in range(5):q.face([ring[j-1],ring[j],tip],mat,.61)
    return q.finish()

def dress(models,objs,core,pack):
    def instance(row):
        return [*row['p'],*row['q'][1:],row['q'][0],*row['s'],1.,1.,1.,1.,{'limit':12}]
    plants=np.array([p['p'] for o in models for p in o['places']
        if p['name'].startswith(('G01 ','G06 ','S03 • periwinkle'))])
    for vase in (False,True):
        pots=models[164 if vase else 146]['places']
        if vase:pots=[p for p in pots if p['name'].startswith('S09 ')]
        else:
            def used(p):
                delta=plants-p['p']
                return np.any((np.linalg.norm(delta[:,:2],axis=1)<.099)&(delta[:,2]>.12)&(delta[:,2]<.31))
            pots=[p for p in pots if used(p)]
        assert len(pots)==(4 if vase else 44),len(pots)
        obj=dict(i=len(objs),k='S14' if vase else 'S13',props={},groups=[],instances=list(map(instance,pots)))
        mesh=insert(vase)
        block,payload=pack(obj,'solid',mesh,12)
        block.update(bank=0,o=len(core));core.extend(payload)
        bounds=[mesh.p.min(axis=0).astype(float).tolist(),mesh.p.max(axis=0).astype(float).tolist()]
        obj['groups'].append(dict(passName='solid',bounds=bounds,levels=[block]))
        objs.append(obj)
