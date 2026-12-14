"""Pack the walk's cloud radiance, first-floor relief and tree instances.

From the play root:
    work/v4/py/bin/python town/v04/src/marches.py --survey
    work/v4/py/bin/python town/v04/src/clusters.py link
The first command builds only relief.bin, woods.bin and the two land WebPs.
It uses the planning recipes and the numeric source assets under this copy.
No scene file is opened. Omit --survey to reuse the geographic field cache.
"""
from pathlib import Path
import os,math,struct,gzip,io,subprocess,sys,shutil,json,hashlib
import numpy as np
import cv2
from scipy.spatial import cKDTree
from PIL import Image
from reduce import W,raw,normalize

ROOT=W.parents[1]
WORK=W/'fieldwork'
SOURCE=WORK/'first-floor.npz'
OUT=Path(os.getenv('DISTRICT',W/'district'))/'world'
OUT.mkdir(parents=True,exist_ok=True)
WORK.mkdir(parents=True,exist_ok=True)
cv2.setNumThreads(3)

def dump(name,payload):
    data=gzip.compress(payload,compresslevel=8,mtime=0)
    path=OUT/(name+'.bin')
    tmp=path.with_suffix('.tmp')
    tmp.write_bytes(data)
    tmp.replace(path)
    print(name,len(payload),'->',len(data),flush=True)

def clouds():
    # Put the web cloud bank 133 m lower beneath the same parapet so the
    # near billows stay legible through the opening even on a small screen.
    # Only the altitude of the probe changes, not the eye or the wall.
    source=ROOT.parents[3]/'design/south-rim/scene/clouds.cpp'
    key=hashlib.sha256(source.read_bytes()).hexdigest()[:10]
    fp=WORK/('undercloud-'+key+'-5120.hdr')
    if not fp.exists():
        binary=WORK/('clouds-'+key)
        options=['-std=c++17','-O3','-ffast-math']
        omp=Path('/opt/homebrew/opt/libomp')
        if omp.exists():
            options+=['-Xpreprocessor','-fopenmp','-I'+str(omp/'include'),'-L'+str(omp/'lib'),'-lomp']
        subprocess.run(['c++',*options,str(source),'-o',str(binary)],check=True)
        tmp=fp.with_suffix('.pending')
        env={**os.environ,'OMP_NUM_THREADS':os.getenv('JOBS','5')}
        subprocess.run([str(binary),str(tmp),'5120','-107.748','-171.61','153.482'],env=env,check=True)
        tmp.replace(fp)
    # Latitude +10.8 degrees to the nadir. X uses the C++ ray-marcher's
    # longitude, independent of the upper sky's UV convention.
    data=cv2.imread(str(fp),cv2.IMREAD_UNCHANGED)
    assert data.shape[:2]==(2560,5120)
    lower=data[round(.22*data.shape[1]):]
    for name,w,quality in [('land',5120,95),('land-s',2560,92)]:
        n=round(.28*w)
        linear=cv2.resize(lower,(w,n),interpolation=cv2.INTER_AREA)
        encoded=np.uint8(np.rint(255.*np.sqrt(np.clip(linear*(1.05/2.25),0,1))))
        assert encoded.max()<255
        dst=OUT/(name+'.webp')
        tmp=dst.with_suffix('.tmp')
        Image.fromarray(encoded[:,:,::-1]).save(tmp,format='WEBP',quality=quality,method=5)
        tmp.replace(dst)
        print(dst.name,w,n,dst.stat().st_size,flush=True)

def survey():
    blender=os.getenv('BLENDER') or shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender'
    subprocess.run([blender,'--background','--factory-startup','--disable-autoexec','--offline-mode',
                    '--python-exit-code','1','-P',str(Path(__file__).with_name('playsurvey.py'))],check=True)

def step(a,b,x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3-2*t)

def mix(a,b,t):
    return a+(b-a)*t

if __name__=='__main__' and '--clouds' in sys.argv:
    clouds()
    raise SystemExit

