"""Draw the in-world, north-up wayside chart. No fonts or image inputs.

Run with work/v4/py/bin/python town/v04/src/waybill.py after linking the
catalogue. The same sheet serves as a texture for the walk and the DCC view.
All spatial features are in survey metres. Pictograms intentionally overscale
landmarks and connect them to the path so they read from across the shelter.
"""
from math import pi, tau, sin, cos, sqrt, atan2, hypot, ceil
import gzip, json
from random import Random
import cv2 as cv
import numpy as np
from PIL import Image

import cartography as pen
from cartography import (sk, WORLD, WORK, rgb, mix, line, path, trace, poly, box,
                         dot, ring, polar, arc, spoke, disk, ngon, pose, clip,
                         roof_source)
from orchard_road import lane

W,H=2048,1290
INK='49362b'
DARK='332d24'
LEAD='355456'
GREEN='4a7061'
SAGE='839462'
SEA='578a86'
RED='a03d25'
AMBER='b97d3c'
GOLD='d7a046'
WARM='a47b4c'
BROWN='785137'
CREAM='fff2c4'
MILK='fff8d6'
PAPER='f1dca9'
WASH='ecd192'
g=Random(131871)
rnd=g.uniform
pick=g.choice
C=None
SURVEY=1.088
WORLD_X, WORLD_Y=620.,931.
def pos(x,y):
    return WORLD_X+x*SURVEY,WORLD_Y-y*SURVEY


def jitter(n=1):
    return rnd(-n,n)


def stroke(a,col=INK,w=1.25,alpha=1.,rough=.42):
    # Interrupted slight nib wobble on long lines.
    marks=[a[0]]
    for (x,y),(u,v) in zip(a,a[1:]):
        n=ceil(hypot(u-x,v-y)/8)
        for i in range(1,n):
            marks.append((x+(u-x)*i/n+jitter(rough),y+(v-y)*i/n+jitter(rough)))
        marks.append((u,v))
    trace(marks,col,w,alpha)


def stroke2(x,y,u,v,col=INK,w=1.2,alpha=1.):
    stroke([(x,y),(u,v)],col,w,alpha)


def oval(x,y,rx,ry,col,ink=None,w=1.,alpha=1.,n=42):
    ps=[(x+rx*cos(i*tau/n),y+ry*sin(i*tau/n)) for i in range(n)]
    poly(ps,col,ink,w,alpha,alpha)


def scumble(x,y,rx,ry,col,alpha=.23):
    for i in range(3):
        pts=[]
        for a in np.arange(0.,tau,.14):
            u=1.+.09*cos(a*5+.25)+.049*sin(a*7.)+jitter(.07)-i*.107
            pts.append((x+cos(a)*rx*u,y+sin(a)*ry*u))
        poly(pts,col,None,1,alpha*.46)


def hatches(x,y,w,h,s=5.,k=.54,col=INK,a=.55):
    for p in np.arange(x,x+w-k*h,s):
        line((p+jitter(.72),y+h+jitter(.65)),(p+k*h,y+jitter(.42)),col,rnd(.56,1.4),a)


def barber(x1,x2,y,h,n=10):
    box((x1+x2)/2,y,x2-x1,h,PAPER,INK,1.1)
    for i,x in enumerate(np.arange(x1,x2-n/2,n)):
        if i%2==0:box(x+n*.5,y,n,h-.6,BROWN)
        else:line((x,y+h/2),(x+n,y-h/2),BROWN,.84)


def leaf(x,y,a,r,c=SAGE):
    with pose(x,y,a,r,r):
        poly([(-.3,.08),(.06,-.13),(.46,-.19),(1.,0),(.55,.155),(.08,.16)],c,INK,.055)
        line((-.21,.04),(.74,-.02),CREAM,.061,.86)


def plumage(x,y,scale=1.,ang=0.):
    with pose(x,y,ang,scale,scale):
        stroke([(0,0),(14,-17),(34,-27),(49,-29),(78,-22)],BROWN,1.76)
        for i,(xx,yy,r) in enumerate(((8,-10,.93),(15,-18,.78),(24,-23,.8),(34,-27,.94),
                                         (46,-29,.89),(57,-27,.7),(69,-25,.55))):
            a=-.67-.66*cos(i*.51)
            leaf(xx,yy,a-.57,r*22,pick((SAGE,GREEN,SEA)))
            leaf(xx,yy,a+1.32,r*18,pick((GOLD,SAGE,'b3ae71')))
        for xx,yy in ((31,-42),(41,-12),(56,-38),(58,-14)):
            dot(xx,yy,2.2,RED,INK,.66)


def compass(x,y,s):
    with pose(x,y,0,s,s):
        for i in range(24):
            a=i*tau/24
            spoke(93,480 if i%3==0 else 248,a,'9a7447',1.2 if i%3==0 else .8,.3)
        for i in range(6):
            r=(98.,94.,87.,79.,71.,65.)[i]
            ring(0,0,r,(BROWN,RED,BROWN,LEAD,BROWN,RED)[i],(1.3,2.,1.,1.,1.5,.84)[i])
        for i in range(96):
            a=i*tau/96
            spoke(79,94 if i%4==0 else 87,a,BROWN,1.6 if i%2==0 else 1.1,.85)
            if i%6==0:
                disk(72,78,a,a+tau/32,RED,BROWN,.92)
                dot(*polar(102.,a),2.8,AMBER,INK,.52)
        for i in range(8):
            a=i*tau/8
            with pose(0,0,a+pi/8):
                poly([(0,0),(19,-8),(59,0),(19,8)],'dab778',BROWN,1.18)
                poly([(0,0),(59,0),(19,8)],AMBER)
        for i in (1,3,5,7,0,2,4,6):
            with pose(0,0,i*tau/8):
                r=66 if i%2 else (109 if i==6 else 121)
                w=10 if i%2 else 17
                poly([(-6,0),(20,-w),(r,0),(20,w)],CREAM,INK,1.7)
                poly([(0,0),(20,w),(r,0)],GOLD if i%2 else (RED if i==6 else LEAD),INK,1.02)
                stroke2(w,0,r,0,INK,1.)
                if not i%2:line((23,-w+4),(r-19,-2),AMBER,1.4)
        dot(0,0,19.,GOLD,INK,1.85);ring(0,0,14.,BROWN,1.4)
        dot(0,0,8.,RED,INK,1.24);dot(-2,-3,2.8,CREAM)
        # The north arm ends with a small fleur-de-lis.
        with pose(0,-111):
            for f in (-1,1):
                with pose(0,0,0,f,1):
                    poly([(1,0),(5,-15),(12,-22),(21,-20),(25,-14),(24,-7),(19,-4),(18,-12),(13,-12),(9,-6),(3,2)],GOLD,INK,1.26)
            poly([(0,-38),(7,-23),(2,1),(-2,1),(-7,-23)],RED,INK,1.3)
            box(0,0,18,5,GOLD,INK,1.5)


