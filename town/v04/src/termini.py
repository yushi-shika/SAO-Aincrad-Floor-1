"""Shopfronts and working masonry at the two ends of the market street.

Keep the R09 drum in the distance mesh. New courses, gates and joinery
share a common local frame with their foot plan and offline light bake.
Local +Y points into the tower. An arriving walker looks towards +Y.
"""
from math import pi,sin,cos
from copy import deepcopy
import numpy as np

EAST=231.
WEST=-193.
LINTEL=2.72
BRONZE,BRASS,IRON,GLASS,PAINT,STONE,SALT,OAK,CHESTNUT=37,64,224,50,223,66,78,41,62
# Covered by the street plan with a clearance for a walker's centre.
FACE=[(-2.28,-7.45),(-2.24,-7.97),(-1.41,-7.97),(-1.33,-7.80),
      (1.33,-7.80),(1.41,-7.97),(2.24,-7.97),(2.28,-7.45),
      (2.27,-6.1),(-2.27,-6.1)]
# Each side fence meets the drum, with a stone plinth up to the shop wall.
SCREEN=6.

def extend(models,lights):
    """The first two shops are real fitted bays, using the same window
    sets as the rest of the walk. Reuse the signs but omit street numbers.
    """
    pending=[]
    for base,sg,dy in [(-132.165,-1,-.119),(-154.959,1,-.086)]:
        dx=223.341-base
        types=[]
        for model in models.values():
            if model['id'].startswith('Lettering / N°'):continue
            for place in model['places']:
                x,y,z=place['p']
                tag=place['name'].split()[0]
                if tag not in ('R03','R10','R11','R12','R14'):continue
                if abs(x-base)>3.36 or y*sg<1. or abs(y)>15.:continue
                types.append(tag)
                q=deepcopy(place)
                q['name']+=' / eastern court'
                q['p']=[x+dx,y+dy,z]
                pending.append((model['places'],q))
        assert types.count('R12')==2 and set(types)>={'R03','R10','R11'}
    for rows,q in pending:rows.append(q)
    for o in models.values():
        if o['type']!='R10':continue
        for p in o['places']:
            x,y,z=p['p']
            if not (165.<abs(x)<230. and abs(y)<16.):continue
            # The editor's existing shop lights end at 165 m.
            sx,sy,sz=p['s']
            a=p['r'][2]
            for dx in (-4.617,-1.611,4.684):
                here=(x+cos(a)*dx*sx+sin(a)*5.453*sy,
                      y+sin(a)*dx*sx-cos(a)*5.453*sy,z+2.566*sz)
                lights.append(lamp(here,49.,.232))
            for dx in (0.,3.223):
                inside=(x+cos(a)*dx*sx+sin(a)*3.718*sy,
                        y+sin(a)*dx*sx-cos(a)*3.718*sy,z+2.331*sz)
                lights.append(lamp(inside,117.,.333))
    for x in (EAST,WEST):
        side=1 if x>0 else -1
        for sg in (-1,1):
            lights.append(lamp((x-side*8.421,sg*1.917,3.183),118.,.337))
    # Keep the road underlay. Match the individual drains and setts to
    # all the occupied road modules, including the outermost half module.
    pavement=models[418];road=models[219]
    assert pavement['type']=='R15' and road['type']=='R06'
    for p in road['places']:
        x=p['p'][0]
        if not (185.<x<223. or -187.<x<-185.):continue
        q=deepcopy(p)
        q['name']='R15 • Outer setts '+str(round(x,3))
        q['props']={'limit':85}
        pavement['places'].append(q)
    assert len(pavement['places'])==25
    for p in models[218]['places']:
        y=p['p'][1]
        if y<185.:continue
        q=deepcopy(p)
        q['name']='R15 • Bridge approach '+str(round(y,3))
        q['props']={'limit':85}
        models[417]['places'].append(q)
    assert len(models[417]['places'])==13
    for i,p in enumerate(plants()):
        model,x,y,z,size,angle=p
        q={'p':[x,y,z], 's':[size]*3, 'r':[0.,0.,angle],
           'q':[cos(.5*angle),0.,0.,sin(.5*angle)],'tint':[.914,.973,.856,1.],
           'name':'O13 • Private court '+str(i),'props':{'limit':62}}
        models[model]['places'].append(q)