class Field:
    """Interpolate the same two triangles per polar cell as the design model."""
    def __init__(self,f):
        self.d=f
        self.R=float(f['R']);self.cy=float(f['CY'])
        self.n=int(f['N']);self.m=int(f['M'])
        self.z=f['z'];self.light=f['rgb']
        self.road=f['road_plain'][:,2]
        import tillage
        existing=self.planted()
        self.hedges=tillage.planting(self,existing)
        # Retain the seeded boundary hedges, then clear stray holdovers
        # from the original woodland inside each tilled field.
        cleared=np.zeros(len(existing),dtype=bool)
        for _,_,shape,_ in tillage.survey(self)[0]:
            cleared|=tillage.contains_xy(shape,*existing[:,1:3].T)
        existing=existing[~cleared]
        self.near=np.r_[existing,self.hedges]

    def lane(self,y):
        return np.interp(y,self.road[:,1],self.road[:,0])

    def outside(self,x,y):
        # Leave the orchard's floor-level planting to its detailed geometry.
        # Use the winding centreline above the gate, not the meridian.
        return np.where(y<=425.,np.abs(x)>65.,(y>780.)|(np.abs(x-self.lane(y))>34.5))

    def planted(self):
        trees=self.d['near'].astype('d')
        clumps=[]
        rng=np.random.default_rng(3497)
        # Loose stands along the swales. Absolute compass bearings stay
        # clear down the two broad vistas, north and back to the wall.
        for y0,offset,n,rise in [
            (477.,-87.,8,.39),(496.,76.,5,.22),(574.,-128.,12,.52),
            (604.,60.,6,.31),(661.,-70.,5,.23),(702.,113.,9,.50),
            (737.,-94.,7,.29),(781.,48.,6,.23),(805.,-35.,8,.28),
            (823.,68.,12,.64),(862.,-57.,9,.42),(925.,-79.,12,.71),
            (995.,60.,16,.47),(1049.,-103.,9,.38)]:
            heading=rng.uniform(-2.,2.)
            for j in range(n):
                x0=self.lane(y0)+offset
                along,side=rng.normal(0.,6.),rng.normal(0.,2.7)
                x=x0+along*math.cos(heading)-side*math.sin(heading)
                y=y0+along*math.sin(heading)+side*math.cos(heading)
                if abs(x-self.lane(y))<16.:continue
                k=rng.choice([0,1,3,4,6,11])
                z=self.lookup(np.array([x]),np.array([y]))(self.z)[0]
                h=rise*rng.uniform(.72,1.29) if j<3 else rng.uniform(.074,.243)
                w=max(h*rng.uniform(.87,1.21),rng.uniform(.17,.29))
                clumps.append([k,x,y,z-.34-h*.32,rng.uniform(-math.pi,math.pi),
                               w,w*rng.uniform(.86,1.14),h])
        near=np.r_[trees,clumps]
        return near[self.outside(*near[:,1:3].T)]

    def lookup(self,x,y):
        angle=math.tau/self.n
        phi=np.arctan2(x,self.cy-y)%math.tau
        i=np.minimum(self.n-1,(phi/angle).astype('i'))
        beta=phi-i*angle
        r=np.hypot(x,y-self.cy)*(self.m/self.R)
        s=r*np.cos(beta-.5*angle)/math.cos(.5*angle)
        k=np.clip(s.astype('i'),0,self.m-1)
        u=s-k
        t=r*np.sin(beta)/math.sin(angle)
        b,c=k*self.n+i+1,k*self.n+(i+1)%self.n+1
        a,d=np.maximum(0,b-self.n),np.maximum(0,c-self.n)
        wc=np.minimum(t/(k+1),u)
        wd=np.maximum(0.,(t-u*(k+1))/np.maximum(k,1))
        def sample(values):
            f=lambda q:q if values.ndim==1 else q[...,None]
            return f(1.-u-wd)*values[a]+f(u-wc)*values[b]+f(wc)*values[c]+f(wd)*values[d]
        return sample

    def ground(self,x,y):
        # The independently authored near bank sits above this overlap.
        return self.lookup(x,y)(self.z)-.15*(1.-step(85.,105.,np.abs(x)))*(1.-step(760.,778.,y))

    def grid(self):
        # Converge the longitudinal grid at the footpath. The mobile stride
        # skips alternate rows and columns but retains all break points.
        spans=[(-172.7,0),(-159.7,2),(-159.69,2),(180.,20),(305.,16),
               (335.,10),(440.,28),(610.,26),(760.,26),(778.,8),(936.,16),(1340.,26),
               (2050.,30),(4500.,54),(6200.,48),(9100.,56),(9804.99,16)]
        y=np.r_[spans[0][0],np.concatenate([np.linspace(a,b,k+1)[1:] for
                                            (a,_),(b,k) in zip(spans,spans[1:])])]
        reach=np.sqrt(np.maximum(0.,self.R**2-(y-self.cy)**2))
        reach=np.where(y<=-159.7,451.6+(y+172.7)/.615,reach)
        inner=np.minimum(reach,146.+2470.*step(810.,2600.,y))
        self.rows=np.column_stack((y,reach,inner)).astype('<f')
        t=np.linspace(-1.,1.,257)[None,:]
        x=inner[:,None]*t+(reach-inner)[:,None]*t**3
        y=np.broadcast_to(y[:,None],x.shape)
        read=self.lookup(x,y)
        z=self.ground(x,y)
        lake=read(self.d['water'])
        level=read(self.d['level'])
        wet=step(-.018,.03,lake)
        z=np.where(lake>0.,level,z)
        self.zq=np.int16(np.rint(z*256.))
        self.vertices=np.stack([x,y,self.zq/256.],axis=-1)
        dr,dc=np.gradient(self.vertices,axis=(0,1))
        normal=normalize(np.cross(dc,dr))
        sun=np.array([.91766,.22034,.33068])
        cosine=np.maximum(0.,normal@sun)
        light=np.array([.51,.583,.685])+cosine[...,None]*np.array([1.32,1.11,.813])
        rgb=read(self.light)*light*np.array([.758,.894,.683])
        # Small-scale deepening below the new groves, including their
        # long afternoon shadows. Coarse surface triangles carry the tint.
        nearby=self.near
        centers=nearby[:,1:3]
        heights=np.maximum(1.4,nearby[:,7]*13.)
        xy=self.vertices[...,:2].reshape(-1,2)
        shade=np.ones(len(xy))
        for k,strength in [(0.,.45),(.93,.28),(1.81,.19)]:
            shadow=centers-heights[:,None]*k*sun[:2]
            distance,index=cKDTree(shadow).query(xy)
            t=np.minimum(1.,distance/(heights[index]*.74+1.))
            shade*=1.-(1.-t*t)**2*strength
        rgb*=shade.reshape(*x.shape,1)
        rgb=mix(rgb,np.array([.082,.231,.261]),wet[...,None])
        # Very distant tree masses are a shallow irregular canopy, not a
        # ring of hills. Individual trees remain separate up to 3.5 km.
        wood=read(self.d['wood'])
        mass=step(2500.,3620.,np.hypot(x,y-335.))*step(.07,.61,wood)
        dither=np.sin(.069*x+.049*y)*np.sin(.123*y-.015*x)
        self.zq+=np.int16(np.rint(mass*(8.+3.*dither)*256.))
        rgb=mix(rgb,np.array([.038,.073,.022]),mass[...,None]*.78)
        self.vertices[...,2]=self.zq/256.
        self.tint=np.uint8(np.rint(255.*np.sqrt(np.clip(rgb,0.,1.))))
        assert np.all(np.isfinite(self.vertices))
        assert np.min(y+172.7-np.clip((np.abs(x)-451.6)*.615,0.,13.))>-.0001
        assert np.max(np.hypot(x,y-self.cy))<self.R+.00001

    def surface(self,x,y,stride=1):
        # Sample the emitted triangles, including the secondary mobile stride.
        arr=self.vertices[::stride,::stride]
        v=np.clip(np.searchsorted(arr[:,0,1],y)-1,0,len(arr)-2)
        k=(y-arr[v,0,1])/(arr[v+1,0,1]-arr[v,0,1])
        a=np.zeros(len(x),dtype='i');b=np.full(len(x),arr.shape[1]-1,dtype='i')
        for _ in range(9):
            mid=(a+b)//2
            upper=x>mix(arr[v,mid,0],arr[v+1,mid,0],k)
            a=np.where(upper,mid,a);b=np.where(upper,b,mid)
        p00,p10,p01,p11=arr[v,a],arr[v,b],arr[v+1,a],arr[v+1,b]
        # The diagonal joins top-left to bottom-right in row index order.
        diag=mix(p00,p11,k[:,None])
        low=mix(p00,p01,k[:,None])
        high=mix(p10,p11,k[:,None])
        side=np.where((x<=diag[:,0])[:,None],low,high)
        f=(x-diag[:,0])/np.where(np.abs(side[:,0]-diag[:,0])<1.e-8,1.,side[:,0]-diag[:,0])
        return mix(diag[:,2],side[:,2],np.clip(f,0.,1.))

    def routes(self):
        tracks=[]
        for name in ('plain','west','east'):
            road=self.d['road_'+name]
            x,y=road[:,2,:2].T
            keep=(y>758.8 if name=='plain' else y>0.) & (np.hypot(x,y-335.)<2270.)
            p=road[keep].copy()
            u,v=p[:,:,:2].reshape(-1,2).T
            # Stay above both terrain LODs. At the join, keep the original
            # heights for an exact match to the ruts leading from the gate.
            local=np.maximum(self.surface(u,v),self.surface(u,v,2))
            clear=.028+.064*step(510.,1300.,v)
            p[:,:,2]=np.maximum(p[:,:,2],(local+clear).reshape(-1,5))
            tracks.append(p)
        assert np.allclose(tracks[0][0,2],[30.686747,760.6889,7.312889],atol=.002)
        self.tracks=tracks

    def write(self):
        self.grid()
        self.routes()
        rows,cols=self.zq.shape
        assert rows%2==1 and cols==257
        out=io.BytesIO()
        out.write(struct.pack('<4I',0x32534c46,cols,rows,len(self.tracks)))
        out.write(self.rows.tobytes())
        out.write(self.zq.astype('<i2').tobytes())
        out.write(self.tint.tobytes())
        out.write(bytes((-out.tell())%4))
        for ribbon in self.tracks:
            out.write(struct.pack('<I',len(ribbon)))
            out.write(np.ascontiguousarray(ribbon,'<f').tobytes())
        dump('relief',out.getvalue())

