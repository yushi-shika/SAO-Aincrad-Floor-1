"""The boundary wall, weather vane, open shelter and a brass direction sign.
Metres, east/north/elevation. Geometry and the walk use the same placements.
All meshes use the pigments supplied with this particular film set.
"""
import math
from math import pi, sin, cos, tau
from random import Random
import numpy as np
from orchard_road import height, lane

def wallpoint(y):
    return (float(lane(y)-8.61+.49*math.cos((y-524.)*.292)),float(y))

WALLS=[[wallpoint(y) for y in yy] for yy in ((516,519,522,525,528,531.25),(535.02,538,541,544,547,550))]
GATE=(WALLS[0][-1],WALLS[1][0])
WEATHERVANE=(float(lane(530.35)+8.385),530.35)
SHELTER=(float(lane(719.)+9.39),719.)
SIGN=(float(lane(725.2)-8.036),725.2)
CASK=(SHELTER[0]-1.027,SHELTER[1]-2.869)
PILLARS=[(SHELTER[0]+u,SHELTER[1]+v) for u in (-1.255,1.255) for v in (-2.251,2.251)]
BENCHES=[(SHELTER[0]+.986,SHELTER[1]+a,.567,1.646) for a in (-.978,.978)]
def box(x,y,w,d):
    return [(x-w/2,y-d/2),(x+w/2,y-d/2),(x+w/2,y+d/2),(x-w/2,y+d/2)]
def strip(a,b,r):
    x,y=a;u,v=b;l=math.hypot(v-y,u-x)
    dx,dy=(v-y)*r/l,(x-u)*r/l
    return [(x+dx,y+dy),(u+dx,v+dy),(u-dx,v-dy),(x-dx,y-dy)]
def obstacles():
    outlines=[strip(a,b,.333) for wall in WALLS for a,b in zip(wall,wall[1:])]
    outlines.append(strip(*GATE,.147))
    outlines.extend(box(x,y,.823,.823) for x,y in (WALLS[0][0],*GATE,WALLS[1][-1]))
    outlines.extend(box(x,y,.48,.48) for x,y in PILLARS)
    outlines.extend(box(*b) for b in BENCHES)
    outlines.append(box(SHELTER[0]+1.3,SHELTER[1],.19,4.58))
    return outlines, [(*WEATHERVANE,.569),(*SIGN,.371),(*CASK,.423)]

# Colours live in the same linear material table as the square, including
# the salt bloom of the bridge, the slate, blued steel and green copper.
SCHIST,ASH,LIMESTONE,COPPER,CLAY,RED=5,44,7,8,10,12
BRONZE,VERDIGRIS,OAK,MAHOGANY,BRASS,STONE,SLATE,RAIL,ROCK,INK,SAND,IRON=37,38,41,42,64,66,69,72,78,86,98,224

def spar(model,a,b,width,depth,mat,light=.94,up=(0,0,1)):
    """Rectangular swept beam, with face normals and grain along the timber."""
    from orchard import unit
    a=np.array(a,'d');b=np.array(b,'d')
    u=unit(b-a)
    if abs(np.dot(u,up))>.993:up=(1,0,0)
    v=unit(np.cross(u,up))*width*.5
    w=unit(np.cross(u,v))*depth*.5
    ends=np.array([a-v-w,a+v-w,a+v+w,a-v+w])
    far=ends+(b-a)
    model.face(ends[::-1],mat,light*.72);model.face(far,mat,light)
    for j in range(4):
        pts=np.array([ends[j-1],ends[j],far[j],far[j-1]])
        n=unit(np.cross(pts[1]-pts[0],u))
        d=np.linalg.norm(pts[1]-pts[0])
        l=np.linalg.norm(b-a)
        seed=float(np.dot(a,(.83,.611,.23)))%13
        uv=np.array([(0,0),(0,d),(l,d),(l,0)])+seed
        model.add(pts,np.tile(n,(4,1)),uv,mat,np.array([[0,1,2],[2,3,0]]),light*(.78 if n[2]<-.7 else 1.))