def border():
    for i,c,w in ((23,BROWN,2.25),(28,WARM,1.45),(40,LEAD,2.2),(44,BROWN,1.32),(52,RED,1.52)):
        stroke([(i,i),(W-i,i),(W-i,H-i),(i,H-i),(i,i)],c,w,.92,.56)
    for side in range(4):
        x,y,a,L=[(0,0,0,W),(W,0,pi/2,H),(W,H,pi,W),(0,H,-pi/2,H)][side]
        with pose(x,y,a):
            for t in np.linspace(72,L-72,61 if L==W else 39):
                with pose(t,34):
                    poly([(-10,0),(0,-3.6),(10,0),(0,3.6)],pick((AMBER,WARM,LEAD)),BROWN,.81,.85)
                    dot(13,0,1.3,BROWN)
            for t in (.25,.5,.75):
                with pose(L*t,48):
                    poly([(-67,0),(-23.5,-8),(0,-20),(23.5,-8),(67.,0),(18,9),(0,21),(-18,9)],WASH,INK,1.32)
                    for i in (-1,1):
                        leaf(i*13,0,0 if i>0 else pi,31,GREEN)
                    dot(0,0,11.5,RED,BROWN,1.4);poly(ngon(0,0,8.2,4),GOLD,CREAM,1.17)
    for x,y,s,h in [(0,0,1,1),(W,0,-1,1),(0,H,1,-1),(W,H,-1,-1)]:
        with pose(x,y,0,s,h):
            poly([(28,28),(120,28),(94,52),(56,58),(52,94),(28,120)],WASH,BROWN,1.51)
            with pose(48,50,pi/2,1,-1):plumage(0,0,.89)
            with pose(50,48,0,1,-1):plumage(0,0,.89)
            dot(48,48,20.,GOLD,INK,1.72);ring(48,48,15.,RED,2.)
            for j in range(8):
                with pose(48,48,j*tau/8):
                    oval(7,0,6,3,LEAD,INK,.62)
            dot(48,48,4.35,CREAM,BROWN,1.07)


def oak(x,y,r,conifer=False):
    with pose(x,y,0,r,r):
        oval(.20,-.02,1.,.106,BROWN,None,1.,.41)
        stroke2(-.01,.02,.024,-.56,BROWN,.14)
        c=pick((SAGE,'799465','8b9c69','9ca25d','78895f','63916b'))
        if conifer:
            pts=[(0.,-2.64),(-.51,-1.67),(-.28,-1.73),(-.66,-1.04),(-.36,-1.13),(-.77,-.44),
                 (.0,-.27),(.77,-.45),(.36,-1.13),(.66,-1.04),(.28,-1.73),(.51,-1.67)]
            poly(pts,c,INK,.119)
            poly(pts[6:]+[pts[0]],GREEN)
            for q in (-1.68,-1.07,-.47):
                line((-.48,q),(-.08,q-.21),CREAM,.082,.87)
        else:
            pts=[]
            for a in np.arange(0.,tau,.165):
                k=.94+.082*sin(a*8+.7)+jitter(.036)
                pts.append((cos(a)*k,-1.15+sin(a)*.99*k))
            poly(pts,c,INK,.128)
            poly(pts[-3:]+pts[:12]+[(.06,-.38),(.12,-.6),(.48,-.74),(.49,-1.05),(.77,-1.09)],GREEN,None,1,.87)
            trace(pts[18:30],CREAM,.111,.69)
            trace([(-.52,-.77),(-.28,-.88),(-.14,-.78),(.31,-1.)],INK,.09,.65)
            trace([(-.22,-1.39),(.02,-1.5),(.16,-1.37)],INK,.08,.53)


def meadow():
    # Brush washes, grass and rounded, gently folded banks on the field.
    for x,y,rx,ry in ((315,468,308,196),(817,333,290,215),(920,664,326,242),
                      (505,271,139,133),(369,679,224,198),(1053,434,188,115)):
        scumble(x,y,rx,ry,'b1b35f',.27)
    for _ in range(126):
        x,y=rnd(80,1175),rnd(96,830)
        if hypot(x-249,y-245)<179.:continue
        w=rnd(15,68)
        crest=[(x+w*cos(a),y+sin(a)*w*.246) for a in np.linspace(pi,2*pi,18)]
        stroke(crest,pick((SAGE,BROWN,GREEN)),rnd(.64,1.5),.64)
        for i in range(2,15,2):
            a,b=crest[i];line((a,b+2),(a-rnd(1,5),b+rnd(5,12)),GREEN,.94,.55)
    for _ in range(530):
        x,y=rnd(76,1154),rnd(94,861)
        if hypot(x-249,y-245)<143.:continue
        for i in range(g.randint(2,5)):
            k=x+i*2.5
            line((k,y+jitter(1)),(k+rnd(-2.,4.),y-rnd(2.1,6.9)),pick((GREEN,BROWN)),rnd(.74,1.75),.7)
    woods=[]
    for px,py,rx,ry,n in [(139,404,80,98,62),(408,181,69,82,56),(465,346,93,59,38),
            (405,488,84,50,44),(532,565,37,26,13),(331,550,50,23,15),(214,715,118,53,34),
            (129,824,64,49,27),(880,219,98,89,47),(1023,259,69,65,41),(944,410,101,69,48),
            (1043,450,65,53,35),(881,572,57,49,26),(810,509,45,34,11),(1058,649,126,54,25),
            (1162,832,59,46,21),(780,324,36,33,12),(522,141,35,25,6),(531,300,26,25,5)]:
        scumble(px,py,rx*1.15,ry*1.1,GREEN,.22)
        for _ in range(n):
            a=rnd(0,tau);r=sqrt(rnd(.02,1))
            x,y=px+cos(a)*r*rx,py+sin(a)*r*ry
            if 76<x<1170 and 102<y and hypot(x-249,y-245)>149:
                woods.append((x,y,rnd(5.7,12.3),g.random()<.37))
    for x,y,r,s in sorted(woods,key=lambda a:a[1]):oak(x,y,r,s)
    compass(249,245,1.07)