def canopy(k):
    # One fused low-polygon crown with a short rooted stem. Different outlines
    # scatter along the skyline without transmitting thousands of duplicate meshes.
    rng=np.random.default_rng(27+k)
    ring=np.linspace(0.,math.tau,6)[:-1]
    base=[(0.,0.,.55)]
    for j,(r,h) in enumerate([(4.7,4.4),(4.0,9.3)]):
        for phi in ring+.46*j:
            radius=rng.uniform(.81,1.21)*r
            base.append((radius*math.cos(phi),radius*math.sin(phi),h+rng.uniform(-.9,.9)))
    base.append((rng.uniform(-1.,1.),rng.uniform(-1.,1.),12.))
    for z in [-2.,4.]:
        for a in np.arange(3)*math.tau/3.:base.append((.53*math.cos(a),.53*math.sin(a),z))
    v=np.asarray(base,'f')
    triangles=[]
    for i in range(5):
        a,b=i+1,(i+1)%5+1
        triangles.extend([(0,b,a),(a,b,a+5),(b,b+5,a+5),(a+5,b+5,11)])
    for j in range(3):
        a,b=j+12,(j+1)%3+12
        triangles.extend([(a,b,a+3),(b,b+3,a+3)])
    normal=normalize(v-[0.,0.,6.])
    dye=np.array([(.055,.107,.035),(.119,.160,.031),(.039,.086,.049)])[k]
    colors=(.45+.065*v[:,2,None])*dye
    colors[12:]=(.06,.036,.017)
    return np.c_[v,normal,colors].astype('<f'),np.array(triangles,'<H')