def turned(m,x,y,z,profile,mat,n=12,light=.95):
    m.wall(x,y,[(z+h,2*r,2*r) for h,r in profile],mat,facets=n,light=light)

def plate(m,x,y,z,points,d,mat,light=.96):
    """A convex pierced-work element facing the track, in the Y/Z plane."""
    poly=np.array([(x-d/2,y+u,z+v) for u,v in points])
    if np.cross(poly[1]-poly[0],poly[2]-poly[0])[0]<0:poly=poly[::-1]
    hi=poly+(d,0.,0.)
    m.face(poly[::-1],mat,light)
    m.face(hi,mat,light)
    for i in range(len(poly)):
        m.face([poly[i-1],poly[i],hi[i],hi[i-1]],mat,light*.8)

def courses(detail):
    """Dry stone enclosure following the grade on either side of the stile."""
    from orchard import Model
    m=Model(5412);rng=Random(53141)
    for section in WALLS:
        q=np.array(section)
        arc=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
        def point(t):
            return tuple(np.interp(t,arc,q[:,i]) for i in range(2))
        for a,b in zip(q,q[1:]):
            spar(m,[*a,height(*a)+.387],[*b,height(*b)+.387],.393,.965,SCHIST if detail else ROCK,.611 if detail else .81)
            if not detail:spar(m,[*a,height(*a)+.914],[*b,height(*b)+.914],.66,.145,STONE,.93)
        if not detail:continue
        layers=[(-.095,.26,.575),(.261,.49,.54),(.491,.718,.516),(.719,.873,.48),(.875,1.015,.645)]
        for row,(lo,hi,d) in enumerate(layers):
            i=.353
            while i<arc[-1]-.381:
                top=row==4
                ln=rng.uniform(.312,.645) if top else rng.uniform(.28,.77)
                if i+ln+.156>arc[-1]-.368:ln=arc[-1]-.368-i
                if ln<.025:break
                x,y=point(i+ln*.5); z=height(x,y)
                angle=math.atan2(point(i+ln)[0]-point(i)[0],point(i+ln)[1]-point(i)[1])
                old=len(m.m)
                lower=z+lo+rng.uniform(-.015,.007)
                upper=z+hi+rng.uniform(-.009,.015)
                d1=d*rng.uniform(.912,1.031)
                mat=rng.choice([STONE,ROCK,ROCK,SAND] if top else [STONE,ROCK,SAND,ROCK,ROCK,SAND])
                bevel=rng.uniform(.013,.033)
                m.wall(0.,0.,[(lower,d1-.033,ln-.034),(lower+bevel,d1,ln-.004),
                   (upper-bevel,d1*.975,ln-.006),(upper,d1-.041,ln-.037)],
                   mat,bevel=rng.uniform(.093,.245),light=rng.uniform(.747,.999))
                c=cos(angle);s=sin(angle)
                def oriented(v):
                    return np.array([c*v[0]+s*v[1],-s*v[0]+c*v[1],v[2]])
                # Weathered stones are individually offset in the masonry,
                # including the texture phase. They share no coplanar faces.
                shift=np.array([x+rng.uniform(-.031,.031),y,0.])
                tint=np.array([rng.random()*1.87,rng.random()*2.16])
                for k in range(old,len(m.m)):
                    m.p[k]=oriented(m.p[k])+shift
                    m.n[k]=oriented(m.n[k]);m.u[k]=m.u[k]+tint
                i+=ln
    for wall in WALLS:
        for x,y in (wall[0],wall[-1]):
            h=height(x,y)
            m.block(x,y,h+.528,.686,.686,1.35,ROCK,.031 if detail else 0,.84)
            m.block(x,y,h+1.223,.802,.802,.116,STONE,.022 if detail else 0)
            if detail:
                m.wall(x,y,[(h+1.273,.73,.73),(h+1.395,.467,.467),(h+1.422,.467,.467)],SAND,.104)
                for a in (.221,.504,.802,1.093):
                    m.block(x,y,h+a,.696,.696,.019,STONE,.004,.55)
    a,b=np.array(GATE);base=max(height(*a),height(*b))
    def pos(f,dz,x=0.):return (*((1.-f)*a+f*b+np.array([x,0.])),base+dz)
    for v in (.25,.591,.94):
        spar(m,pos(.091,v),pos(.909,v),.088,.113,RAIL)
    for f in (.108,.51,.89):
        spar(m,pos(f,.137,.071),pos(f,1.068,.071),.125,.099,OAK)
    for left,right in ((.135,.497),(.52,.87)):
        spar(m,pos(left,.25,-.067),pos(right,.94,-.067),.079,.127,OAK)
    if detail:
        for f in (.108,.51,.89):
            for v in (.25,.591,.94):
                m.sweep([pos(f,v,.113),pos(f,v,.137)],.027,IRON,8)
        for v in (.25,.94):
            spar(m,pos(.078,v,.097),pos(.199,v,.097),.078,.055,IRON)
        x,y,h=pos(.881,.827,.123)
        m.sweep([(x+.026,y+.092*cos(t),h+.092*sin(t)) for t in np.linspace(0,tau,16,endpoint=False)],.011,BRONZE,5,True)
    return m.finish()

