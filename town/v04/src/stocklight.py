"""Bake tight contact between the placed goods, cloth and shelf boards.

The regular volume grid is too sparse for the underside of an individual
bottle. Each table has a chart for its two counter heights and three narrow
shelves. Index it in the cabinet frame, including on separately hung cloth.
"""
from pathlib import Path
import numpy as np
import ctypes as ct,sys,subprocess,os,time,tempfile
from functools import lru_cache
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation
import layout
root=layout.SRC.parents[2]/'work/v4'
raw=root/'raw'
def stations(objects):
    rows=[]
    for o in objects:
        for p in o['places']:
            tag=p['name'].split()[0]
            if tag not in ('F04','S03','S04','S05','S09','S12'):continue
            xyz=np.array(p['p'])
            pose=np.array(p['s'])[:,None]*Rotation.from_quat(p['q'],scalar_first=True).as_matrix().T
            rows.append((o,p,tag,xyz,pose))
    cabinets=[row for row in rows if row[2]=='F04']
    assert len(cabinets)==12
    for j,(_,frame,_,center,Q) in enumerate(cabinets):
        assert np.linalg.norm((center@Q.T)-[0.,56.66,.018])<.00003
        stock=[]
        for o,p,tag,pos,rot in rows:
            local=pos@Q.T-[0.,56.66,0.]
            x,y,z=local
            if abs(x)>3.015 or abs(y)>1.655:continue
            if tag=='F04' or o['id'].startswith(('Exchange / coarse cloth ','Exchange / worktop')):
                p['props']['counter']=[j+1,float(frame['r'][2])]
            elif z>.799:
                stock.append((o['number'],local,rot@Q.T))
        assert len(stock)>30
        yield j,stock

@lru_cache(maxsize=100)
def prototype(i):
    with np.load(raw/('%04d.npz'%i)) as f:return f['v'],f['t']
def receiver():
    x=(np.arange(512)+.5)/512*5.-2.974
    front=(np.arange(128)+.5)/128*1.28-1.508
    rear=(np.arange(64)+.5)/64*.70+.50
    points=np.empty((320,512,3),'f')
    points[:,:,0]=x;points[:,:,1]=np.r_[front,rear,rear,rear][:,None]
    points[:128,:,2]=np.where(x< -1.872,.83752,1.04584)
    points[128:,:,2]=np.repeat([1.2781,1.9041,2.5011],64)[:,None]
    enabled=np.zeros(points.shape[:2],bool)
    enabled[:128]=(points[:128,:,1]>-1.4)&(points[:128,:,1]<-.286)
    enabled[128:]=abs(x)<1.917
    return points,enabled
def bake(backend,objects,samples=192,workers=5):
    lib=ct.CDLL(str(backend))
    F=lib.contact
    F.argtypes=[ct.c_int,ct.c_void_p]*3+[ct.c_void_p,ct.c_int,ct.c_int]
    F.restype=ct.c_int
    P,mask=receiver()
    pos=np.ascontiguousarray(P[mask])
    canvases=[]
    start=time.monotonic()
    for j,stock in stations(objects):
        verts=[];indices=[];n=0
        for i,local,rot in stock:
            v,t=prototype(i)
            verts.append(v@rot+local);indices.append(t+n)
            n+=len(v)
        vp=np.ascontiguousarray(np.vstack(verts),'f')
        ti=np.ascontiguousarray(np.vstack(indices),'u4')
        out=np.zeros(len(pos),dtype='f')
        assert F(len(vp),vp.ctypes.data,len(ti),ti.ctypes.data,len(pos),pos.ctypes.data,out.ctypes.data,samples,workers)==0
        assert np.all(np.isfinite(out)) and 1.001>np.max(out)>.7
        pic=np.zeros(mask.shape,'f')
        pic[mask]=out
        pic=gaussian_filter(pic,.512)
        canvases.append(pic)
        print('Counter',j,len(stock),round(time.monotonic()-start,1),np.round(pic.mean(),3),flush=True)
    return np.stack(canvases)
def integrate(objects):
    """Use the same Embree installation as the diffuse light bake."""
    import embreex
    source=Path(__file__).with_suffix('.cpp')
    libs=Path(embreex.__file__).parent/'.dylibs'
    args=['c++','-std=c++17','-O3','-ffast-math',str(source),'-I'+str(root/'embree/include')]
    with tempfile.TemporaryDirectory(prefix='stocklight-',dir=root) as tmp:
        lib=Path(tmp)/'stocklight.dylib'
        if sys.platform=='darwin':
            dyn=next(libs.glob('libembree4.*.dylib'))
            subprocess.run(args+['-dynamiclib',str(dyn),'-Wl,-rpath,'+str(libs),
                           '-Wl,-headerpad_max_install_names','-o',str(lib)],check=True)
            ref=subprocess.check_output(['otool','-D',str(dyn)],text=True).strip().splitlines()[-1]
            if not ref.startswith('@rpath/'):
                subprocess.run(['install_name_tool','-change',ref,'@rpath/'+dyn.name,str(lib)],check=True)
                subprocess.run(['codesign','-f','-s','-',str(lib)],check=True)
        else:
            subprocess.run(args+['-shared','-fPIC','-lembree4','-o',str(lib)],check=True)
        atlas=bake(lib,objects,int(os.getenv('STOCK_RAYS',192)),int(os.getenv('JOBS',5)))
    assert atlas.shape==(12,320,512)
    return (np.rint(np.clip(atlas,0.,1.)**.83*63)*4).astype('u1').tobytes()
