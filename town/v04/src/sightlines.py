"""Bake build-time visibility for static architecture and vegetation.

Only actual vertical quads present in every loaded LOD can block a view.
The walk uses these bits for the main camera only. The reflection camera,
shadow maps and all moving characters keep their normal frustum culling.
Run after the walk geometry has been linked, before assemble.py.
"""
from collections import Counter
from pathlib import Path
import ctypes as ct
import gzip,json,math,os,subprocess,time
import numpy as np
from scipy.spatial.transform import Rotation
import shapely as sh
from reduce import W,ptr,vdec,tdec
from orchard_road import height as lane_height, JOIN

src=Path(__file__).resolve().parent
world=Path(os.environ.get('DISTRICT',W/'district'))/'world'
D=json.loads(gzip.decompress((world/'catalogue.bin').read_bytes()))
binary=[gzip.decompress((world/name).read_bytes()) for name in D['bundles']]
blockers={'R01','R02','R03','R07','R16','H01','BG01','BG05','BG06','BG07','BG08'}
actors={'C01','C02','C06','T09','T10','T12','T13','T14','C05'}

def polygons(b):
    raw=np.frombuffer(binary[b['bank']],dtype='B',offset=b['o'],count=b['v']+b['t'])
    v=np.zeros((b['n'],b['w']//2),'<u2')
    t=np.zeros((b['f'],3),'<u4')
    assert not vdec(ptr(v),len(v),b['w'],ptr(raw),b['v'])
    assert not tdec(ptr(t),t.size,4,ptr(raw)+b['v'],b['t'])
    p=np.array(b['base'][:3])+v[:,:3]*np.array(b['span'][:3])/65535.
    return p[t]

def quads(b):
    # All six corners of a pair of triangles must occupy the same four
    # corners, with the diagonal common to both. No glass or guessed hull.
    f=polygons(b)
    lower=f.min(1);upper=f.max(1);size=upper-lower
    ready=(size[:,2]>1.2)&(size[:,:2].max(1)>1.1)&(size[:,:2].min(1)<1.e-7)
    data={};out=[]
    for face,a,c in zip(f[ready],lower[ready],upper[ready]):
        key=(*a,*c)
        dim=int((c[1]-a[1])>(c[0]-a[0]))
        if not np.all((face==a)|(face==c)):continue
        bits=set(((face[:,dim]==c[dim])+2*(face[:,2]==c[2])).astype(int))
        if len(bits)!=3:continue
        partner=data.get(key)
        if partner:
            common=bits&partner
            if len(common)==2 and sum(common)==3:
                out.append(np.r_[a,c]);del data[key];continue
        data[key]=bits
    return np.array(out).reshape(-1,6)

def all_levels(g):
    # The most distant silhouette must also be present before a wall can
    # serve as an occluder. Include it in the protected target bounds too.
    return g['levels']+[g[k] for k in ('remote','outline') if k in g]

def panels(o):
    verts=[]
    for g in o['groups']:
        if g['passName']!='solid':continue
        versions=[quads(b) for b in all_levels(g)]
        if any(not len(q) for q in versions):continue
        for v in versions[0]:
            if any(np.min(np.max(np.abs(a-v),axis=1))>.0026 for a in versions[1:]):continue
            verts.append(v)
    return np.array(verts).reshape(-1,6)

def transform(p):
    t=np.asarray(p[:3])
    a=Rotation.from_quat(p[3:7]).as_matrix()@np.diag(p[7:10])
    return a,t

def walls():
    result=[];byType=Counter()
    for o in D['objects']:
        k=o['k']
        if k not in blockers:continue
        q=panels(o)
        if not len(q):continue
        for p in o['instances']:
            if p[14].get('limit',450)<421:continue
            a,t=transform(p)
            if np.max(np.abs(a[2,:2]))>.00001 or a[2,2]<.1:continue
            u=q[:,:3]@a.T+t;v=q[:,3:]@a.T+t
            for s,e in zip(u,v):
                x,y,bottom=s;ex,ey,top=e
                w=math.hypot(ex-x,ey-y)
                if w<1.66 or top-bottom<1.47:continue
                # Allow for quantisation, rasterisation and depth bias.
                edge=.049+(top-bottom)*.00028
                dx=(ex-x)*edge/w;dy=(ey-y)*edge/w
                result.append([x+dx,y+dy,ex-dx,ey-dy,bottom+edge,top-edge])
                byType[k]+=1
    print('opaque panels',len(result),byType,flush=True)
    return np.asarray(result,'d')

def objects():
    bounds=[];types=[]
    for o in D['objects']:
        k=o['k'];o.pop('sight',None)
        if k=='K11':continue  # Grain-sized gravel is range-culled, never a wall.
        if k in actors or k[0]=='G' or k in ('V05','V08','P01','P03','P04','P05','R00'):continue
        if k[0]=='S' and k!='S01':continue
        if sum(g['levels'][-1]['f'] for g in o['groups'])<38:continue
        levels=[b for g in o['groups'] for b in all_levels(g)]
        low=np.array([b['base'][:3] for b in levels]);high=low+np.array([b['span'][:3] for b in levels])
        l=low.min(0);h=high.max(0)
        centre=(l+h)*.5;radius=(h-l)*.5
        o['sight']=len(bounds)
        for p in o['instances']:
            a,t=transform(p)
            guard=.08
            if k in ('V06','BG04'):guard=.39
            elif k in ('A03','S01','V04'):guard=.66
            bounds.append(np.r_[a@centre+t,np.abs(a)@radius+guard])
            types.append(k)
    return np.asarray(bounds,'d'),np.asarray(types)

def areas(size):
    file=src/'traverse.js'
    source=file.read_text().partition('function survey() {')[2]
    v=[float(t)/1000 for t in source.partition('outline: [')[2].partition(']')[0].strip().split(',') if t.strip()]
    poly=sh.Polygon(np.array(v).reshape(-1,2))
    assert poly.is_valid
    left,bottom,right,top=poly.bounds
    x0=math.floor(left/size);y0=math.floor(bottom/size)
    columns=math.ceil(right/size)-x0;rows=math.ceil(top/size)-y0
    order=np.zeros((rows,columns),'<u2')
    boxes=[]
    sh.prepare(poly)
    cells=sh.buffer(poly,size*.72)
    for j in range(rows):
        for i in range(columns):
            x=(x0+i+.5)*size;y=(y0+j+.5)*size
            if not sh.contains_xy(cells,x,y):continue
            if y>=JOIN:
                # The outlook rises above the bridge, including the orchard
                # margins. Never extend the bridge sine wave into the fields.
                z=1.432+lane_height(x,y)
            elif y>215:
                h=3.842*max(0.,math.sin(math.pi*(y-218.)/117.))**1.52
                z=1.432+h
            else:z=1.432
            # Store one conservative quantized centre, valid for both a
            # crouching and a standing walker, including a running stride.
            boxes.append([x,y,round(z*1000)/1000,size*.5+.01,size*.5+.01,1.04])
            order[j,i]=len(boxes)
    return np.asarray(boxes,'d'),order,x0,y0

def build():
    stamp=time.monotonic()
    s=float(os.environ.get('SIGHT_SIZE',2.2));depth=int(os.environ.get('SIGHT_DEPTH',7))
    path=W/'visibility';path.mkdir(exist_ok=True)
    lib=path/('sight-'+str(os.getpid())+'.dylib')
    subprocess.run(['c++','-std=c++17','-O3','-fPIC','-shared',str(src/'sightlines.cpp'),'-o',str(lib)],check=True)
    fn=ct.CDLL(str(lib)).views
    lib.unlink()
    fn.argtypes=[ct.c_int]*3+[ct.c_void_p,ct.c_int]*2+[ct.c_void_p,ct.c_void_p];fn.restype=None
    data=walls();targets,kinds=objects()
    import thicket
    woods,index=thicket.cover(world)
    D['groveSight']=dict(base=len(targets),index=index)
    targets=np.vstack((targets,woods))
    kinds=np.r_[kinds,np.full(len(woods),'Grove')]
    cameras,grid,x0,y0=areas(s)
    assert len(cameras)<65536
    n=len(targets)
    stride=(n+7)//8
    result=np.zeros((len(cameras),stride),'B')
    print('targets',n,'tiles',len(cameras),'build',round(time.monotonic()-stamp,3),flush=True)
    fn(max(1,int(os.getenv('JOBS',5))),depth,len(data),ptr(data),len(cameras),ptr(cameras),n,ptr(targets),ptr(result))
    exact=np.unpackbits(result,axis=1,bitorder='little')[:,:n]
    print('total',round(100*exact.mean(),2),'percent. By building type',flush=True)
    print(' '.join(f'{k} {100*exact[:,kinds==k].mean():.0f}' for k,nk in Counter(kinds).most_common(17)),flush=True)
    # Row deltas compress well in the existing gzip stream. No new fetch.
    old=D.pop('sight',None)
    core=binary[0]
    if old:core=core[:old['base']]
    delta=result.copy()
    np.bitwise_xor(result[1:],result[:-1],out=delta[1:])
    payload=grid.tobytes()+np.rint(cameras[:,2]*1000).astype('<u2').tobytes()+delta.tobytes()
    D['sight']=dict(left=x0,bottom=y0,width=grid.shape[1],height=grid.shape[0],tiles=len(cameras),
                    size=s,base=len(core),bytes=stride)
    out=Path(os.environ.get('SIGHT_OUT',world))
    out.mkdir(parents=True,exist_ok=True)
    for name,blob in [('catalogue.bin',json.dumps(D,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()),
                      (D['bundles'][0],core+payload)]:
        tmp=out/(name+'.part')
        tmp.write_bytes(gzip.compress(blob,compresslevel=7,mtime=0));tmp.replace(out/name)
    print('visibility',len(payload),len(gzip.compress(payload)),'elapsed',round(time.monotonic()-stamp,2))
if __name__=='__main__':build()

