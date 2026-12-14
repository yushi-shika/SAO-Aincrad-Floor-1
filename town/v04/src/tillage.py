"""The fields are individual holdings, never a ring around the town.
One survey drives both the photographed crops and the low resolution walk.
Each field has a headland, its own direction of ploughing and a break in the
hedge. Existing trees, the western track and the road to the lake take priority.
"""
import math
from math import sin,cos,pi,tau
import numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely import contains_xy
# A court is (east, north, angle, scale, roof colour). The north-western
# mill is sighted through the small timber gate, the eastern kiln by a barn.
MILLS=[(-159.,576.4,-.214,1.07,69),(199.,466.,2.93,.856,12)]
BARNS=[(-181.,571.,-.215,1.19,80),(-172.,555.,1.24,.85,92),
       (220.,467.,-.19,1.18,80),(215.,445.5,1.38,.843,69),
       (-202.,385.,.32,1.1,69),(-224.,392.5,-1.131,.744,12),
       (122.,369.,-.072,.878,12),(141.,370.,-.168,1.14,83),
       (407.,338.,-.93,1.16,80),(-459.,409.,.225,.78,10),
       (336.,702.,.383,.861,83),(353.,714.,1.879,1.07,12)]
# crop, four corners (counterclockwise from the south-west), hedge edges.
# Long lots follow the natural drainage away from the main north road.
LOTS=[
(0,[(-170,344),(-73,350),(-64,393),(-161,400)],'03'),
(3,[(-155,408),(-63,402),(-54,453),(-146,457)],'2'),
(1,[(-249,435),(-166,409),(-146,463),(-221,492)],'03'),
(4,[(-218,505),(-146,473),(-131,521),(-179,540)],'01'),
(0,[(-137,477),(-48,470),(-45,507),(-123,522)],'012'),
(2,[(-113,532),(-42,517),(-45,560),(-101,570)],'1'),
(3,[(-132,593),(-114,589),(-72,643),(-128,666)],'23'),
(0,[(-218,597),(-149,595),(-141,683),(-218,681)],'032'),
(4,[(-247,620),(-226,611),(-231,681),(-253,690)],'3'),
(2,[(-472,316),(-340,280),(-345,333),(-455,369)],'01'),
(0,[(-419,365),(-349,343),(-361,379),(-427,421)],'23'),
(4,[(-548,341),(-485,328),(-471,382),(-513,401)],'01'),
(3,[(-565,429),(-490,407),(-475,463),(-550,487)],'013'),
(1,[(-672,369),(-564,352),(-579,420),(-651,451)],'12'),
(0,[(87,348),(171,329),(177,351),(87,361)],'30'),
(4,[(92,391),(151,386),(165,424),(103,441)],'3'),
(2,[(167,375),(230,355),(246,409),(183,425)],'10'),
(0,[(104,454),(163,437),(182,490),(113,511)],'123'),
(1,[(116,521),(182,503),(201,546),(133,571)],'3'),
(2,[(208,496),(268,485),(276,553),(217,555)],'230'),
(0,[(237,444),(345,406),(358,458),(245,481)],'12'),
(3,[(261,395),(257,344),(355,296),(367,384)],'12'),
(0,[(195,305),(271,265),(293,310),(204,343)],'01'),
(4,[(306,234),(370,196),(408,256),(327,300)],'03'),
(3,[(393,381),(438,368),(474,428),(408,450)],'23'),
(2,[(448,317),(518,269),(567,346),(487,389)],'01'),
(4,[(517,418),(572,371),(622,457),(552,485)],'1'),
(3,[(296,588),(373,567),(381,619),(305,646)],'03'),
(0,[(257,661),(320,650),(310,713),(260,738)],'013'),
(2,[(372,684),(471,670),(457,724),(366,746)],'3'),
(1,[(407,579),(515,526),(539,581),(450,616)],'2'),
(1,[(-397,585),(-338,575),(-317,650),(-396,686)],'01'),
(2,[(-513,557),(-421,553),(-409,626),(-482,655)],'03'),
(0,[(-502,681),(-430,655),(-406,687),(-454,716)],'0'),
]
# Linear diffuse reflectances, ochre through green barley and ploughed loam.
COLORS=np.array([[.375,.246,.067],[.161,.197,.047],[.284,.212,.108],[.110,.158,.043],[.197,.111,.053]])
CROPHEIGHT=np.array([.497,.438,.206,.348,.098])

def at(f,x,y):return f.lookup(np.asarray(x),np.asarray(y))(f.z)

