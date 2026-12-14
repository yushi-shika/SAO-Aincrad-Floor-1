"""Shared north approach, baked from the static Blender study by orchard_scan.py.
Use the same strip vertices for the visual mesh, route table and visibility.
All calculations are in metres, +Y north. Blender is not needed to relink.
"""
import json
from functools import lru_cache
from pathlib import Path
import numpy as np

PROFILE=json.loads(Path(__file__).with_name('orchard-profile.json').read_text(encoding='utf-8'))
ROAD=np.array(PROFILE['road'])
HEIGHTS=np.array(PROFILE['earth'])
NORTH=740.
JOIN=335.
# First station of the distant road. Its transverse axis is oblique.
SEAM=int(np.flatnonzero(ROAD[:,2,1]>758.8)[0])
HANDOFF=float(ROAD[SEAM,2,1])
TRACK=1.03
SIDE=np.array([.46,1.23,2.75,5.,8.,12.,17.5,22.])
HALF=len(SIDE)+2
OUTER=15
FARMS=[(-10.8,361.7),(21.,390.6),(-43.35,383.)]

def transition(v,start,end):
    a=np.clip((v-start)/(end-start),0.,1.)
    return a*a*(3.-2.*a)

def lane(y):
    return np.interp(y,ROAD[:,2,1],ROAD[:,2,0])

def width(y):
    return np.interp(y,ROAD[:,2,1],(ROAD[:,0,0]-ROAD[:,4,0])*.5)

def earth(x,y):
    """Barycentric interpolation of the study's actual triangular polar fan."""
    x,y=np.asarray(x),np.asarray(y)-PROFILE['cy']
    da=2.*np.pi/PROFILE['n']
    azi=np.arctan2(x,-y)
    i=np.floor(azi/da).astype('i')
    dx=azi-i*da
    j=i-PROFILE['startSector']
    r=np.hypot(x,y)*PROFILE['m']/PROFILE['r']
    s=r*np.cos(dx-.5*da)/np.cos(.5*da)
    k=s.astype('i')
    row=k-PROFILE['startRing']
    if np.any((row<0)|(row>=len(HEIGHTS)-1)|(j<0)|(j>=HEIGHTS.shape[1]-1)):
        raise ValueError('Sample outside the local orchard survey')
    u=s-k
    t=r*np.sin(dx)/np.sin(da)
    wc=np.minimum(t/(k+1),u)
    wd=np.maximum(0.,(t-u*(k+1))/k)
    a,b=HEIGHTS[row,j],HEIGHTS[row+1,j]
    c,d=HEIGHTS[row+1,j+1],HEIGHTS[row,j+1]
    return (1.-u-wd)*a+(u-wc)*b+wc*c+wd*d

def bank(file=None):
    """The local ground no longer depends on the far landscape's file format."""
    return earth

def stations():
    # Include every crest and every road sample. Avoid sub-mm triangles when
    # a site lands almost exactly on the regular half-row subdivision.
    knots=ROAD[:,2,1]
    mid=(knots[1:]+knots[:-1])*.5
    base=np.r_[206.,214.,217.8,218.005,219.,np.arange(222.,312.,6.),
               np.arange(312.,334.,2.),333.5,334.4,334.87,335.,335.37,
               336.,345.,350.,360.,380.,400.,415.,425.,536.,724.,NORTH,
               744.,748.,752.,HANDOFF,HANDOFF+2.,766.,769.,772.,775.,778.,782.]
    points=list(base)
    for y in np.r_[knots,mid]:
        if JOIN<y<HANDOFF-1.4 and min(abs(y-u) for u in points)>.042:
            points.append(y)
    return np.sort(points)

def grid(elevation=earth):
    """An indexed ribbon. The edge vertices are shared between dirt and turf.
    Beyond Y760, sink the dirt under the continuous northern road first.
    The outside grass then returns to the floor over the next 18 metres.
    """
    y=stations()
    cx=lane(y)
    w=width(y)
    dx=np.column_stack((np.full(len(y),TRACK),w,w[:,None]+SIDE))
    local=np.column_stack((cx[:,None]-dx[:,::-1],cx,cx[:,None]+dx))
    margin=np.linspace(0.,1.,OUTER+1)[:-1]
    left=-96.+(local[:,0,None]+96.)*margin
    right=96.+(local[:,-1,None]-96.)*margin
    x=np.column_stack((left,local,right[:,::-1]))
    yy=np.broadcast_to(y[:,None],x.shape)
    assert np.min(np.diff(x,axis=1))>.03
    floor=elevation(x,yy)
    z=floor.copy()
    m=x.shape[1]//2
    # Height of the five profile lines. Their small transverse Y offsets
    # are accounted for before slicing them into axis-aligned cross sections.
    top=np.stack([np.interp(y,a[:,1],a[:,2]) for a in ROAD.transpose(1,0,2)[::-1]],axis=1)
    blend=transition(y,333.5,JOIN)[:,None]
    section=slice(m-2,m+3)
    z[:,section]+=blend*(top-floor[:,section])
    for j,side in ((m-2,-1),(m+2,1)):
        t=SIDE[0]/SIDE[1]
        z[:,j+side]=z[:,j]*(1.-t)+floor[:,j+2*side]*t
    z[:,m-3:m+4]-=.098*transition(y,HANDOFF+.58,HANDOFF+5.8)[:,None]
    overlap=np.maximum(transition(abs(x),77.,93.),transition(yy,761.,779.))
    overlap=np.maximum(overlap,1.-transition(yy,208.,217.65))
    z-=.22*overlap
    xyz=np.stack((x,yy,z),axis=2)
    # Fit the final cross section to the first tilted row of the far
    # terrain. Just one short, buried overlap closes quantisation cracks
    # without laying metres of near-coplanar terrain underneath the ruts.
    k=np.searchsorted(y,ROAD[SEAM,2,1])
    start,end=ROAD[SEAM:SEAM+2,::-1]
    xyz[k,section]=start
    xyz[k+1,section]=start+.09*(end-start)
    xyz[k+1,section,2]-=.049
    return xyz

@lru_cache(1)
def survey():
    # Each item is [northing,x0,z0,...,xN,zN]. Horizontal strips include both
    # grass verges and a little extra beyond the walkable perimeter.
    raw=grid()
    a=raw[(raw[:,0,1]>=JOIN)&(raw[:,0,1]<=HANDOFF-2.),OUTER:-OUTER]
    return np.column_stack((a[:,0,1],a[:,:,[0,2]].reshape(len(a),-1)))

@lru_cache(1)
def foot_profile():
    return np.rint(survey()*1000.)*.001

def height(x,y):
    """The same diagonal and millimetre table as the browser contact plane."""
    data=foot_profile()
    k=np.clip(np.searchsorted(data[:,0],y,side='right')-1,0,len(data)-2)
    a,b=data[k:k+2]
    t=np.clip((y-a[0])/(b[0]-a[0]),0.,1.)
    a,b=a[1:].reshape(-1,2),b[1:].reshape(-1,2)
    mid=(1.-t)*a+t*b
    j=np.clip(np.searchsorted(mid[:,0],x)-1,0,len(a)-2)
    lo,hi=mid[j],mid[j+1]
    diag=(1.-t)*a[j+1]+t*b[j]
    if x>diag[0]:lo=diag
    else:hi=diag
    return float(np.interp(x,[lo[0],hi[0]],[lo[1],hi[1]]))
