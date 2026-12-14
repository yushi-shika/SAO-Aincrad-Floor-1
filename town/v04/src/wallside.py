"""Lightweight joinery and two planted courts visible from the south walk.

All transforms below use the measured 04 house axes. Each piece is shared
between houses; neither their mesh cache nor the street survey is edited.
Call populate(O, objs, core, pack) after adding the rampart.
"""
from collections import Counter, defaultdict
from dataclasses import dataclass
from functools import lru_cache
from math import atan2, cos, hypot, pi, sin
from random import Random
from zlib import crc32

import numpy as np
from orchard import Model
from reduce import raw


# Original 04 material slots, shared with houses, shops and terrace.
BRONZE, PATINA, OAK = 37, 38, 41
WARM, CHESTNUT, LIME, CEDAR, STONE = 60, 62, 63, 65, 66
PORTLAND, BLUE, LOAM = 78, 86, 134
PANES = (67,68,70,71,73,74,79,89)
PLASTER = (61,76,77,82,84,85,88,91)
REAR, LEFT, RIGHT = (0,1), (-1,0), (1,0)
FACES = (REAR, LEFT, RIGHT)
# The six metres of deck depth matter to the most oblique side windows.
EYES = np.array([(x,y,20.418) for y in (-165.15,-171.7)
                 for x in np.linspace(-130.,-83.5,13)])
LIMIT = 139.


@lru_cache
def _survey(index):
    """Recover the plaster planes, number of storeys and built-in glazing."""
    with np.load(raw/f'{index:04d}.npz') as data:
        verts=data['v'][data['t']].astype(float)
        mat=data['m']
    n=np.cross(verts[:,1]-verts[:,0],verts[:,2]-verts[:,0])
    area=np.linalg.norm(n,axis=1)*.5
    n/=np.maximum(2.*area[:,None],1.e-9)
    plaster=np.isin(mat,PLASTER)
    glass=verts[np.isin(mat,PANES)].mean(1)
    walls={}
    for face in FACES:
        d=verts[:,:,:2]@np.asarray(face,dtype=float)
        front=(n[:,:2]@face)>.99999
        mask=front & plaster & (area>31.) & (verts[:,:,2].min(1)<4.15)
        if not mask.any():
            raise ValueError(f'Unknown house geometry {index} {face}')
        plane=float(d[mask].mean())
        eave=float(verts[mask,:,2].max())-.1095
        base=front & (area>12.) & (verts[:,:,2].min(1)<0.)
        basement=float(d[base].mean())
        assert np.ptp(d[mask])<.001 and np.ptp(d[base])<.001
        occupied=np.any((glass[:,:2]@face>plane-.02)&(glass[:,2]>4.3))
        gable=np.any(plaster & (area>9) & (verts[:,:,2].mean(1)>eave)
                     & (d.min(1)>=plane-.001))
        count,step=min(((j,s) for j in range(4,8) for s in (3.161,3.248,3.353)),
                       key=lambda pair:abs(eave-4.12-pair[0]*pair[1]))
        assert abs(eave-4.12-count*step)<.001
        walls[face]=(plane,basement,eave,count,step,bool(occupied),bool(gable))
    return walls


def _pose(x,y,z,a,sx=1.,sy=1.,sz=1.,color=(1.,1.,1.),props=None):
    return [float(x),float(y),float(z),0.,0.,sin(a*.5),cos(a*.5),
            float(sx),float(sy),float(sz),*color,1.,props or {}]


@dataclass
class _House:
    index:int
    name:str
    q:np.ndarray
    yaw:float
    scale:np.ndarray
    bounds:np.ndarray

    @property
    def distance(self):
        x,y,_=self.q
        return hypot(max(-130.-x,x+83.5,0.), y+165.15)

    def frame(self):
        c,s=cos(self.yaw),sin(self.yaw)
        return np.array(((c,s),(-s,c)))