def rooted(shape,k):
    """Keep the fine trunks visible and vary the underbrush around their feet."""
    v,t=shape
    bark=np.unique(t[:12])
    v[bark,:2]*=2.15
    v[:,6:9]*=np.array([1.38,1.44,1.29])
    rng=np.random.default_rng(728+k)
    # Small dark folds at the foot of each group keep the sunlit boughs
    # distinct against the sky, even when the stem is less than a pixel.
    width=np.hypot(*v[:,:2].T).max()
    for j in range(1+(k%3==1)):
        radius=rng.uniform(.24,.47)*width
        a=rng.uniform(0.,math.tau)
        offset=(.14 if j==0 else .48)*width*np.array([math.sin(a),math.cos(a)])
        angles=np.linspace(0.,math.tau,6)[:-1]+a
        column=np.array([np.cos(angles),np.sin(angles)]).T*rng.uniform(.78,1.14,(5,1))
        low=np.c_[column*radius+offset,np.full(5,-.62)]
        belt=np.c_[column*radius*.83+offset,rng.uniform(.37,.94,5)*radius+.41]
        top=np.r_[offset+radius*np.array([-.12,.14]),radius*1.21+.68]
        p=np.vstack([low,belt,top])
        normals=normalize(p-np.r_[offset,.42])
        dye=(.72+.21*normals[:,2,None])*np.array([.073,.113,.032])
        u=len(v);v=np.vstack([v,np.c_[p,normals,dye]])
        tri=[]
        for a in range(5):
            b=(a+1)%5
            tri.extend([(a,b,a+5),(b,b+5,a+5),(a+5,b+5,10)])
        t=np.vstack([t,u+np.asarray(tri)])
    return v.astype('<f'),t.astype('<H')

