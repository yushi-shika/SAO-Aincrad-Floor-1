"""The open walk beyond the last orchard trees. All coordinates in metres.

Keep the road profile shared with the map and the foot controller. Group the
smallest plants, rather than loading a separate transform for each grass stem.
"""
from math import pi,sin,cos,sqrt,hypot
from random import Random
from functools import lru_cache
import numpy as np
from orchard_road import lane, width, earth, height
from reduce import Mesh,rawmesh,normalize

# A loose succession of glades with longer open intervals either side of
# the two destinations. The middle field is open towards the western light.
CLUMPS=[
    (447., 22.,3),(462.,-27.,4),(481., 10.,2),(493., 23.,2),
    (514.,-29.,2),(532., 23.,3),(563., -9.,2),(578.,-22.,3),
    (598., 14.,4),(630., 26.,3),(645.,-28.,3),(663., 11.,2),
    (692.,-24.,3),(712., 25.,3),(735.,-21.,2),(750., 14.,3),
    (766.,-14.,3)]
def reserved(y,reach):
    return ((512.<y<554. or 701.<y<737.) and 5.5<abs(reach)<14.25)

def planting_gap(x,y):
    # This includes the eaves, the door and the water cask, even after
    # jittering a whole half-metre patch of grass.
    from mileposts import SHELTER, WEATHERVANE, SIGN
    return ((abs(x-SHELTER[0])<2.55 and abs(y-SHELTER[1])<4.02) or
            hypot(x-WEATHERVANE[0],y-WEATHERVANE[1])<1.33 or
            hypot(x-SIGN[0],y-SIGN[1])<1.17)

@lru_cache(1)
def groves():
    rng=Random(387123)
    trees=[]
    for v,along,num in CLUMPS:
        actual=0
        for j in range(num*12):
            if actual>=num:break
            y=v+rng.gauss(0.,4.8)
            gap=along+rng.gauss(0.,3.37)
            x=float(lane(y))+gap
            if y<430. or y>776. or not 7.4<abs(gap)<32.8:continue
            if reserved(y,gap):continue
            # From the rise both the gatehouse and the two adjacent piers
            # remain legible, rather than hidden by the nearest tree crowns.
            if y<730. and abs(x-(y-309.)*38.042/415.)<4.95:continue
            if any(hypot(x-u,y-w)<4.8 for _,u,w,*_ in trees):continue
            k=rng.choice((19,20,20)) if not actual else rng.choice((11,19,20,20))
            scale=rng.uniform(.84,1.18) if k==11 else rng.uniform(.54,.97)
            trees.append((k,x,y,scale,rng.uniform(.87,1.22)))
            actual+=1
    plants=trees[:]
    for j,(_,u,v,*_) in enumerate(trees):
        if j%3==0:continue
        axis=rng.uniform(-pi,pi)
        for _ in range(rng.randint(2,5)):
            d=rng.uniform(1.55,4.38)
            x=u+cos(axis)*d+rng.gauss(0.,.476)
            y=v+sin(axis)*d+rng.gauss(0.,.85)
            gap=x-float(lane(y))
            if not 6.45<abs(gap)<33.7 or reserved(y,gap) or y>775.:continue
            if any(hypot(x-a,y-b)<1.15 for _,a,b,*_ in trees):continue
            plants.append((rng.choice((422,423,424)),x,y,rng.uniform(.56,1.22),rng.uniform(.71,.93)))
    # A handful of broad crowns connect the airy fir groups to the lower
    # field maples. Never put their large roots in a walkable verge. Keep the
    # gap behind the stile open so the field still has some depth.
    for v,gap in [(446.,30.),(456.,-26.),(487.,31.),(520.,-26.5),
                  (547.,-30.1),(580.,27.),(625.,-28.),(665.,25.),
                  (705.,-29.),(716.,27.),(749.,-24.),(767.,18.)]:
        x=float(lane(v))+gap
        w=rng.uniform(.52,.69)
        tree=(10,x,v,w,rng.uniform(.69,.87))
        plants.append(tree)
        trees.append(tree)
    for v,along,num in CLUMPS:
        for j in range(3):
            for attempt in range(6):
                y=v+rng.uniform(-8.,9.7)
                gap=along+rng.uniform(-7.7,7.7)
                if y<431. or y>775. or not 8.1<abs(gap)<32.65:continue
                if reserved(y,gap):continue
                x=float(lane(y))+gap
                if y<733. and abs(x-(y-309.)*38.042/415.)<5.87:continue
                if any(hypot(x-u,y-w)<(6.7 if k==10 else 4.4) for k,u,w,*_ in trees):continue
                if any(hypot(x-u,y-w)<.91 for k,u,w,*_ in plants if k>=422):continue
                tree=(11,x,y,rng.uniform(1.12,1.65),rng.uniform(.84,1.18))
                plants.append(tree)
                trees.append(tree)
                break
    return tuple(plants)

