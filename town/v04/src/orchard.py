"""The far bank of the orchard bridge. All lengths are in metres.

Road profiles, vegetation, the walkable ground and the gate use the local
Blender study. The original public walk remains a separate project.
"""
from math import sin,cos,pi,sqrt,exp,atan2,hypot,tau
from random import Random
import numpy as np
from reduce import Mesh, normals
import orchard_pasture as pasture
from orchard_road import bank, earth, grid, lane, width, transition, PROFILE, FARMS, JOIN, ROAD, SEAM

GATE=334.61
# Same indexes as the extracted town. No extra texture layers for this area.
ROCK,LIME,OAK,RAIL,IRON,PATINA,GOLD,SLATE,SOIL=78,63,41,72,224,38,64,69,99
TILES={36:1.2,38:1.53,41:1.71,42:.73,43:1.21,60:3.69,62:1.57,63:2.52,
       65:2.79,66:3.17,72:2.5,78:1.26,98:3.4,99:1.25,221:2.93,222:3.8,224:2.37}

def unit(a):
    return a/np.maximum(1.e-9,np.linalg.norm(a,axis=-1,keepdims=True))

class Model:
    """Join short rails into one continuous sweep, including the mitres."""
    def __init__(self,seed):
        self.p=[];self.n=[];self.u=[];self.m=[];self.t=[];self.ao=[]
        self.rng=Random(seed)

    def add(self,p,n,uv,mat,indices,light):
        self.t.append(indices+len(self.m));self.p.extend(p);self.n.extend(n)
        self.u.extend(uv/TILES.get(mat,2.))
        self.m.extend([mat]*len(p));self.ao.extend(np.broadcast_to(light,(len(p),)))

    def face(self,verts,m,light=.96):
        p=np.asarray(verts,float)
        normal=unit(np.cross(p[1]-p[0],p[2]-p[0]))
        i=int(np.argmax(abs(normal)))
        uv=p[:,[(i+1)%3,(i+2)%3]]
        if i==1:uv=uv[:,::-1]
        self.add(p,np.broadcast_to(normal,p.shape),uv,m,np.array([(0,j,j+1) for j in range(1,len(p)-1)]),light)

    def wall(self,x,y,profile,m,bevel=.0,facets=0,cap=True,light=.95):
        # profile is a sequence of (elevation, width, depth). A separate
        # normal per course retains the sharp shadow beneath each drip line.
        if facets:
            xy=np.array([(cos(tau*i/facets),sin(tau*i/facets)) for i in range(facets)])
        elif bevel>0:
            xy=np.array([(-1+bevel,-1),(1-bevel,-1),(1,-1+bevel),(1,1-bevel),
                         (1-bevel,1),(-1+bevel,1),(-1,1-bevel),(-1,-1+bevel)])
        else:xy=np.array([(-1,-1),(1,-1),(1,1),(-1,1)],float)
        k=len(xy);last=None
        for z,w,d in profile:
            ring=np.column_stack((xy*(.5*w,.5*d)+(x,y),np.full(k,z)))
            if last is not None:
                a=np.stack([last,np.roll(last,-1,axis=0),np.roll(ring,-1,axis=0),ring],1)
                n=unit(np.cross(a[:,1]-a[:,0],a[:,3]-a[:,0]))
                # Keep UV grain vertical on walls, concentric on turned metal.
                q=unit(a[:,1,:2]-a[:,0,:2])
                uv=np.stack([np.sum(a[:,:,:2]*q[:,None,:],2),a[:,:,2]],axis=2)
                if m in (OAK,RAIL,42,62,65):uv=uv[:,:,::-1]
                indices=(np.arange(k)[:,None,None]*4+np.array([[0,1,2],[2,3,0]])).reshape(-1,3)
                self.add(a.reshape(-1,3),np.repeat(n,4,0),uv.reshape(-1,2),m,indices,
                         np.repeat(np.clip(light+np.minimum(0.,n[:,2])*.273,0.,1.),4))
            elif cap:self.face(ring[::-1],m,light*.76)
            last=ring
        if cap:self.face(last,m,light)

    def block(self,x,y,z,w,d,h,m,edge=0,light=.95):
        a=z-h*.5;b=z+h*.5
        if edge:
            e=min(edge,.271*w,.271*h,.271*d)
            self.wall(x,y,[(a,w-e*2,d-e*2),(a+e,w,d),(b-e,w,d),(b,w-e*2,d-e*2)],m,
                      min(.24,e*2/min(w,d)),light=light)
        else:self.wall(x,y,[(a,w,d),(b,w,d)],m,light=light)

    def sweep(self,points,r,m,k=6,closed=False,light=.945):
        spine=np.array(points,float);length=len(spine)
        a=np.roll(spine,-1,axis=0)-spine
        if not closed:a[-1]=a[-2]
        a=unit(a);b=np.roll(a,1,axis=0)
        if not closed:b[0]=a[0]
        direction=unit(a+b)
        axis=np.eye(3)[np.argmin(np.amax(np.abs(direction),axis=0))]
        s=unit(np.cross(direction,axis))
        u=unit(np.cross(s,direction))
        t=((np.arange(k)+.5)*tau/k)[:,None]
        n=s[:,None,:]*np.cos(t)+u[:,None,:]*np.sin(t)
        p=spine[:,None,:]+r*n
        # Consistent winding even around a closed filigree loop.
        i=np.arange(k*length).reshape(-1,k)
        j=np.roll(i,-1,axis=1)
        tri=np.stack((i,i+k,j,j,i+k,j+k),axis=2)
        if not closed:tri=tri[:-1]
        v=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(spine,axis=0),axis=1))]
        uv=np.zeros((length,k,2));uv[:,:,0]=v[:,None];uv[:,:,1]=t[:,0]*r
        self.add(p.reshape(-1,3),n.reshape(-1,3),uv.reshape(-1,2),m,tri.reshape(-1,3)%(k*length),light)
        if not closed:
            self.face(p[0],m,light);self.face(p[-1,::-1],m,light)

    def circle(self,x,y,z,r,t,m,steps=20):
        self.sweep([(x+cos(tau*j/steps)*r,y,z+sin(tau*j/steps)*r) for j in range(steps)],t,m,6,True)

    def finish(self):
        mesh=Mesh(self.p,self.n,self.u,self.m,np.vstack(self.t))
        mesh.ao=np.asarray(self.ao,'f')
        assert len(mesh.n)==len(mesh.ao)==len(mesh.u)==len(mesh.p)
        return mesh.tidy()

