"""The walk's local city foundation, corner returns and south-wall promenade.

No source mesh or exported film is modified. Geometry below is packed in the
same meshoptimizer streams as the city and reuses the existing stone layers.
"""
import math
import numpy as np
from reduce import Mesh

HEIGHT = 20.5
DECK = 18.798
CUT = -172.7
CENTER = -168.5


def floor_edge(x):
    return CUT + min(13., max(0., (abs(x)-451.6)*.615))


def align(models):
    """Face the machicolations outwards and keep all 29 curtain modules."""
    south = [p for o in models if o['type']=='R07' for p in o['places']
             if p['name'].startswith('R07 • South retaining wall')]
    assert len(south) == 29
    for p in south:
        p['q'] = [1.,0.,0.,0.]
        p['r'] = [0.,0.,0.]
        p['s'][2] = (HEIGHT - p['p'][2])/27.1625


def street():
    """Clip the paving beneath the masonry. Reserve the dry cut for R17."""
    x = sorted({*(464.*math.cos(math.pi*i/184.) for i in range(185)),
                -451.6,451.6,-8.,8.})
    x = [v for v in x if abs(v)>=8.]
    v, t = [], []
    for a,b in zip(x,x[1:]):
        top = lambda u: 218.005 if (a,b)==(-8.,8.) else -154.+math.sqrt(max(0.,464.**2-u*u))
        off = len(v)
        v.extend([(a,floor_edge(a)+1.),(b,floor_edge(b)+1.),(b,top(b)),(a,top(a))])
        t.extend([(off,off+1,off+2),(off,off+2,off+3)])
    xy=np.asarray(v)
    return Mesh(np.column_stack((xy,np.full(len(xy),-.033))),
                np.tile((0.,0.,1.),(len(xy),1)),xy/3.2,np.full(len(xy),59),t)


def _return(side):
    """Two emphatically short masonry turns, no extra paving past the wall."""
    from orchard import Model
    q=Model(109)
    edge=[(458.64,-160.555),(458.64,-150.),(467.36,-150.),
          (467.36,-165.445),(456.274,-172.22),(451.726,-164.78)]
    coping=[(457.454,-159.889),(457.454,-150.),(468.546,-150.),
            (468.546,-166.111),(456.892,-173.233),(451.108,-163.767)]
    def course(outline,a,b,m):
        p=[((x-464.)*side,y+160.) for x,y in outline]
        if side>0:p.reverse()
        bottom=[(*xy,a) for xy in p]
        top=[(*xy,b) for xy in p]
        for i in range(len(p)):
            q.face([bottom[i-1],bottom[i],top[i],top[i-1]],m)
        q.face(top,m)
        q.face(bottom[::-1],m,.62)
    course(edge,-6.,DECK,78)
    course(coping,.011,1.58,69)
    course(coping,1.86,2.12,63)
    course(coping,DECK-1.61,DECK-1.31,60)
    course(coping,DECK-1.23,DECK-1.06,66)
    for x,y in [(464.,-152.),(464.,-154.7),(464.,-157.4),(464.,-160.1),
                (464.,-162.8),(462.,-165.3),(459.4,-166.9),(457.,-168.4)]:
        q.block((x-464.)*side,y+160.,(DECK+HEIGHT)*.5,1.42,1.61,HEIGHT-DECK+.02,78,.046)
    return q.finish()


def _walkway():
    """One repeated 31.536 m bay with shallow joints cut into damp flagstones."""
    from orchard import Model
    q=Model(6541)
    # Stagger the cross joints. Keep the main slab continuous underneath.
    size=31.536
    for j in range(9):
        steps=np.linspace(-size*.5,size*.5,22)
        if j%2:steps=np.r_[-size*.5,(steps[1:]+steps[:-1])*.5,size*.5]
        for a,b in zip(steps,steps[1:]):
            y=-4.38 + j*(8.76/9.)
            base=[(a+.003,y+.003),(b-.003,y+.003),(b-.003,y+8.76/9.-.003),(a+.003,y+8.76/9.-.003)]
            inner=[(x+u*.018,v+w*.018,DECK) for (x,v),(u,w) in
                   zip(base,[(1,1),(-1,1),(-1,-1),(1,-1)])]
            m=q.rng.choice([209,215,215,216,218,219])
            shade=q.rng.uniform(.83,.99)
            q.face(inner,m,shade)
            for i in range(4):
                q.face([(*base[i-1],18.783),(*base[i],18.783),inner[i],inner[i-1]],m,shade*.77)
    for j in range(12):
        x=(j-5.5)*2.636
        # Slightly proud courses cover the old plain block. The aperture is
        # still over 1.12 m wide, with no new horizontal strip outside.
        for k,(lo,hi,m) in enumerate([(18.776,19.175,60),(19.184,19.572,78),
                                      (19.581,19.969,78),(19.979,20.338,60)]):
            q.block(x,-4.472,(lo+hi)*.5,1.413,1.765,hi-lo,m,.016,q.rng.uniform(.85,.97))
        q.block(x,-4.472,20.402,1.481,1.844,.126,66,.018)
        # The original crown remains the highest point of each tooth.
        q.block(x,-4.472,20.472,1.423,1.776,.054,78,.012)
    return q.finish()