def lamp(p,power,r):
    return {'name':'Lamp','type':'POINT','p':list(p),'q':[1.,0.,0.,0.],
            'r':r,'power':power,'c':[1.,.704,.437]}

def lantern(q,x):
    y=-8.421
    q.block(x,-7.827,3.603,.169,.207,.434,BRONZE,.017,.871)
    q.sweep([(x,-7.899,3.686),(x,-8.087,3.744),(x,-8.318,3.75),
             (x,-8.414,3.681),(x,y,3.453)],.032,IRON,8)
    q.sweep([(x,-7.902,3.444),(x,-8.069,3.501),(x,-8.211,3.679),
             (x,-8.292,3.743)],.017,BRASS)
    q.wall(x,y,[(2.789,.064,.064),(2.885,.251,.251),(2.974,.32,.32),
                (3.002,.286,.286)],BRONZE,facets=8)
    q.wall(x,y,[(2.936,.328,.328),(2.969,.361,.361),(2.991,.322,.322)],BRASS,facets=8)
    q.wall(x,y,[(2.985,.274,.274),(3.355,.386,.386)],35,facets=8)
    q.wall(x,y,[(3.342,.441,.441),(3.381,.444,.444),(3.442,.241,.241),
                (3.476,.152,.152),(3.542,.073,.073)],PAINT,facets=8)
    for i in range(8):
        a=i*pi*.25
        q.sweep([(x+r*sin(a),y+r*cos(a),z) for r,z in ((.149,2.966),(.206,3.361))],.012,BRONZE)
    q.wall(x,y,[(3.352,.441,.441),(3.369,.461,.461)],BRASS,facets=8)

def place(x):
    a=-pi*.25 if x>0 else pi*.25
    return [x,0.,0., 0.,0.,sin(a),cos(a), 1.,1.,1., 1.,1.,1.,1.,{}]

def polar(a,r,z):
    return (r*sin(a),-r*cos(a),z)

def arch(x,y,z,r,a):
    return (x+r*cos(a),y,z+r*sin(a))

def voussoir(q,x,z,y,a,b,ri,ro,d,mat,shade=.93,bevel=.012):
    """Individual wedge with recessed radial joints and a cut chamfer."""
    def corners(layer,low,high,t0,t1):
        return np.asarray([arch(x,layer,z,r,t) for t,r in
                         [(t0,low),(t0,high),(t1,high),(t1,low)]])
    step=bevel/ro
    back=corners(y+d,ri,ro,a,b)
    edge=corners(y+bevel,ri,ro,a,b)
    front=corners(y,ri+bevel,ro-bevel,a+step,b-step)
    q.face(front,mat,shade)
    for ua,ub,s in [(back,edge,.875),(edge,front,.958)]:
        for j in range(4):
            k=(j+1)%4
            q.face([ua[j],ua[k],ub[k],ub[j]],mat,s*shade)

def drum(q,x):
    h=1.34 if x>0 else 1.546
    def radius(z):
        return 1.931*np.interp((z+.63)/h,[0,.917,1.741,2.21,7.878],[3.75,3.75,3.426,3.284,3.26])
    def course(a,b,lo,hi,extra,m,shade,e=.014):
        p0=radius(lo)+extra;p1=radius(hi)+extra
        t=e*.161
        def corners(a,b,r,s,z,w):
            return np.asarray([polar(a,r,z),polar(b,r,z),polar(b,s,w),polar(a,s,w)])
        back=corners(a,b,p0-.29,p1-.29,lo,hi)
        mid=corners(a,b,p0-e,p1-e,lo,hi)
        front=corners(a+t,b-t,p0,p1,lo+e,hi-e)
        # Circumferential UVs keep the tool marks in one direction.
        u=np.array([[a,lo],[b,lo],[b,hi],[a,hi]])
        u[:,0]*=6.64
        no=np.cross(front[1]-front[0],front[2]-front[0]);no/=np.linalg.norm(no)
        q.add(front,np.tile(no,(4,1)),u,m,np.array([[0,1,2],[2,3,0]]),shade)
        for u,v,s in [(back,mid,.69),(mid,front,.85)]:
            for i in range(4):
                j=(i+1)%4
                q.face([u[i],u[j],v[j],v[i]],m,shade*s)
    # Extend below the skirting line so the runs of cobbles meet stone
    # even on alternate rows. At the sides the contact shadows darken.
    heights=[-.016,.291,.395,.662,1.063,1.481,1.89,2.281,2.704,3.099,3.515,3.943,4.325,4.432,4.56,4.64]
    for row,(low,high) in enumerate(zip(heights,heights[1:])):
        m=(60,221,222,66,66,78,66,78,66,222,66,78,221,66,69)[row]
        extra=(.167,.209,.143,.108,.107,.1,.103,.099,.106,.101,.099,.103,.117,.193,.23)[row]
        boundary=.291 if row<4 else .324
        for side in (-1,1):
            n=8+(row%2==0)
            for j in range(n):
                a=boundary+(1.34-boundary)*j/n
                b=boundary+(1.34-boundary)*(j+1)/n
                if side<0:a,b=-b,-a
                course(a+.00039,b-.00039,low+.003,high-.003,extra+q.rng.uniform(-.005,.004),
                       m,q.rng.uniform(.864,.97)*(.78 if row==0 else 1),.011 if row in (1,14) else .017)