def cloud(x,y,k):
    # Interlocking curls in the cartographer's sea-of-clouds convention.
    with pose(x,y,0,k,k):
        edge=[(-81.,6.),(-66.,3.)]
        for cx,cy,r,a,b in ((-51,2,16,pi,5.7),(-27,-6,18,3.65,5.6),(3.,-13,25.,3.6,6.05),
                              (34,-9.,14.,3.21,5.64),(55,0,16,3.5,6.35)):
            edge+=arc(r,a,b,cx,cy,12)
        edge+=[(84.,5.),(60,17.),(36,20.),(11,18.),(-17,23.),(-54,19.),(-79,11.)]
        poly(edge,'fff0c0',LEAD,1.49)
        poly(edge[-8:]+[(-76,9),(-52,5),(-33,13),(-13,3),(21,8),(39,3),(66,1)],'9cb99a',None,1,.78)
        for cx,cy,r in ((-49,1,10),(3,-13,18),(56,2,11)):
            trace([(cx+cos(a)*(r-i*.25),cy+sin(a)*(r-i*.25))
                   for i,a in enumerate(np.linspace(pi,pi*2.94,32))],SEA,1.36,.86)
        for i in range(8):
            u=rnd(-73.,40.);v=rnd(7,16)
            stroke2(u,v,u+rnd(9,43.),v-.8,LEAD,rnd(.7,1.28),.63)
        stroke2(-57,24,36,24,SEA,1.13,.72)


def sea():
    floor=pos(0,-172.7)[1]
    for i in range(20):
        x=75+i*55
        scumble(x,floor+29,65,rnd(39,61),SEA,.25)
    for i in range(60):
        x=rnd(79,1076);y=rnd(floor+17,1215)
        stroke2(x,y,x+rnd(12,116),y+jitter(1.),pick((LEAD,SEA)),rnd(.72,1.4),.6)
    for i in range(13):
        x=139+i*78+jitter(8)
        cloud(x,floor+18+jitter(13.),rnd(.89,1.16))
    for i in range(8):
        x=152+i*130+jitter(22)
        cloud(x,floor+57+jitter(17),rnd(.69,1.08))


def roof(p,ridge,issouth):
    x,y=p[:2]
    angle=-2.*atan2(p[5],p[6])
    a,b,c,d,z,h,span,longitudinal,*_=ridge
    w=(c-a)*p[7]*.5*SURVEY
    t=(d-b)*p[8]*.5*SURVEY
    if longitudinal:
        w,t=t,w;angle+=pi*.5
    k=max(.88,.48*span*SURVEY*p[8 if longitudinal else 7])
    with pose(*pos(x,y),angle):
        if g.random()<.23:
            dot(w*.29,t*1.52,rnd(1.8,3.15),SAGE,GREEN,.64)
        col=pick(('b66339','af633b','9f4e32','bc7948','608380','6e8572','9a693e','7f936c')) if not issouth else pick(('a75838','995237','667f68'))
        box(.85,1.15,2*w+.77,2*t+.72,BROWN,None,1.,.68)
        box(0,0,2*w,2*t,col,INK,1.18)
        poly([(-w,-t),(w,-t),(k,0),(-k,0)],mix(col,CREAM,.35),INK,.62)
        poly([(-w,t),(w,t),(k,0),(-k,0)],mix(col,DARK,.31),INK,.51)
        line((-k,-.22),(k,-.22),WASH,.96,.96)
        if w>4.25:
            line((w-.91,-t+.4),(w-.91,t-.43),CREAM,.74,.72)
            line((-w+.47,-t+.55),(w,-t+.55),CREAM,.79,.96)
            if g.random()<.37:
                box(w*.50,t*.46,1.73,2.26,CREAM,INK,.7)


def gate(x,y,s=1.,flag=False):
    with pose(x,y,0,s,s):
        oval(2,4,37,5,BROWN,alpha=.38)
        box(0,-10,44,23,WASH,INK,1.88)
        poly([(-8,2),(-8,-9),*arc(8,pi,tau,0,-9,15),(8,2)],DARK,INK,1.65)
        trace(arc(11,pi,tau,0,-9),BROWN,1.34)
        for i in (-1,1):
            xx=i*19
            box(xx,-12,13,32,PAPER,INK,1.66)
            hatches(xx-.1,-26,7,28,2,.08)
            box(xx,-27,16,4,AMBER,INK,1.6)
            poly([(xx-9,-29),(xx,-48),(xx+9,-29)],SEA,INK,1.75)
            line((xx,-47),(xx+3.,-30),GOLD,1.07)
            box(xx,-16,3,9,INK);dot(xx,-48,1.92,GOLD,INK,.83)
            if flag:
                line((xx,-48),(xx,-57),INK,1.4)
                poly([(xx,-57),(xx+12,-55),(xx+8,-53),(xx+12,-50),(xx,-51)],RED,BROWN,.78)
        box(0,-22,25,4,GOLD,INK,1.52)
        for p in range(-10,11,5):box(p,-25,3.45,4,PAPER,INK,1.09)