def _dais():
    """Three broad treads entirely inside the existing battlements.

    Local origin is the centre of the south edge, aligned with the opening.
    See dais.js for the matching smooth eye-height interpolation.
    """
    from orchard import Model
    q=Model(7867)
    for level in range(3):
        apron=(2-level)*.56
        half=2.24+apron
        depth=2.745+apron
        bottom=DECK+level*.53/3.
        top=DECK+(level+1)*.53/3.
        q.block(0.,depth*.5,bottom+.061,2.*half-.033,depth-.033,.148,60,.013,.76)
        q.block(0.,depth*.5,top-.041,2.*half-.021,depth-.016,.038,69,.006,.82)
        def tread(a,b,c,d,m):
            q.block((a+b)*.5,(c+d)*.5,top-.0145,b-a-.004,d-c-.004,.029,
                    m,.007,q.rng.uniform(.85,.98))
        # Side and rear treads descend into the same stonework as the floor.
        if level<2:
            back=depth-.56
            for i in range(6):
                a=half*(i/3.-1.)
                tread(a,a+half/3.,back,depth,63 if i%3 else 78)
            for side in (-1.,1.):
                x=side*(half-.28)
                for i in range(3):
                    tread(x-.28,x+.28,back*i/3.,back*(i+1)/3.,78 if i==1 else 63)
        else:
            for i in range(4):
                edge=np.linspace(-half,half,6)
                if i%2:edge=np.r_[-half,.5*(edge[1:]+edge[:-1]),half]
                for a,b in zip(edge,edge[1:]):
                    tread(a,b,depth*i/4.,depth*(i+1)/4.,q.rng.choice((214,215,215,218)))
    return q.finish()


def _outline(i,count,kind):
    """Simplify fine architectural detail at the scale of a distant skyline.

    The roofs and their tips remain the real source geometry. At this range
    the tiny alternating material bands are smaller than a pixel, so collapse
    seams, then give each new triangle one discrete source material.
    """
    from reduce import rawmesh,simple_indexes
    if kind in ('O01','O02'):
        from orchard import trellis,fieldwork,earth
        a=trellis() if kind=='O01' else fieldwork(earth)
    else:
        with rawmesh(i) as data:
            a=Mesh.original(data)
    guard=np.uint8(a.p[:,2]>a.p[:,2].max()-.07)
    if kind=='O02':
        guard[a.p[:,0]<a.p[:,0].min()+.22]=1
        guard[a.p[:,0]>a.p[:,0].max()-.22]=1
    index=simple_indexes(a.t,a.p,count,.019,np.c_[a.n,a.u],
                         [.00043]*3+[.00014]*2,flags=40,protect=guard)
    m=a.m[index]
    face=np.where(m[:,1]==m[:,2],m[:,1],m[:,0])
    # Split only the corners that now need different materials. Keep the
    # original UVs and smooth normals on all unreduced texture boundaries.
    keys=(index.astype('i8')*512+face[:,None]).ravel()
    unique,inverse=np.unique(keys,return_inverse=True)
    src=unique//512
    b=Mesh(a.p[src],a.n[src],a.u[src],unique%512,inverse.reshape(-1,3)).tidy()
    b.ao=a.ao[src][b.src] if a.ao is not None else .827+.134*np.clip(b.n[:,2],0.,1.)
    assert a.p[:,2].max()-b.p[:,2].max()<.29
    assert (np.ptp(b.m[b.t],axis=1)==0).all()
    return b


def _skyline(objs,core,pack):
    # Preserve the towers and orchard roofs all the way to the hill.
    # R07 and R16 retain their wall and doorway profiles at all ranges.
    counts={'R08':384,'T01':690,'T02':188,'T04':290,'T05':430,
            'BG01':1900,'BG06':410,'O01':1020,'O02':1580}
    for obj in objs:
        if obj['k'] not in counts:continue
        group,=obj['groups']
        assert group['passName']=='solid'
        mesh=_outline(obj['i'],counts[obj['k']],obj['k'])
        level,payload=pack(obj,'solid',mesh,1100.)
        assert level['f']<group.get('remote',group['levels'][-1])['f']
        cutoff={'R08':335.,'O01':178.,'O02':183.}.get(obj['k'],315.)
        level.update(bank=0,o=len(core),after=cutoff)
        core.extend(payload)
        group['outline']=level


def populate(objs,core,pack):
    _skyline(objs,core,pack)
    def add(tag,mesh,points,limit):
        instances=[[x,y,0.,0.,0.,0.,1.,1.,1.,1.,1.,1.,1.,1.,{}] for x,y in points]
        obj=dict(i=len(objs),k=tag,props={},groups=[],instances=instances)
        level,payload=pack(obj,'solid',mesh,limit)
        level.update(bank=0,o=len(core))
        core.extend(payload)
        bounds=[mesh.p.min(axis=0).astype(float).tolist(),mesh.p.max(axis=0).astype(float).tolist()]
        obj['groups'].append(dict(passName='solid',bounds=bounds,levels=[level]))
        objs.append(obj)
    for sign in (-1,1):
        add('W01',_return(sign),[(sign*464.,-160.)],800)
    add('W02',_walkway(),[(i*31.536,CENTER) for i in range(-5,1)],68.)
    add('W03',_dais(),[(-107.788,-172.055)],85.)