def survey(f,verbose=False):
    # Coordinates described as quads above are checked against the exact
    # centre lines used by the relief. No closed road or gap around the wall.
    roads=unary_union([LineString(f.d['road_'+name][:,2,:2]).buffer(14.)
                       for name in ('west','east','plain')])
    wall=Point(0,-154).buffer(492.,quad_segs=128)
    lots=[];hedges=[]
    for i,(crop,poly,rows) in enumerate(LOTS):
        shape=Polygon(poly)
        assert shape.is_valid and shape.area>600. and shape.exterior.is_ccw,i
        if shape.intersects(roads) or shape.intersects(wall):
            if verbose:print('unavailable',i,'road',shape.intersects(roads),'wall',shape.intersects(wall))
            continue
        collisions=[j for j,_,k,_ in lots if k.buffer(1.5).intersects(shape)]
        if collisions:
            if verbose:print('field collision',i,collisions)
            continue
        close=[(x,y) for x,y,_,scale,_ in MILLS+BARNS if shape.distance(Point(x,y))<9.1*scale]
        if close:
            if verbose:print('court overlap',i,close)
            continue
        vertices=np.asarray(poly,'d')
        if i%3==2:vertices=np.roll(vertices,1,axis=0)
        lots.append((i,crop,shape,vertices))
        for r in rows:hedges.append((i,np.array(poly[int(r)]),np.array(poly[(int(r)+1)%4])))
    return lots,hedges

def planting(f,native):
    rng=np.random.default_rng(186071)
    allplots,edges=survey(f)
    native=cKDTree(native[:,1:3])
    plants=[]
    def plant(x,y,w,h,heading,tree=False):
        if native.query([x,y])[0]<(4.5 if tree else 2.):return
        k=rng.choice([3,6,7,11] if tree else [3,3,6,6,11])
        plants.append([k,x,y,0.,heading,w,w*rng.uniform(.773,1.046),h])
    for j,a,b in edges:
        l=np.linalg.norm(b-a);ax=(b-a)/l;cross=np.array([ax[1],-ax[0]])
        head=math.atan2(ax[1],ax[0]);gate=l*rng.uniform(.2,.8)
        t=rng.uniform(.6,4.)
        while t<l-1.:
            p=a+ax*t+cross*rng.uniform(.34,1.43)
            if abs(t-gate)>rng.uniform(2.2,4.6) and rng.random()<.91:
                k=rng.uniform(.165,.39)
                plant(*p,k,rng.uniform(.063,.139),head+rng.uniform(-.68,.68))
            t+=rng.uniform(1.6,3.74)
        for step in np.arange(rng.uniform(2.,11.),l,14.9):
            if abs(step-gate)<3. or rng.random()<.53:continue
            xy=a+ax*step+cross*rng.uniform(.21,2.31)
            k=rng.uniform(.33,.71)
            plant(*xy,k,k*rng.uniform(.77,1.07),rng.uniform(0.,tau),True)
    # Rows of orchard trees on the green holdings. Offset alternate rows.
    for j,crop,shape,v in allplots:
        if crop==3:
            nx=max(2,round(np.linalg.norm(v[1]-v[0])/11.))
            ny=max(2,round(np.linalg.norm(v[2]-v[1])/10.))
            for i in range(ny):
                for q in range(nx):
                    if rng.random()<.10:continue
                    x,y=co(v,(q+.406+.201*(i%2)+rng.uniform(-.084,.084))/nx,(i+.519+rng.uniform(-.09,.09))/ny)
                    k=rng.uniform(.338,.539)
                    plant(x,y,k,k*rng.uniform(.754,.97),rng.uniform(0.,tau),True)
    # Small copses beyond the last field ends. They give depth without
    # obstructing the northbound axis or lining the whole length of the road.
    for x0,y0,count,width in [(267,314,21,15),(-245,315,22,12),(-210,359,9,9),(-137,390,12,6),
              (181,367,15,10),(105,363,5,6),(169,563,10,8),(250,449,10,13),(-134,547,7,9),
              (-148,687,13,10),(-365,261,17,16),(532,426,41,25),(-490,283,45,36),(436,196,45,31),
              (363,343,19,14),(-244,492,15,14),(-572,190,17,15)]:
        for _ in range(count):
            x,y=rng.normal((x0,y0),[width,.69*width])
            if math.hypot(x,y+154)<489. or abs(x-f.lane(y))<71.:continue
            if any(math.hypot(x-u,y-v)<scale*12.8 for u,v,_,scale,_ in MILLS+BARNS):continue
            if any(contains_xy(shape,x,y) for _,_,shape,_ in allplots):continue
            k=rng.uniform(.29,.95)
            plant(x,y,k,k*rng.uniform(.57,1.17),rng.uniform(0.,tau),True)
    out=np.asarray(plants)
    paths=unary_union([LineString(f.d['road_'+k][:,2,:2]).buffer(10.) for k in ('west','east','plain')])
    out=out[~contains_xy(paths,*out[:,1:3].T)]
    out=out[np.abs(out[:,1]-f.lane(out[:,2]))>69.68]
    out[:,3]=at(f,*out[:,1:3].T)-.087-out[:,7]*.29
    return out