def planted():
    rng=Random(2455)
    for p in groves():
        shade=rng.uniform(.82,1.09)
        yield p,rng.random()*pi,(rng.uniform(.91,1.21)*shade,shade,shade*rng.uniform(.72,.93))

def place(x,y,z,angle,w,d,h,tint,flags):
    return [x,y,z,0.,0.,sin(angle*.5),cos(angle*.5),w,d,h,*tint,1.,flags]

def flowerbeds():
    """Seasonal drifts and the taller spires at either end of the stone wall."""
    rng=Random(120073)
    for sign in (-1.,1.):
        for _ in range(61):
            v=rng.uniform(435.,753.)
            start=rng.uniform(3.54,5.6) if rng.random()<.66 else rng.uniform(5.9,13.8)
            palette=rng.choice(((105,105,98),(97,99,96),(104,97,104),(78,76,97),(98,105,97)))
            for j in range(rng.randint(3,7)):
                y=v+rng.gauss(0.,.79)
                gap=max(3.155,start+rng.gauss(0.,.447))
                x=float(lane(y))+sign*gap
                if reserved(y,gap) or planting_gap(x,y) or y>755.:continue
                k=rng.choice(palette)
                w=rng.uniform(.81,1.48) if k not in (76,78) else rng.uniform(.93,1.41)
                a=rng.random()*2.*pi
                tint=(rng.uniform(.97,1.14),rng.uniform(.91,1.06),rng.uniform(.73,1.06))
                yield k,place(x,y,height(x,y)-.017,a,w,w,rng.uniform(.76,1.24)*w,tint,
                              {'orchard':1,'verge':1,'limit':34})
    # Low ferns in the joints of the wall, on both sides. The threshold
    # and the two masonry piers stay bare where people cross the field.
    from mileposts import wallpoint
    for side in (-1.,1.):
        for v in (516.2,517.6,522.77,523.68,527.8,529.7,536.,537.56,541.4,545.09,548.73,549.78):
            for j in range(rng.randint(3,7)):
                y=v+rng.gauss(0.,.347)
                if 530.44<y<535.73:continue
                x=wallpoint(y)[0]+side*rng.uniform(.43,.87)
                k=rng.choice((76,78,78,97,98,104,105))
                w=rng.uniform(.76,1.28)
                a=rng.random()*2.*pi
                tint=(rng.uniform(.92,1.07),rng.uniform(.96,1.11),rng.uniform(.73,.94))
                yield k,place(x,y,height(x,y)-.016,a,w,w,rng.uniform(.79,1.06),tint,
                              {'orchard':1,'verge':1,'limit':28})
    # Visible accents are deliberately rare. Reuse the town's finer LODs.
    for v,offset in [(456.,5.6),(488.,-6.3),(513.,-7.8),(554.7,-8.45),
                     (573.,5.1),(605.,11.),(637.,-7.7),(670.,7.),(699.,6.8),
                     (720.,-5.4),(739.,5.8)]:
        for j in range(4):
            y=v+rng.uniform(-.96,1.12)
            x=float(lane(y))+offset+rng.uniform(-.44,.58)
            if reserved(y,x-lane(y)) or planting_gap(x,y):continue
            scale=rng.uniform(.82,1.19)
            yield rng.choice((90,91,107)),place(x,y,height(x,y)-.022,rng.random()*2.*pi,scale,scale,
                      scale*rng.uniform(.84,1.13),(1.,1.,1.),{'orchard':1,'verge':1,'limit':37})

def grass_mesh(seed):
    """Reuse the existing blade normals, pigments and UVs in a small tussock."""
    rng=Random(seed)
    group=[]
    for j in range(8):
        with rawmesh(rng.choice((79,79,80,82))) as f:
            m=Mesh.original(f)
        a=rng.random()*pi*2
        tilt=np.array([[cos(a),sin(a),0.],[-sin(a),cos(a),0.],[0.,0.,1.]])
        scale=np.array([rng.uniform(2.44,3.61),rng.uniform(2.72,4.01),rng.uniform(2.52,3.97)])
        b=2.4*j
        d=rng.uniform(.36,.48)*sqrt(j/7.)
        m.p[:]=(m.p*scale)@tilt+(d*cos(b),.74*d*sin(b),0.)
        m.n[:]=normalize((m.n/scale)@tilt)
        m.ao=np.clip(.706+1.15*m.p[:,2],.62,1.).astype('f')
        group.append(m)
    return Mesh.cat(group).tidy()

