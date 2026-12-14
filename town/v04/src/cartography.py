"""A north-up ink and watercolour plan of the walkable district.

The overview includes the whole city. Four detailed sheets cover the
walking range from the plaza to the rise above the orchard. All five
sheets share one compressed texture. Player state, directions and
names remain live in tourmap.js.

Uses NumPy, OpenCV, Pillow, skia-python and optionally cwebp, plus extract.py data,
the packed catalogue, the shared first-floor field and the traverse.js survey.
Run with --proof to keep draft images in work/v4/cartography only.
"""
from __future__ import annotations
import argparse
from collections import Counter, defaultdict
from contextlib import contextmanager
from dataclasses import dataclass
from functools import lru_cache
import gzip
import json
from math import cos, sin, tan, tau, pi, degrees, atan2, hypot, sqrt, ceil
from pathlib import Path
from random import Random
import re
import shutil
import struct
import subprocess
import sys
import time
import cv2 as cv
import numpy as np
from PIL import Image

SRC = Path(__file__).resolve().parent
WORK = SRC.parents[2] / 'work/v4'
WORLD = WORK / 'district/world'
RAW = WORK / 'raw'
LAB = WORK / 'cartography'
LAB.mkdir(exist_ok=True, parents=True)
# A study can use the parent project's Python environment via a symlink.
shared = (WORK/'py').resolve().parent / 'cartography/lib'
sys.path[:0] = [str(LAB/'lib'), str(shared)]
import skia as sk

cv.setNumThreads(3)
_layout = (SRC/'chartplan.js').read_text().split('export const chartPlan = ',1)[1]
CHART = json.loads(_layout.strip().removesuffix(';'))
REGIONS = CHART['regions']
WEST, NORTH, WIDTH, HEIGHT = REGIONS[0][3:]
SOUTH = NORTH-HEIGHT
PRINT = max(r[2] for r in REGIONS)
RNG = Random(380234)
n = 0
C = None
G = None
P = None
# The ink is a warm, nearly-neutral blue-grey. Leave the strongest marks
# for the silhouetted roof edges, the four pools and the bell tower.
INK = '484d47'
IRON = '374a49'
BROWN = '7e684c'
SEPIA = '99794f'
OCHRE = 'bf9056'
LIGHT = 'fff6d5'
BLEACH = 'fffce8'
COBALT = '446963'
VERD = '5c9185'
PAPER = 'f3e9cb'


def log(*a):
    print(f'{time.monotonic()-start:5.1f}s',*a,flush=True)


@lru_cache(5000)
def rgb(c):
    if isinstance(c, tuple):return c
    return tuple(bytes.fromhex(c))


def mix(c1,c2,u):
    return tuple(round(x+(y-x)*u) for x,y in zip(rgb(c1),rgb(c2)))


def tone(c,k):
    return mix(c,'fff5d3',k) if k>=0 else mix(c,'3d3930',-k)


def blend(col):
    return mix(RNG.choice(col),RNG.choice(col),RNG.uniform(.04,.42))


@lru_cache(22000)
def paint(col, width=0, opacity=1., dash=None):
    a=sk.Paint(Color=sk.ColorSetARGB(round(255*opacity),*rgb(col)),AntiAlias=True)
    if width:
        a.setStyle(sk.Paint.kStroke_Style)
        a.setStrokeWidth(width)
        a.setStrokeJoin(sk.Paint.kRound_Join)
        a.setStrokeCap(sk.Paint.kRound_Cap)
    if dash:
        a.setPathEffect(sk.DashPathEffect.Make(dash,0))
    return a


def line(a,b,col=INK,width=.11,alpha=1.):
    C.drawLine(a[0],a[1],b[0],b[1],paint(col,width,alpha))


def path(points,close=True):
    if isinstance(points[0],list):points=list(map(tuple,points))
    return sk.Path().addPoly(points,close)


def trace(points,col=INK,width=.11,alpha=1.,close=False,dash=None):
    C.drawPath(path(points,close),paint(col,width,alpha,dash))


def poly(points,col,ink=None,width=.11,alpha=1.,opacity=1.):
    p=path(points)
    if col:C.drawPath(p,paint(col,0,alpha))
    if ink:C.drawPath(p,paint(ink,width,opacity))


def box(x,y,width,height,col,ink=None,edge=.11,alpha=1.,opacity=1.):
    rect=sk.Rect.MakeXYWH(x-width*.5,y-height*.5,width,height)
    if col:C.drawRect(rect,paint(col,0,alpha))
    if ink:C.drawRect(rect,paint(ink,edge,opacity))


def dot(x,y,r,col,ink=None,width=.1,alpha=1.,opacity=1.):
    if col:C.drawCircle(x,y,r,paint(col,0,alpha))
    if ink:C.drawCircle(x,y,r,paint(ink,width,opacity))


def ring(x,y,r,col,width=.11,alpha=1.,dash=None):
    C.drawCircle(x,y,r,paint(col,width,alpha,dash))


def polar(r,a,x=0.,y=0.):
    return x+cos(a)*r,y+sin(a)*r


def arc(r,a,b,x=0.,y=0.,count=None):
    n=count or max(4,ceil(abs(b-a)*sqrt(r)*3.49))
    return [polar(r,a+(b-a)*i/n,x,y) for i in range(n+1)]


def spoke(r,s,a,col,width=.08,alpha=1.,x=0.,y=0.):
    line(polar(r,a,x,y),polar(s,a,x,y),col,width,alpha)


def disk(r,s,a,b,col,ink=None,width=.08,alpha=1.):
    poly(arc(s,a,b)+arc(r,b,a),col,ink,width,alpha)


def ngon(x,y,r,count,phase=0.):
    return [polar(r,phase+tau*i/count,x,y) for i in range(count)]


@contextmanager
def pose(x=0.,y=0.,a=0.,sx=1.,sy=1.):
    C.save()
    C.translate(x,y)
    if a:C.rotate(degrees(a))
    if sx!=1. or sy!=1.:C.scale(sx,sy)
    try:yield
    finally:C.restore()


@contextmanager
def clip(points):
    C.save()
    C.clipPath(path(points),True)
    try:yield
    finally:C.restore()


def clipped(x,y,pad=20.):
    return x<WEST-pad or x>WEST+WIDTH+pad or y>NORTH+pad or y<SOUTH-pad


@dataclass
class Placement:
    tag:str
    name:str
    mesh:int
    x:float
    y:float
    z:float
    a:float
    sx:float
    sy:float
    sz:float

    def local(self):
        return pose(self.x,self.y,self.a,self.sx,self.sy)

    def xy(self,u,v):
        return (self.x+u*self.sx*cos(self.a)-v*self.sy*sin(self.a),
                self.y+u*self.sx*sin(self.a)+v*self.sy*cos(self.a))