def vane(detail):
    """A stone survey marker carrying the same open brass rings as the clock."""
    from orchard import Model
    q=Model(12);x,y=WEATHERVANE;z=height(x,y)
    turned(q,x,y,z,[(-.154,.541),(.166,.541),(.25,.476),(.26,.418),(.66,.348),(.72,.435),(.84,.435),(.92,.368)],ROCK,8)
    turned(q,x,y,z,[(.911,.317),(1.489,.246),(1.533,.309),(1.61,.31),(1.71,.18)],SAND,8)
    turned(q,x,y,z,[(1.688,.208),(1.819,.166),(1.904,.086),(1.955,.096),(2.721,.05),(2.779,.079),(2.882,.054),(3.821,.04)],VERDIGRIS,10)
    z0=z+3.624
    q.sweep([(x,y-.898,z0),(x,y+.883,z0)],.036,BRASS,8)
    plate(q,x,y,z0,[(-1.06,0.),(-.725,-.141),(-.725,.145)],.038,BRASS)
    for j in (-1,1):
        plate(q,x,y,z0,[(.414,.012*j),(.694,.171*j),(.994,.199*j),(.878,.012*j)],.037,VERDIGRIS)
    if detail:
        for h,r in [(1.76,.193),(1.963,.117),(2.734,.076),(3.048,.077),(3.539,.073),(3.714,.074)]:
            turned(q,x,y,z,[(h-.031,r*.841),(h-.018,r),(h+.022,r),(h+.041,r*.87)],BRASS)
        # A star of four cardinal arcs and a lower ring seen from below.
        for h,rad in ((2.93,.491),(3.018,.358)):
            q.sweep([(x+rad*cos(t),y+rad*sin(t),z+h) for t in np.linspace(0,tau,32,endpoint=False)],.013,BRONZE,6,True)
        for a in (0,pi*.5,pi,pi*1.5):
            q.sweep([(x+d*cos(a),y+d*sin(a),z+h) for d,h in ((.014,2.382),(.188,2.737),(.493,2.932),(.58,3.024))],.019,BRASS)
            turned(q,x+.58*cos(a),y+.58*sin(a),z+2.957,[(0,.028),(.127,.034),(.219,.002)],BRASS,6)
        for a in np.arange(8)*pi/4+pi/8:
            d=.296
            q.sweep([(x+d*cos(a),y+d*sin(a),z+.969),(x+.233*cos(a),y+.233*sin(a),z+1.435)],.014,BRONZE)
    turned(q,x,y,z,[(3.773,.05),(3.856,.087),(3.929,.061),(4.052,.006)],BRASS,10)
    return q.finish()