class _Face:
    def __init__(self,house,face,nearby):
        self.house=house
        self.face=face
        spec=_survey(house.index)
        self.plane,self.base,self.eave,self.count,self.step,_,self.gable=spec[face]
        self.half=spec[RIGHT if face==REAR else REAR][0]
        self.yaw=house.yaw+atan2(-face[0],face[1])
        self.sx,self.sy,self.sz=house.scale if face==REAR else house.scale[[1,0,2]]
        c,s=cos(self.yaw),sin(self.yaw)
        self.right=np.array([c,s,0.])
        self.outer=np.array([-s,c,0.])
        self.eyes=(EYES-house.q)@self.outer > self.plane*self.sy+.16
        self.neighbours=[]
        if not np.any(self.eyes):
            return
        # Test trim and shutters against the neighbour in its own unscaled
        # axes. The two eave lines of an attached house can be very close.
        for other in nearby:
            if other is house:
                continue
            if hypot(*(other.q-house.q)[:2])>max(abs(other.bounds[:,:2]).max(),13.)+16.:
                continue
            inv=other.frame()/other.scale[:2,None]
            lo,hi=other.bounds
            u=inv@self.right[:2]*self.sx
            d=inv@self.outer[:2]*self.sy
            t=inv@(house.q-other.q)[:2]
            top=(other.q[2]+hi[2]*other.scale[2]+.12-house.q[2])/self.sz
            self.neighbours.append((*u,*d,*t,lo,hi,top))

    def point(self,u,z,depth=0.,base=False):
        d=(self.base if base else self.plane)+depth
        return self.house.q+self.right*(u*self.sx)+self.outer*(d*self.sy)+(0.,0.,z*self.sz)

    def pose(self,u,z,width=1.,depth=1.,height=1.,base=False):
        return _pose(*self.point(u,z,base=base),self.yaw,
                     self.sx*width,self.sy*depth,self.sz*height)

    def clear(self,u,z,r,depth,base=False):
        d=(self.base if base else self.plane)+depth*.5
        for ax,ay,bx,by,tx,ty,lo,hi,top in self.neighbours:
            if z>top:continue
            x=tx+ax*u+bx*d
            rx=abs(ax)*r+abs(bx)*(.5*depth+.031)
            if x-rx>hi[0] or x+rx<lo[0]:continue
            y=ty+ay*u+by*d
            ry=abs(ay)*r+abs(by)*(.5*depth+.031)
            if y-ry<=hi[1] and y+ry>=lo[1]:return False
        return True


def _nearby(objects):
    result=[]
    for obj in objects:
        for p in obj['places']:
            tag=p['name'].partition(' ')[0]
            if tag not in {'R01','R02','R03','R07','R08','R09','R16','H01',
                           'BG01','BG05','BG06','BG07','BG08','BG09'}:
                continue
            house=_House(obj['number'],p['name'],np.asarray(p['p']),p['r'][2],
                         np.asarray(p['s']),np.array(obj['bounds']))
            if house.distance<LIMIT+33.:
                result.append(house)
    return result


def _exposed(faces,blocks):
    """A conservative view test for each course, sampled across the parapet.

    Only the inner plaster core of other houses can hide an entire course.
    The real roofs, wall trims and eaves are larger, so grazing views retain
    the matching rows even at intermediate positions on the promenade.
    """
    probes=[]
    for face in faces:
        for row in range(face.count):
            z=4.16+(row+.514)*face.step
            for u in (-3.42,0.,3.42):
                probes.append((face,row,face.point(u,z+1.,.21)))
    points=np.asarray([p for _,_,p in probes])
    walls=[]
    for h in blocks:
        if not h.name.startswith(('R01 ','R02 ')):continue
        spec=_survey(h.index)
        rx=spec[RIGHT][0]-.25
        ry=spec[REAR][0]-.25
        walls.append((h,h.frame(),rx*h.scale[0],ry*h.scale[1],
                      h.q[2]+(spec[REAR][2]-.48)*h.scale[2]))
    visited=np.zeros(len(probes),bool)
    for j,eye in enumerate(EYES):
        ids=np.flatnonzero([q.eyes[j] and not visited[i]
                            for i,(q,_,_) in enumerate(probes)])
        if not len(ids):continue
        visible=np.ones(len(ids),bool)
        delta=points[ids]-eye
        for h,frame,rx,ry,top in walls:
            # Slab intersection from eye to probe. Exclude the host house:
            # from its outward half-space the segment ends before its core.
            rel=frame@(eye-h.q)[:2]
            d=delta[:,:2]@frame.T
            d[np.abs(d)<1.e-9]=1.e-9
            a=(-(rx+rel[0]))/d[:,0];b=(rx-rel[0])/d[:,0]
            c=(-(ry+rel[1]))/d[:,1];e=(ry-rel[1])/d[:,1]
            near=np.maximum(np.maximum(np.minimum(a,b),np.minimum(c,e)),0.)
            far=np.minimum(np.minimum(np.maximum(a,b),np.maximum(c,e)),.999)
            visible &= ~((near<far)&(eye[2]+delta[:,2]*near<top))
        visited[ids[visible]]=True
    first={}
    for i,(face,row,_) in enumerate(probes):
        if visited[i] or face.house.distance<34.:
            first[face]=min(first.get(face,face.count),max(0,row-1))
    return first