def clock(x,y,s):
    with pose(x,y,0,s,s):
        box(2,-20,24,47,BROWN,None,1,.41)
        box(0,-21,24,46,WASH,INK,1.96)
        box(7,-21,7.6,43,BROWN,None,1,.52)
        for u in (-6,0,6):box(u,-9,2.6,12,INK)
        box(0,-20,26,3.5,AMBER,INK,1.5)
        dot(0,-32,10,CREAM,INK,1.65)
        trace([(-5,-35),(0,-32),(3,-39)],INK,1.68)
        for i in range(12):spoke(7,9,i*tau/12,INK,1.,1.,0,-32)
        box(0,-45,29,4,GOLD,INK,1.77)
        box(0,-51,18,9,INK,BROWN,1.4)
        for u in (-8,-3,3,8):box(u,-51,2.1,8,WASH)
        poly([(-15,-55),(-7,-59),(0,-83),(7,-59),(15,-55)],RED,INK,1.76)
        line((0,-80),(3,-57),GOLD,1.28)
        line((0,-80),(0,-89),INK,1.46)
        dot(0,-85,2.38,GOLD,BROWN,1.29)


def tiny_hall(x,y):
    with pose(x,y):
        box(0,0,73,28,WASH,INK,2.)
        for j in range(-3,4):
            box(j*9,-2,4,13,INK)
            dot(j*9,-8,2.,INK)
        poly(arc(31,pi,tau,0,-12),SEA,INK,2.)
        for k in (-.87,-.57,-.25,.1,.55,.83):
            trace([(31*k*cos(a),-12+31*sin(a)) for a in np.linspace(1.5*pi,tau,15)],GOLD,1.13)
        box(0,-13,65,3,AMBER,INK,1.4)
        box(0,-44,7,6,WASH,INK,1.3);dot(0,-49,4,LEAD,INK,1.)
        for j in (-35,35):
            box(j,-8,10,43,WASH,INK,1.82)
            box(j,-29,13,5,AMBER,INK,1.67)
            poly([(j-8,-31),(j,-53),(j+8,-31)],LEAD,INK,1.8)
            box(j,-21,3,10,INK)
        box(0,15,83,4,WASH,INK,1.62)


def town():
    data=json.loads(gzip.decompress((WORLD/'catalogue.bin').read_bytes()))['objects']
    x,y=pos(0,-154);r=464*SURVEY
    floor=pos(0,-172.7)[1]
    wall=arc(r,pi,tau,x,y,230)
    area=wall+[(x+r,floor),(x-r,floor)]
    poly(area,'ebcf97',BROWN,2.)
    with clip(area):
        for radius in (69,85,97,111,126,143,160,178,198,222,251,280,309,338,371,402,435):
            ring(WORLD_X,WORLD_Y,radius*SURVEY,AMBER,2.5,.45)
            ring(WORLD_X,WORLD_Y,radius*SURVEY,CREAM,1.55,.87)
        for _ in range(1950):
            u,v=rnd(x-r,x+r),rnd(y-r,floor)
            if hypot(u-x,v-y)>r-11 or hypot(u-x,v-WORLD_Y)<61:continue
            a=atan2(v-WORLD_Y,u-x)
            q=pick((WARM,BROWN,SAGE))
            line((u,v),(u+cos(a)*rnd(1,8),v+sin(a)*rnd(1,7)),q,rnd(.63,1.74),.54)
        for u,v in ((0,301),(-446,0),(445,0),(0,-165)):
            line(pos(0,0),pos(u,v),BROWN,22.,.69)
            line(pos(0,0),pos(u,v),CREAM,19.,.97)
            line(pos(0,0),pos(u,v),AMBER,1.38,.81)
        for obj in data:
            if obj['k'] not in ('R01','R02','R03'):continue
            for p in obj['instances']:
                roof(p,roof_source(obj['i']),p[1]<-110)
        for _ in range(370):
            u,v=rnd(x-r,x+r),rnd(y-r,floor)
            dist=hypot(u-x,v-WORLD_Y)
            if hypot(u-x,v-y)>r-8 or dist<222 or abs(u-x)<14 or abs(v-WORLD_Y)<14:continue
            if min(abs(dist-a*SURVEY) for a in (208,237,265,295,322,355,386,418))<10.1:continue
            dot(u,v,rnd(2,4.2),pick((SAGE,GREEN,'969859')),INK,.98)
            dot(u-1.,v-1.,1.,WASH)
    trace(wall,INK,16.)
    trace(wall,WARM,12.)
    trace(wall,WASH,7.8)
    for j in range(168):
        a=pi+pi*j/167
        with pose(*polar(r,a,x,y),a+pi/2):
            box(0,-5,5.45,5.6,PAPER,INK,1.28)
            line((-3,3),(3,3),INK,.85)
    for o in data:
        if o['k']!='R08':continue
        for p in o['instances']:
            xx,yy=pos(*p[:2])
            if abs(xx-x)<30:continue
            n=8
            poly(ngon(xx+1,yy+2,11.,n),BROWN,INK,1.35)
            poly(ngon(xx,yy,10.,n),WASH,INK,1.4)
            for j in range(n):
                a=tau*j/n
                poly([(xx,yy-2),polar(8,a,xx,yy),polar(8,a+tau/n,xx,yy)],SEA if j>=4 else LEAD,INK,.69)
            dot(xx,yy-2,2,GOLD)
    # The straight wall touches the cloud sea. No concentric outer lip.
    box(x,floor-10,r*2,21,WARM,INK,2.1)
    for j in range(3):
        for u in np.arange(x-r+8+(j%2)*7,x+r-3,15):
            box(u,floor-4-j*6.2,14,5.8,pick(('d9b070','c99559','d4ae73','e3ba78')),BROWN,.7)
    for u in np.arange(x-r+4,x+r,11):
        box(u,floor-22,7,8,CREAM,INK,1.25)
    box(x,floor-15,r*2,4.,PAPER,INK,1.27)
    for i in range(13):
        u=x-r+7+(2*r-14)*i/12
        box(u,floor-13,19,31,WASH,INK,1.75)
        box(u+5.7,floor-13,6,28,'ad7446')
        box(u,floor-29,22.,4,WASH,INK,1.45)
        for t in (-4,1):box(u+t,floor-18,2.25,8,INK)
        poly([(u-13,floor-31),(u,floor-50),(u+13,floor-31)],'a95637',INK,1.65)
        line((u,floor-50),(u+5,floor-33),GOLD,1.1)
        dot(u,floor-50,1.8,GOLD,INK,.97)
    # The central plaza has four pools, paving rays and a single clock.
    cx,cy=pos(0,0)
    dot(cx,cy,65.,PAPER,BROWN,2)
    for t in range(24):spoke(15,60,t*tau/24,AMBER,1,.55,cx,cy)
    for v in (19.,37.,57.,62.):ring(cx,cy,v,WARM,1.3,.79)
    for u in (-29,29):
        for v in (-25,25):
            dot(cx+u,cy+v,9.,CREAM,INK,1.4)
            dot(cx+u,cy+v,6.5,SEA,LEAD,1.)
            dot(cx+u,cy+v,2.33,CREAM,INK,.86)
    clock(cx,cy+16.,1.03)
    tiny_hall(*pos(0,-114))