def waymarker(detail):
    """Two legible unlettered signs. The dome points to town, the hills to the plain."""
    from orchard import Model
    q=Model(89);x,y=SIGN;z=height(x,y)
    turned(q,x,y,z,[(-.124,.336),(.151,.336),(.211,.296),(.434,.238),(.47,.259),(.529,.248)],STONE,8)
    q.block(x,y,z+1.651,.204,.204,2.486,OAK,.012)
    for h in (.546,.657,1.879,2.731):
        q.block(x,y,z+h,.228,.228,.069,IRON,.007)
    for s,h,colour in ((-1,2.088,INK),(1,2.512,MAHOGANY)):
        points=[(-.224,-.164),(.885,-.164),(1.159,0.),(.885,.164),(-.224,.164)]
        plate(q,x+.143,y,z+h,[(u*s,v) for u,v in points],.081,OAK)
        plate(q,x+.188,y,z+h,[(u*s*.964,v*.847) for u,v in points],.016,colour)
        if detail:
            forside=[(x+.199,y+u*s*.884,z+h+v*.726) for u,v in points]
            q.sweep(forside,.009,BRASS,5,True)
            u=y+s*.481; f=x+.205; top=z+h
            if s<0:
                plate(q,f,u,top,[(-.113,-.066),(.113,-.066),(.113,.003),(.072,.06),(0.,.086),(-.072,.06),(-.113,.003)],.013,BRASS)
                q.sweep([(f+.009,u,top+.124),(f+.009,u,top+.075)],.012,BRASS,5)
                for j in (-1,1):
                    a=u+j*.156
                    q.block(f,a,top-.008,.019,.032,.115,BRASS)
                    plate(q,f,a,top,[(-.036,.049),(.036,.049),(0.,.106)],.02,BRASS)
            else:
                plate(q,f,u,top,[(-.163,-.059),(-.043,.086),(.074,-.059)],.016,BRASS)
                plate(q,f+.015,u,top,[(.004,-.057),(.073,.049),(.164,-.057)],.014,BRASS)
            for d in (-.074,.074):
                q.sweep([(f-.018,y+d,z+h),(f+.025,y+d,z+h)],.022,BRASS,7)
    turned(q,x,y,z,[(2.819,.174),(2.897,.176),(2.947,.116),(3.11,.012)],VERDIGRIS,8)
    return q.finish()