def co(v,u,w):
    return (v[0]*(1.-u)+v[1]*u)*(1.-w)+(v[3]*(1.-u)+v[2]*u)*w

def patches(f,web=False):
    # Blend continuous edge heights into the existing grade, even on the
    # compact tier. The same U coordinate drives grain rows at every scale.
    pcs=[]; faces=[];n=0
    rng=np.random.default_rng(271575)
    surveyed,_=survey(f)
    assert len(surveyed)==len(LOTS)
    for idx,t,shape,v in surveyed:
        lengths=np.linalg.norm(v-np.roll(v,-1,axis=0),axis=1)
        width,height=.5*(lengths[0]+lengths[2]),.5*(lengths[1]+lengths[3])
        # Slight bow at the headland where the plough turns.
        nx,ny=max(5,math.ceil(width/(7.3 if web else 1.88))),max(5,math.ceil(height/(7.3 if web else 1.88)))
        u,w=np.meshgrid(np.linspace(0.,1.,nx+1),np.linspace(0.,1.,ny+1))
        u,w=u.ravel(),w.ravel()
        x,y=co(v,u[:,None],w[:,None]).T
        distance=np.minimum.reduce([u*width,(1.-u)*width,w*height,(1.-w)*height])
        edge=np.clip(distance/2.4,0.,1.)
        xx=u*width+.183*np.sin(y*.164+x*.039)+.211*np.sin(y*.047+x*.0122)
        x+=.204*np.cos(y*.226+x*.07); y+=.375*np.sin(x*.162-y*.023)
        z=at(f,x,y)
        if web:z=np.maximum.reduce([z,f.surface(x,y),f.surface(x,y,2)])
        row=xx*(.68+.11*np.sin(idx*.32))
        broken=np.sin(x*.088+y*.41)*np.cos(x*.327-y*.327)
        high=np.sin(row*tau*.262)
        z+=.034+(CROPHEIGHT[t]+.054*broken+.042*high)*edge
        k=.91+.11*np.sin(.833*y-.56*x)+.102*broken+.062*high
        tint=COLORS[t]*(k*(.65+.35*edge))[:,None]
        pcs.append(np.c_[x,y,z,tint,row,distance,np.full(len(x),t)])
        base=(np.arange(ny)[:,None]*(nx+1)+np.arange(nx)[None,:]).ravel()+n
        tri=base[:,None,None]+np.array([[[0,1,nx+2],[nx+2,nx+1,0]]])
        faces.append(tri.reshape(-1,3));n+=len(u)
    return np.concatenate(pcs),np.concatenate(faces)

def write(f):
    import struct,marches,io
    p,t=patches(f,True)
    out=io.BytesIO()
    out.write(struct.pack('<II',len(p),len(t)))
    # p0-2 xyz, p3-5 albedo, p6-7 growth phase and edge distance.
    out.write(np.ascontiguousarray(p[:,:8],'<f').tobytes())
    assert len(p)<65536
    out.write(t.astype('<H').tobytes())
    marches.dump('sheaves',out.getvalue())
    p,t=patches(f,False)
    np.savez_compressed(marches.WORK/'fieldlots.npz',p=p.astype('<f'),t=t.astype('<i'),plants=f.hedges.astype('<f'))
    print('fieldlots',len(p),len(t),len(f.hedges),flush=True)

if __name__=='__main__':
    import marches
    f=marches.Field(np.load(marches.SOURCE))
    plots,hedges=survey(f,True)
    print(len(plots),'lots',round(sum(p.area for j,k,p,v in plots)/10000.,2),'ha',len(hedges),'hedges')
    for x,y,a,s,m in MILLS+BARNS:
        t=f.d['near'][:,1:3]
        print(x,y,'z=%.3f'%at(f,np.array([x]),np.array([y]))[0],'existing trunk %.2f'%np.hypot(*(t-[x,y]).T).min())
    print('plants',len(planting(f,f.d['near'])))