def road(points,w=14.):
    for color,width,a in ((BROWN,w+4,.95),(WARM,w+2,1),(CREAM,w,1),(WASH,w-5,.6)):
        stroke(points,color,width,a,.18)
    for (x,y),(u,v) in zip(points,points[1:]):
        m=hypot(u-x,v-y)
        for j in range(int(m*.21)+1):
            d=rnd(.1,.9);k=pick((-1.,1.))*rnd(.53,.96)*w*.5
            a=x+(u-x)*d+k*(v-y)/m;b=y+(v-y)*d-k*(u-x)/m
            line((a,b),(a+(u-x)/m*2,b+(v-y)/m*2),WARM,1.09,.76)


def wayside(x,y,s,open_bay=False):
    with pose(x,y,0,s,s):
        oval(1.,2.2,33,5.6,BROWN,None,1,.31)
        box(0,-11.,44,23,WASH,INK,1.84)
        box(1,-10.,39,19,INK if open_bay else PAPER,INK,.86)
        for h in (-21.,0.,21.):
            box(h,-9.5,3,21,AMBER,INK,1.28)
            box(h,-1.,5.5,5.,PAPER,INK,1.1)
        box(.3,-20.,48,4.6,BROWN,INK,1.63)
        if open_bay:
            for xx in (-18.,3.):
                trace([(xx,-17),(xx+7,-11)],WARM,1.8)
                trace([(xx,-5),(xx+14,-5)],PAPER,1.5)
                box(xx+8,-1.5,17,2.4,AMBER,INK,.69)
        else:
            for h in (-11.,10):
                box(h,-11.,8,10,LEAD,INK,1.)
                line((h,-16.),(h,-6.),CREAM,.86)
        poly([(-30,-21),(-17,-35),(19,-35),(30,-21)],SEA if open_bay else 'a95a32',INK,2.38)
        for t in range(-17,22,5):
            line((t,-33),(t*1.31-2,-22),INK,.96,.78)
        for h in (-29.,-25.):line((-20.,h),(22,h),WASH,1.,.85)
        line((-19,-35),(21,-35),INK,2.62)
        if open_bay:
            box(0,-21.,18,4.8,GOLD,INK,1.27)
            dot(0,-21.,1.39,RED)
            line((-19,-35),(-19,-56),INK,1.91)
            poly([(-19,-55),(2,-55),(17,-50),(4,-46),(-19,-47)],RED,INK,1.18)
            oval(-11,-51,2.,2.,WASH)


def routes():
    # Two other city gates, then the continuous central road.
    for row in [[(-230,249),(-267,316),(-297,362),(-334,408),(-377,445),(-414,466),(-458,484),(-508,505)],
                [(410,63),(432,87),(461,120),(495,160),(533,204)]]:
        road([pos(*p) for p in row],10.)
        gate(*pos(*row[0]),.73)
    trail=[pos(0,68),pos(0,335)]+[pos(lane(y),y) for y in np.arange(337,792,3)]
    road(trail,17)
    for i in (-1,1):
        pts=[pos(i*28+lane(y),y) for y in (337,350,395,415)]
        stroke(pts,BROWN,1.9)
        for u in range(4):
            for v in range(4):
                Y=347+v*19
                X=float(lane(Y))+(35+u*16)*i
                oak(*pos(X,Y),6.5,False)
        if i<0:
            wayside(*pos(-47,379),.58)
            wayside(*pos(-18,358),.47)
        else:wayside(*pos(41,397),.66)
    red=[p for p in trail if p[1]>145.]
    stroke(red,'923424',4.4,.99,.18)
    for h in range(90,707,29):
        x,y=pos(float(lane(h)) if h>=335 else 0,h)
        dot(x,y,3.1,GOLD,RED,1.49)
    gate(*pos(0,310),1.05)
    u,v=pos(0,335)
    for f in (-1.,1.):
        box(u+f*12.4,v,5,16,WARM,INK,1.45)
        for i in range(4):stroke2(u+f*(9+2*i),v-6,u+f*(9+2*i),v+6,INK,1.1)
    # A dry stone stile and a wind vane at the bend.
    xx,yy=pos(float(lane(531)),531.)
    for i in range(3):
        for xx1 in range(7):
            sx=xx-117+xx1*14+(i%2)*6
            box(sx,yy-5-6*i,13,6,pick((WASH,PAPER,'caa066')),BROWN,1.04)
    for sx in (xx-26,xx-69):
        box(sx,yy-11.,5.,32.,AMBER,INK,1.39)
        box(sx,yy-27,9.,3.6,PAPER,INK,1.08)
    trace([(xx-63,yy+2),(xx-36,yy-23)],BROWN,3.)
    trace([(xx-31,yy+1),(xx-66,yy-21)],BROWN,3.)
    with pose(xx+30,yy+1):
        stroke2(0,0,0,-62,INK,3.6)
        stroke2(-8,0,9,0,BROWN,4.)
        box(0,-33,7.,5.,GOLD,INK,1.49)
        poly([(-3,-22),(-3,-33),(32,-33),(41,-27),(32,-22)],WARM,INK,1.6)
        stroke2(4,-27,31,-27,CREAM,1.7)
        dot(0,-61,3.,GOLD,INK,1.4)
        poly([(-18,-51),(-8,-56),(-8,-53),(13,-53),(20,-57),(19,-45),(12,-49),(-8,-49),(-8,-46)],RED,INK,1.52)
    # The dotted turning points unambiguously link the pictogram to its
    # actual surveyed position, and indicate the rest lies east of the road.
    a,b=pos(lane(719),719.)
    x,y=pos(48.29110936718239,719.)
    stroke2(a,b,x+51,y,RED,3.16)
    for radius,c in ((12,CREAM),(9,RED),(5,GOLD)):
        dot(x,y,radius,c,BROWN,1.2)
    for u in (19,29,39):dot(x+u,y,2.8,WASH,RED,1.11)
    wayside(x+73,y+14,1.64,True)
    with pose(a-24,b+6):
        stroke2(0,1,0,-30,INK,3.05)
        poly([(3,-28),(3,-17),(-25,-17),(-32,-22.5),(-25,-28)],RED,INK,1.66)
        stroke2(-23,-22,-3,-22,WASH,1.52)
        poly([(-4,-15),(-4,-6),(12,-6),(18,-10),(12,-15)],LEAD,INK,1.39)