def finial(q,x,y,z,r,m=PATINA):
    q.wall(x,y,[(z+r*t,r*w,r*w) for t,w in [(0.,2.),(.44,1.24),(.96,1.13),(1.38,1.84),
                   (2.14,1.63),(2.86,.87),(3.04,.4)]],m,facets=10)
    q.wall(x,y,[(z+2.95*r,.33*r,.33*r),(z+3.25*r,.72*r,.72*r),(z+3.56*r,.22*r,.22*r)],GOLD,facets=8)

def pier(q,x,h):
    y=GATE;w=.833 if h>3. else .655
    q.block(x,y,.288,w+.195,w+.189,.493,60,.027,.796)
    q.block(x,y,.553,w+.142,w+.135,.135,ROCK,.016)
    q.block(x,y,h*.5+.17,w-.039,w-.039,h-.66,221,light=.67)
    for j in range(7):
        dz=(h-.939)/7
        q.block(x,y,.625+(j+.5)*dz,w,w,dz-.004,q.rng.choice((63,78,63,63)),.012,.851+.027*min(j,4))
    q.block(x,y,h-.241,w+.073,w+.083,.136,ROCK,.019)
    q.block(x,y,h-.15,w+.199,w+.199,.093,63,.013,.84)
    q.block(x,y,h-.034,w+.25,w+.25,.133,SLATE,.018)
    q.wall(x,y,[(h+.04,w+.238,w+.238),(h+.134,w-.161,w-.161),
                  (h+.198,w-.207,w-.207)],PATINA,.158)
    if h>3.:
        finial(q,x,y,h+.198,.22)
        # A flush bronze plaque, with an inset four-petal orchard rosette.
        q.block(x,y-w*.5-.012,1.75,.422,.031,.588,IRON,.007)
        for j in range(4):
            a=pi*j*.5
            q.circle(x+.081*cos(a),y-w*.5-.042,1.75+.081*sin(a),.077,.011,GOLD,12)
        q.circle(x,y-w*.5-.043,1.75,.18,.012,PATINA)
        for dx in (-.131,.131):
            for z in (1.52,1.98):
                q.sweep([(x+dx,y-w*.5-.028,z),(x+dx,y-w*.5-.047,z)],.016,GOLD,6)
    else:finial(q,x,y,h+.198,.129)

def swing(q,side,first):
    # Turn all timbers and the decorative metalwork around their actual
    # masonry anchor. Keep the grain and bevel normals attached to them.
    x,y,_,a,_,_=PROFILE['hinges'][int(side>0)]
    rot=np.array(((cos(a),sin(a),0.),(-sin(a),cos(a),0.),(0.,0.,1.)))
    origin=np.array((x,y,0.))
    q.p[first:]=(np.asarray(q.p[first:])-origin)@rot+origin
    q.n[first:]=np.asarray(q.n[first:])@rot