def shelter(detail):
    """Open roadside porch. Four stone shoes support the frame. The two benches
    leave a through passage at eye height, including under the knee braces.
    Broad overlapping slate courses shed water to a copper rain butt."""
    from orchard import Model
    m=Model(84); x,y=SHELTER; z=max(height(*p) for p in PILLARS)
    for u,v in PILLARS:
        ground=height(u,v)
        m.block(u,v,(ground+z)*.5+.143,.458,.458,z-ground+.48,ROCK,.036 if detail else 0.)
        m.block(u,v,z+1.532,.234,.234,2.368,OAK,.018 if detail else 0.,.765)
        if detail:
            for h,w,t,mat in [(.362,.456,.093,STONE),(.431,.359,.068,SAND),(.524,.249,.053,BRONZE),
                              (2.351,.252,.073,BRONZE),(2.539,.291,.093,MAHOGANY),(2.631,.357,.115,ASH)]:
                m.block(u,v,z+h,w,w,t,mat,.014,.747)
            for edge in (-1,1):
                m.sweep([(u+edge*.112,v,z+2.351),(u+edge*.141,v,z+2.351)],.018,BRASS,7)
        # The diagonal braces begin well above the standing eye.
        spar(m,(u,v,z+2.057),(u+(x-u)*.508,v,z+2.734),.138,.152,OAK,.689)
        spar(m,(u,v,z+2.057),(u,v+(y-v)*.346,z+2.717),.158,.137,OAK,.681)
    # Long wall plates, triangular end frames and a pegged ridge.
    for s in (-1.,1.):
        m.block(x+s*1.255,y,z+2.729,.192,5.3,.198,OAK,.015 if detail else 0.,.714)
        v=y+s*2.251
        m.block(x,v,z+2.834,3.19,.215,.214,MAHOGANY,.02 if detail else 0.,.793)
        m.block(x,v,z+3.317,.168,.198,1.041,OAK,.012 if detail else 0.,.77)
        if detail:
            for dx in (-1.,1.):
                spar(m,(x+dx*.13,v,z+2.91),(x+dx*.73,v,z+3.451),.109,.118,ASH,.731)
                for step in (.1,.91):
                    m.sweep([(x+dx*step,v+s*.094,z+2.833),(x+dx*step,v+s*.138,z+2.833)],.021,BRASS,7)
    m.block(x,y,z+3.799,.165,5.61,.173,OAK,.017 if detail else 0.,.737)
    # Roof slope. All surfaces have a real thickness, with shingled lap joints.
    slope=.728
    def level(t):return z+3.99-t*slope
    for sign in (-1.,1.):
        def pos(t,v,h=0.):return (x+sign*t,y+v,level(t)+h)
        for v in (np.linspace(-2.69,2.69,9) if detail else [-2.69,2.69]):
            spar(m,pos(0,v,-.183),pos(1.769,v,-.183),.126 if detail else .172,.172,OAK,.689)
        spar(m,pos(-.012,0,-.057),pos(1.814,0,-.057),5.59,.102,SLATE if not detail else 62,.726)
        if detail:
            for row in range(9):
                v=-2.792
                while v<2.79:
                    w=.319 if row%2==0 or v> -2.791 else .184
                    w=min(w,2.793-v)
                    if w<.013:break
                    mat=m.rng.choices([69,75,83,92],weights=[76,8,4,12])[0]
                    spar(m,pos(row*.201,v+w*.5,.02),pos((row+1)*.201+.018,v+w*.5,.055),
                         w-.003,.058,mat,m.rng.uniform(.741,.969))
                    v+=w
            for v in (-2.803,2.803):
                spar(m,pos(-.012,v,-.027),pos(1.822,v,-.027),.089,.147,VERDIGRIS,.898)
                for t in (.112,.687,1.262,1.729):
                    a=pos(t,v,-.039)
                    m.sweep([a,(a[0],a[1]+math.copysign(.059,v),a[2])],.018,BRASS)
            # Curved eave, retaining bands and a rear outlet.
            gutter=x+1.833*sign
            for j in range(7):
                def lip(k,v):
                    a=k*pi/7
                    return (gutter+.08*cos(a),y+v,z+2.633-.089*sin(a)+.005*v)
                m.face([lip(j,-2.78),lip(j+1,-2.78),lip(j+1,2.78),lip(j,2.78)],VERDIGRIS,.863)
            for v in np.linspace(-2.54,2.54,7):
                m.sweep([(gutter+.086*cos(a),y+v,z+2.633-.096*sin(a)+.005*v) for a in np.linspace(0,pi,9)],.011,BRONZE,5)
    m.sweep([(x,y-2.863,z+4.001),(x,y+2.863,z+4.001)],.122,VERDIGRIS,10)
    # Rear windshelter with a clerestory gap and a pair of benches.
    m.block(x+1.297,y,z+1.073,.096,4.43,1.993,65,0.,.612)
    for d in (.192,1.176,2.077):
        m.block(x+1.294,y,z+d,.166,4.43,.139,OAK,.009 if detail else 0.,.718)
    for d in (-1.195,0.,1.195):m.block(x+1.274,y+d,z+1.33,.138,.132,2.608,OAK,.009 if detail else 0.,.739)
    # The inked map faces west. A shelf protects the end grain.
    bx,by,bz=49.422,719.,z+1.632
    m.block(bx+.046,by,bz,.087,1.603,1.056,MAHOGANY,.009,.87)
    for sign in (-1,1):
        m.block(bx-.001,by+sign*.768,bz,.052,.061,.941,OAK,.005,.82)
        m.block(bx-.003,by,bz+sign*.493,.062,1.611,.057,ASH,.004,.84)
        if detail:
            m.block(bx-.013,by+sign*.735,bz,.028,.012,.944,BRONZE,.002,.86)
            m.block(bx-.013,by,bz+sign*.462,.027,1.476,.012,BRONZE,.002,.88)
            for k in (-1.,1.):
                u,v=by+.767*k,bz+sign*.493
                m.sweep([(bx-.029,u,v),(bx-.04,u,v)],.016,BRASS,9)
                m.sweep([(bx-.04,u,v),(bx-.044,u,v)],.007,BRONZE,7)
    m.block(bx-.033,by,bz-.526,.113,1.67,.025,ASH,.004,.795)
    if detail:
        for i,v in enumerate(np.linspace(y-2.083,y+2.083,21)):
            m.block(x+1.246,v,z+1.081,.041,.198,1.993,65 if i%6 else 62,.006,m.rng.uniform(.548,.761))
        for v in np.linspace(y-2.055,y+2.055,16):
            m.block(x+1.29,v,z+2.396,.056,.044,.547,MAHOGANY,.006,.69)
    for u,v,w,h in BENCHES:
        for j in (-1.,1.):
            for k in (-1.,1.):
                m.block(u+.167*k,v+.611*j,z+.181,.088,.099,.44,OAK,.007 if detail else 0.,.633)
            m.block(u,v+.611*j,z+.355,.506,.095,.091,MAHOGANY,.008 if detail else 0.,.736)
        for j in (-1.,0.,1.):m.block(u+.189*j,v,z+.441,.177,h,.079,ASH,.012 if detail else 0.,.828)
        m.block(u+.183,v,z+.777,.083,h,.24,RAIL,.022 if detail else 0.,.762)
        for dz in (.188,.665):m.block(u+.181,v,z+dz,.077,1.322,.111,OAK,0.,.716)
        if detail:
            for j in (-1.,1.):
                m.block(u+.182,v+.609*j,z+.586,.093,.111,.579,MAHOGANY,.006,.712)
                for k in (-1.,0.,1.):
                    m.sweep([(u+.189*k,v+.611*j,z+.478),(u+.189*k,v+.611*j,z+.486)],.016,BRONZE,6)
    # Catch rainwater in staved oak. An open shallow metal lining catches the sky.
    cx,cy=CASK;b=height(cx,cy)
    turned(m,cx,cy,b,[(-.064,.317),(.141,.362),(.49,.393),(.79,.378),(.969,.329)],RAIL,20,.856)
    turned(m,cx,cy,b,[(.963,.305),(.973,.31)],VERDIGRIS,20,.497)
    for h,r in ((.064,.367),(.312,.395),(.706,.399),(.938,.362)):
        turned(m,cx,cy,b,[(h-.024,r),(h+.028,r)],IRON,20)
    if detail:
        for a in np.linspace(0,tau,20,endpoint=False):
            m.sweep([(cx+r*cos(a),cy+r*sin(a),b+h) for h,r in ((.018,.335),(.142,.362),(.486,.394),(.793,.379),(.921,.345))],.009,MAHOGANY,4)
        m.sweep([(x-1.833,y-2.731,z+2.566),(x-1.833,y-2.731,z+2.411),(x-1.224,y-2.543,z+2.141),
                 (x-1.224,y-2.543,z+1.277),(cx,cy,b+1.156),(cx,cy,b+1.112)],.058,VERDIGRIS,10)
    return m.finish()