# Glass, trim stone and optional shutter finish. The two warm panes in the
# source are emissive; a single dim tone is used sparingly on this side.
_WINDOWS = {
    'smoke':(70,PORTLAND,0), 'sky':(67,STONE,0), 'shade':(74,WARM,0),
    'lamp':(79,PORTLAND,0), 'blue':(71,STONE,BLUE), 'wood':(73,LIME,CHESTNUT),
    'slate':(70,WARM,BLUE), 'loft':(71,PORTLAND,0),
}


def _shutter(q,sign,finish,angle,fine):
    start=len(q.p)
    hinge=sign*.638
    x=hinge+sign*.246
    # The panel rests on two iron straps. Rotate around the actual hinge
    # line so that the fastenings and timber stay together.
    q.block(x,.133,0,.486,.075,1.658,finish,light=.87)
    if fine:
        for z in (-.554,.554):
            q.block(x,.178,z,.493,.033,.063,BRONZE,light=.94)
            q.sweep([(hinge,.142,z-.081),(hinge,.142,z+.084)],.036,BRONZE,6)
        for dx in (-.083,.083):
            q.block(x+dx,.171,0.,.015,.014,1.62,BRONZE,light=.75)
    c,s=cos(sign*angle),sin(sign*angle)
    rot=np.array(((c,s,0.),(-s,c,0.),(0.,0.,1.)))
    origin=np.array([hinge,.133,0.])
    q.p[start:]=(np.asarray(q.p[start:])-origin)@rot+origin
    q.n[start:]=np.asarray(q.n[start:])@rot


def _bay(style,fine):
    """One normalized 1.08 by 1.78 m bay. Depth +Y faces away from plaster."""
    pane,stone,shutters=_WINDOWS[style]
    q=Model(81)
    # Glazing, lintel and sill all enter the measured wall. The mild
    # recess and darker top edge keep a legible reveal in open shade.
    q.block(0.,.012,0.,1.102,.072,1.783,pane,light=.75)
    q.block(0.,.092,-.9,1.436,.289,.143,stone,light=.965)
    q.block(0.,.061,.9,1.355,.19,.149,stone,light=.94)
    if fine:
        for side in (-1,1):
            q.block(side*.55,.043,0.,.092,.143,1.711,CHESTNUT,light=.813)
        q.block(0.,.076,0.,.058,.074,1.72,OAK,light=.844)
        q.block(0.,.072,.292,1.06,.091,.068,OAK,light=.84)
        q.block(0.,.021,.788,1.074,.104,.086,BRONZE,light=.635)
        q.block(0.,.051,-.805,1.069,.076,.064,CHESTNUT,light=.74)
        if style in ('blue','sky','lamp'):
            q.block(0.,.094,1.003,1.489,.28,.075,stone,light=.976)
            q.block(0.,.081,-.992,1.27,.247,.064,stone,light=.823)
            for x in (-.417,.417):
                q.block(x,.036,-1.076,.134,.203,.156,stone,light=.73)
    else:
        # At longer range six front-facing strips cost the same twelve
        # triangles as a single solid bar, while keeping the casing readable.
        def trim(x,z,width,height,y,mat):
            a,b=x-width*.5,x+width*.5
            lo,hi=z-height*.5,z+height*.5
            q.face([(a,y,lo),(a,y,hi),(b,y,hi),(b,y,lo)],mat,.821)
        for side in (-1.,1.):
            trim(side*.532,0.,.117,1.701,.076,CHESTNUT)
            trim(0.,side*.79,.99,.104,.081,CHESTNUT)
        trim(0.,0.,.085,1.56,.094,OAK)
        trim(0.,.292,1.017,.092,.109,OAK)
    if shutters:
        angle={'blue':.294,'slate':.151,'wood':.441}[style]
        for s in (-1,1):
            _shutter(q,s,shutters,angle*(1. if s>0 else .763),fine)
    return q.finish()