def doorway(q):
    # Behind the rectangular leafs is only a 3 cm deep rebate.
    q.block(0,-6.46,2.214,4.396,2.095,4.37,221,.026,.703)
    q.block(0,-7.505,1.437,2.869,.205,2.67,BRONZE,.023,.717)
    q.block(0,-7.261,.061,4.472,1.029,.116,60,.017,.768)
    for s in (-1,1):
        x=1.81*s
        lantern(q,1.917*s)
        q.block(x,-7.439,.239,.823,.994,.432,221,.027,.752)
        q.block(x,-7.463,.51,.88,1.017,.136,78,.024,.934)
        q.block(x,-7.338,1.577,.783,.802,2.157,222,light=.787)
        for j in range(5):
            q.block(x,-7.32,.764+j*.401,.783,.91,.398,66 if j%3 else 78,.017,.884+j*.013)
        q.block(x,-7.422,2.576,.884,.985,.136,78,.021)
        q.block(x,-7.438,2.684,.936,1.051,.093,221,.012,.812)
        q.block(x,-7.452,2.742,.992,1.09,.064,66,.011)
        # Embedded turned red-bronze shaft and foot rings.
        for mat,values in [
             (BRONZE,[(.562,.44),(.613,.417),(.652,.339),(.687,.358),(.722,.329)]),
             (PAINT,[(.718,.302),(.812,.262),(2.294,.225),(2.365,.251)]),
             (BRASS,[(.705,.349),(.739,.355),(.76,.301)]),
             (BRASS,[(2.339,.258),(2.366,.293),(2.382,.294)]),
             (BRONZE,[(2.377,.26),(2.427,.336),(2.48,.347),(2.515,.424)])]:
            q.wall(x,-7.791,[(z,w,w) for z,w in values],mat,facets=14)
        # Fluted accents and two little foliate stops.
        for j in range(-2,3):
            a=j*.493
            q.sweep([(x+.13*sin(a),-7.791-.13*cos(a),.808),(x+.113*sin(a),-7.791-.113*cos(a),2.308)],
                    .009,BRONZE,5)
        q.block(s*1.361,-7.647,1.419,.119,.132,2.586,CHESTNUT,.009,.757)
        q.block(s*1.302,-7.689,1.412,.033,.05,2.606,BRASS,.005,.787)
        # Carved stiles and four recessed panels. Independent wood grain
        # and polished edges carry down to the player's eye level.
        for j in range(6):
            w=.211
            q.block(s*(.018+(j+.5)*w),-7.627,1.417,w-.003,.056,2.587,OAK if j%4 else 42,.003,.875)
        for j in (.095,1.189):
            q.block(s*j,-7.658,1.426,.134,.068,2.56,62,.008,.94)
        for z,h in [(.226,.193),(.888,.109),(1.995,.128),(2.604,.182)]:
            q.block(s*.644,-7.659,z,1.013,.072,h,62,.008,.94)
        for z,h in [(.571,.422),(1.442,.91),(2.283,.384)]:
            u=s*.643
            q.block(u,-7.661,z,.869,.083,h,65,.018,.893)
            q.block(u,-7.708,z,.799,.024,h-.062,OAK,.009,.903)
            q.block(u,-7.726,z,.724,.033,h-.128,62,.011,.851)
            for side in (-1,1):
                q.block(u+.424*side,-7.712,z,.016,.019,h-.041,BRONZE)
                q.block(u,-7.716,z+side*(h*.5-.027),.835,.019,.014,BRONZE)
        for z in (.414,2.362):
            q.block(s*.967,-7.753,z,.721,.024,.057,BRONZE,.005,.84)
            for j in range(4):
                q.sweep([(s*(.685+j*.166),-7.762,z),(s*(.685+j*.166),-7.778,z)],.016,BRASS,8)
        # Round embossed escutcheons and working drop handles.
        x=s*.107
        q.block(x,-7.709,1.261,.147,.046,.425,BRONZE,.011,.888)
        q.sweep([(x,-7.728,1.319),(x,-7.763,1.319)],.066,BRASS,14)
        q.circle(x,-7.77,1.319,.051,.008,BRONZE,14)
        q.sweep([(x,-7.765,1.32),(x,-7.821,1.32)],.023,BRONZE,8)
        q.sweep([(x,-7.82,1.345),(x,-7.82,1.29)],.031,BRASS,10)
        q.circle(x,-7.821,1.238,.073,.013,BRASS)
        q.sweep([(x,-7.73,1.113),(x,-7.742,1.113)],.017,IRON,10)
    q.block(0,-7.672,2.725,2.762,.149,.117,BRONZE,.014,.768)
    q.block(0,-7.761,2.747,2.803,.038,.031,BRASS,.004)
    # A radiating glazed fanlight under the cut stone arch.
    for j in range(22):
        a=pi*j/22;b=pi*(j+1)/22
        q.face([(0,-7.569,LINTEL),arch(0,-7.569,LINTEL,1.399,a),
                arch(0,-7.569,LINTEL,1.399,b)],(46,47,50,49,50,47)[j%6],.854)
    for ri,ro,y,m,n in [(1.281,1.367,-7.707,62,22),(1.366,1.467,-7.767,BRONZE,22),
                        (1.453,1.973,-7.826,66,17),(1.976,2.076,-7.874,78,24),
                        (2.07,2.155,-7.795,221,24)]:
        for j in range(n):
            a=pi*j/n;b=pi*(j+1)/n
            stone=n==17;central=stone and j==8
            mat=(222 if j%4==0 else m) if stone else m
            voussoir(q,0,LINTEL,y-(.124 if central else 0),a+.0011,b-.0011,
                ri-(.13 if central else 0),ro+(.145 if central else 0),
                1.426 if stone else 1.21,mat,q.rng.uniform(.872,.993),.012 if stone else .006)
    for k in range(1,11):
        a=pi*k/11
        q.sweep([arch(0,-7.614,LINTEL,r,a) for r in (.277,1.339)],.026,BRONZE)
        q.sweep([arch(0,-7.647,LINTEL,r,a) for r in (.237,1.337)],.008,BRASS)
    for r,m in [(.367,BRASS),(.745,BRONZE),(1.236,BRASS),(1.389,BRASS)]:
        q.sweep([arch(0,-7.703 if r<1.3 else -7.796,LINTEL,r,pi*j/38) for j in range(39)],.017,m)
    for r,m,y in [(.372,BRONZE,-7.684),(.287,BRASS,-7.722),(.224,PAINT,-7.741)]:
        for j in range(16):
            q.face([(0,y,LINTEL),arch(0,y,LINTEL,r,pi*j/16),
                    arch(0,y,LINTEL,r,pi*(j+1)/16)],m)
    # Horizontal hood recessed into the old conical masonry.
    for z,w,h,y,m in [(4.348,4.416,.147,-7.189,221),(4.504,4.663,.172,-7.226,66),
                       (4.644,4.815,.124,-7.269,78),(4.766,4.743,.121,-7.266,69),
                       (4.853,4.846,.064,-7.287,40)]:
        q.block(0,y+.432,z,w,2.077,h,m,.012)


