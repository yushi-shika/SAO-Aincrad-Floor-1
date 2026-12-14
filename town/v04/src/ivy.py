"""Continuous column planting. Keep each petal, leaf and stem attached
at all viewing distances, sharing the same wind and vein coordinates.
"""
from math import sin, cos, pi
import numpy as np
from reduce import Mesh, normals
from layout import climbing_stems
from orchard import Model

LEAF, PETAL, STEM, POLLEN = 15, 20, 100, 113

def source(d):
    # The editor builds each sprig from six rows, two quads per row.
    # Reconstruct seven rings at the original midrib vertices. Raw quad
    # corners are split for shading, so generic edge collapse loses leaves.
    rows=np.flatnonzero((d['m']>=LEAF)&(d['m']<PETAL+5)).reshape(-1,24)
    assert np.all(np.diff(rows,axis=1)==1)
    q=d['t'][rows].reshape(-1,6,2,6)
    assert np.all(q-q[:,:,:,:1]==[0,1,2,0,2,3])
    left=q[:,:,:1,1]
    ix=np.concatenate((left,q[:,:,:,2]),axis=2)
    axis=d['v'][q[:,0,0,5]]
    p=np.concatenate((np.repeat(axis[:,None,None],3,axis=2),d['v'][ix]),axis=1)
    p[:,-1]=p[:,-1,1:2]
    m=d['m'][rows[:,0]]
    assert np.all(d['m'][rows]==m[:,None])
    buds=np.flatnonzero(m>=PETAL).reshape(-1,8)
    assert np.all(m[buds[:,0]-1]<PETAL) and np.all(np.diff(buds,axis=1)==1)
    assert np.allclose(axis[buds],axis[buds[:,0],None])
    leaf=np.flatnonzero(m<PETAL)
    starts=np.flatnonzero(np.isclose(axis[leaf,2],6.56))
    assert len(starts)==19 and starts[0]==0
    vines=[]
    for i,branches in enumerate(np.split(leaf,starts[1:])):
        a=i*2.399
        # Root tied to the capital before clamping to the taper.
        path=np.vstack(([.87*cos(a),.87*sin(a),6.6],axis[branches]))
        vines.append(climbing_stems(path))
    # Vary the cup and curl by leaf. Keep both sides fixed to the midrib
    # at the two ends. A small asymmetric twist breaks the regular ladder
    # silhouette left by the six equal cross-sections in the source mesh.
    phase=(axis @ [21.5,-19.15,5.7])[:,None,None]
    t=np.linspace(0.,1.,7)[None,:,None]
    bend=np.sin(t*pi)
    width=np.linalg.norm(p[:,:,0]-p[:,:,2],axis=-1)[...,None]*.5
    signed=np.array([-1.,0.,1.])[None,None,:]
    ratio=1.+signed*bend*(.128*np.sin(phase+t*1.76))
    centre=p[:,:,1:2].copy()
    p[:]=centre+(p-centre)*ratio[...,None]
    p[:,:, :,2]+=width*signed*(.391*np.sin(phase+t*3.71)+.072*np.cos(phase-t*14.93))
    # Let the bloom open out towards the light. Rotate all eight petals
    # and the pollen centre in exactly the same plane about their joint.
    root=axis[buds[:,0]-1];origin=axis[buds[:,0]]
    delta=(origin-root)
    assert np.allclose(np.linalg.norm(delta,axis=1),.12)
    out=delta/.12
    az=np.arange(len(buds))*2.399+origin[:,2]
    tilt=.759+.313*np.sin(az)
    normal=out*np.sin(tilt)[:,None]
    normal[:,2]=np.cos(tilt)
    tangent=np.cross((0.,0.,1.),out)
    end=climbing_stems(origin.copy())
    # Room for a natural curve under the flower. Keep this entire
    # articulated unit on one side of the masonry at tight clearances.
    for j,petals in enumerate(buds):
        s=p[petals]-origin[j]
        radial=s@out[j]
        n=normal[j]
        side=np.cross(tangent[j],n)
        p[petals]=end[j]+radial[...,None]*side+(s@tangent[j])[...,None]*tangent[j]+s[...,2:]*n
    p[leaf]=climbing_stems(p[leaf].reshape(-1,3)).reshape(-1,7,3,3)
    anchor=p[buds[:,0]-1,0,1]
    assert np.array_equal(p[buds[:,0],0,1],end)
    return p,m,vines,anchor,end,normal,tangent

def blades(p,m,sections):
    # Single point at the root and tip. Keep an unbroken midrib with
    # fewer transverse sections at a distance. No retriangulated islands.
    n=len(sections)
    v=np.concatenate((p[:,0,1:2],p[:,sections].reshape(len(p),-1,3),p[:,-1,1:2]),1)
    w=v.shape[1]
    uv=np.array([(.5,0.)]+[(u,j/6.) for j in sections for u in (0.,.5,1.)]+[(.5,1.)])
    tri=[(0,1,2),(0,2,3)]
    for j in range(1,n):
        for k in (0,1):
            i=1+(j-1)*3+k
            tri.extend([(i,i+3,i+4),(i,i+4,i+1)])
    tri.extend([(w-4,w-1,w-3),(w-3,w-1,w-2)])
    tri=(np.array(tri)[None]+np.arange(len(v))[:,None,None]*w).reshape(-1,3)
    points=v.reshape(-1,3)
    return Mesh(points,normals(points,tri),np.tile(uv,(len(p),1)),np.repeat(m,w),tri)

def supports(vines,anchor,end,normal,tangent,level):
    q=Model(279)
    for path in vines:
        q.sweep(path,.01045,STEM,[5,4,3][level],light=.791)
    for start,bud,n,t in zip(anchor,end,normal,tangent):
        side=np.cross(t,n)
        elbow=(start+bud)*.5-.024*n
        elbow[2]-=.014
        # The pedicel, sepals and pollen all meet at the petal root.
        q.sweep([start,elbow,bud-.016*n,bud] if level==0 else [start,elbow,bud],
                .0056,STEM,4,light=.837)
        k=(10,7,5)[level]
        ang=np.arange(k)*2*pi/k
        ring=np.outer(np.cos(ang),side)+np.outer(np.sin(ang),t)
        base=bud-.013*n
        rim=bud+.016*ring+.003*n
        center=bud+.018*n
        for i in range(k):
            q.face([base,rim[i],rim[i-1]],STEM,.806)
            a=(ring[i]+ring[i-1])*.5
            q.face([rim[i-1],rim[i],center],POLLEN,.968)
            if level==0:
                q.face([rim[i-1],rim[i],bud+.031*a+.003*n],STEM,.814)
                # Ten short stamens around the pollen disk.
                q.sweep([bud+.01*a+.004*n,bud+.013*a+n*(.015+.006*(i%3)/2)],
                        .0022,POLLEN,3,light=.953)
    return q.finish()

def tiers(d,i,light):
    p,m,*stems=source(d)
    result=[]
    for level,(dist,sections) in enumerate([(5.7,[1,2,3,4,5]),(14,[1,3,5]),(55,[3])]):
        a=blades(p,m,sections)
        ao=light.accessibility(i,a.p,a.n,n=18,radius=.087)
        a.ao=.645+.355*np.clip(ao,0,1)**.756
        result.append((dist,Mesh.cat([a,supports(*stems,level)]).tidy()))
    return result