def provisions():
    """Original market models placed by the north bench. Return asset index,
    centre, Z rotation and uniform scale for the web and linked Blender set."""
    x,y,_,_=BENCHES[0]
    x-=.039
    z=max(height(*p) for p in PILLARS)+.479
    y+=.077
    yield 145,(x-.003,y-.449,z),-.977,1.147
    yield 147,(x,y,z-.001),pi*.5,.964
    for i in range(3):
        for j in range(2):
            k=i*2+j
            yield 149,(x+(j-.5)*.087,y+(i-1)*.087,z+.015),k*1.92,.856
    for i in range(2):
        yield 149,(x-.001,y+(i-.5)*.087,z+.073),2.64+i*3.09,.887
    yield 149,(x+.002,y+.378,z-.0006),.35,.934

def flags(detail):
    from orchard import Model
    # Four irregular rows of flagstones embedded into the slope. The
    # underside is buried so a shallow view never sees daylight beneath.
    m=Model(2468);rng=Random(509)
    x,y=SHELTER
    for i in range(5):
        u=x-(2.-i)*.557
        previous=-2.536
        ends=np.r_[np.linspace(-2.536,2.536,10)[1:-1]+rng.uniform(-.221,.059),2.536]
        for k,end in enumerate(ends):
            v=y+(end+previous)/2.;d=end-previous
            h=height(u,v)+rng.uniform(.015,.029)
            w=.557-rng.uniform(.008,.032)
            shade=.66+.26*min(1.,abs(v-y)*.286+(x-u)*.248)
            mat=rng.choice([ROCK,ROCK,STONE,SAND,ROCK])
            m.block(u,v,h-.051,w,d-.014,.102,mat,.014 if detail else 0.,shade)
            previous=end
    # Wear, weeds and loose tread stones on the short path from the track.
    for i in range(10):
        u=x-1.685-.402*i
        v=y-.045-.19*i+.134*cos(i*.932)
        for sign in (-1,1):
            if (i,sign) in [(2,1),(5,-1),(7,1),(8,1),(9,-1)]:continue
            a=u+rng.uniform(-.071,.071)
            b=v+.232*sign+rng.uniform(-.037,.037)
            h=height(a,b)+rng.uniform(.011,.026)
            w=rng.uniform(.303,.416)
            m.wall(a,b,[(h-.084,w,.416),(h-.018,w,.4),(h,w-.045,.351)],
                   rng.choice([ROCK,STONE,SAND]),bevel=rng.uniform(.325,.62),light=.817)
    # Brass cup on the other seat, useful for judging the scale of the model.
    if detail:
        u,v,_,_=BENCHES[1]; u-=.046; v-=.348
        h=max(height(*p) for p in PILLARS)+.48
        turned(m,u,v,h,[(0.,.041),(.019,.047),(.106,.053),(.114,.058),(.122,.057)],BRONZE,16)
        m.sweep([(u,v+.053+.034*cos(t),h+.062+.035*sin(t)) for t in np.linspace(-pi*.5,pi*.5,11)],.006,BRASS,6)
        turned(m,u,v,h,[(.119,.054),(.125,.058),(.128,.052)],BRASS,16)
        turned(m,u,v,h,[(.128,.047),(.129,.047)],MAHOGANY,16,.497)
    return m.finish()

def populate(objs,core,pack):
    from wallside import _add
    identity=[[0.,0.,0., 0.,0.,0.,1., 1.,1.,1., 1.,1.,1.,1.,{}]]
    for key,create,near,far in [('K21',courses,47.,258.),('K22',vane,48.,248.),('K23',waymarker,54.,197.),
                                  ('K24',shelter,56.,300.),('K25',flags,30.,141.)]:
        _add(objs,core,pack,key,identity,[(near,create(True)),(far,create(False))])


    for i,xyz,a,s in provisions():
        assert objs[i]['i']==i and objs[i]['k'] in ('S03','S04','S05')
        objs[i]['instances'].append([*xyz,0.,0.,sin(a/2),cos(a/2),s,s,s,1.,1.,1.,1.,{'limit':29.}])
