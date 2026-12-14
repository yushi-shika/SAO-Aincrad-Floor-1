"""Tracked poses for the farmhouses and two breezy stone mills by the fields.
The shafts, collars and canvas form an independent rotating mesh. Their pivots
are identical in the Cycles photographs and the local walking scene.
"""
from math import sin,cos,tau,pi
import numpy as np
from orchard import Model
from mileposts import (OAK,RAIL,BRONZE,VERDIGRIS,ASH,SLATE,CLAY,MAHOGANY,BRASS,
                      SAND,ROCK,LIMESTONE,STONE,spar,turned,plate)
from tillage import MILLS,BARNS,at

IVORY,CIDER,PLASTER,GLASS,PLANKS,CANVAS=77,76,84,14,65,77
ARM,PIN=4.117,11.973

def mill(roof,rich=False):
    m=Model(215)
    n=24 if rich else 15
    turned(m,0.,0.,0.,[(-1.61,3.804),(1.136,3.69),(1.473,3.42)],ROCK,n)
    turned(m,0.,0.,0.,[(1.42,3.445),(6.814,2.991),(11.646,2.771),(12.258,2.773)],IVORY,n)
    for z,r,d,mat in [(1.49,3.5,.23,SAND),(6.67,3.145,.193,ASH),(11.57,2.902,.298,OAK),
                       (12.203,3.13,.206,BRONZE),(12.291,3.46,.173,RAIL)]:
        turned(m,0.,0.,0.,[(z-d*.5,r),(z+d*.5,r)],mat,n,.86)
    turned(m,0.,0.,0.,[(12.29,3.624),(12.56,3.385),(14.97,1.071),(15.56,.19)],roof,n)
    turned(m,0.,0.,0.,[(15.14,1.13),(15.63,.26),(16.592,.118)],VERDIGRIS,12)
    turned(m,0.,0.,0.,[(16.314,.158),(16.582,.22),(16.893,.034)],BRASS,8)
    for side in (-1,1):
        # Deep door leaves beneath a stone and timber lintel.
        x=-3.587
        m.block(x,side*.608,1.375,.32,1.183,2.969,MAHOGANY)
        m.block(x+.18,side*1.316,1.41,.532,.277,3.131,SAND)
        if rich:
            for z in (.43,1.873):m.block(x-.17,side*.642,z,.079,1.021,.087,BRONZE)
            spar(m,(x-.189,.085*side,.56),(x-.189,1.079*side,1.842),.108,.129,ASH)
    m.block(-3.41,0,2.971,.62,3.12,.382,STONE)
    for j in range(8):
        a=j*pi*.25;c,h=cos(a),sin(a)
        def loc(r,u,z):return [r*c-u*h,r*h+u*c,z]
        if j%2==0:
            for z,r in [(5.14,3.115),(9.2,2.901)]:
                spar(m,loc(r,-.392,z),loc(r,.392,z),.128,1.561,GLASS,.72)
                spar(m,loc(r+.037,-.525,z-.812),loc(r+.037,.525,z-.812),.248,.149,OAK)
                if rich:
                    for u in [-.5,.5]:
                        spar(m,loc(r,u-.115,z),loc(r,u+.115,z),.192,1.585,roof)
                    spar(m,loc(r+.087,-.386,z),loc(r+.087,.386,z),.077,.092,ASH)
                    spar(m,loc(r+.091,0.,z-.785),loc(r+.091,0.,z+.789),.052,.068,ASH)
        elif rich:
            spar(m,loc(3.208,0,6.881),loc(2.859,0.,11.659),.103,.173,ASH)
        if rich:
            spar(m,loc(3.506,0,12.39),loc(.952,0,15.128),.114,.129,VERDIGRIS,.94)
    m.sweep([(2.414,0,PIN),(4.321,0,PIN)],.227,MAHOGANY,12)
    m.sweep([(2.567,0,PIN),(3.098,0,PIN)],.521,BRONZE,12)
    m.sweep([(3.826,0,PIN),(4.32,0,PIN)],.449,VERDIGRIS,12)
    if rich:
        # Short rear gallery, linked to the stone jamb by radial joists.
        turned(m,0,0,0.,[(6.431,3.587),(6.617,3.578)],OAK,24)
        for j in range(16):
            a=tau*j/16;u,v=cos(a),sin(a)
            spar(m,(3.032*u,3.032*v,5.883),(3.54*u,3.54*v,6.41),.112,.111,OAK)
            spar(m,(3.54*u,3.54*v,6.539),(3.54*u,3.54*v,7.694),.084,.087,OAK)
        for z in (7.18,7.687):
            m.sweep([(3.539*cos(a),3.539*sin(a),z)for a in np.arange(16)*tau/16],.057,RAIL,5,True)
    return m.finish()