def trellis():
    q=Model(1931);y=GATE
    for side in (-1,1):
        pier(q,side*3.042,3.695)
        pier(q,side*5.538,2.479)
        # Side wall starts just inside the inner edge of the parapet.
        q.block(side*4.331,y,.713,1.808,.468,1.125,98,.011,.808)
        q.block(side*4.331,y,1.329,1.813,.553,.137,ROCK,.017)
        for x in np.linspace(3.567,5.036,9):
            q.sweep([(side*x,y,1.345),(side*x,y,2.112)],.021,IRON,6)
            q.wall(side*x,y,[(2.108,.082,.082),(2.198,.057,.057),(2.23,.037,.037)],PATINA,facets=6)
        for z in (1.724,2.074):q.block(side*4.331,y,z,1.81,.068,.047,43,.006)
        # The two fixed halves of the hinges remain by their stone piers.
        axis,pin,_,_,_,_=PROFILE['hinges'][int(side>0)]
        for z in (.494,2.649):
            q.block(2.59045*side,pin+.054,z,.2241,.155,.107,43,.006)
            q.wall(axis,pin,[(z-.108,.102,.102),(z+.108,.102,.102)],GOLD,facets=10)
        first=len(q.p)
        # Twin leaves, a rain-washed timber kick board, grain and joints.
        for i in range(15):
            x=side*(.129+i*.168)
            q.block(x,y,.517,.164,.097,.733,42 if i%9==3 else RAIL,.005,.864+.036*(i%4))
        for x in (.079,2.526):
            q.block(side*x,y,1.681,.116,.143,3.036 if x<1. else 2.976,IRON,.011)
        for z in (.176,.879,1.021):
            q.block(side*1.315,y,z,2.573,.158,.105,IRON,.009,.875)
            q.block(side*1.315,y-.081,z+.016,2.523,.011,.012,43)
        for i in range(14):
            x=.194+i*.173
            q.sweep([(side*x,y,.934),(side*x,y,3.197+.227*cos(pi*x/2.608))],.019,IRON,6)
            for z in (1.053,2.687):
                q.wall(side*x,y,[(z-.041,.052,.052),(z-.003,.081,.081),(z+.042,.053,.053)],43,facets=6)
            if i%2==0:
                for z in (.174,.879):
                    q.sweep([(side*x,y-.084,z),(side*x,y-.105,z)],.022,GOLD,6)
            z=3.208+.227*cos(pi*x/2.608)
            q.wall(side*x,y,[(z-.036,.071,.071),(z+.021,.077,.077),(z+.111,.034,.034)],PATINA,facets=6)
        for z in [2.685,3.16,3.211]:
            points=[(side*x,y,z+(.227*cos(pi*x/2.608) if z>3. else 0)) for x in np.linspace(.056,2.589,25)]
            q.sweep(points,.031 if z<3.19 else .013,IRON if z<3.19 else GOLD,8)
        for i in range(7):
            x=.297+.344*i;z=2.909+.113*cos(pi*x/2.608)
            q.circle(side*x,y-.038,z,.147-.055*i/6,.013,43,14)
        # Scrolls are bent strip, with enough thickness to hold a highlight.
        for a in (1,-1):
            for k in range(3):
                x=.48+k*.729
                coords=[]
                for j in range(20):
                    t=j/19;r=.323*(1.-t*.854);w=t*pi*2.36
                    coords.append((side*(x+a*r*cos(w)),y-.046,1.408+r*sin(w)))
                q.sweep(coords,.0135,PATINA,6)
        # Hinges are anchored to the masonry, with pins, latch and handle.
        for z in (.494,2.649):
            q.block(axis,y-.082,z,.059,.044,.187,IRON,.003)
            for dz in (-.079,.079):
                q.block(axis,.5*(pin+y-.082),z+dz,.055,pin-y+.106,.030,IRON,.003)
                q.wall(axis,pin,[(z+dz+w,.113,.113) for w in (-.016,.016)],43,facets=12)
            q.block(2.317*side,y-.081,z,.492,.027,.064,IRON,.008)
            for x in (2.114,2.433):
                q.sweep([(x*side,y-.094,z),(x*side,y-.106,z)],.014,GOLD,6)
        q.block(side*.113,y-.08,1.277,.157,.035,.207,43,.006)
        q.sweep([(side*.113,y-.111,1.282),(side*.113,y-.173,1.282)],.025,GOLD)
        q.circle(.113*side,y-.156,1.205,.083,.013,GOLD)
        swing(q,side,first)
    # Two semicircular castings, split at the stile so both doors can open.
    for s in (-1.,1.):
        first=len(q.p)
        for r,t,m in [(.494,.029,43),(.451,.012,GOLD),(.191,.018,GOLD)]:
            q.sweep([(s*(.041+r*cos(a)),y-.107,2.197+r*sin(a)) for a in np.linspace(-pi/2,pi/2,31)],t,m,8)
        for j in range(6):
            a=(j-2.5)*pi/6.
            q.sweep([(s*(.041+r*cos(a)),y-.107,2.197+r*sin(a)) for r in (.18,.479)],.012,PATINA)
        swing(q,s,first)
    return q.finish()