def arch(x,y,w,h,c=DARK,frame=INK,weight=1.8):
    r=w*.5
    poly([(x-r,y),*arc(r,pi,tau,x,y-h+r,13),(x+r,y)],c,frame,weight)


def turret(x,y,w,h,stone=False):
    with pose(x,y,0,w/76,h/366):
        box(0,-90,58,184,'d9b279',INK,2.72)
        box(17,-90,21,180,'a47b52')
        for i in range(10):
            t=-8-i*16.5
            stroke2(-27,t,27,t,BROWN,.98,.76)
            for v in (-17+i%2*9,6+i%2*11):line((v,t),(v,t-16.),BROWN,.82,.63)
        for j in (-17,0,17):
            arch(j,-118.,8.,36.,LEAD,INK,1.86)
            line((j-4,-118),(j-4,-149),MILK,1.36)
        for a,wid in ((-160,61),(-166,67),(-171,72),(-178,77),(-225,75),(-231,81)):
            box(0,a,wid,5.8,PAPER if a%2 else AMBER,INK,1.81)
        box(0,-201,66,42,INK,INK,1.93)
        for j in range(-30,31,10):
            box(j,-201.,4.,43.,WASH,INK,1.08)
            box(j,-220,7,4,PAPER,BROWN,1.02)
            box(j,-183,7,4,PAPER,BROWN,1.02)
        for i in range(-30,31,10):
            poly([(i-3,-176),(i+3,-176),(i+2,-164),(i-2,-164)],WASH,INK,1.12)
        shade='b96238' if stone else '3e7779'
        p=[(-43,-234.),(-33,-248.),(-12,-314.),(0,-362.),(12,-314.),(33,-248.),(43,-234.)]
        poly(p,shade,INK,2.71)
        poly(p[3:]+[(0,-234)],'7b4934' if stone else '31575e',INK,1.)
        for j in (-30,-20,-9,0,11,23,30):
            trace([(0,-359),(j*.39,-301),(j,-237)],GOLD,1.21)
        for j in range(1,10):
            t=j*.089
            line((-37*t,-359+124*t),(37*t,-359+124*t),INK,.86,.89)
        box(0,-235.,86.,4.7,GOLD,INK,1.62)
        line((0,-362.),(0,-381.),INK,1.87)
        dot(0,-368,4.,GOLD,INK,1.55)


def bird(x,y,s,angle):
    with pose(x,y,angle,s,s):
        poly([(-19.,-9.),(-12.,-7.),(-3.,-3.),(.9,-.2),(8,-6),(15,-7),(23,-6),(15,-5),(8,-3),
              (3,2),(7,5),(.7,3.6),(-4.,6.),(-1.,2.),(-8.,-4.)],LEAD,DARK,.86)


def dome():
    # Copper cupola: elliptical ribs, overlapping plates and a small lantern.
    box(0,-13,418.,35.,WARM,INK,2.94)
    cap=[(212*cos(a),-24.+170*sin(a)) for a in np.linspace(pi,tau,124)]
    poly(cap,'48817b',INK,3.1)
    with clip(cap):
        for i in range(16):
            k1,k2=sin(pi*(i/16-.5)),sin(pi*((i+1)/16-.5))
            a=[(212*k1*cos(t),-24+170*sin(t)) for t in np.linspace(-.5*pi,0,42)]
            b=[(212*k2*cos(t),-24+170*sin(t)) for t in np.linspace(0,-.5*pi,42)]
            col=mix('96af86','33686a',min(1,.13+.89*(i/15)))
            if i%2:col=mix(col,LEAD,.18)
            poly(a+b,col,LEAD,1.77)
            trace([(xx+1.,yy) for xx,yy in a],GOLD,1.32)
            trace([(xx+3.,yy) for xx,yy in a],PAPER,1.04,.88)
        for j in range(19):
            t=-pi/2+(j+1)*pi/38
            r=212*cos(t)
            yy=-24+170*sin(t)
            stroke2(-r,yy,r,yy,LEAD,1.12,.92)
            for x in np.arange(-r+7+(j%2)*8,r-2,20):
                line((x,yy),(x*.97,yy-9.),LEAD,.89,.68)
        for _ in range(338):
            x,y=rnd(-210,210),rnd(-190,-26)
            line((x,y),(x+rnd(3,11),y-.62),CREAM,rnd(.54,1.12),.41)
    for j in range(-3,4):
        x=j*54.
        box(x,-69,16.,20.,WASH,INK,1.66)
        arch(x,-60.,8.,14.,DARK,INK,1.01)
        poly([(x-12,-79),(x,-90),(x+12,-79)],WARM,INK,1.61)
        line((x-12,-59.),(x+12,-59.),INK,2.)
    for j in range(-209,210,11):box(j,-12,6.,13.,WASH,INK,1.14)
    for t,w,c in ((-26,432,GOLD),(-21,441,CREAM),(-17,434,AMBER),(-3,427,GOLD),(2,434,PAPER)):
        box(0,t,w,5.,c,INK,1.72)
    box(0,-208.,35.,30.,DARK,INK,2.45)
    for j in range(-15,16,6):box(j,-208,2.8,28,WASH,INK,.92)
    box(0,-195.,52.,6.,AMBER,INK,1.87)
    box(0,-222.,48.,5.,GOLD,INK,1.8)
    poly([(-24,-225),(-13,-230),(-3,-241),(0,-251),(3,-241),(13,-230),(24,-225)],RED,INK,2.)
    line((0,-237),(0,-273),INK,2.)
    dot(0,-255,5.,GOLD,INK,1.65)