def sails(rich=False):
    # Four slightly pitched panels, with timber battens and unfurled,
    # scalloped linen. Each is a set of sewn widths, not a square fan.
    m=Model(793)
    m.sweep([(-.238,0,0),(.456,0,0)],.448,OAK,12)
    m.sweep([(.345,0,0),(.579,0,0)],.243,BRASS,12)
    for j in range(4):
        a=j*tau*.25
        def loc(r,w,x=0.):return [x,r*cos(a)-w*sin(a),r*sin(a)+w*cos(a)]
        spar(m,loc(.05,0),loc(9.47,0),.221,.194,MAHOGANY)
        spar(m,loc(1.861,-.144,-.031),loc(9.534,-.377,-.029),.091,.091,ASH)
        spar(m,loc(2.009,1.161,.092),loc(9.432,2.013,.328),.088,.079,MAHOGANY)
        pieces=12 if rich else 3
        for h in range(pieces):
            l=h/pieces;u=(h+1)/pieces
            def fabric(t,f):
                sweep=.914+1.019*t**.695
                return loc(2.37+6.838*t,f*sweep+.046,(.151+.202*t)*f-.078-.093*sin(pi*f))
            for f0,f1 in [(0.,.504),(.504,1.)] if rich else [(0.,1.)]:
                v=[fabric(l,f0),fabric(u,f0),fabric(u,f1),fabric(l,f1)]
                m.face(v,CANVAS,.938)
                # A back face separated by the thickness of the timber.
                m.face((np.array(v[::-1])-[.014,0.,0.]),CANVAS,.802)
        for t in np.linspace(0.,1.,17 if rich else 5):
            r=1.914+7.398*t
            spar(m,loc(r,-.38,.028),loc(r,1.224+.874*t,.237+.177*t),.049 if rich else .077,.066,OAK)
        if rich:
            for t in [0,.124,.247,1.]:
                spar(m,loc(.74+t*1.04,-.156),loc(.74+t*1.04,.155),.242,.246,BRONZE)
    return m.finish()

def barn(roof,rich=False):
    m=Model(791+roof)
    w,d,eave=8.49,14.48,4.702
    m.block(0,0,-.264,w+.38,d+.38,1.86,SAND)
    m.block(0,0,2.593,w,d,3.958,PLASTER if roof in [12,80] else CIDER)
    for j in (-1.,1.):
        v=d*.5*j
        m.block(0.,v,4.181,w+.16,.19,.371,OAK)
        m.face([(w*.5*j,v,4.523),(-w*.5*j,v,4.523),(0,v,7.713)],PLANKS)
        for i in (-1.,1.):
            m.block(i*.976,v,1.687,1.936,.134,3.406,OAK)
            m.block(i*2.081,v,1.832,.21,.24,3.758,RAIL)
            if rich:
                spar(m,(i*.092,v+.097*j,.36),(i*1.804,v+.097*j,3.06),.139,.129,ASH)
                spar(m,(0,v+.112*j,4.39),(i*2.16,v+.116*j,5.789),.138,.153,ASH)
        m.block(0.,v,3.51,4.677,.251,.243,RAIL)
        m.block(0,v,5.631,.938,.157,.952,GLASS)
        # Thatch or tiled gable, ridge cap and deep shadow at the eaves.
        spar(m,(0,0,7.921),(j*4.94,0,4.246),16.,.417,roof)
        m.block(j*4.856,0,4.04,.224,16.069,.261,OAK)
        for p in [-6.99,-2.225,2.225,6.99]:
            m.block(j*4.238,p,2.414,.229,.22,4.149,MAHOGANY)
        for p in [-4.623,.0,4.623]:
            m.block(j*4.242,p,2.69,.14,1.42,1.437,GLASS)
            m.block(j*4.292,p,1.909,.244,1.71,.14,ASH)
            if rich:
                for k in [-1.,1.]:
                    m.block(j*4.332,p+k*.941,2.684,.128,.389,1.461,VERDIGRIS)
                m.block(j*4.377,p,2.68,.065,1.46,.091,ASH)
                m.block(j*4.375,p,2.693,.065,.092,1.45,ASH)
        if rich:
            for u in (-1.,1.):spar(m,(0,u*7.792,7.73),(j*4.86,u*7.792,4.171),.188,.346,OAK)
    m.sweep([(0,-8.046,7.994),(0,8.031,7.994)],.263,roof,8)
    m.block(1.679,4.634,7.109,1.034,.944,3.47,ROCK)
    m.block(1.679,4.634,8.82,1.354,1.22,.272,SAND)
    return m.finish()

def groups():
    from marches import SOURCE,Field
    f=Field(np.load(SOURCE))
    def entity(p,spin=False):
        x,y,a,k,mat=p
        z=float(at(f,np.array([x]),np.array([y]))[0])
        if spin:x,y,z=x+k*cos(a)*ARM,y+k*sin(a)*ARM,z+PIN*k
        return [x,y,z,0.,0.,sin(a/2),cos(a/2),k,k,k,1.,1.,1.,1.,
                {'spin': [(-.267 if a<0 else -.242),(.385 if a<0 else .953)]} if spin else {}]
    for i,(title,q) in enumerate(zip(('西の風車','東の風車'),MILLS)):
        yield 'F3'+str(i),title,[entity(q)],mill(q[-1],True),mill(q[-1])
    yield 'F32','帆の張られた翼',[entity(q,True) for q in MILLS],sails(True),sails()
    for i,mat in enumerate(sorted(set(p[-1] for p in BARNS))):
        yield 'F'+str(i+33),'麦の納屋 • '+str(mat),[entity(q) for q in BARNS if q[-1]==mat],barn(mat,True),barn(mat)
def populate(objs,core,pack):
    from wallside import _add
    for k,_,places,high,low in groups():
        _add(objs,core,pack,k,places,[(225.,high),(835.,low)])