class Geography:
    def __init__(self):
        self.tags=defaultdict(list)
        src=json.loads(gzip.decompress((WORLD/'catalogue.bin').read_bytes()))
        assert src['revision']==4
        from layout import scene_layout
        original=scene_layout(RAW)['objects']
        # The open shelter borrows a few market props. Match the full
        # appended transform sequence to the same recipe that placed them.
        from mileposts import provisions
        bench=defaultdict(list)
        for i,xyz,a,s in provisions():
            assert original[i]['type'] in ('S03','S04','S05')
            bench[i].append([*xyz,0.,0.,sin(a/2),cos(a/2),s,s,s,1.,1.,1.,1.])
        self.names={o['number']:o['id'] for o in original}
        wanted=set('R01 R02 R03 R04 R05 R06 R07 R08 R09 R14 R15 R16 R17 R18 R19 A01 A02 A11 '
            'V01 V02 V03 V06 S01 BG01 BG04 BG05 BG06 BG08 T03 T05 C03 F02 P05'.split())
        for ob in src['objects']:
            idx=ob['i']
            # Procedural buildings and shop signs follow the last source mesh.
            if idx>=len(original) or ob['k'].startswith('O') or ob['k']=='V05':continue
            positions=original[idx]['places']
            rows=[p for p in ob['instances'] if not (p[14].get('orchard') or p[14].get('wallside'))]
            if idx in bench:
                extra=rows[len(positions):]
                assert len(extra)==len(bench[idx]), (idx,len(extra))
                assert all(p[14]=={'limit':29.} and np.allclose(p[:14],wanted_pose,rtol=0.,atol=1.e-5)
                           for p,wanted_pose in zip(extra,bench[idx],strict=True)), idx
                rows=rows[:len(positions)]
                assert all(np.allclose(p[:3],pt['p'],rtol=0.,atol=1.e-4)
                           for pt,p in zip(positions,rows,strict=True)), idx
            assert len(positions)==len(rows)
            for pt,p in zip(positions,rows):
                # Mesh sharing changes group names for some trees and turrets.
                # Position and orientation come from the live walk's catalogue.
                name=pt['name']
                tag=name.split()[0]
                if tag not in wanted or clipped(p[0],p[1],36.):continue
                assert max(abs(a-b) for a,b in zip(pt['p'],p[:3]))<1.e-4
                a=2.*atan2(p[5],p[6])
                item=Placement(tag,name,idx,*p[:3],a,*p[7:10])
                self.tags[tag].append(item)
        script=(SRC/'traverse.js').read_text()
        text=script.split('function survey()')[1]
        body=text.split('return ',1)[1].rsplit('}',1)[0].strip()
        data=json.loads(re.sub(r',(\s*[\]}])',r'\1',re.sub(r'(\w+):',r'"\1":',body)))
        points=lambda a:list(zip(*[iter([v*.001 for v in a])]*2))
        self.outline=points(data['outline'])
        self.course=[(a[(len(a)-1)//2]*.001,a[0]*.001) for a in data['orchard']]
        self.bodies=defaultdict(list)
        self.discs=defaultdict(list)
        for tag,*p in data['bodies']:self.bodies[tag].append(points(p))
        for tag,*a in data['discs']:self.discs[tag].append([k*.001 for k in a])
        self.thresholds=[(axis,*[v*.001 for v in a]) for axis,*a in data['thresholds']]
        assert len(self.discs['basin'])==4 and len(self.bodies['stall'])==12
        assert len(self.tags['A11'])==48 and len(self.tags['R03'])==80
        assert all(min(hypot(p.x-x,p.y-y) for x,y,r in self.discs['basin'])<.001
                   for p in self.tags['T03'])

    def items(self,kinds):
        return [p for k in kinds.split() for p in self.tags[k]]


@lru_cache
def roof_source(idx):
    """Measure eaves and ridge endpoints from the sloping faces of a house."""
    d=RAW/f'{idx:04d}.npz'
    with np.load(d) as mesh:
        pts=mesh['v'][mesh['t']].astype('d')
    area=abs(np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0])[:,2])*.5
    raised=pts[:,:,2].min(1)>13
    sloping=np.ptp(pts[:,:,2],axis=1)>.69
    main=pts[(area>4.)&raised&sloping].reshape(-1,3)
    assert len(main) in (12,18),(idx,len(main))
    eave=main[:,2].min()
    ridgeline=np.unique(main[main[:,2]>eave+.5],axis=0)
    assert len(ridgeline)==2,(idx,ridgeline)
    longitudinal=bool(abs(ridgeline[1,1]-ridgeline[0,1])>1.)
    x,y,z=main.min(0);u,v,h=main.max(0)
    span=max(np.ptp(ridgeline[:,:2],axis=0))
    # Actual dormer ridge points and cap positions, also shared across instances.
    ped=pts[(area>.7)&(area<3.8)&sloping&raised]
    dormers=[]
    for tri in ped:
        a,b,c=tri.min(0);l,r,t=tri.max(0)
        if r-b>2.5 and -5.5<b<-3.25:
            centre=tri[tri[:,2].argmax(),0]
            p=tuple(round(float(q),2) for q in (centre,b,r,l-a))
            if p not in dormers:dormers.append(p)
    # The decorative brick stacks have a flat stone cap and a flashing lip.
    pots=[]
    for tri in pts[(area>.17)&(area<.8)&(np.ptp(pts[:,:,2],axis=1)<.001)&raised]:
        a,b,c=tri.min(0);l,r,t=tri.max(0)
        cx,cy=(a+l)*.5,(b+r)*.5
        if c>h-2.2 and .7<l-a<1.35 and .69<r-b<1.32 and abs(cy)<1.61:
            p=tuple(round(float(q),2) for q in (cx,cy))
            if p not in pots:pots.append(p)
    return tuple(map(float,(x,y,u,v,z,h,span)))+(longitudinal,dormers,pots)


@lru_cache
def survey_field():
    from marches import Field,SOURCE
    # Work from the same surveyed field as the renderer. The new play model
    # has no log-polar mountain backdrop or separate legacy orchard terrace.
    with np.load(SOURCE) as data:
        return Field({k:data[k] for k in ('N','M','R','CY','z','rgb','near','road_west','road_east','road_plain')})


def relief(res=3):
    field=survey_field()
    x=(np.arange(res*WIDTH,dtype='f')+.5)/res+WEST
    y=NORTH-(np.arange(res*HEIGHT,dtype='f')+.5)/res
    z=np.empty((len(y),len(x)),dtype='f')
    for j in range(0,len(y),104):
        z[j:j+104]=field.lookup(x[None,:],y[j:j+104,None])(field.z)
    return z


def terrain():
    # Soft elevation wash outside the ramparts, with real contour intervals.
    res=3
    z=relief(res)
    assert np.isfinite(z).all()
    z=cv.GaussianBlur(z,(0,0),1.85)
    # Layered, irregular watercolour washes soften the grass at the scale
    # of the entire sheet. Their edges are not additional property lines.
    C.clear(sk.ColorSetARGB(255,*rgb('dfdfb0')))
    source=np.random.default_rng(741078)
    h,w=HEIGHT,WIDTH
    def noise(scale):
        a=source.standard_normal((round(h/scale),round(w/scale)),dtype='f')
        return cv.resize(a,(w,h),interpolation=cv.INTER_CUBIC)
    wash=noise(96.)*.68+noise(41.)*.33+noise(21.)*.177+noise(7.)*.071
    for k in range(-5,6):
        field=wash if k>=0 else -wash
        mask=(field>abs(k)*.218+.04).astype('uint8')
        contours,_=cv.findContours(mask,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)
        for q in contours:
            if len(q)<6 or cv.contourArea(q)<13:continue
            a=cv.approxPolyDP(q,.63,True).reshape(-1,2)
            pts=[(WEST+x,NORTH-y) for x,y in a.tolist()]
            poly(pts,'90a666' if k>=0 else 'f4d9a4',alpha=.088)
    # Elevation bands are drawn as tinctures instead of raster hill shading.
    for j in range(1,18):
        contours,_=cv.findContours((z>j*.5).astype('B'),cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)
        for q in contours:
            if len(q)<8 or cv.contourArea(q)<150:continue
            a=cv.approxPolyDP(q,1.21,True).reshape(-1,2)
            pts=[(WEST+x/res,NORTH-y/res) for x,y in a.tolist()]
            poly(pts,'a2b476',alpha=.034)
            trace(pts,'847f58',.076 if not j%4 else .052,.38 if not j%4 else .233,True,(1.37,.87))
    # Uniform light paper within the actual curve of the defensive wall.
    dot(0,-154,464,'e9dab8')
    for i in range(1450):
        x=RNG.uniform(WEST,WEST+WIDTH);y=RNG.uniform(-135,NORTH)
        if hypot(x,y+154)<462:continue
        for _ in range(RNG.randint(4,16)):
            u=x+RNG.gauss(0,3.8);v=y+RNG.gauss(0,1.9)
            line((u,v),(u+RNG.uniform(.27,.81),v+RNG.uniform(.04,.38)),'80834f',.094,.48)


def lanes():
    # Plot edges are rebuilt between neighbouring houses in each measured band.
    # Their winding gaps remain distinct from the three broad processional roads.
    g=Random(5386)
    radii=[78.44,90.49,104.58,118.76,135.,151.,169.,188.,208.,237.,265.,295.,322.,355.,386.,418.]
    blocks=defaultdict(list)
    for p in G.items('R01 R02'):
        r=hypot(p.x,p.y)
        band=min(range(len(radii)),key=lambda i:abs(radii[i]-r))
        blocks[band].append(p)
    for band,places in blocks.items():
        r=radii[band]
        lo=(r+radii[band-1])*.5 if band else 70.41
        hi=(r+radii[band+1])*.5 if band+1<len(radii) else r+15
        gutter=min(3.07,(hi-lo)*.162)
        for p in places:
            # The city mask matters only at the last few lots. Local clips
            # avoid allocating a full-sheet antialias mask for every stroke.
            border=hypot(p.x,p.y+154.)>432.
            if border:
                C.save()
                angle=atan2(p.y+154.,p.x)
                wedge=[(0.,-154.)]+arc(464.,angle-.12,angle+.12,0.,-154.,28)
                C.clipPath(path(wedge),True)
            a=atan2(p.y,p.x)
            half=(5.58*p.sx+.612)/r
            inner=lo+gutter*.5;outer=hi-gutter*.5
            if band>5 and hypot(*polar(outer,a,0,154))>458:outer=lo+(hi-lo)*.596
            disk(inner,outer,a-half,a+half,RNG.choice(['d4caac','dcc49e','b9c5a0','c5ba92','d7b991']),
                 'a18460',.068,.46)
            if outer-r>7.91:
                mids=r+5.44*p.sy
                if mids<outer-.8:
                    disk(mids,outer-.21,a-half+.001,a+half-.001,
                         RNG.choice(['c9b786','adba81','d6c896','a9ac78']),alpha=.51)
                    trace(arc(mids,a-half,a+half),BROWN,.09,.57)
                    # Fine pairs of engraved strokes in the soft washes behind
                    # the houses. None of these marks represents an obstacle.
                    portion=g.uniform(.14,.37)
                    if g.random()<.5:l,h=a-half*.84,a-half*(.84-1.96*portion)
                    else:l,h=a+half*(.84-1.96*portion),a+half*.84
                    for i in range(int((outer-mids)/.436)):
                        t=mids+.232+.436*i
                        trace(arc(t,l,h),g.choice(['877545','6f8350']),.077,.51)
                    for k in range(g.randint(7,18)):
                        b=g.uniform(a-half*.81,a+half*.81)
                        t=g.uniform(mids+.31,outer-.43)
                        if t>mids:
                            q=g.uniform(.24,.79)
                            spoke(t,t+q*.57,b,'8d8b59',.105,.593)
                            trace(arc(t,b,b+q/r),'78804c',.072,.61)
            for dist in (lo,hi):
                trace(arc(dist,a-half*1.074,a+half*1.074),PAPER,gutter*.915,.62)
            for _ in range(2):
                alpha=a+RNG.uniform(-half*.79,half*.79)
                t=RNG.uniform(outer-.8,outer)
                trace(arc(t,alpha,alpha+RNG.uniform(.51,1.83)/t),BROWN,.071,.59)
            # Thin, individual easements. Never paint over neighbouring roofs.
            spoke(inner,outer,a-half,'887349',.081,.415)
            if border:C.restore()
    for i in range(2000):
        x,y=RNG.uniform(-462,462),RNG.uniform(-162,307)
        if hypot(x,y)<69 or hypot(x,y+154)>451:continue
        a=atan2(y,x)
        trace(arc(hypot(x,y),a,a+RNG.uniform(.002,.017)),SEPIA,.063,.33)


def roads():
    # The survey preserves all the varying thresholds and individual setbacks.
    # Keep the pale central paper continuous through the gates.
    with pose(0,0,0):
        box(0,0,565,18.35,'f2e7c8',BROWN,.14)
        box(0,142,30.28,151,'f2e7c8',BROWN,.14)
        box(0,276.,11.89,118.,'f1e4c6',BROWN,.14)
    # Beyond the abutment the walkable grass is wider than the gravel.
    with clip([(-295.,335.),(295.,335.),(295.,-90.),(-295.,-90.)]):
        poly(G.outline,'fbf1d5','967d56',.168)
    for a,half,far in [(0.,15.14,218.),(pi*.5,8.86,279.),(-pi*.5,8.86,279.)]:
        with pose(a=a):
            m=half*.724
            for side in (-1,1):
                h=.5*(far-66.4)
                x=side*(half+m)*.5
                box(x,far-h,(half-m),2*h,'e2d0ad')
                line((side*m,66.4),(side*m,far),BROWN,.154)
                line((side*(m+.36),66.4),(side*(m+.36),far),SEPIA,.076,.8)
                line((side*(m-.194),66.4),(side*(m-.194),far),BLEACH,.22)
                for j in range(int(2*h/1.06)):
                    y=66.4+1.06*j
                    line((side*(m+.36),y),(side*half,y),SEPIA,.058,.53)
                for k in range(1,3):
                    u=side*(m+(half-m)*k/3)
                    line((u,66.4),(u,far),BROWN,.06,.58)
            for j in range(int((far-66)*.91)):
                y=66.9+j*1.095
                for side in (-1,1):
                    x=side*RNG.uniform(m*.417,m*.961)
                    line((x,y),(x*.916,y),SEPIA,.068,.39)
            for _ in range(int((far-66)*1.9)):
                x=RNG.uniform(-m,m);y=RNG.uniform(67.,far)
                line((x,y),(x+RNG.uniform(.11,.58),y+RNG.uniform(-.13,.13)),BROWN,.077,.247)
    # At print scale every other course of bridge.py's 46 staggered rows can
    # be retained, together with the paired strips and the four gulley covers.
    g=Random(449)
    for p in G.items('R15'):
        with p.local():
            w=(15.14 if abs(p.a)<.1 else 8.86)*.704
            h=11.92
            for side in (-1,1):
                for x in (.171,w-.781,w-.514,w):
                    line((side*x,0),(side*x,h),SEPIA,.067,.489)
                for j in range(2):
                    x=side*(w-.273);y=h*(.236+j*.5)
                    box(x,y,.473,.251,'736044',INK,.054)
                    for i in range(3):box(x-.128+i*.126,y,.053,.201,'dfc18c')
            for row in range(23):
                y=h*row/23;dy=h/23
                for side in (-1,1):
                    line((side*.171,y),(side*w,y),SEPIA,.049,.288)
                    count=round((w-.954)/g.uniform(.821,1.141))
                    for i in range(count):
                        x=side*(.171+(i+.43*(row%2)+g.uniform(-.13,.13))*(w-.954)/count)
                        line((x,y),(x,y+dy),SEPIA,.045,.329)
                        if g.random()<.13:
                            line((x,y+.091),(x+.603*side,y+.091),LIGHT,.106,.8)
    for ew,side,along,half,height in G.thresholds:
        with pose(along if ew else side,side if ew else along,0 if ew else pi*.5):
            box(0,0,half*2,.426,'e0c89f',BROWN,.097)
    for a in G.bodies['hedge']:
        poly(a,'a6b379','777b51',.104)
    for tag in ('rail','cart','stall','tree','bench'):
        for a in G.bodies[tag]:poly(a,'ad926b','735d45',.11,.6)

# Upstairs. The main reflected highlight comes from the north-west.
ROOF=['668889','668889','729794','809893','739390','88a09a','6e8186',
      '698581','738f86','618080','7d928d','9aa499','718489','5b8583']
BRICK=['bb7b58','c4805f','bf8965','aa7957','b97554','b78366','aa7358']
SLATE=['89948c','8c9690','758991','929287','899893','8c9486']


def shade_polygon(points,depth,opacity=1.):
    x=.14*depth;y=-.194*depth
    cloud=points+[(u+x,v+y) for u,v in points]
    hull=cv.convexHull(np.array(cloud,dtype='f')).reshape(-1,2).tolist()
    poly(hull,'594f3e',alpha=.197*opacity)
    trace(hull,'695f49',.085,.43*opacity,True)
    # Copperplate hatching stays in world coordinates across adjoining lots.
    # Clip the strokes to the swept outline so they never cross a lit street.
    with clip(hull):
        lo=min(u for u,v in hull);hi=max(u for u,v in hull)
        least=int(min(u+v for u,v in hull)*2.4)
        most=int(max(u+v for u,v in hull)*2.4)+1
        for key in range(least,most):
            f=key/2.4
            line((lo,f-lo),(hi,f-hi),'645440',.062,.424*opacity)
    edge=points+[(u+x*.43,v+y*.43) for u,v in points]
    poly(cv.convexHull(np.array(edge,dtype='f')).reshape(-1,2).tolist(),'524538',alpha=.179*opacity)


def shade_disc(x,y,r,z):
    shade_polygon(ngon(x,y,r,36),z)
    dot(x+.42,y-.64,r*1.062,'5f5039',alpha=.312)


def shadows():
    for p in G.items('R01 R02 R03'):
        x,y,u,v,z,h,*_=roof_source(p.mesh)
        shade_polygon([p.xy(x,y),p.xy(u,y),p.xy(u,v),p.xy(x,v)],(z+.129*(h-z))*p.sz)
    for p in G.items('R04'):
        r=12 if abs(p.x)<1 else 8.529
        shade_polygon([p.xy(-r,-3.2),p.xy(r,-3.2),p.xy(r,3.2),p.xy(-r,3.2)],21.2)
    for p in G.items('R07'):
        shade_polygon([p.xy(-16,-4.62),p.xy(16,-4.62),p.xy(16,4.82),p.xy(-16,4.82)],25.)
    for p in G.items('R08 R09 R05 R16'):
        if p.mesh==419:
            shade_polygon([p.xy(-31,-4.62),p.xy(31,-4.62),p.xy(31,4.82),p.xy(-31,4.82)],25.)
        else:shade_disc(p.x,p.y,3.72*p.sx,26.*p.sz)
    for p in G.items('BG01 BG05 BG06'):
        shade_disc(p.x,p.y,{'BG01':22.6,'BG05':8.61,'BG06':4.19}[p.tag],31.)
    for p in G.items('BG08'):
        shade_polygon([p.xy(-12.21,-1),p.xy(12.21,-1),p.xy(12.21,20),p.xy(-12.21,20)],18.2)
    for p in G.items('A11'):
        shade_polygon([p.xy(-3.07,-1.3),p.xy(3.07,-1.3),p.xy(3.54,6.8),p.xy(-3.54,6.8)],12.61,.79)


def roof_tint(base,angle,flat):
    sun=.794*sin(angle)-.608*cos(angle)
    return tone(base,(.263 if sun>0 else .414)*sun*flat)


def slope(points,tint,sunlight,distance,g):
    # Course lines follow the eaves. Each facet has a separate wash and
    # isolated flecks of dry brush, never a photograph or repeating texture.
    col=roof_tint(tint,sunlight,1.)
    poly(points,col)
    q,r,t,u=points
    def lerp(a,b,k):
        return a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k
    count=max(3,round(distance/g.uniform(.476,.623)))
    for j in range(1,count):
        at=(j+g.uniform(-.084,.084))/count
        a,b=lerp(q,u,at),lerp(r,t,at)
        start=g.uniform(.0,.41)
        end=g.uniform(.54,1.)
        if j%3!=1:start,end=0.,1.
        line(lerp(a,b,start),lerp(a,b,end),IRON,.066,.431)
        if j%3==1:
            p,s=lerp(q,u,at+.014),lerp(r,t,at+.014)
            line(lerp(p,s,.127),lerp(p,s,end),LIGHT,.063,.572)
        # Short, staggered end joints and light chips at the tile edges.
        for _ in range(1+(j%2)):
            x=g.uniform(.0,1.)
            m=lerp(a,b,x)
            n=lerp(lerp(q,u,min(1,at+1/count)),lerp(r,t,min(1,at+1/count)),x)
            line(m,n,IRON,.06,.36)
    # Accentuate sill shadow and copper edging immediately inside the hip.
    line(q,r,IRON,.199,.684)
    line(lerp(q,u,.041),lerp(r,t,.041),BLEACH,.083,.716)
    if q!=u:
        line(q,u,IRON,.108,.921)
        line(lerp(q,r,.014),lerp(u,t,.014),LIGHT,.053,.592)
    line(r,t,INK,.099,.846)


def spire(x,y,r,g,colour=None,facets=10,detail=True):
    dark=colour or g.choice(['4d7f77','6a8f86','558479','537e7c'])
    angle=tau/facets;phase=.5*angle
    dot(x+.16,y-.19,r+.128,INK,alpha=.5)
    poly(ngon(x,y,r*1.048,facets,phase),PAPER,IRON,.147 if detail else .095)
    v=ngon(x,y,r*.94,facets,phase)
    for i in range(facets):
        a=i*angle+phase
        p=v[i];q=v[(i+1)%facets]
        col=roof_tint(dark,a+angle*.5,1.18)
        poly([p,q,(x,y)],col,IRON,.061,1.,.83)
        if detail:
            line((x,y),p,LIGHT,.045,.47)
    if detail:
        for factor in [.728,.491,.337]:
            trace(ngon(x,y,r*factor,facets,phase),IRON,.086,.713,True)
    dot(x,y,max(.122,r*.131),'d5a75a',INK,.096)
    dot(x-r*.032,y+r*.049,max(.042,r*.046),BLEACH)


def house(p,g):
    x,y,u,v,z,h,span,along,dormers,pots=roof_source(p.mesh)
    if p.tag=='R03':
        chance=.243
    elif p.tag=='R01':chance=.188
    else:chance=.211+.07*sin(.023*p.x+.052*p.y)
    dye=g.random()
    tint=g.choice(BRICK if dye<chance else (SLATE if dye<chance+.167 else ROOF))
    tint=tone(tint,g.uniform(-.073,.062))
    with p.local():
        w=u-x;d=v-y;cy=(y+v)*.5
        # Narrow gutter between neighbouring properties.
        box(0,cy,w+.12,d+.176,'796445',INK,.145)
        a,b,c,f=(x,y),(u,y),(u,v),(x,v)
        if along:
            l=(0.,cy-.5*span);r=(0.,cy+.5*span)
            slope([f,a,l,r],tint,p.a+pi,w*.5,g)
            slope([b,c,r,l],tint,p.a,w*.5,g)
        else:
            l=(-.5*span,0.);r=(.5*span,0.)
            slope([a,b,r,l],tint,p.a-pi*.5,d*.5,g)
            slope([c,f,l,r],tint,p.a+pi*.5,d*.5,g)
            if span<w-.044:
                slope([f,a,l,l],tint,p.a+pi,(w-span)*.5,g)
                slope([b,c,r,r],tint,p.a,(w-span)*.5,g)
        trace([a,b,c,f],IRON,.154,.92,True)
        # The pen marks along the ridge alternate between brass and old lime.
        line(l,r,IRON,.359)
        line(l,r,'d6b67d' if g.random()<.217 else 'eadbb2',.169)
        for j in range(round(span/.968)):
            t=(j+.5)*.968/span
            mx=l[0]*(1-t)+r[0]*t;my=l[1]*(1-t)+r[1]*t
            if along:line((mx-.14,my),(mx+.14,my),INK,.071)
            else:line((mx,my-.14),(mx,my+.14),INK,.071)
        # The little roof lights use their actual pediment locations.
        for vx,lo,hi,w in dormers:
            pts=[(vx-w,lo),(vx+w,lo),(vx,hi)]
            poly([(mx+.32,my-.36) for mx,my in pts],INK,alpha=.524)
            poly(pts,tone(tint,.29),IRON,.115)
            poly([(vx,lo),(vx+w,lo),(vx,hi)],tone(tint,-.258))
            line((vx,lo),(vx,hi),LIGHT,.105)
            box(vx,lo-.139,w*1.88,.273,LIGHT,IRON,.114)
        for cx,cy in pots:
            x0=.45*cos(p.a)-.602*sin(p.a)
            y0=-.45*sin(p.a)-.602*cos(p.a)
            box(cx+x0,cy+y0,1.21,1.19,INK,alpha=.617)
            box(cx,cy,1.093,.936,'dfbf93',IRON,.154)
            for t in [-.216,.216]:
                dot(cx+t,cy,.158,'564434')
            line((cx-.508,cy+.355),(cx+.462,cy+.355),BLEACH,.113)
        model=int(re.search(r'maison \d+-(\d+)',G.names[p.mesh]).group(1))
        if p.tag!='R02' and model%6 in (1,3):
            spire(4.211,-3.846,1.313,g,'57736d',8,False)
        if p.tag=='R03':
            # The shopfront projects a fraction past the street-facing eave.
            line((x+.31,y-.22),(u-.32,y-.22),'684c30',.19)
            for t in (-3.22,0.,3.22):
                line((t-1.237,y-.237),(t+1.222,y-.237),LIGHT,.115)


def homes():
    places=G.items('R02 R01 R03')
    g=Random(9201)
    for p in sorted(places,key=lambda p:(p.tag=='R03',p.sz*roof_source(p.mesh)[5])):
        if not clipped(p.x,p.y,17):house(p,g)
    for p in G.items('R14'):
        with p.local():
            tint=g.choice(['a1543f','c3934b','637965'])
            for x in (0.,3.223):
                box(x+.13,-5.768,2.87,1.741,'5e4b3c',alpha=.58)
                awning(x,-5.539,2.811,1.588,tint,9)


def awning(x,y,w,h,col,folds=11):
    box(x,y,w,h,LIGHT)
    for j in range(0,folds,2):
        u=x-w*.5+w*(j+.5)/folds
        box(u,y,w/folds,h,col)
        line((u-w/(folds*2),y-.5*h),(u-w/(folds*2),y+.5*h),IRON,.063,.7)
    box(x,y-.322*h,w,.36*h,'714d32',alpha=.235)
    line((x-w*.5,y+.154*h),(x+w*.5,y+.154*h),BLEACH,.128,.78)
    box(x,y,w,h,None,INK,.123)

def paving():
    # The court is laid in 32 fans. Surface zones and pitches follow paving.py.
    # Fine joints are deliberately quieter than a curb, column or bench.
    dot(0,0,58.46,'f9eed1')
    zones=[(8.93,11.7,6,1),(11.70,12.33,2,2),(12.33,16.92,12,0),
           (16.92,17.20,1,2),(17.20,25.,23,0),(25.,25.67,2,1),
           (25.67,25.92,1,2),(25.92,37.74,31,0),(37.74,38.15,1,1),
           (38.15,45.83,22,0),(45.83,46.49,2,2),(46.49,49.38,7,1),
           (49.38,56.82,21,0),(56.82,57.31,1,2),(57.31,59.71,5,1)]
    for lo,hi,rows,style in zones:
        r=.5*(lo+hi)
        if style:
            ring(0,0,r,'e4c298' if style==1 else 'b78c5e',hi-lo,.68)
            for d in (lo,hi):ring(0,0,d,'907456',.104,.88)
        for j in range(0,rows,2):
            t=lo+(hi-lo)*j/rows
            ring(0,0,t,'aa8f65',.046,.401)
            count=max(16,round(t*tau/1.22))
            for k in range(count):
                if RNG.random()<.26:continue
                a=tau*(k+(j%4)*.28)/count
                spoke(t,t+(hi-lo)*2/rows,a,'977549',.051,.36)
    for i in range(32):
        a=i*tau/32;b=a+tau/32
        if i%2:
            for lo,hi in [(17.22,24.89),(26.,37.68),(38.26,45.72),(49.45,56.61)]:
                disk(lo,hi,a,b,'c8ac81',alpha=.119)
        # Major cut-stone seams radiate out from the stair.
        spoke(9.03,58.67,a,'aa8051',.145 if not i%4 else .089,.853)
        if not i%2:
            for t,s in [(9.,16.92),(17.22,25.),(26.,37.74),(38.24,45.78),(46.5,56.85)]:
                line((cos(a)*t-.32*sin(a),sin(a)*t+.32*cos(a)),
                     (cos(a)*s-.32*sin(a),sin(a)*s+.32*cos(a)),SEPIA,.072,.76)
                line((cos(a)*t+.32*sin(a),sin(a)*t-.32*cos(a)),
                     (cos(a)*s+.32*sin(a),sin(a)*s-.32*cos(a)),SEPIA,.072,.76)
        for rad,sz in [(25.34,.253),(38.02,.17),(46.11,.29),(57.07,.272)]:
            x,y=polar(rad,a)
            poly(ngon(x,y,sz,4,a),'937244')
    for j in range(128):
        a=tau*j/128
        poly(ngon(*polar(46.64,a),.186,4,a),'587764' if j%2 else 'aa7448')
    for j,r in enumerate([9.,8.47,7.94,7.41]):
        dot(0,0,r,['e6c994','e8d6ae','eedeb5','e5c49a'][j],INK,.136)
        ring(0,0,r-.13,BLEACH,.089)
        count=[62,61,57,53][j]
        for i in range(count):
            spoke(r-.5,r,(i+j*.5)*tau/count,BROWN,.073)
    for j in range(43):spoke(5.73,7.13,j*tau/43,SEPIA,.103)
    ring(0,0,5.72,BROWN,.138)


def tower():
    # A square footprint, four side dials, a copper shingle roof and a finial.
    base=G.bodies['tower'][0]
    shade_polygon(base,24.,1.06)
    poly(base,'dec798',IRON,.21)
    col='387e78'
    for i in range(4):
        a=i*pi*.5
        with pose(a=a):
            box(0,-3.699,3.29,.377,'d4a653',INK,.103)
            face=[(-3.523,-3.523),(3.523,-3.523),(0.,0.)]
            poly(face,roof_tint(col,a-pi*.5,1.11),IRON,.119)
            for j in range(1,12):
                line((0,0),(-3.523+j*7.046/12.,-3.523),IRON,.068,.74)
            for r in [3.18,2.68,2.3,1.68,1.09]:
                line((-r,-r),(r,-r),LIGHT,.072,.561)
            line((0.,0.),(3.52,-3.52),'e7bd69',.108)
            dot(3.36,-3.36,.301,'dab263',INK,.115)
    dot(0,0,.567,'c2923f',IRON,.17)
    dot(-.13,.12,.189,BLEACH)
    for j in range(72):
        a=tau*j/72
        poly(ngon(*polar(5.254,a),.134,4,a),'8b7049')
    ring(0,0,5.56,'815939',.106)


def basin(x,y,r):
    dot(x+.34,y-.44,r+.073,'67553c',alpha=.437)
    dot(x,y,r+.086,'ead8b8',INK,.19)
    for j in range(16):
        spoke(r-.3,r,j*tau/16,BROWN,.074,.91,x,y)
    dot(x,y,r-.282,'59aaa5',IRON,.13)
    trace(arc(r-.374,.48,3.67,x,y),'2a696f',.201)
    trace(arc(r-.45,3.77,6.81,x,y),'b5e3d1',.147)
    ring(x,y,r-.858,'e8f7df',.094,.76)
    for j in range(10):
        a=tau*j/10
        dot(*polar(1.094,a,x,y),.096,'eeffed')
        spoke(.44,.969,a,'d7f0dc',.087,.81,x,y)
    dot(x,y,.411,'d0a251',IRON,.101)
    dot(x-.063,y+.085,.147,LIGHT)


def court_fittings():
    for pts in G.bodies['bench']:
        shade_polygon(pts,1.07)
        poly(pts,'ac7545',INK,.119)
        a,b,c,d=pts[:4]
        for t in [.244,.5,.756]:
            line((a[0]+(d[0]-a[0])*t,a[1]+(d[1]-a[1])*t),
                 (b[0]+(c[0]-b[0])*t,b[1]+(c[1]-b[1])*t),LIGHT,.058,.906)
    for x,y,r in G.discs['pot']:
        dot(x,y,r,'b5804a',INK,.102)
        dot(x,y,r*.671,'728451')
    for p in G.items('C03'):
        with p.local():
            box(0,0,1.04,1.79,'a77247',BROWN,.153)
            for i in range(4):
                line((-.39,-.59+.375*i),(.39,-.59+.375*i),LIGHT,.084,.74)
            for s in [-1,1]:
                box(s*.567,0,.159,.931,INK)
    # Architectural lamps and the brass casings on the long roads.
    for x,y,r in G.discs['lamp']:
        if r<.218:
            dot(x,y,.143,'916335')
            continue
        line((x,y),(x+.771,y-1.031),'5b5643',r*.59,.58)
        dot(x,y,r,'daa658',INK,.131)
        dot(x-.07,y+.096,r*.47,BLEACH)
    for x,y,r in G.discs['basin']:basin(x,y,r)


def arcades():
    # Reveal the walk beneath the eaves. Show the rear copper slope in full
    # ink and the vaulted passage in broken lines, with its actual piers.
    for p in G.items('A11'):
        with p.local():
            width=lambda y:(59.917772+y)*tan(pi/60)
            def section(a,b):
                return [(-width(a),a),(width(a),a),(width(b),b),(-width(b),b)]
            roof=blend(['718e82','6b8a7a','70877c','8b9481','7d9a88'])
            poly(section(-1.36,6.829),'dfcaa6',BROWN,.112)
            poly(section(0.,5.631),'eddfc3',BROWN,.101)
            poly(section(4.36,6.829),roof,IRON,.156)
            poly(section(-1.36,-.5),tone(roof,-.243),INK,.092)
            for j in range(10):
                r=4.54+j*.233
                line((-width(r),r),(width(r),r),IRON,.071,.551)
            line((-3.354,4.42),(3.354,4.42),LIGHT,.107)
            line((-3.095,-1.141),(3.095,-1.141),LIGHT,.083)
            trace([(-2.71,.19),(2.71,4.32)],SEPIA,.075,.778,False,(.297,.241))
            trace([(2.71,.19),(-2.71,4.32)],SEPIA,.075,.778,False,(.297,.241))
            dot(0.,2.235,.171,BROWN)
            # Upper-storey shutter and the projecting finial.
            for x in [-1.84,0.,1.84]:
                box(x,6.627,.833,.363,'4f6459',IRON,.072)
            dot(0.,-1.207,.172,'b98a4d',INK,.084)
    for v in G.bodies['pillar']:
        shade_polygon(v,3.4,.781)
        poly(v,'ccab77',INK,.159)
        centre=tuple(np.mean(v,axis=0))
        dot(*centre,.443,'f9e5b9',INK,.105)


def stalls():
    g=Random(1124)
    for p in G.items('S01'):
        shade_polygon([p.xy(-2.1,-1.612),p.xy(2.1,-1.612),p.xy(2.1,1.39),p.xy(-2.1,1.39)],3.52)
        with p.local():
            box(0.,-.172,4.31,3.08,'76532d',INK,.116)
            col=g.choice(['b25433','a64c39','c28a38','597972','866257'])
            awning(0.,-.188,4.173,2.81,col)
            for i in range(4):
                x=(i-1.5)*.812
                box(x,-1.914,.732,.641,'b2804d',BROWN,.087)
                fruit=g.choice(['76823a','cf8531','c25232','a64227'])
                for k in range(2):
                    for j in range(3):
                        dot(x+(j-1)*.224,-1.93+(k-.5)*.231,.103,fruit)
            dot(2.014,-1.611,.314,'b17740',INK,.129)
            ring(2.014,-1.611,.141,LIGHT,.056)

def outer_courts():
    # Keep the two little landings aligned with the collision survey.
    # Their tops appear below the eaves and the tower roofs on this plate.
    import termini
    g=Random(24601)
    box(232.92,11.824,8.46,5.94,'d1c39e',BROWN,.141)
    for j in range(6):
        y=9.52+j*.643
        line((228.75,y),(237.09,y),SEPIA,.072,.493)
    box(232.92,13.126,8.60,.90,'cfb282',IRON,.145)
    line((228.84,13.26),(237.04,13.26),LIGHT,.192)
    for s in (-1,1):
        box(232.29,s*8.347,6.44,1.60,'887544',BROWN,.133)
        box(232.29,s*8.347,6.16,1.32,'8f9b61')
    for model,x,y,z,scale,angle in termini.plants():
        if model==11:
            dot(x+.443,y-.461,2.079*scale,'756744',alpha=.423)
            dot(x,y,1.631*scale,'6c814c','486137',.154)
            for i in range(22):
                a=g.uniform(0.,tau)
                p=polar(g.uniform(.33,1.44)*scale,a,x,y)
                dot(*p,g.uniform(.32,.7),g.choice(SAGE),'59643a',.072)
        elif model>=422:
            dot(x,y,.388*scale,'709053','456138',.091)
        else:
            dot(x,y,.195*scale,g.choice(['ebb377','d58372','f8dbc0']))
    for x in (termini.EAST,termini.WEST):
        with pose(x,0,-pi*.5 if x>0 else pi*.5):
            box(0,-7.731,4.84,1.213,'c9b188',INK,.127)
            line((-2.377,-8.174),(2.377,-8.174),BLEACH,.182)
            for s in (-1,1):
                y=-termini.SCREEN
                box(s*6.27,y,4.56,.465,'b79768',IRON,.107)
                line((s*4.01,y),(s*8.55,y),LIGHT,.134)
                for u in (4.74,8.096):
                    box(s*u,y,.65,.65,'f1ca86',INK,.133)
                dot(s*1.917,-8.421,.202,'de9b48',IRON,.104)


def masonry():
    g=Random(1551)
    for p in G.items('R07 R16'):
        if p.tag=='R16' and p.mesh!=419:continue
        gateway=p.tag=='R16'
        with p.local():
            parts=[(-31.82,-11.87),(11.87,31.82)] if gateway else [(-15.92,15.92)]
            for left,right in parts:
                x=(left+right)*.5;w=right-left
                box(x,0,w,10.764,'bdaa84',BROWN,.163)
                box(x,0,w,8.93,'d6c3a0',INK,.131)
                for i,y in enumerate([-4.766,-3.732,3.78,4.82]):
                    line((left,y),(right,y),LIGHT if i%2 else BROWN,.13,.862)
                for i in range(12):
                    y=(i-5.5)*.58
                    line((left,y),(right,y),SEPIA,.071,.587)
                    count=round(w/1.35)
                    for j in range(count):
                        x=left+w*(j+(i%2)*.5)/count
                        line((x,y),(x,y+.58),BROWN,.044,.426)
                for i in range(round(w/2.65)):
                    x=left+1.319+i*2.636
                    box(x+.239,-4.72,1.553,2.17,'624e37',alpha=.55)
                    box(x,-4.442,1.384,1.736,g.choice(['edd7ab','d9c297','ead6b1']),INK,.118)
                    line((x-.517,-3.769),(x+.49,-3.769),BLEACH,.131)
                    box(x,4.57,1.116,1.071,'dbca9f',BROWN,.093)
                for i in range(round(w/6.334)):
                    x=left+3.176+i*6.334
                    box(x,-5.239,.993,1.035,'c5ad87',BROWN,.106)
            if gateway:
                # The road stays visible through the arch. Represent the
                # overhead walk by the two cornices and a slight stone wash.
                box(0,0,23.74,10.2,'c0a675',alpha=.279)
                for y in [-4.83,4.83]:
                    trace([(-11.87,y),(11.87,y)],BROWN,.194,.92,False,(.889,.229))
                    line((-11.87,y+.2),(11.87,y+.2),LIGHT,.187)
                for s in [-1,1]:
                    box(s*9.125,0,4.56,8.834,'d4bd93',INK,.17)
                    box(s*9.125,0,3.49,7.321,None,SEPIA,.121)
                    box(s*7.19,0,.75,8.828,'f4d7a3',BROWN,.163)
    for p in G.items('R04'):
        with p.local():
            x=12.01 if abs(p.x)<1 else 9.14
            c=7.214 if abs(p.x)<1 else 4.348
            for side in (-1,1):
                box(side*(c+x)*.5,-.48,x-c,7.02,'c2ac83',INK,.159)
                line((c*side,-3.45),(c*side,3.383),LIGHT,.231)
                for k in range(5):
                    box(side*(c+.46),-2.88+1.369*k,.829,.868,'e7d4aa',BROWN,.111)
            box(0,0,2*c,6.329,'907b55',alpha=.158)
            for side in (-1,1):
                y=3.162*side
                trace([(-x,y),(x,y)],INK,.162,.86,False,(.702,.219))
                line((-x,y*1.074),(x,y*1.074),LIGHT,.142)
            trace([(-c,-3.152),(c,3.152)],SEPIA,.085,.796,False,(.42,.32))
            trace([(c,-3.152),(-c,3.152)],SEPIA,.085,.796,False,(.42,.32))
            for i in range(-3,4):
                box(i*1.65,-3.582,.877,.713,'9d765b',INK,.097)
    # Separate cupolas share meshes with towers in the wall. Their positions,
    # orientation and diameters differ even when the mesh is identical.
    for p in G.items('R08 R09 R05 R16'):
        if p.mesh==419:continue
        r=(3.75 if p.mesh in (70,71) else 3.32)*p.sx
        if p.tag=='R05':
            x,y,r=min(G.discs['gate'],key=lambda q:hypot(q[0]-p.x,q[1]-p.y))
        else:x,y=p.x,p.y
        dot(x,y,r*1.054,'dbc9a8',IRON,.186)
        ring(x,y,r*.993,'f1dfb7',.131)
        for j in range(16):
            a=tau*j/16+p.a
            with pose(*polar(r,a,x,y),a):
                box(0,0,.142*r,.166*r,'d3ba87',BROWN,.099)
        roof='538378' if p.tag=='R09' else g.choice(['688589','678779','648682','836d59'])
        spire(x,y,r*.865,g,roof,16)
        ring(x,y,r*.561,'f0cea1',.093,.916)
        ring(x,y,r*.619,IRON,.091,.914)
        if p.tag=='R09':
            for j in range(8):
                a=tau*j/8
                dot(*polar(r*.743,a,x,y),.283,'c99c58',INK,.113)


def civic_dome(x,y,r,segments,g):
    with pose(x,y):
        big=r>13
        dot(0,0,r+.694,'ccb78c',INK,.188)
        ring(0,0,r+.429,LIGHT,.169)
        ring(0,0,r+.116,IRON,.164)
        base='56847b' if big else '729991'
        bands=17 if big else 11
        for i in range(segments):
            a=i*tau/segments;b=(i+1)*tau/segments
            for j in range(bands):
                low=r*cos((j+1)*pi*.5/bands)
                high=r*cos(j*pi*.5/bands)
                f=(low+high)/(r*2)
                col=roof_tint(base,(a+b)*.5,.293+f*.922)
                col=tone(col,g.uniform(-.053,.087)+.18*(1-f))
                disk(low,high,a,b,col)
                trace(arc(high,a,b),IRON,.094 if big else .069,.762)
                trace(arc(high-.076,a,b),LIGHT,.062,.551)
                if j%2==0:
                    for t in (.331,.664):
                        spoke(low,high,a+t*(b-a),INK,.053,.628)
            spoke(r*.084,r,a,IRON,.187 if big else .123,.931)
            spoke(r*.086,r-.094,a+.0061,'d6d5a0',.095 if big else .072,.78)
        for i in range(segments):
            a=(i+.5)*tau/segments
            if big or not i%2:
                with pose(*polar(r*.891,a),a-pi*.5):
                    w=.78 if big else .451
                    box(.164,.039,w*2.23,w*1.89,INK,alpha=.659)
                    poly([(-w,-w),(-w,w),(0.,w*1.672),(w,w),(w,-w)],
                         '739586',IRON,.133)
                    box(0.,w*.86,w*1.724,w*.412,'dfc79b',INK,.097)
                    line((0.,-w),(0.,w*.776),LIGHT,.142)
            if big:
                with pose(*polar(r+.371,a),a):
                    box(0.,0.,.966,1.142,'d3c7a6',BROWN,.083)
        lantern=r*.148
        dot(.49,-.57,lantern*1.41,'3a463e',alpha=.44)
        dot(0,0,lantern*1.216,'e9d4a3',IRON,.161)
        ring(0,0,lantern*1.089,IRON,.106)
        spire(0.,0.,lantern,g,'4b7b71',12,big)
        for k in range(8):
            dot(*polar(lantern*1.119,tau*k/8),.11,'9e844f',IRON,.073)


def hall():
    g=Random(3578)
    # The narrow vestibule and the recessed front doors open onto the steps.
    box(0.,-82.52,24.37,20.24,'c1a17b',IRON,.201)
    for s in (-1,1):
        for j in range(4):
            box(s*11.284,-74.72-j*3.06,2.336,.821,'e5c495',BROWN,.119)
        box(s*6.04,-82.83,11.953,18.377,'73877b' if s==-1 else '52746e',IRON,.128)
        for j in range(20):
            x=s*(j+.6)*.58
            line((x,-73.6),(x,-91.98),INK,.082)
            if j%3==0:line((x-.096,-73.6),(x-.096,-91.98),LIGHT,.081,.724)
        box(s*11.773,-82.62,.57,19.261,'dfcdab',INK,.12)
    for y in [-73.44,-77.45,-80.78,-84.13]:
        box(0,y,22.57,.33,'b59762',INK,.108)
    box(0,-82.78,.771,19.476,'dfbd7b',INK,.156)
    for x in range(-10,11,2):
        box(x,-72.528,1.19,1.87,'dfd1af',BROWN,.119)
    for j in range(4):
        box(0.,-69.3-.428*j,12.49+j*.207,.43,'f6ead2',BROWN,.093)
    for v in G.bodies['rail']:poly(v,'c3a369',INK,.142)
    for s in (-1,1):
        poly([(s*19,-92),(s*26,-92),(s*26,-108),(s*19,-111)],'d1b690',INK,.127)
        for j in range(4):
            box(s*25.88,-94.46-j*4.47,1.925,1.246,'d7cca3',INK,.136)
    for p in G.items('BG05 BG01'):
        civic_dome(p.x,p.y,22. if p.tag=='BG01' else 8.03,32 if p.tag=='BG01' else 20,g)
    for p in G.items('BG06'):
        r=(4.14 if p.mesh==236 else 3.89)*p.sx
        dot(p.x+.66,p.y-1.,r*1.11,'535040',alpha=.49)
        dot(p.x,p.y,r,'dfc499',INK,.196)
        spire(p.x,p.y,r*.876,g,'4c7e77',12)


def bridge():
    # Curve of the stone parapet in plan and each projecting lamp base.
    # This is a dry valley. There is no speculative canal beneath the bridge.
    for s in (-1,1):
        x=s*6.3
        box(x+.81,276.49-1.098,2.784,117.2,'735f41',alpha=.268)
        box(x-s*.65,276.49,1.688,117.,'d1b894',BROWN,.149)
        box(x,276.49,.816,117.,'eadcb9',INK,.147)
        for i in range(50):
            y=218.+2.34*i;centre=y+1.17
            line((s*4.78,y),(x,y),INK,.093)
            line((s*4.78,y+1.17),(x,y+1.17),BROWN,.057,.66)
            for j in range(4):
                dot(x,y+(j+.5)*.585,.157,'cca45f',INK,.073)
            if i%5==0:
                box(x+.38,centre-.484,1.112,1.553,'5b4d37',alpha=.513)
                box(x,centre,.988,1.304,'dec696',INK,.135)
                dot(x,centre,.379,'9f8650',IRON,.111)
                dot(x-.058,centre+.06,.203,LIGHT)
        line((s*4.717,218.04),(s*4.717,334.98),'9f8457',.149)
        line((s*4.445,218.04),(s*4.445,334.98),'c8ad74',.137)
        # The taper from the wider tree-lined street to the first bay.
        poly([(s*15.14,216.36),(s*6.53,218.23),(s*6.53,216.37)],'d8c29a',BROWN,.129)
    for j in range(50):
        y=218.+j*2.34
        line((-4.42,y),(4.42,y),'ab9466',.069,.543)
        for k in range(5):
            x=-4.46+k*1.77+(j%2)*.873
            line((x,y),(x,y+2.34),'b69d71',.047,.463)
    for y in (218.14,334.78):
        box(0,y,9.52,.422,'e3d7bb','74684b',.086)
    orchard_road()


def milestones():
    """Physical sizes below, with name leaders reserved for the live chart."""
    import mileposts as m
    g=Random(63421)
    # Distinguish the wooden wicket from two courses of unmortared stone.
    for chain in m.WALLS:
        trace([(x+.28,y-.34) for x,y in chain],'544e30',.98,.35)
        trace(chain,IRON,.795)
        for a,b in zip(chain,chain[1:]):
            dx,dy=b[0]-a[0],b[1]-a[1]
            span=hypot(dx,dy)
            n=round(span/.592)
            with pose(*a,-atan2(dx,dy)):
                for j in range(n):
                    box(0.,(j+.5)*span/n,g.uniform(.531,.654),span/n-.054,
                        g.choice(['a49b7e','bfb294','d7c6a6','c0b18d']),BROWN,.066)
                    line((-.218,(j+.14)*span/n),(-.218,(j+.84)*span/n),LIGHT,.084,.76)
    trace(m.GATE,'69422b',.326)
    trace(m.GATE,'ce874f',.124)
    for x,y in [m.WALLS[0][0],*m.GATE,m.WALLS[1][-1]]:
        box(x,y,.823,.823,'d0ba8d',INK,.153)
        dot(x,y,.141,'f9e3a5')
    # The shelter is open to walkers on three sides. Use a light cutaway
    # so the two benches, the supporting posts and the water butt stay clear.
    x,y=m.SHELTER
    with pose(x,y):
        box(.32,-.35,3.79,5.71,'5f5638',alpha=.30)
        box(0.,0.,3.52,5.39,'eee2bd')
        for sign in (-1.,1.):
            box(.913*sign,0.,1.826,5.6,'698b88' if sign>0 else 'bfcbc0',alpha=.61)
            for j in range(12):
                v=2.62-j*.462
                line((0.,v),(sign*1.803,v),COBALT,.047,.58)
        trace(m.box(0.,0.,3.65,5.6),IRON,.146,.87,True,(.39,.23))
        line((0.,-2.84),(0.,2.84),COBALT,.22)
        line((-.058,-2.84),(-.058,2.84),LIGHT,.082)
        box(1.3,0.,.21,4.58,'664932')
    for b in m.BENCHES:box(*b,'b57e45','664c35',.127)
    for a,b in m.PILLARS:box(a,b,.48,.48,'6a472b','392f23',.13)
    a,b=m.CASK
    dot(a,b,.423,'996f3e',INK,.138)
    dot(a,b,.287,'97c0b0',BROWN,.112)
    # Both tiny roadside markers carry a brass head. Only the western
    # post on the hill points back to the town.
    x,y=m.WEATHERVANE
    box(x+.19,y-.21,1.18,1.18,'544e30',alpha=.42)
    box(x,y,1.04,1.04,'d7caac',INK,.149)
    ring(x,y,.393,COBALT,.136)
    with pose(x,y,.29):
        line((-1.08,0.),(1.072,0.),IRON,.198)
        poly([(-.61,0.),(-.994,.275),(-.994,-.275)],'dfad49',BROWN,.103)
        poly([(1.18,0.),(.623,.24),(.623,-.24)],'f2ca6b',BROWN,.093)
    with pose(*m.SIGN,-.091):
        dot(.161,-.181,.512,'544e30',alpha=.4)
        dot(0.,0.,.371,'896031',INK,.129)
        poly([(-.236,.494),(.236,.494),(.236,-.55),(.472,-.55),
              (0.,-1.073),(-.472,-.55),(-.236,-.55)],'e1aa52','774622',.138)


def wall_gardens():
    from wallside import COURTS,TREES
    g=Random(6243)
    for q in COURTS:
        poly(q,'9fa25e',BROWN,.38)
        trace(q,'e5d5ae',.208,.935,True)
    for i,x,y,angle,s,h in TREES:
        r={10:6.104,11:1.54,20:1.981}[i]*s
        dot(x+.42,y-.54,r*1.11,'686c43',alpha=.42)
        if i==20:fir(x,y,r,g)
        else:foliage(x,y,r,g,g.choice((SAGE,THYME)))


def orchard_road():
    """The open doors, the orchard's split rails and the bends up to the meadow."""
    import orchard as o
    g=Random(7836)
    src=np.arange(335.,NORTH+1.,.25)
    centre=np.asarray(o.lane(src))
    widths=np.asarray(o.width(src))
    def side(offset=0.,sign=1.):
        return list(zip((centre+sign*widths*offset).tolist(),src.tolist()))
    # Separate the dark verge, the compacted middle, and two worn wheel ruts.
    for q,color in ((1.09,'aa995b'),(1.015,'c6b67b'),(.957,'efd9a9')):
        poly(side(q)+side(-q)[::-1],color)
    for sign in (-1.,1.):
        trace(side(.98,sign),'a58856',.114,.9)
        trace(side(.77,sign),'fff2cd',.21,.735)
        trace(side(.369,sign),'c7a674',.36,.88)
        trace(side(.346,sign),'b3985e',.081,.72)
    trace(side(),'b1a369',.32,.81)
    for j in range(int((NORTH-335.)*3.9)):
        y=g.uniform(335.78,NORTH)
        x=float(o.lane(y)+o.width(y)*g.uniform(-.98,.98))
        line((x,y),(x+g.uniform(-.03,.19),y+g.uniform(.06,.47)),g.choice([SEPIA,LIGHT]),.081,.59)
    for points in o.fences():
        pts=[(float(x),float(y)) for x,y in points]
        trace(pts,'847049',.272,.91)
        for x,y in pts:dot(x,y,.183,'ac8c57','6b593e',.085)
    for i,x,y,r,h in o.groves(None):
        if y>NORTH+12. or y<219.:continue
        x,y,r=float(x),float(y),float(r)
        if i in (10,11,19,20):
            rad={11:1.543,10:6.1,19:2.013,20:2.111}[i]*r
            dot(x+.46,y-.599,rad*1.08,'6c7047',alpha=.418)
            if i in (19,20):fir(x,y,rad,g)
            else:foliage(x,y,rad,g,g.choice((SAGE,THYME)),True)
        elif i>=422:
            dot(x,y,.499*r,g.choice(THYME),'64734f',.087,.742)
            dot(x-.158,y+.137,.18*r,g.choice(SAGE),alpha=.88)
        else:
            dot(x,y,.189*r,g.choice(['e3b775','dd9379','eda5a2','eed2b3']))
    # The same small drifts of cropped grass and wildflowers as the walk.
    # Finer marks sit by the cart tracks. Keep the middle of the road clear.
    import orchard_pasture as pasture
    wild=Random(383471)
    for row in pasture.meadow_patches():
        x,y=row[:2]
        if abs(x-float(o.lane(y)))<float(o.width(y))+.02:continue
        tone_=wild.choice(('758849','7d8e4b','7a8f62','a9ac59'))
        size=.259*row[7]
        dot(x,y,size,tone_,alpha=.51)
        line((x-.051,y-.084),(x+size*.47,y+size),tone_,.101,.88)
        line((x-.089,y+.093),(x-.043,y+.037),LIGHT,.061,.71)
    for k,row in pasture.flowerbeds():
        x,y=row[:2]
        tone_=wild.choice(('db976d','d39183','eece8c','a98791','f7daaa'))
        dot(x,y,.223*row[7],'838855',alpha=.71)
        dot(x-.048,y+.064,.147*row[7],tone_,alpha=.91)
    for x,y,r in G.discs['boulder']:
        poly(ngon(x+.11,y-.16,r*1.18,7,.4),'706342',alpha=.48)
        pts=ngon(x,y,r,7,g.uniform(0.,pi))
        poly(pts,'b1a88a',INK,.12)
        poly([*pts[2:6],(x,y)],'d9cfac')
    milestones()
    for x,y in o.FARMS:
        pts=[(x+a,y+b) for a,b in ((-4.975,-3.84),(4.975,-3.84),(4.975,3.84),(-4.975,3.84))]
        shade_polygon(pts,6.87)
        with pose(x,y):
            col='b56b43' if x<0 else '60797b'
            for side_ in (-1.,1.):
                with pose(0,0,0,side_,1.):
                    box(2.49,0,4.98,7.68,tone(col,-.237 if side_>0 else .21),IRON,.157)
                    for row in range(14):
                        u=row*.344+.169
                        line((u,-3.78),(u,3.78),'683e30',.064,.62)
                        line((u+.12,-3.78),(u+.12,3.78),LIGHT,.048,.55)
            box(0.,0.,.48,7.96,'dbba87',BROWN,.137)
            box(2.521 if x<0 else -2.521,.816,1.17,1.15,'ede0c3',IRON,.167)
            box(2.521 if x<0 else -2.521,.816,.746,.638,'644e3a')
    # Four stone piers. Both leaves turn north from the real hinges.
    y=o.GATE
    box(0.,335.126,9.545,.487,'d9c6a1',BROWN,.107)
    for sign in (-1.,1.):
        line((sign*3.2,y),(sign*6.97,y),IRON,.472)
        for x,w in [(sign*3.042,1.188),(sign*5.538,.918)]:
            box(x+.201,y-.223,w*1.15,w*1.09,'514633',alpha=.38)
            box(x,y,w,w,'e6d3ac',BROWN,.154)
            dot(x,y,.281,'698477',IRON,.098)
            dot(x-.044,y+.048,.081,'e6c77a')
        a,b=(sign*2.468,334.719),(sign*2.383,337.16)
        line(a,b,'533f28',.448)
        line(a,b,'c58c4c',.223)
        for u in (.1,.46,.88):
            dot(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,.112,IRON)


SAGE=['87965a','889864','84976b','78906b','909851','99a663','76875f','738163']
THYME=['8b9a62','8d985c','a6a65b','a4a761','8a994c','7c914c']
PINE=['5c7960','688566','6e8063','657958','617f69','5d7252','748157']


def foliage(cx,cy,rad,g,palette=SAGE,detail=True):
    base=g.choice(palette)
    def contour(x,y,r,n):
        phase=g.random()*tau
        pts=[]
        for i in range(n):
            a=tau*i/n
            rr=r*(.876+.081*sin(phase+3*a)+.071*cos(4*a+phase)+.057*sin(8*a+phase)+g.uniform(-.061,.064))
            pts.append(polar(rr,a,x,y))
        return pts
    edge=contour(cx,cy,rad,47 if detail else 19)
    poly(edge,tone(base,-.265),'42583e',.111 if detail else .071)
    def plume(x,y,r,s):
        h=contour(x,y,r,19 if detail else 11)
        col=tone(base,s)
        poly(h,col)
        trace(h[:len(h)//2],'e6daa0',.081 if detail else .056,.683)
        trace(h[len(h)//2:],'485937',.098 if detail else .061,.766)
        if detail:
            for _ in range(3):
                xx=x+g.uniform(-.4,.4)*r;yy=y+g.uniform(-.27,.46)*r
                line((xx-.066,yy-.049),(xx+.111,yy+.06),g.choice(['53613d','eddf93']),.085,.83)
    count=g.randint(9,14) if detail else 7
    for i in range(count):
        alpha=tau*(i+g.uniform(-.27,.21))/count
        w=g.uniform(.592,.716)
        u,v=polar(w*rad,alpha,cx,cy)
        radius=g.uniform(.284,.426)*rad
        plume(u,v,radius,.251*sin(alpha-.69)+g.uniform(-.081,.096))
    for i in range(6 if detail else 3):
        a=tau*((i+.36)/(6 if detail else 3))
        u,v=polar(g.uniform(.213,.351)*rad,a,cx,cy)
        plume(u,v,g.uniform(.27,.436)*rad,.176*sin(a-.57)+g.uniform(.013,.16))
    if detail:
        for _ in range(17):
            a=g.uniform(0,tau);u,v=polar(g.uniform(.387,1.042)*rad,a,cx,cy)
            line((u,v),(u+.18*cos(a),v+.183*sin(a)),IRON,.073,.732)


def fir(cx,cy,r,g):
    base=g.choice(PINE)
    first=g.random()*tau
    for j,scale in enumerate([1.,.722,.453,.212]):
        n=13-j*2;phase=first+.427*j
        rad=scale*r
        sides=[]
        for i in range(n):
            a=(i+g.uniform(-.126,.118))*tau/n+phase
            sh=g.uniform(.79,1.143)*rad
            sides.append([polar(.506*rad,a-.284,cx,cy),
                          polar(.711*rad,a-.148,cx,cy),
                          polar(.676*rad,a-.086,cx,cy),
                          polar(sh,a,cx,cy),
                          polar(sh*.682,a+.076,cx,cy),
                          polar(sh*.731,a+.141,cx,cy),
                          polar(.504*rad,a+.251,cx,cy)])
        shape=[q for side in sides for q in side]
        poly(shape,tone(base,-.298+.09*j),'394e37',.101)
        for i,s in enumerate(sides):
            a=i*tau/n+phase
            colour=tone(base,.226*sin(a-.64)+g.uniform(-.061,.123)+.082*j)
            poly([*s,(cx,cy)],colour,'405438',.063,1.,.834)
            line(s[3],(cx,cy),'e7df99',.068,.417)
    dot(cx,cy,r*.066,'efde90')


def garden_beds():
    g=Random(1895)
    for x,y,r in G.discs['garden']:
        dot(x+.38,y-.39,r+.089,'5d5238',alpha=.447)
        dot(x,y,r,'e8d7b0',INK,.149)
        dot(x,y,r-.221,'8c9353','795a3e',.099)
        for i in range(21):
            spoke(r-.232,r,tau*i/21,BROWN,.061,.734,x,y)
        for j in range(47):
            a=tau*j/47;d=g.uniform(r-.912,r-.327)
            u,v=polar(d,a,x,y)
            dot(u,v,g.uniform(.136,.307),g.choice(THYME),'61663d',.054)
            if not j%2:
                col=g.choice(['c56541','d67450','af4a38','eeb952','f1d8ac','edcc8c'])
                dot(u-.035,v+.061,g.uniform(.109,.198),col)
                dot(u-.061,v+.084,.049,BLEACH)


def plants():
    g=Random(6914)
    garden_beds()
    beds=[]
    for p in G.items('R19 BG04 V01 V06'):
        name=p.name
        if 'Shrubs' in name:
            for _ in range(g.randint(4,9)):
                x=p.x+g.uniform(-.51,.51);y=p.y+g.uniform(-.34,.34)
                dot(x,y,g.uniform(.143,.417),g.choice(THYME),'536542',.046)
                line((x-.176,y-.141),(x+.054,y+.061),LIGHT,.069,.79)
            continue
        conifer=p.mesh in [19,20]
        s=sqrt(p.sx*p.sy)
        r=(2.612 if conifer else 6.213 if p.mesh==10 else 1.739)*s
        inside=p.tag=='V06'
        if inside:r=min(2.267,1.64+(r-1.704)*.385)
        r=max(.957,r)
        z=(12.54 if conifer else 13.81 if p.mesh==10 else 5.619)*p.sz
        beds.append((p,r,z,conifer))
    for p,r,z,conifer in beds:
        shade_disc(p.x,p.y,r*.778,z*.677)
    for p,r,z,conifer in sorted(beds,key=lambda q:q[2]):
        x=p.x;y=p.y
        if conifer:
            fir(x,y,r,g)
        else:
            if p.tag=='V06':
                x+=.585*cos(p.a);y+=.585*sin(p.a)
            foliage(x,y,r,g,g.choice([THYME,SAGE]))
            if p.mesh==10 and p.tag=='V06':
                # Small irregular jacaranda clusters, below the main foliage.
                for _ in range(8):
                    h,k=polar(g.uniform(.42,.951)*r,g.uniform(0,tau),x,y)
                    for _ in range(4):
                        dot(h+g.uniform(-.197,.197),k+g.uniform(-.17,.174),
                            g.uniform(.061,.113),g.choice(['bd989c','b38d98','d0a3a0']))


def hinterland():
    # Sparse pigment marks describe cultivation beyond the ramparts. The
    # decorative field patterns carry no surveyed property or road boundaries.
    g=Random(75368)
    for sign in (-1,1):
        for i in range(32):
            x=(i*13.14+7.8)*sign
            y=-154+sqrt(464**2-x*x)
            if sign*x<18:continue
            angle=g.uniform(.143,.523)*sign
            slope=tan(angle)
            offset=g.uniform(-3.5,3.5)
            for j in range(g.randint(6,13)):
                x0=x+j*1.081*sign+offset
                y0=-154+sqrt(464**2-x0*x0)+g.uniform(6.45,9.784)
                w=g.uniform(15.,39.57)
                points=[]
                for k in range(13):
                    hh=w*k/12
                    xx=x0+hh*slope+1.16*sin(hh*.107)
                    points.append((xx,y0+hh))
                trace(points,g.choice(['8e8d52','989055','8b8754']),.108,.45)
                if j%3==2:
                    for xx,yy in points[1::2]:
                        if hypot(xx,yy+154)<472:continue
                        dot(xx+.22,yy-.37,.75,'63693e',alpha=.311)
                        dot(xx,yy,.69,'919d5e','70794f',.097,.731,.64)
                        line((xx-.29,yy+.12),(xx-.043,yy+.46),BLEACH,.093,.63)
            if sign*x>58. and g.random()<.854:
                y0=y+g.uniform(23.51,59.77)
                for j in range(g.randint(5,13)):
                    u=x+g.gauss(0,3.27)
                    v=y0+g.gauss(0,4.52)
                    if v>NORTH or hypot(u,v+154)<471:continue
                    r=g.uniform(1.117,3.308)
                    dot(u+.42,v-.69,r*1.19,'697144',alpha=.318)
                    foliage(u,v,r,g,SAGE,False)
        # Follow the new raised walkway with a wash on the falling ground.
        for j in range(11):
            y=216+j*9.43
            x=sign*(12.33+g.random()*6.531)
            for i in range(18):
                h=y+g.uniform(0,9.331)
                lo=sign*g.uniform(7.816,10.618)
                hi=x+g.uniform(-2.15,2.57)
                line((lo,h),(hi,h+g.uniform(.29,1.87)),'908967',.103,.512)
    # Curved relief and hedgerows around the foot of the bridge.
    for s in (-1,1):
        field=[(s*7.16,219.011),(s*14.82,217.6),(s*23.61,222.92),(s*36.8,236.77),
               (s*36.49,270.36),(s*30.22,301.9),(s*7.95,301.33)]
        poly(field,'a6ae78',alpha=.317)
        for k in range(8):
            points=[]
            for j in range(81):
                y=219.+j
                x=s*(8.233+sin((j*.077+.53*k))*.919+2.928*k)
                points.append((x,y))
            trace(points,'8f895f',.104,.607)
        for _ in range(124):
            x=s*g.uniform(9.14,32.8);y=g.uniform(222.449,301.)
            dot(x,y,g.uniform(.38,1.158),g.choice(THYME),alpha=.41)
    # Field routes are visible beyond the fortifications, but they have no
    # town-side opening or numbered jump point. Only the northern way opens.
    field=survey_field().d
    for key in ('road_west','road_east'):
        lane=field[key]
        inside=(np.abs(lane[:,2,0])<WIDTH/2+12.)&(lane[:,2,1]<NORTH+13.)
        strip=lane[inside,:,:2].astype(float)
        if len(strip)<2:continue
        pts=strip[:,0].tolist()+strip[::-1,4].tolist()
        poly(pts,'e5d1a0','a48d5d',.149,.77,.84)
        for i in (1,3):trace(strip[:,i].tolist(),'c2a46e',.282,.86)
    road=field['road_plain'][:,2,:]
    for kind,x,y,z,a,sx,sy,sz in field['near'].astype(float):
        if clipped(x,y,7.) or (y<=425. and abs(x)<=65.):continue
        if 425.<y<=780. and abs(x-np.interp(y,road[:,1],road[:,0]))<=34.5:continue
        if y<-158. or hypot(x,y+154)<464.:continue
        foliage(x,y,3.62*sx,g,SAGE,True)


def south_wall():
    """Short returns close the corners. Nothing projects as a lower terrace."""
    for sign in (-1.,1.):
        with pose(0,0,0,sign,1.):
            pts=[(457.454,-159.889),(457.454,-150.),(468.546,-150.),
                 (468.546,-166.111),(456.892,-173.233),(451.108,-163.767)]
            poly(pts,'d4bf97',IRON,.195)
            for d in (0.,.93,1.92,3.041,4.16,5.032,6.13,7.21,8.8):
                trace([(458.12+d,-152.9),(458.12+d,-160.29-.56*d),
                       (452.01+.54*d,-164.11-.993*d)],BROWN,.095,.89)
            for u in range(5):
                with pose(456.66+2.2*u,-172.21+1.35*u,.55):
                    box(0.,0.,1.387,1.61,'e8d7af',BROWN,.17)


def cloud_sea():
    """The wash meets the outside face of the wall. No line around the floor."""
    def cut(x):
        return max(-172.7+min(13.,max(0.,(abs(x)-451.6)*.615)),
                   4805.-sqrt(5000.**2-x*x))
    xs=[WEST-2.,-473.,-451.6,451.6,473.,WEST+WIDTH+2.]
    mask=[(x,cut(x)) for x in xs]+[(xs[-1],SOUTH-2.),(xs[0],SOUTH-2.)]
    poly(mask,'a3bfca')
    g=Random(476918)
    with clip(mask):
        # Banks grow from overlapping lobes of different widths at three
        # depths. The thin dashes are fine engraving within the cloud folds.
        for layer,base in enumerate((-180.,-199.,-222.,-248.)):
            x=WEST-74.
            while x<WEST+WIDTH+62.:
                y=base+g.uniform(-9.5,8.7)
                wide=g.uniform(18.,53.)
                high=g.uniform(8.9,18.5)
                a=g.uniform(-.154,.13)
                light=g.uniform(.19,.86)
                col=mix('abc7cf','f2f1e5',light)
                offsets=[(-.642,.238,.402,.677),(-.269,.33,.387,.807),
                         (.209,.418,.42,.892),(.599,.063,.531,.773)]
                with pose(x,y,a):
                    for dx,dy,rx,ry in offsets:
                        u=dx*wide+g.uniform(-2.1,2.1)
                        v=dy*high+g.uniform(-2.6,2.6)
                        with pose(u,v,0,1.,high*ry/(rx*wide)):
                            r=rx*wide
                            dot(1.2,-1.65,r*1.033,'769bad',alpha=.24)
                            dot(0.,0.,r,col,alpha=.86)
                            dot(-.719,.408,r*.922,mix(col,'fffbeb',.41),alpha=.31)
                            start=g.uniform(.341,.906)
                            trace(arc(r*.955,start,start+g.uniform(.653,2.23)),
                                  'fcfbef',.363,.86)
                            for k in range(g.randint(1,3)):
                                b=g.uniform(3.54,4.35)
                                trace(arc(r*(.814-.057*k),b,b+g.uniform(.217,.673)),
                                      '89a8b7',.152,.477)
                x+=wide*g.uniform(.843,1.44)


def press(factor):
    """A very small ink wobble, paper tooth and wash, in *output* pixels.

    No photographic overlays. Keep geometry within a fraction of a world
    metre and fade the four edges into the guide's backing paper only.
    """
    global P,C
    g=np.random.default_rng(14284)
    W,H=PRINT*WIDTH,PRINT*HEIGHT
    def noise(length):
        w,h=max(3,round(W/length)),max(3,round(H/length))
        return cv.resize(g.standard_normal((h,w),dtype='f'),(W,H),
                         interpolation=cv.INTER_CUBIC)
    C=None
    if factor!=1.:
        pixels=cv.resize(P,(W,H),interpolation=cv.INTER_AREA)
    else:pixels=P
    P=None
    pixels=cv.cvtColor(pixels,cv.COLOR_RGBA2RGB)
    x=noise(54.)*.234+noise(9.4)*.142+noise(2.8)*.061
    y=noise(47.)*.246+noise(8.8)*.153+noise(2.5)*.054
    x+=np.arange(W,dtype='f')[None,:]
    y+=np.arange(H,dtype='f')[:,None]
    pixels=cv.remap(pixels,x,y,cv.INTER_CUBIC,borderMode=cv.BORDER_REFLECT_101)
    del x,y
    # A soft, neutral gum wash and a few feathery vertical fibres.
    cloud=noise(222.)*1.859+noise(61.)*1.417+noise(17.)*1.092+noise(6.1)*.69
    fibres=cv.resize(g.standard_normal((H//7,W//2),dtype='f'),(W,H),
                     interpolation=cv.INTER_LINEAR)
    tooth=g.standard_normal((H,W),dtype='f')*.966+fibres*.684
    # Fade the outside of the overview, never the edges of the detail sheets.
    ix,iy=np.arange(W,dtype='f'),np.arange(H,dtype='f')
    dist=np.minimum(np.minimum(ix,ix[::-1])[None,:],np.minimum(iy,iy[::-1])[:,None])
    u=np.clip((dist-6.1+noise(26.)*.884)/78.,0.,1.)
    u=u*u*(3-2*u)
    edge=(231,221,198)
    for k,base in enumerate(edge):
        value=pixels[:,:,k].astype('f')
        value+=(cloud*(.84+.209*k)+tooth)
        value=base+u*(value-base)
        pixels[:,:,k]=np.clip(value+.5,0.,255.).astype('uint8')
    return Image.fromarray(pixels)


def _sheet(rect):
    x,y,k,west,north,w,h=rect
    return x,y,x+w*k,y+h*k


def _metres(rect):
    x,y,k,west,north,w,h=rect
    return ((west-WEST)*PRINT,(NORTH-north)*PRINT,
            (west+w-WEST)*PRINT,(NORTH-north+h)*PRINT)


def pack(image):
    """Pack overlapping detail sheets from the same print, with 8 px bleed."""
    size=CHART['size']
    atlas=Image.new('RGB',(size,size),(231,221,198))
    occupied=[]
    for rect in REGIONS:
        x,y,x1,y1=_sheet(rect)
        assert min(x,y)>=8 and max(x1,y1)<=size-8
        assert not any(a<x1+16 and b<y1+16 and c>x-16 and d>y-16
                       for a,b,c,d in occupied)
        occupied.append((x,y,x1,y1))
        patch=image.crop(_metres(rect)).resize((x1-x,y1-y),Image.Resampling.LANCZOS)
        # Guard against the adjacent image when a GPU filters a subrectangle.
        padded=cv.copyMakeBorder(np.asarray(patch),8,8,8,8,cv.BORDER_REPLICATE)
        atlas.paste(Image.fromarray(padded),(x-8,y-8))
    return atlas


def print_proofs(atlas):
    """Inspect the same *decoded* source pixels and positions as the viewer."""
    result=atlas.crop(_sheet(REGIONS[0]))
    small=result.resize((WIDTH*2,HEIGHT*2),Image.Resampling.LANCZOS)
    small.save(LAB/'overview.jpg',quality=95,subsampling=0)
    full=result.resize((WIDTH*PRINT,HEIGHT*PRINT),Image.Resampling.LANCZOS)
    for rect in REGIONS[1:]:
        assert rect[2]==PRINT
        patch=atlas.crop(_sheet(rect))
        full.paste(patch,_metres(rect)[:2])
    for key,x,y,w in [('court',0.,0.,142.),('bridge',0.,275.,140.),('west',-121.,1.,101.),
                      ('hall',0.,-94.,91.),('north',0.,155.,129.),('roofs',115.,149.,117.),
                      ('orchard',0.,334.,47.),('meadow',9.,387.,116.),
                      ('wayside',38.,533.,56.),('rise',39.,721.,59.),('approach',42.,619.,100.),
                      ('wall',-77.,-151.,163.),('elbow',431.,-134.,117.)]:
        corner=lambda a,b:(round((a-WEST)*PRINT),round((NORTH-b)*PRINT))
        region=full.crop((*corner(x-w/2,y+w/2),*corner(x+w/2,y-w/2)))
        region.save(LAB/(key+'.jpg'),quality=97,subsampling=0)


def check_survey(proof):
    """Reject stale collision data before replacing a chart in the walk."""
    west=min(x for x,y in G.outline)
    east=max(x for x,y in G.outline)
    north=max(y for x,y in G.outline)
    log('survey extent',west,east,north)
    for x,y in G.outline:
        assert any(a+2 <= x <= a+w-2 and b-h+2 <= y <= b-2
                   for _i,_j,k,a,b,w,h in REGIONS[1:]), (x,y)
    import orchard_road as road
    import mileposts as m
    if proof and north<road.NORTH+.29:
        log('DRAFT: the new road survey is still pending')
        return
    assert abs(north-road.NORTH-.3)<.01, 'Generate the orchard footplan before the final chart'
    assert road.NORTH==740. and abs(float(road.lane(740.))-35.039)<.002
    outline=np.array(G.outline,dtype='f')
    for y in np.arange(road.JOIN,road.NORTH+.01,.25):
        x=float(road.lane(y))
        assert cv.pointPolygonTest(outline,(x,float(y)),False)>=0, (x,y)
    course=[(x,y) for x,y in G.course if y<=road.NORTH]
    assert course[-1][1]==road.NORTH
    assert max(abs(float(road.lane(y))-x) for x,y in course)<.002
    assert len(G.discs['wayside'])==3
    for key,points in [('wayside',[m.GATE[0],m.WEATHERVANE]),('rise',[m.SIGN,m.SHELTER])]:
        for (x,y),(u,v,*_) in zip(points,CHART['callouts'][key],strict=True):
            assert hypot(x-u,y-v)<.002, (key,(x,y),(u,v))
    log('street survey and chart agree at',len(course),'stations')



def make_chart(proof=False,factor=2.,quality=80):
    global C,G,P,n,start
    start=time.monotonic()
    RNG.seed(380234)
    G=Geography()
    check_survey(proof)
    actual=Counter(k.tag for k in G.items('R01 R02 R03') if not clipped(k.x,k.y,0))
    log('dwellings with centres in bounds',dict(actual))
    D=PRINT*factor
    n=round(D*WIDTH)
    P=np.empty((round(D*HEIGHT),n,4),dtype='uint8')
    C=sk.Canvas(P,colorType=sk.kRGBA_8888_ColorType)
    C.translate(-WEST*D,NORTH*D)
    C.scale(D,-D)
    for fn in (terrain,lanes,roads,paving,hinterland,wall_gardens,shadows,outer_courts,homes,arcades,hall,bridge,
               masonry,south_wall,court_fittings,tower,plants,stalls,cloud_sea):
        fn()
        log(fn.__name__)
    result=pack(press(factor))
    log('packed sheets',result.size)
    draft=LAB/'proof.webp'
    if shutil.which('cwebp'):
        plate=LAB/'plate.ppm'
        result.save(plate,format='PPM')
        subprocess.run(['cwebp','-quiet','-preset','drawing','-sharp_yuv',
            '-q',str(quality),'-m','6',str(plate),'-o',str(draft)],check=True)
    else:
        result.save(draft,quality=quality,method=6,exact=True)
    with Image.open(draft) as check:
        assert check.mode=='RGB' and check.size==(CHART['size'],)*2
        print_proofs(check)
        check.load()
    if not proof:
        replacement=LAB/'chart.next.webp'
        shutil.copyfile(draft,replacement)
        replacement.replace(WORLD/'chart.webp')
    log(draft.name if proof else 'chart.webp',draft.stat().st_size,'bytes')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--proof',action='store_true')
    parser.add_argument('--sample',type=float,choices=[1.,1.5,2.],default=2.)
    parser.add_argument('--quality',type=int,default=80)
    args=parser.parse_args()
    make_chart(args.proof,args.sample,args.quality)