def tussock(sample):
    xyz=sample[:,:3].copy()
    xyz-=xyz[::5].mean(0)
    xyz*=.53/xyz[:,2].max()
    xyz[:,2]-=.092
    n=normalize(xyz+[.05,-.05,.156])
    f=np.array([[0,1,2],[2,1,3],[2,3,4]])[None]+5*np.arange(8)[:,None,None]
    return np.c_[xyz,n,sample[:,3:]].astype('<f'),f.reshape(-1,3).astype('<H')

def grove(field):
    import country
    d=field.d
    rng=np.random.default_rng(309)
    entries=[]
    def add(shape,loc,kind):
        v,f=shape
        assert len(v)<65535 and np.isfinite(v).all()
        loc=loc.copy()
        x,y=loc[:,:2].T
        # Restore actual stem contact on the coarser Web meshes, even where
        # the receiving surface dips under the separate orchard patch.
        z=np.minimum(field.surface(x,y),field.surface(x,y,2))
        loc[:,2]+=z-field.lookup(x,y)(field.z)
        order=np.lexsort([np.hypot(x,y-335.),np.rint(np.arctan2(y-335.,x)*57.)])
        data=loc[order]
        data[:,3]=(data[:,3]+math.pi)%math.tau-math.pi
        data[:,:3]*=8. if kind==2 else 16.
        data[:,3:]*=10000.
        assert np.max(np.abs(data))<32767,(kind,np.min(data,0),np.max(data,0))
        entries.append((v,f,np.rint(data).astype('<i2'),kind))

    # Use the 12 film crowns for the planted clumps closest to the gates.
    near=field.near
    x,y=near[:,1:3].T
    fine=np.hypot(x,y-335.)<1000.+rng.uniform(-90.,115.,len(near))
    extents=[]
    for k in range(12):
        with np.load(raw/'country'/(str(k)+'.npz')) as file:
            a=file['v']
            extents.append((np.hypot(*a[:,:2].T).max(),a[:,2].max()))
        add(rooted(country.geometry(k),k),near[fine&(near[:,0]==k),1:],1)
    back=near[~fine]
    w,h=np.array(extents)[back[:,0].astype(int)].T
    ground=field.lookup(*back[:,1:3].T)(field.z)
    others=np.c_[back[:,1:3],ground,back[:,3]+back[:,7]*h-ground,
                 w*np.maximum(back[:,5],back[:,6])]
    distant=d['distant']
    length=np.hypot(distant[:,0],distant[:,1]-335.)
    mask=(length<3500.) & (rng.random(len(distant))<1.-.92*step(1940.,3500.,length))
    mask&=field.outside(*distant[:,:2].T)
    others=np.r_[others,distant[mask]]
    n=len(others)
    w0=np.minimum(others[:,4]/4.7,2.84)
    pack=np.c_[others[:,:3],rng.uniform(-math.pi,math.pi,n),w0,w0*rng.uniform(.81,1.12,n),others[:,3]/12.]
    bucket=rng.integers(0,3,n)
    for j in range(3):add(canopy(j),pack[bucket==j],2)

    tufts=d['tufts']
    center=tufts[:,::5,:3].mean(1)
    keep=(center[:,1]>780.)
    center=center[keep]
    center[:,2]=field.lookup(*center[:,:2].T)(field.z)
    scales=rng.uniform(.41,1.38,len(center))
    add(tussock(tufts[227]),np.c_[center,rng.uniform(-math.pi,math.pi,len(center)),
          scales,scales,scales*rng.uniform(.72,1.12,len(center))],3)
    blob=io.BytesIO()
    blob.write(struct.pack('<II',len(entries),1))
    for v,t,p,kind in entries:
        blob.write(struct.pack('<4I',len(v),len(t),len(p),kind))
        blob.write(np.ascontiguousarray(v,'<f').tobytes())
        blob.write(np.ascontiguousarray(t,'<H').tobytes())
        blob.write(bytes((-blob.tell())%4))
        blob.write(p.tobytes())
        blob.write(bytes((-blob.tell())%4))
    print('Vegetation tiers',[(k,sum(len(p) for v,t,p,n in entries if n==k)) for k in (1,2,3)])
    dump('woods',blob.getvalue())

if __name__=='__main__':
    if '--survey' in sys.argv or not SOURCE.exists():survey()
    if '--geometry' not in sys.argv:clouds()
    with np.load(SOURCE) as data:
        field=Field(data)
        field.write()
        grove(field)
        import tillage
        tillage.write(field)