def _gutter(fine):
    q=Model(292)
    q.sweep([(-4.5,.371,0.),(4.5,.371,0.)],.106,PATINA,9 if fine else 5)
    q.block(0.,.137,.024,9.,.313,.089,BRONZE,light=.81)
    if fine:
        for x in np.linspace(-4.048,4.048,7):
            q.block(float(x),.177,-.072,.105,.451,.079,BRONZE,light=.817)
            q.block(float(x),.013,-.176,.105,.105,.277,PATINA,light=.885)
            q.sweep([(x-.048,.371,0.),(x+.048,.371,0.)],.118,BRONZE,8)
    return q.finish()


def _drain(fine):
    q=Model(344)
    q.sweep([(0.,.415,.222),(0.,.174,.533),(0.,.174,17.603),
             (0.,.371,17.871),(0.,.371,18.)],.087,PATINA,8 if fine else 5)
    for z in ((.904,4.212,7.47,10.784,14.05,17.37) if fine else (4.212,10.784,17.37)):
        q.block(0.,.049,z,.113,.251,.078,BRONZE,light=.77)
        if fine:q.sweep([(0.,.174,z-.049),(0.,.174,z+.049)],.101,BRONZE,7)
    return q.finish()


def _layout(objects):
    """Group the visible, unoccupied bays by shared shape and finish."""
    nearby=_nearby(objects)
    faces=[]
    for house in nearby:
        if not house.name.startswith(('R01 ','R02 ')) or house.distance>LIMIT:
            continue
        for direction,spec in _survey(house.index).items():
            if spec[5]:continue
            face=_Face(house,direction,nearby)
            if face.eyes.any():faces.append(face)
    visible=_exposed(faces,nearby)
    placements=defaultdict(list)
    count=Counter()
    houses=set()
    for face,row0 in visible.items():
        seed=face.house.name+str(face.face)
        g=Random(crc32(seed.encode('utf8')))
        rear=face.face==REAR
        style=g.choice(('blue','wood','slate','wood','blue'))
        spacing=2.76 if rear else 2.43
        bays=(-spacing,0.,spacing) if rear or g.random()<.43 else (-1.61,1.61)
        width=g.uniform(.9,1.075)
        height=g.uniform(.942,1.041)
        present=0
        for row in range(row0,face.count):
            z=4.16+(row+.514)*face.step
            for u in bays:
                if not face.clear(u,z-1.244,.776*width,.265):
                    continue
                shutter=g.random()<(.403 if rear else .263)
                if shutter and face.clear(u,z-1.14,1.17*width,.55):
                    finish=style
                    count['shutters']+=1
                else:
                    finish=g.choices(('smoke','shade','sky','lamp'),weights=(40,27,30,3))[0]
                placements[finish].append(face.pose(u,z,width,1.,height))
                present+=1
        if not present:continue
        houses.add(face.house.name)
        count['windows']+=present
        count['facades']+=1
        if face.gable and face.clear(0.,face.eave+.374,.78,.284):
            placements['loft'].append(face.pose(0.,face.eave+1.42,.837,1.,.714))
            count['gable']+=1
        if row0==0 and face.house.distance<57.:
            for u in (-1.91,1.91):
                if face.clear(u,1.557,.646,.28,True):
                    placements['loft'].append(face.pose(u,2.45,.72,1.,.618,True))
                    count['basement']+=1
        if not face.gable and (rear or g.random()<.41):
            z=face.eave-.284
            if not face.clear(0.,z-.376,face.half,.525):
                continue
            side=g.choice((-1,1))
            for u in (side*(face.half-.444),-side*(face.half-.444)):
                if face.clear(u,.114,.157,.53):
                    placements['gutter'].append(face.pose(0.,z,(face.half*2.-.07)/9.))
                    placements['drain'].append(face.pose(u,0.,1.,1.,z/18.))
                    count['drains']+=1
                    break
    count['houses']=len(houses)
    return placements,count


def _add(objs,core,pack,key,instances,levels):
    """Pack a few template meshes, sharing them across every visible house."""
    props={'wallside':1} if key in ('W11','W12','W13','W14') else {}
    obj=dict(i=len(objs),k=key,props=props,groups=[],instances=instances)
    layers=[]
    for distance,mesh in levels:
        block,payload=pack(obj,'solid',mesh,distance)
        block.update(bank=0,o=len(core))
        core.extend(payload)
        layers.append(block)
    lo=np.min([mesh.p.min(0) for _,mesh in levels],axis=0)
    hi=np.max([mesh.p.max(0) for _,mesh in levels],axis=0)
    obj['groups'].append(dict(passName='solid',bounds=[lo.tolist(),hi.tolist()],levels=layers))
    objs.append(obj)