def ground(elevation):
    # The road and meadow share a single triangulation with the collision
    # survey. Local U in metres/2.73 is signed distance from the wheel tracks'
    # centreline, so the shader follows the same bends as the feet.
    points=grid(elevation)
    rows,cols,_=points.shape
    p=points.reshape(-1,3)
    i=np.arange(len(p)).reshape(rows,cols)[:-1,:-1].ravel()
    t=np.stack((i,i+1,i+cols,i+cols,i+1,i+cols+1),1).reshape(-1,3)
    n=normals(p.astype('f'),t.astype('u4'))
    u=np.column_stack((p[:,0]-lane(p[:,1]),p[:,1]-JOIN))/2.73
    g=Mesh(p,n,u,np.full(len(p),SOIL),t)
    g.ao=np.array(np.clip(.964+.031*np.sin(p[:,1]*.79+.36*p[:,0]),.89,1.),'f')
    strip=np.abs(t%cols-cols//2).max(1)<=2
    first=np.searchsorted(points[:,0,1],JOIN)
    last=np.searchsorted(points[:,0,1],ROAD[SEAM,2,1])+1
    gravel=strip&((t//cols).min(1)>=first)&((t//cols).max(1)<=last)
    turf=g.subset(~gravel)
    # These two draws have different 16-bit bounding boxes. Overlap by
    # 9 mm along each shared verge so their rounded coordinates never open
    # a hairline view of the far ground. Leave the road shape untouched.
    row,column=np.divmod(turf.src,cols)
    margin=(row>=first)&(row<=last)&(abs(column-cols//2)==2)
    turf.p[margin,0]-=.009*np.sign(column[margin]-cols//2)
    edge=turf.src[margin]
    outside=edge+np.sign(column[margin]-cols//2)
    # Continue the fall of the original shoulder over this very short lap.
    turf.p[margin,2]+=(.009/.46)*(g.p[edge,2]-g.p[outside,2])-.00038
    return turf,g.subset(gravel)

def lodge(q,x,y,z,mirror=1):
    # Small timber-framed pressing house with tiled gables and a lean-to.
    a=x-4.55;b=x+4.55
    q.block(x,y,z+1.526,8.71,6.65,5.688,76)
    q.block(x,y,z-.092,9.01,6.892,1.263,60)
    for dx in (-4.31,-2.04,.281,2.024,4.31):
        q.block(x+dx,y-3.34,z+2.352,.137,.189,4.349,42)
    for h in (.59,2.999,4.273):q.block(x,y-3.34,z+h,8.85,.13,.186,42)
    for side in (-1,1):
        yy=y+3.323*side
        apex=(x,yy,z+7.659)
        gable=[(a+.198,yy,z+4.37),(b-.198,yy,z+4.37),apex]
        q.face(gable if side<0 else gable[::-1],84)
        q.sweep([apex,(x,yy,z+4.35)],.088,42,4)
        for s in (-1,1):
            q.sweep([(x+s*2.11,yy,z+4.33),(x+s*.11,yy,z+6.434)],.084,42,4)
        for dx in (-3.18,1.183,3.09):
            for h in (1.813,3.681):
                if h>3. and dx<0:continue
                # A deep recess, a leaded cross and independent jambs make
                # the windows legible from both directions of the journey.
                pane=14 if (dx<0 or h>3.) else 171
                q.block(x+dx,yy+side*.053,z+h,.915,.114,1.069,pane)
                for lateral in (-.445,.445):
                    q.block(x+dx+lateral,yy+side*.117,z+h,.066,.091,1.113,42)
                q.block(x+dx,yy+side*.126,z+h+.537,.99,.138,.086,42)
                q.block(x+dx,yy+side*.127,z+h,.042,.055,1.06,45)
                q.block(x+dx,yy+side*.132,z+h+.115,.913,.054,.054,45)
                if h<2. and ((side>0 and dx==1.183) or (side<0 and dx<0)):
                    q.block(x+dx,yy+side*.144,z+1.382,.973,.228,.185,41)
                    for v in (-.343,.343):
                        q.block(x+dx+v,yy+side*.149,z+1.382,.037,.243,.191,45)
                for ox in (-.686,.686):
                    q.block(x+dx+ox,yy+side*.117,z+h,.374,.103,1.055,86)
                q.block(x+dx,yy+side*.119,z+h-.577,1.146,.264,.126,ROCK)
        roof=[(x,y-3.84,z+7.714),(x,y+3.84,z+7.714),(x+side*4.975,y+3.84,z+4.087),(x+side*4.975,y-3.84,z+4.087)]
        q.face(roof if side<0 else roof[::-1],12 if mirror>0 else 69)
        q.sweep([*roof,roof[0]],.121,42,6)
    # The return journey sees the full back elevation at eye height.
    # Carry the exposed timber and stone string courses around the building.
    for dx in (-4.31,-2.04,.281,2.024,4.31):
        q.block(x+dx,y+3.34,z+2.352,.137,.189,4.349,42)
    for h in (.59,2.999,4.273):
        q.block(x,y+3.34,z+h,8.85,.13,.186,42)
        for s in (-1.,1.):
            q.block(x+s*4.36,y,z+h,.139,6.71,.186,42)
    for s in (-1.,1.):
        for dy in (-3.267,0.,3.267):
            q.block(x+s*4.36,y+dy,z+2.31,.158,.154,4.29,42)
        for dy in (-1.61,1.61):
            q.block(x+s*4.369,y+dy,z+1.782,.119,1.101,1.166,14)
            q.block(x+s*4.437,y+dy,z+1.782,.062,.052,1.166,45)
            q.block(x+s*4.437,y+dy,z+1.88,.062,1.101,.056,45)
            q.block(x+s*4.438,y+dy,z+2.37,.144,1.16,.085,42)
            q.block(x+s*4.394,y+dy,z+1.182,.22,1.344,.131,ROCK)
            for shift in (-.75,.75):
                q.block(x+s*4.416,y+dy+shift,z+1.782,.09,.37,1.166,86)
    q.block(x-.896,y-3.379,z+1.47,1.89,.148,2.86,65)
    for dx in (-1.844,.052):q.block(x+dx,y-3.446,z+1.47,.102,.108,2.86,42)
    q.block(x-.896,y-3.452,z+2.882,2.101,.186,.131,42)
    q.block(x-.896,y-3.455,z+1.44,.022,.024,2.75,45)
    for dx in (-1.023,-.761):q.block(x+dx,y-3.473,z+1.476,.045,.073,.222,43)
    for h in (1.25,1.78):q.block(x+mirror*2.521,y+.816,z+6.42+h,.998,.94,.084,ROCK)
    q.block(x+2.521*mirror,y+.816,z+6.42,.983,.919,3.781,60)
    q.block(x+2.521*mirror,y+.816,z+8.288,1.169,1.152,.181,ROCK)

def fences():
    """Actual rail centre lines, with separate runs at both farm entrances."""
    for s in (-1.,1.):
        for edge in (False,True):
            points=[]
            for n in range(31):
                if edge:
                    x=s*(8.015+n*1.873)
                    y=335.22+.418*sin(n*.33)+n*.161
                else:
                    y=336.42+n*2.201
                    if abs(y-(356.9 if s<0 else 385.8))<1.7:
                        if points:yield points
                        points=[]
                        continue
                    x=lane(y)+s*(width(y)+1.84+.167*sin(n*.74))
                points.append((float(x),y))
            if points:yield points

def fieldwork(z):
    q=Model(802)
    # Project the last stone just above the deck, with enough depth to
    # meet the lower grass on either side of the abutment.
    q.block(0.,335.126,-.025,9.545,.487,.154,ROCK,.012)
    for s in (-1.,1.):
        q.block(s*5.60,335.038,.042,1.728,.551,.29,ROCK,.012)
        q.block(s*6.874,335.16,.494,2.176,.389,1.248,60,.013)
        q.block(s*6.874,335.16,1.174,2.197,.467,.137,ROCK,.018)
    for run in fences():
        last=None
        for x,y in run:
            g=float(z(x,y))
            q.block(x,y,g+.446,.158,.144,1.34,OAK)
            if last:
                for h in (.395,.912):
                    q.sweep([(u,v,w+h) for u,v,w in (last,(x,y,g))],.072,RAIL,4,light=.825)
            last=(x,y,g)
    for x,y in FARMS:lodge(q,x,y,float(z(x,y)),1 if x<0 else -1)
    return q.finish()

def _seeds():
    """Generate field rows once, shared with the illustrated guide."""
    r=Random(160382)
    for s in (-1.,1.):
        # Fir and deciduous crowns frame the end of the bridge. Neither
        # trunks nor branches intersect its lamps, parapets or the doors.
        for j in range(72):
            x=s*r.uniform(7.8,12.27);y=r.uniform(224.,297.2)
            yield (r.choice((422,423,424)),x,y,r.uniform(.61,1.59),r.uniform(.87,1.03))
        for j in range(8):
            x=s*r.uniform(10.2,14.92);y=316.76+2.256*j+r.uniform(-.346,.473)
            yield (11 if j%3 else r.choice([19,20]),x,y,r.uniform(.84,1.44),r.uniform(.94,1.174))
        for i in range(55):
            x=s*r.uniform(7.5,17.31);y=r.uniform(315.82,334.25)
            yield (r.choice((422,423,424)),x,y,r.uniform(.67,1.83),1.)
        for i in range(15):
            x=s*r.uniform(17.36,55.9);y=r.uniform(315.7,336.4)
            yield (r.choice((11,10,19,20)),x,y,r.uniform(.58,1.28),1.)
        for j in range(12):
            y=339.+j*4.678+r.uniform(-.6,.6)
            for i in range(7):
                x=lane(y)+s*(width(y)+3.9+i*5.9+r.uniform(-.646,.646))
                if any(abs(a-x)<6.47 and abs(b-y)<5.36 for a,b in FARMS):continue
                if i>2 and r.random()<.28:continue
                k=11 if i<3 or r.random()<.59 else r.choice((10,19,20))
                scale=r.uniform(.89,1.29) if k==11 else r.uniform(.421,.649)
                yield (k,float(x),y,scale,r.uniform(.95,1.18))
        for i in range(58):
            y=336.566+i*.681
            x=lane(y)+s*(width(y)+r.uniform(1.,1.834))
            yield (r.choice((422,423,424)),float(x),y,r.uniform(.436,.916),r.uniform(.856,1.091))
        for i in range(54):
            y=r.uniform(336.83,345.71)
            x=lane(y)+s*(width(y)+r.uniform(.241,1.118))
            yield (r.choice((77,75,91,94,90,96,107,91,107)),float(x),y,r.uniform(.79,1.682),1.)
        for i in range(34):
            x=s*r.uniform(7.434,9.927);y=r.uniform(329.3,335.)
            yield (r.choice((75,91,92,90,107)),x,y,r.uniform(.9,1.81),1.)
    for i in range(45):
        x=r.uniform(-59.,59.);y=r.uniform(396.8,419.)
        yield (r.choice((19,20,11)),x,y,r.uniform(.64,1.373),r.uniform(.89,1.18))

def _planted():
    # Reject the same tree/house and tree/tree overlaps as in the static
    # model. Preserve the per-seed random stream even for rejected plants.
    rng=Random(414)
    trees=[]
    for i,x,y,s,h in _seeds():
        a=rng.random()*pi
        shade=rng.uniform(.821,1.074)
        tint=(shade*rng.uniform(.946,1.093),shade,shade*rng.uniform(.683,1.))
        if y<315. or y>440.:continue
        if i==10:i=11
        if y>335. and any(abs(y-v)<1.97 and x*u>0 and abs(x)<abs(u)+1
                          for u,v in [(-10.8,356.9),(21.,385.8)]):continue
        # The west fence crosses the centre meridian near its entrance.
        # Set its three extra shrubs behind the two nearest rail ends.
        if i in (422,423,424) and 0.<=x<lane(y) and abs(y-356.9)<1.97:
            y+=-2.65 if y<356.9 else 2.65
            x=lane(y)-width(y)-2.72
        if i in (11,19,20):
            if any(abs(u-x)<6.35 and abs(v-y)<5.42 for u,v in FARMS):continue
            if y>=335. and abs(x-lane(y))<width(y)+3.25:continue
            if any((u-x)**2+(v-y)**2<3.1**2 for u,v in trees):continue
            trees.append((x,y))
        yield (i,float(x),float(y),s,h),a,tint
    yield from pasture.planted()

def groves(z):
    """Survey of the actual plantings, shared with the map."""
    for item,_,_ in _planted():yield item

def architecture(z):
    """Shared geometry for the static light integrator and web export."""
    meadow,road=ground(z)
    for k,mesh,limit,tint in [('O01',trellis(),255,(1.,1.,1.)),('O02',fieldwork(z),233,(1.,1.,1.)),
                              ('O03',meadow,415,(.267,.482,.172)),('O04',road,415,(1.,.873,.692))]:
        yield k,mesh,[[0.,0.,0., 0.,0.,0.,1., 1.,1.,1., *tint,1.,{}]],limit
    import termini
    yield from bridge_instances()
    yield from termini.instances()
    yield from pasture.detail()

def populate(objs,core,pack,relief):
    z=bank(relief)
    for k,mesh,instances,limit in architecture(z):
        obj=dict(i=len(objs),k=k,props={},groups=[],instances=instances)
        block,payload=pack(obj,'solid',mesh,limit)
        block.update(bank=0,o=len(core));core.extend(payload)
        bounds=[mesh.p.min(axis=0).astype(float).tolist(),mesh.p.max(axis=0).astype(float).tolist()]
        obj['groups'].append(dict(passName='solid',bounds=bounds,levels=[block]))
        objs.append(obj)
    for i,pose in planting(z):objs[i]['instances'].append(pose)

def verge(z):
    """Small irregular clusters between the orchard and the far cover.
    Reuse resident Web meshes. Most blades cost just 17 or 20 triangles.
    They have no collidable stem and stay clear of both cart tracks.
    """
    r=Random(890353)
    for sign in (-1.,1.):
        for patch in range(77):
            # Narrow groups along the wheelway and looser groups further out.
            near=patch<55
            start=r.uniform(374.,445.) if near else r.uniform(399.,444.)
            gap=r.uniform(-.29,.81) if near else r.uniform(1.4,10.8)
            stretch=r.uniform(.38,1.09)
            base=r.uniform(.76,1.19)
            for j in range(r.randint(5,12)):
                y=start+r.gauss(0.,stretch)
                if y>448. or (sign>0. and abs(y-385.8)<2.3):continue
                if j==0 and r.random()<.45:
                    i=r.choice((76,78,95,98,96,97,99))
                elif j==1 and r.random()<.42:
                    i=r.choice((96,97,99))
                else:
                    i=r.choice((79,79,79,80,80,80,82,82,81,83))
                h=base*r.uniform(.72,1.25)
                if i in (79,80,81,82,83):
                    size=r.uniform(2.85,4.21)
                    tall=min(4.03,size*h)
                    min_gap=2.49
                else:
                    size=r.uniform(.85,1.41)
                    tall=min(1.41,size*h)
                    min_gap=2.94
                w=width(y)
                offset=max(min_gap,w+gap+r.gauss(0.,.31 if near else .67))
                x=float(lane(y)+sign*offset)
                if any(abs(x-a)<4.78 and abs(y-b)<3.87 for a,b in FARMS):continue
                # Follow the crowned edge where it falls to the grass.
                root=float(z(x,y))
                outer=4 if sign<0 else 0
                verge_z=np.interp(y,ROAD[:,outer,1],ROAD[:,outer,2])
                root+=max(0.,verge_z-root)*max(0.,1.-max(0.,offset-w)/1.23)
                angle=r.uniform(0.,pi)
                shade=r.uniform(.82,1.11)
                tint=[shade*r.uniform(.97,1.15),shade,shade*r.uniform(.72,.98)]
                yield i,[x,y,float(root)-.022,0.,0.,sin(angle),cos(angle),size,size,tall,
                         *tint,1.,{'orchard':1,'verge':1}]

def planting(z):
    for (i,x,y,s,h),a,tint in _planted():
        lift=.027*s if i in (75,77,90,91,92,94,96,107) else .119*s
        at=float(z(x,y))-lift
        limit=205 if i in (10,11,19,20) else 75
        yield i,[x,y,at,0.,0.,sin(a),cos(a),s,s,s*h,*tint,1.,{'orchard':1,'limit':limit}]
    yield from verge(z)
    yield from pasture.flowerbeds()
    # Reuse the town's low periwinkle and tiny flowers, rooted in the
    # sill planters rather than the meadow underneath the house.
    r=Random(23164)
    for x,y in FARMS:
        for dx,sign in ((1.183,1.),(-3.18,-1.)):
            for j in range(7):
                i=r.choice((96,97,98,99,105))
                s=r.uniform(.87,1.19)
                a=r.uniform(0.,pi)
                u=x+dx+.137*(j-3)
                v=y+sign*(3.467+r.uniform(-.051,.051))
                yield i,[u,v,float(z(x,y))+1.448,0.,0.,sin(a),cos(a),s,s,s,
                         1.,1.,1.,1.,{'orchard':1,'planter':1}]


def reusable_bridge(data):
    """Keep the lamp castings, plinths and deck. The turned spindles
    and the top course are now instanced, so no stone has to be collapsed
    to reach the phone budget. All saddles meet a continuous handrail."""
    p=data['v'];face=data['t'];m=data['m']
    local=p[:,2]-3.842*np.maximum(0.,np.sin((p[:,1]-218.)*pi/117.))**1.52
    keep=(m!=169)&~((m==66)&(local[face].min(1)>.313))
    keep&=~((m==63)&(local[face].max(1)<1.07))
    assert keep.sum()>4900
    data['m']=np.where(m==220,1,m)
    return Mesh.original(data,keep).tidy()

def furniture():
    q=Model(617)
    q.wall(0.,0.,[(.414,.357,.357),(.506,.349,.349),(.562,.318,.318),
                      (.757,.201,.201),(.849,.229,.229),(.994,.24,.24),
                      (1.086,.274,.274),(1.128,.33,.33),(1.185,.328,.328)],63,facets=8)
    spindle=q.finish()
    rail=Model(1203)
    # A continuous coping profile. Section cuts stay horizontal in X,
    # and the joints on successive spans have coincident Y coordinates.
    for z,profile,m in [
        (.189,[(-.331,-.128),(.331,-.128),(.331,.184),(.283,.239),(-.283,.239),(-.331,.184)],60),
        (.440,[(-.29,-.063),(.29,-.063),(.29,.014),(.275,.041),(-.275,.041),(-.29,.014)],78),
        (1.105,[(-.186,.0),(.186,.0),(.224,.063),(.224,.216),(.189,.252),(.064,.269),(-.064,.269),
                (-.189,.252),(-.224,.216),(-.224,.063)],63)]:
        for (x,h),(u,v) in zip(profile,profile[1:]+profile[:1]):
            rail.face([(x,0.,z+h),(x,2.34,z+h),(u,2.34,z+v),(u,0.,z+v)],m)
    return spindle,rail.finish()

def courses(index):
    # A pair of independent, brick-bond modules. Each cap has a worn bevel,
    # a slightly irregular outline and its own stone map and drainage slope.
    q=Model(746+index);g=q.rng
    def sett(x0,x1,y0,y1,m):
        gap=g.uniform(.00217,.00539);bevel=g.uniform(.004,.011)
        a=x0+gap;b=x1-gap;c=y0+gap;d=y1-gap
        h=g.uniform(.0134,.0187);t=g.uniform(-.004,.004);s=g.uniform(-.003,.003)
        hull=np.array([(a+.021,c),(b-.029,c),(b,c+.018),(b,d-.022),(b-.024,d),(a+.021,d),(a,d-.019),(a,c+.019)])
        hull+=np.array([[g.uniform(-.0017,.0017),g.uniform(-.0017,.0017)] for _ in range(8)])
        centre=np.mean(hull,axis=0)
        top=hull+np.sign(centre-hull)*bevel
        z=h+(top[:,0]-a)*t+(top[:,1]-c)*s
        p=np.vstack([np.column_stack((hull,np.zeros(8))),np.column_stack((top,z))])
        i=np.arange(8);j=(i+1)%8
        side=np.stack([i,j,j+8,j+8,i+8,i],axis=1).reshape(-1,3)
        cap=np.array([(8,9+l,10+l) for l in range(6)])
        p0,p1,p2=p[side[:,0]],p[side[:,1]],p[side[:,2]]
        norm=unit(np.cross(p1-p0,p2-p0))
        uv=(p[:,:2]+[g.uniform(-1.2,1.2),g.uniform(0.,1.7)])/g.uniform(.869,1.803)
        q.add(p[side.ravel()],np.repeat(norm,3,axis=0),uv[side.ravel()],m,np.arange(len(side)*3).reshape(-1,3),np.where(side.ravel()<8,.592,.916))
        q.add(p[8:],np.broadcast_to(unit(np.asarray([-t,-s,1.])),(8,3)),uv[8:],m,cap-8,g.uniform(.886,.991))
    for j in range(5):
        lo=2.34*j/5;hi=lo+.468
        count=12+j%2
        xx=[.0]+[(k+g.uniform(-.106,.126)-.45*(j%2))*8.771/count for k in range(1,count)]+[8.771]
        for x1,x2 in zip(xx,xx[1:]):
            sett(x1-4.3855,x2-4.3855,lo,hi,g.choice((214,215,216,217,218,219,216,219,215)))
        for s in (-1,1):
            a,b=sorted([s*4.386,s*4.79]);sett(a,b,lo,hi,209)
    return q.finish()

def bridge_instances():
    spindle,rail=furniture()
    spindles=[];rails=[];rows=[[],[]]
    def rise(y):return 3.842*max(0.,sin(pi*(y-218.)/117.))**1.52
    for j in range(50):
        y=218.+2.34*j
        a=rise(y);b=rise(y+2.34)
        theta=atan2(b-a,2.34)
        rotation=(sin(.5*theta),0.,0.,cos(.5*theta),1.,1./cos(theta),1.,1.,1.,1.,1.,{})
        rows[(j+j//3)%2].append([0.,y,a+.041,*rotation])
        for s in (-1.,1.):
            x=6.3*s
            rails.append([x,y,a,*rotation])
            for k in range(4):
                if (k==0 and j%5==0) or (k==3 and j%5==4 and j<49):continue
                r=(k+.5)*.25
                spindles.append([x,y+2.34*r,a+(b-a)*r,0.,0.,0.,1.,1.,1.,1.,1.,1.,1.,1.,{}])
    return [('O05',spindle,spindles,199.),('O06',rail,rails,268.),
            ('O07',courses(0),rows[0],162.),('O08',courses(1),rows[1],162.)]