def grille(q):
    # Across each side lane, rather than through the centre of a bay.
    # The upper rail runs farther inwards to meet the narrower drum.
    y=-SCREEN
    for side in (-1,1):
        def bar(u,v,z,w,h,m):
            q.block(side*(u+v)*.5,y,z,v-u,w,h,m,.006)
        bar(3.54,8.61,.174,.421,.318,221)
        bar(3.27,8.55,.375,.444,.092,66)
        bar(3.46,8.55,.445,.28,.066,69)
        for left,z,m,t in [(3.51,.526,BRONZE,.041),(3.41,.61,BRASS,.019),
                           (2.32,1.607,BRONZE,.055),(2.21,1.819,BRONZE,.045),
                           (2.14,1.866,BRASS,.019)]:
            bar(left,8.57,z,.074,t,m)
        for j in range(3,27):
            w=2.656+.216*j
            x=w*side
            start=.44 if w>3.9 else 1.02
            q.block(x,y,(start+2.036)*.5,.037,.037,2.036-start,BRONZE)
            if j%3==1:
                q.wall(x,y,[(1.948,.047,.047),(2.05,.092,.092),(2.151,.012,.012)],BRASS,facets=5)
            else:q.sweep([(x,y,1.932),(x,y,2.048)],.028,PAINT)
            if j<26 and j%2:
                q.circle(x+side*.108,y,1.713,.092,.013,BRASS,12)
        for u in (4.74,8.096):
            x=side*u
            q.block(x,y,.315,.586,.554,.55,60,.028,.813)
            for j in range(4):
                q.block(x,y,.8+j*.41,.448,.454,.403,66 if j!=2 else 78,.015,.886)
            q.block(x,y,2.275,.514,.505,.077,69,.009)
            q.block(x,y,2.379,.581,.578,.137,78,.019)
            q.wall(x,y,[(2.446,.533,.53),(2.521,.372,.37)],PAINT,.181)
            q.wall(x,y,[(2.511,.165,.165),(2.601,.229,.229),(2.689,.183,.183),
                        (2.75,.052,.052)],BRASS,facets=8)