def facade(x,y,w,h,roof):
    with pose(x,y):
        box(0,-h/2,w,h,pick((PAPER,WASH,'e6c586','cea46b')),INK,2.1)
        box(w*.27,-h/2,w*.41,h-2,'b18456',None,1,.63)
        hatches(-w*.48,-h+4,w*.98,h-6,4,.36,BROWN,.46)
        n=max(2,round(w/22))
        for i in range(n):
            k=w*((i+.5)/n-.5)
            box(k,-h+21.,8,16,LEAD,INK,1.53)
            line((k,-h+14),(k,-h+28),GOLD,1.19)
            line((k-6,-h+31),(k+6,-h+31),BROWN,2.21)
        s=w*.51
        box(s*.54,-h-s*.5,11.,s*.49,'cb9053',INK,2)
        box(s*.54,-h-s*.71,16.,6.,WASH,INK,1.74)
        shape=[(-s-3,-h),(-s*.38,-h-s*.77),(s*.44,-h-s*.77),(s+3,-h)]
        poly(shape,roof,INK,2.52)
        with clip(shape):
            for t in range(9):
                yy=-h-4.-t*5
                line((-s,yy),(s,yy),INK,1.07,.83)
                line((-s,yy+1.25),(s,yy+1.25),GOLD,.84,.75)
            for xx in np.arange(-s,s+4,11):line((xx,-h),(xx*.44,-h-s*.77),DARK,1.11,.7)
        box(0,-h,w+10.,4.,WASH,INK,1.79)