def populate(O,objs,core,pack):
    """Append local south-facing detail during the ordinary cluster link."""
    if any(obj.get('props',{}).get('wallside') for obj in objs):
        return
    places,count=_layout(O)
    before=len(core)
    for style,instances in sorted(places.items()):
        if style=='drain':key,shape='W13',_drain
        elif style=='gutter':key,shape='W12',_gutter
        else:key,shape='W11',lambda fine:_bay(style,fine)
        _add(objs,core,pack,key,instances,[(41,shape(True)),(174,shape(False))])
    _courtyards(objs,core,pack)
    count['trees']=len(TREES)
    count['packed_bytes']=len(core)-before
    print('Wallside',dict(count),flush=True)
    return dict(count)


# Surveyed grass outlines from two of the Blender study's 167 courtyards.
# These are the two visible below the parapet, safely beyond the street plan.
COURTS = (
    ((-117.046,-151.268),(-108.731,-155.903),(-106.692,-155.603),(-103.136,-149.224),
     (-103.954,-147.332),(-112.269,-142.697),(-114.308,-142.997),(-117.864,-149.376)),
    ((-164.250,-152.629),(-161.016,-155.221),(-159.757,-155.292),(-157.907,-152.985),
     (-158.250,-151.771),(-161.484,-149.179),(-162.743,-149.108),(-164.593,-151.415)),
)
# Mesh id, centre, azimuth, horizontal scale and vertical scale.
TREES = ((10,-111.092,-147.444,1.41,.465,.655),
         (20,-109.836,-153.486,.87,.430,.571),
         (20,-115.477,-150.247,3.13,.259,.444),
         (11,-161.154,-151.437,1.91,.978,1.578))


def _court(shape):
    q=Model(179)
    centre=np.mean(shape,axis=0)
    pts=np.array(shape)-centre
    q.face([(*p,.157) for p in pts],LOAM,.82)
    scale=1.+.264/np.mean(np.linalg.norm(pts,axis=1))
    for j,b in enumerate(pts):
        a=pts[j-1]
        n=max(1,round(np.linalg.norm(a-b)/1.18))
        for i in range(n):
            lo=a+(b-a)*(i/n)
            hi=a+(b-a)*((i+1)/n)
            z=q.rng.uniform(.276,.303)
            rim=(lo*scale,hi*scale,hi,lo)
            top=[(*v,z) for v in rim]
            foot=[(*v,-.086) for v in rim]
            q.face(top,q.rng.choice((LIME,PORTLAND,PORTLAND)),.99)
            for k in range(4):
                q.face([foot[k-1],foot[k],top[k],top[k-1]],WARM,.777)
    return q.finish(),_pose(*centre,0.,0.)


def _courtyards(objs,core,pack):
    from copy import deepcopy
    for shape in COURTS:
        mesh,pose=_court(shape)
        _add(objs,core,pack,'W14',[pose],[(107,mesh)])
    # Reuse the medium and distant crown streams, including their original
    # wind hinges. No high-detail botanical mesh is added to the near tier.
    plants=defaultdict(list)
    for k,x,y,angle,s,h in TREES:
        plants[k].append(_pose(x,y,.121,angle,s,s*.965,h,(.916,.976,.774),
                               {'wallside':1,'limit':113}))
    for k,rows in plants.items():
        source=objs[k]
        groups=deepcopy(source['groups'])
        for part in groups:
            part['levels']=part['levels'][-2:]
            part.pop('remote',None)
        objs.append(dict(i=len(objs),k=source['k'],props={},groups=groups,instances=rows))
    for k,x,y,a,s in ((424,-106.572,-147.699,-.83,1.66),(423,-107.042,-147.422,.52,1.69),
                      (422,-111.192,-145.092,3.07,1.893),(423,-111.81,-144.773,.78,1.39),
                      (424,-111.774,-145.892,4.16,1.432),(422,-110.063,-146.034,.36,1.35),
                      (74,-160.295,-150.832,1.45,1.31),(77,-159.638,-151.456,.47,1.09)):
        objs[k]['instances'].append(_pose(x,y,.133,a,s,s,s,(.946,.939,.768),
                                        {'wallside':1,'limit':89}))
    objs[13]['instances'].append(_pose(-113.291,-154.307,-.047,-.5085,props={'wallside':1,'limit':86}))