def terrace(q):
    # The alley beyond the rail has full depth. It receives the same
    # sun and indirect light as the street and does not cover a window.
    for s in (-1.,1.):
        x=232.29
        y=s*8.347
        q.block(x,y,.231,6.325,1.512,.427,221,.014,.714)
        q.block(x,y,.469,6.443,1.598,.089,66,.014,.899)
        q.block(x,y,.516,6.169,1.312,.04,99,light=.746)
        for k in range(10):
            q.block(x+(k-4.5)*.62,y-s*.751,.27,.613,.094,.245,78,.007,.889)
        if s>0:
            q.block(232.92,11.824,.034,8.456,5.94,.097,60,light=.665)
            q.block(232.92,13.126,.671,8.456,.81,1.233,222,.027,.767)
            q.block(232.92,13.126,1.348,8.601,.899,.154,66,.025)
            for j in range(9):
                q.block(232.88+(j-4)*.948,12.655,.666,.211,.25,1.35,78,.013,.841)

def plants():
    from random import Random
    r=Random(19371)
    for s in (-1,1):
        for j in range(7):
            yield (422+j%3,229.74+j*.877,s*(8.554+r.uniform(-.072,.07)),.499,r.uniform(.764,1.16),r.uniform(-pi,pi))
        for j in range(17):
            yield (r.choice((75,77,90,91,92,94,96,107)),229.414+j*.353,s*r.uniform(7.842,8.079),.515,r.uniform(.84,1.12),r.uniform(-pi,pi))
    for x,y,s in ((230.89,10.855,1.226),(235.727,10.895,1.139)):
        yield (11,x,y,.066,s,-1.806)

def instances():
    # Keep the large, view-independent structures instanced. All door
    # detailing is shared, while the tower taper depends on the built height.
    from orchard import Model
    for k,build,limit in [('O09',doorway,81.),('O10',grille,62.)]:
        q=Model(1241)
        build(q)
        yield k,q.finish(),[place(x) for x in (EAST,WEST)],limit
    for i,x in enumerate((EAST,WEST)):
        q=Model(182+i)
        drum(q,x)
        yield 'O1'+str(i+1),q.finish(),[place(x)],102.
    q=Model(412)
    terrace(q)
    yield 'O13',q.finish(),[[0.,0.,0., 0.,0.,0.,1., 1.,1.,1., 1.,1.,1.,1.,{}]],73.