def portrait():
    # A little architect's elevation, independent of the scaled plan.
    with pose(1583.,579.):
        for i in range(5):
            scumble(-12.,39.,323-i*15,346-i*8,'e1b866',.093)
        cx,cy=0.,-186.
        for j in range(96):
            a=j*tau/96.
            spoke(152,rnd(246,293) if j%2==0 else rnd(192,237),a,AMBER,1.68 if j%2==0 else .91,.78,cx,cy)
            if j%4==0:dot(*polar(165.,a,cx,cy),2.27,RED)
        dot(cx,cy,151.,'e4af4e',BROWN,1.82,.58,.89)
        ring(cx,cy,146.,AMBER,2.93)
        ring(cx,cy,141.,CREAM,2.11)
        for i in range(40):spoke(104,142,i*tau/40,AMBER,1.22,.77,cx,cy)
        for i in range(26):
            x,y=rnd(-354.,241.),rnd(-259.,114.)
            stroke2(x,y,x+rnd(12.,132.),y-.2,AMBER,1.21,.56)
        for a,b,s,r in [(-239,-346,.9,.17),(-271,-324,.59,.18),(-180,-336,.58,-.26),
                        (222,-260,1.,-.09),(262,-280,.71,-.25),(304,-246,.52,-.33),(253,-235,.45,.14)]:
            bird(a,b,s,r)
        for x in (-208.,208.):turret(x,119.,68.,342.)
        box(0,102,385,211.,WASH,INK,3.)
        box(108.,104,170.,207.,'c49861')
        for i in range(18):
            y=i*12.
            stroke2(-191,y,191,y,BROWN,1.21,.78)
            for x in np.arange(-183+(i%2)*14,184,29):line((x,y),(x,y+12.),BROWN,.92,.7)
        for x in range(-176,177,32):
            arch(x,87.,19.,59.,LEAD,INK,2.13)
            trace(arc(13.,pi,tau,x,37.),BROWN,1.84)
            line((x,31),(x,88),GOLD,1.4)
            line((x-9,48),(x+9,48),GOLD,1.4)
            box(x,88,24,3,PAPER,INK,1.24)
        for y in (12,97,103,112,171,177):
            box(0,y,402.,5.,PAPER,INK,1.88)
        for x in (-171.,-121.,121.,171.):arch(x,171,21.,48.,LEAD,INK,2.)
        dome()
        for x in (-171.,171.):turret(x,201.,89.,457.)
        # A rose window and stepped portico.
        box(0,166,164,99,WASH,INK,2.5)
        for x in (-67.,-47.,47.,67.):box(x,173,11,102,CREAM,INK,2.)
        arch(0,227,65,94,LEAD,INK,2.76)
        for i in range(-3,4):line((i*8.,154),(i*8.,213),GOLD,1.39)
        for j in range(9):line((-30.,157+j*8),(30,157+j*8),WASH,1.32)
        box(0,120.,175.,8.,AMBER,INK,2.2)
        poly([(-95.,116.),(0.,39.),(95.,116.)],WASH,INK,2.26)
        for t in (-6.,0.,6.):trace([(-97.,112.+t),(0.,34.+t),(97.,112.+t)],INK,1.84)
        dot(0,86.,23.,LEAD,INK,2.)
        ring(0,86.,19.,GOLD,1.72)
        for i in range(10):spoke(4,19.,i*tau/10,WASH,1.57,.97,0,86.)
        dot(0,86.,5.,GOLD,INK,1.5)
        for u in (-1.,1.):
            for i,(x,w,h) in enumerate(((311.,74.,89.),(254.,86.,111.),(185.,78.,84.),(107.,98.,65.))):
                facade(x*u,217.,w,h,('527870','ad5737','98714d','af5a36')[i])
        # Wall lights and paired covered lookouts, as seen above the clouds.
        box(0,263,639.,103.,'cc9659',INK,2.51)
        for k in range(8):
            for x in np.arange(-300.+(k%2)*15.4,305.,30.8):
                box(x,219+k*12.,30.2,11.6,pick(('bb8b51','dca968','dcb57a','deb775','d6a262')),BROWN,1.01)
                if g.random()>.33:line((x-12,215+k*12),(x+11,215+k*12),PAPER,1.11,.86)
        box(0,229.,655.,8.,WASH,INK,2.16)
        for i in range(-14,15):
            x=i*22.
            box(x,205.,13.,18.,WASH,INK,1.79)
            box(x,196.,16.,3.,PAPER,INK,1.35)
            poly([(x-6,232),(x+7,232),(x+4,244),(x-4,244)],WARM,INK,1.29)
        for t in (-289.,289.):turret(t,320.,83.,316.,True)
        for t in (-195.,-109.,-34.,34.,109.,195.):arch(t,291.,7.,25.,BROWN,INK,1.89)
        # Lift the silhouette straight out of a sunlit bank of cloud.
        for i in range(22):
            xx=rnd(-313,313)
            scumble(xx,359+rnd(-26,45),rnd(58,89),rnd(29,58),SEA,.25)
        for i in range(6):
            cloud(-287+i*114,309+jitter(14),rnd(1.,1.4))
        for i in range(4):cloud(-234+i*156,359+jitter(5),rnd(1.36,1.66))
        for i in range(3):cloud(-126+i*132,406+jitter(10),rnd(1.,1.26))
        for i in range(19):
            u,v=rnd(-249,117),rnd(418,459)
            stroke2(u,v,u+rnd(20,142),v+jitter(.65),SEA,1.21,.84)
        for k in (-1.,1.):
            with pose(0,0,0,k,1):
                stroke([(23,539),(82,543),(132,532),(182,515),(209,494),(238,492),(277,504)],BROWN,2.38)
                for i in range(4):
                    with pose(43+i*51,538-i*i*4.3,-.06-i*.13):
                        plumage(0,0,.7)
                        with pose(0,0,0,1,-.87):plumage(0,0,.62)
        with pose(0,540):
            poly(ngon(0,0,47,4),WASH,BROWN,2.)
            poly(ngon(0,0,38,4),LEAD,INK,1.97)
            for i in range(8):
                with pose(0,0,tau*i/8):
                    poly([(-4,0),(0,-28 if i%2==0 else -21),(4,0)],GOLD,CREAM,1.11)
            dot(0,0,8.,RED,INK,1.44)


def vellum(base):
    # Weathering is generated from scratch. Deform the ink before applying
    # fibres, rubbed edges, contact stains and the faded pair of old folds.
    rng=np.random.default_rng(7233)
    def grain(c):
        q=rng.standard_normal((ceil(H/c),ceil(W/c)),dtype='f')
        return cv.resize(q,(W,H),interpolation=cv.INTER_CUBIC)
    yy,xx=np.mgrid[:H,:W].astype('f')
    g1,g2=grain(89),grain(4)
    dst=cv.remap(base,xx+.89*g1+.42*grain(15)+.186*g2,
                 yy+.86*grain(106)+.5*grain(23)+.156*grain(3),cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
    sheet=dst.astype('f')
    edge=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))
    field=grain(167)*4.3+grain(71)*3.6+grain(20)*2.96+grain(7)*2.22+g2*1.64+grain(1)*2.3
    field+=-19*np.exp(-edge/82)-34*np.exp(-edge/17)
    field-=np.maximum(0,grain(63)+grain(24)*.38-1.32)*13.
    for center,spatial in ((750,xx),(1396,xx),(608,yy)):
        dist=spatial-center+g1*.85+g2*.28
        field+=11.5*np.exp(-(dist/2.1)**2)-9.8*np.exp(-((dist-4.)/4.)**2)-4.6*np.exp(-(dist/12.)**2)
    sheet+=field[...,None]*np.array([.82,1.,1.13],'f')
    for _ in range(4800):
        x=g.randrange(W);y=g.randrange(H)
        r=1 if g.random()<.95 else 2
        c=sheet[y,x]+rnd(-34,15)
        cv.line(sheet,(x,y),(x+g.randrange(0,5),y+g.randrange(-1,2)),tuple(map(float,c)),r)
    return np.clip(sheet,0,255).astype('uint8')


def main():
    global C
    surface=sk.Surface(W*2,H*2)
    pen.C=C=surface.getCanvas()
    C.scale(2.,2.);C.clear(sk.ColorSetARGB(255,*rgb(PAPER)))
    with clip([(54.,54.),(W-54.,54.),(W-54.,H-54.),(54.,H-54.)]):
        meadow()
        sea()
        town()
        routes()
        portrait()
    border()
    arr=surface.makeImageSnapshot().toarray(colorType=sk.ColorType.kRGBA_8888_ColorType)
    image=Image.fromarray(vellum(cv.resize(arr[:,:,:3],(W,H),interpolation=cv.INTER_AREA)))
    temp=WORK/'fieldwork'/'waybill-draft.webp'
    temp.parent.mkdir(exist_ok=True,parents=True)
    image.save(temp,format='WEBP',quality=81,method=5)
    target=WORLD/'waybill.webp'
    temp.replace(target)
    print(target,target.stat().st_size,flush=True)


if __name__=='__main__':main()