def meadow_patches():
    rng=Random(13048)
    for sign in (-1.,1.):
        for j in range(155):
            near=j<108
            y0=rng.uniform(432.,754.) if near else rng.uniform(419.,751.)
            d0=rng.uniform(2.74,4.86) if near else rng.uniform(5.12,23.7)
            reach=rng.uniform(.62,2.12) if near else rng.uniform(1.69,3.92)
            colour=rng.uniform(.87,1.12)
            for i in range(rng.randint(4,10)):
                y=y0+rng.gauss(0.,reach)
                if not 421.<y<755.:continue
                gap=max(2.8,d0+rng.gauss(0.,.46 if near else 1.23))
                if gap>24.:continue
                x=float(lane(y))+sign*gap
                if planting_gap(x,y):continue
                w=rng.uniform(.71,1.32)
                short=reserved(y,gap) or (gap<6. and (511.<y<552. or 701.<y<734.))
                h=rng.uniform(.47,.73) if short else rng.uniform(.82,1.57)
                # Do not stamp a tall tuft in a wheel mark. Keep the base
                # deeply rooted where the crowned gravel falls to the grass.
                if gap<3.12:w=min(w,.81)
                tint=(colour*rng.uniform(.84,1.18),colour,colour*rng.uniform(.65,.91))
                yield place(x,y,height(x,y)-.031,rng.random()*2.*pi,w,w*rng.uniform(.87,1.17),
                            h,tint,{'orchard':1,'verge':1})
    # Tighten the grass at the verge of the handoff, where the playable
    # eye can still see 10–15 metres beyond the last destination.
    for sign in (-1.,1.):
        for i in range(76):
            y=rng.uniform(742.,756.6)
            gap=rng.uniform(2.89,6.71)
            x=float(lane(y))+sign*gap
            w=rng.uniform(.75,1.16)
            yield place(x,y,height(x,y)-.034,rng.random()*2.*pi,w,w,rng.uniform(.83,1.32),
                       (1.,1.,.84),{'orchard':1,'verge':1})

def mineral(seed,groups):
    """Two irregular courses of dry stone; no new image or material payload."""
    from orchard import Model
    q=Model(seed);rng=q.rng
    for x,y,w,d,h,mat,sides in groups:
        ring=[]
        for j in range(sides):
            a=(j+rng.uniform(-.097,.097))*2.*pi/sides
            radius=rng.uniform(.87,1.11)
            ring.append((cos(a)*w*radius,sin(a)*d*radius))
        low=[(x+u,y+v,-h*.54) for u,v in ring]
        mid=[(x+u*rng.uniform(.82,1.08),y+v*rng.uniform(.82,1.08),h*rng.uniform(.25,.58)) for u,v in ring]
        tip=[(x+u*.64+.069*w,y+v*.58,h*rng.uniform(.74,.99)) for u,v in ring]
        for j in range(sides):
            i=(j+1)%sides
            q.face([low[j],low[i],mid[i],mid[j]],mat,.703)
            q.face([mid[j],mid[i],tip[i],tip[j]],mat,rng.uniform(.793,.974))
            q.face([tip[j],tip[i],(x+.05*w,y-.12*d,h)],mat,rng.uniform(.884,.998))
    return q.finish()

def pebbles():
    rng=Random(60313)
    for sign in (-1.,1.):
        for i in range(146):
            y=rng.uniform(394.,750.)
            # Shallow loose material beside the rut. Maximum projection
            # above the road is 31 mm, even for a large first chip.
            gap=rng.uniform(1.44,2.71) if i%4 else rng.uniform(2.92,4.99)
            x=float(lane(y))+sign*gap
            w=rng.uniform(.49,1.28)
            shade=rng.uniform(.68,1.06)
            yield place(x,y,height(x,y)-.005,rng.random()*2.*pi,w,w*rng.uniform(.83,1.18),
                        rng.uniform(.67,1.21),(shade,shade*.94,shade*.81),{'chip':1})

@lru_cache(1)
def erratics():
    """The heavy outcrops have body clearance as well as a visible mesh."""
    rng=Random(70095)
    points=[]
    for v,gap in [(455.,-8.4),(478.,17.),(501.,-11.),(558.,14.),
                  (576.,-11.),(615.,-8.4),(637.,18.),(669.,-9.),
                  (692.,7.6),(743.,-10.)]:
        for j in range(rng.randint(2,4)):
            y=v+rng.uniform(-1.73,1.96)
            x=float(lane(y))+gap+rng.uniform(-1.58,1.62)
            if any(hypot(x-a,y-b)<1.52 for _,a,b,*_ in groves()):continue
            if any(hypot(x-p[0],y-p[1])<1.03 for p in points):continue
            w=rng.uniform(.41,1.22)
            tint=(.854,.931,.786) if j==1 else (1.,1.,1.)
            points.append(place(x,y,float(earth(x,y))-.042,rng.random()*2.*pi,w,w*rng.uniform(.82,1.09),
                              w*rng.uniform(.62,1.23),tint,{'boulder':1}))
    return tuple(points)

def detail():
    patches=list(meadow_patches())
    for index in (0,1):
        yield 'G05',grass_mesh(652+index),patches[index::2],40.
    yield 'K11',mineral(519,[(0.,0.,.063,.042,.028,221,6),
               (.127,.039,.033,.027,.018,60,5),(-.069,-.094,.027,.023,.014,63,5)]),list(pebbles()),26.
    yield 'K12',mineral(150,[(0.,0.,.561,.422,.517,221,8),
               (.379,-.241,.274,.218,.197,60,7)]),list(erratics()),91.
