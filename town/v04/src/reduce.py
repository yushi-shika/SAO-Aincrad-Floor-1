"""Small bindings to meshoptimizer, and indexed geometry with split UVs.

The material ID participates in the key. Reject collapses that change the
material of one corner but leave the other two on another logical surface.
"""
from pathlib import Path
import os,sys,json,ctypes as ct
import numpy as np
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4';raw=W/'raw'
B=ct.CDLL(os.getenv('MESHOPT_LIB',str(W/'libmeshoptimizer.dylib')))
I,F,P,U=ct.c_size_t,ct.c_float,ct.c_void_p,ct.c_uint
def entry(name,args,ret=I):
 f=getattr(B,'meshopt_'+name);f.argtypes=args;f.restype=ret;return f
mapV=entry('generateVertexRemap',[P,P,I,P,I,I])
sortV=entry('optimizeVertexFetchRemap',[P,P,I,I])
sortT=entry('optimizeVertexCache',[P,P,I,I],None)
decimate=entry('simplify',[P,P,I,P,I,I,I,F,U,P])
decimateA=entry('simplifyWithAttributes',[P,P,I,P,I,I,P,I,P,I,P,I,F,U,P])
vsize=entry('encodeVertexBufferBound',[I,I]);venc=entry('encodeVertexBufferLevel',[P,I,P,I,I,ct.c_int,ct.c_int])
tsize=entry('encodeIndexBufferBound',[I,I]);tenc=entry('encodeIndexBuffer',[P,I,P,I])
vdec=entry('decodeVertexBuffer',[P,I,I,P,I],ct.c_int)
tdec=entry('decodeIndexBuffer',[P,I,I,P,I],ct.c_int)
def ptr(a):return a.ctypes.data
def vertex_key(x):
 assert x.flags.c_contiguous and x.ndim==2 and x.strides[0]<=256
 m=np.empty(len(x),'u4');n=mapV(ptr(m),None,len(x),ptr(x),len(x),x.strides[0])
 ix=np.empty(n,'i');ix[m]=np.arange(len(m),dtype='i')
 return ix,m
def gather(a):
 a=np.ascontiguousarray(a,'u4');g=np.empty_like(a)
 assert a.ndim==2 and a.shape[1]==3 and len(a)
 n=int(a.max())+1
 sortT(ptr(g),ptr(a),a.size,n)
 m=np.empty(n,'u4');nv=sortV(ptr(m),ptr(g),g.size,n)
 selected=np.where(m<0xffffffff)[0]
 out=np.empty(nv,'i');out[m[selected]]=selected
 return m[g],out
def encode_v(a,level=2,check=False):
 assert a.flags.c_contiguous and a.dtype==np.uint8 and a.ndim==2 and a.shape[1]%4==0
 n,w=a.shape;target=np.empty(vsize(n,w),'B')
 length=venc(ptr(target),len(target),ptr(a),n,w,level,1)
 assert length
 if check:
  b=np.empty_like(a);assert not vdec(ptr(b),n,w,ptr(target),length)
  np.testing.assert_array_equal(a,b)
 return target[:length].tobytes()
def encode_t(a,n,check=False):
 a=np.ascontiguousarray(a,'u4')
 target=np.empty(tsize(a.size,n),'B')
 length=tenc(ptr(target),len(target),ptr(a),a.size)
 assert length
 if check:
  b=np.empty_like(a);assert not tdec(ptr(b),a.size,4,ptr(target),length)
  assert np.all(np.any(np.stack([np.all(np.roll(b,j,axis=1)==a,axis=1) for j in range(3)]),axis=0))
 return target[:length].tobytes()
def normalize(v):return np.ascontiguousarray(v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1.e-16),'f')
def normals(p,t):
 d=p[t];raw=np.cross(d[:,1]-d[:,0],d[:,2]-d[:,0])
 n=np.zeros(p.shape,dtype='f')
 for c in t.T:np.add.at(n,c,raw)
 return normalize(n)
def octa(n):
 p=n/np.maximum(np.sum(np.abs(n),axis=-1)[:,None],1e-13)
 neg=p[:,2]<0
 a=p[:,:2].copy();a[neg]=np.where(a[neg]>=0.,1.,-1.)*(1.-np.abs(a[neg,::-1]))
 return a
def simple_indexes(t,v,target,error,features=None,weights=None,flags=0,protect=None):
 if len(t)<=target or not target:return t
 assert np.isfinite(v).all()
 out=np.empty_like(t,dtype='u4',order='C');pos=np.ascontiguousarray(v,'f');t=np.ascontiguousarray(t,'u4')
 assert np.max(t)<len(v)
 e=F()
 args=(ptr(out),ptr(t),t.size,ptr(pos),len(v),12)
 tail=(max(3,int(target)*3),float(error),flags,ct.byref(e))
 if features is None:length=decimate(*args,*tail)
 else:
  feat=np.ascontiguousarray(features,'f')
  w=np.ascontiguousarray(weights,'f')
  assert feat.shape==(len(v),len(w))
  guard=None if protect is None else np.ascontiguousarray(protect,'B')
  length=decimateA(*args,ptr(feat),4*len(w),ptr(w),len(w),None if guard is None else ptr(guard),*tail)
 if not length:return out[:0]
 assert length%3==0
 return out[:length//3]
class Mesh:
 def __init__(self,p,n,u,m,t,src=None):
  self.p=np.ascontiguousarray(p,'f')
  self.n=np.ascontiguousarray(n,'f')
  self.u=np.ascontiguousarray(u,'f')
  self.m=np.ascontiguousarray(m,'i')
  self.t=np.ascontiguousarray(t,'u4')
  self.src=np.arange(len(p),dtype='i') if src is None else np.ascontiguousarray(src,'i')
  self.ao=None
 def subset(self,tri,reorder=True):
  t=self.t[tri] if tri.ndim==1 else tri
  if reorder and len(t):
   g,ix=gather(t)
  else:
   ix,inds=np.unique(t,return_inverse=True);g=inds.reshape(-1,3)
  obj=Mesh(self.p[ix],self.n[ix],self.u[ix],self.m[ix],g,self.src[ix])
  if self.ao is not None:obj.ao=self.ao[ix]
  return obj
 def tidy(self):return self.subset(self.t)
 def clean(self):
  t=self.t
  mask=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,2]!=t[:,0])
  return self.subset(mask) if not np.all(mask) else self
 def __len__(self):return len(self.t)
 def simplify(self,count,error=.25,norm=.0019,texture=.00043,safe=True,preserve=False,cheap=False):
  if len(self)<=count:return self.t
  flags=32+8+(128 if preserve else 0)
  if cheap:
   return simple_indexes(self.t,self.p,count,error,flags=flags)
  attr=np.column_stack([self.n,self.u])
  guard=None
  if safe and len(np.unique(self.m))>1:
   _,inv=vertex_key(self.p)
   tops=np.zeros(int(inv.max())+1,'i');tops[inv]=self.m
   unique=(tops[inv]!=self.m);tops[:]=0;tops[inv[unique]]=2
   guard=tops[inv]
  return simple_indexes(self.t,self.p,count,error,features=attr,weights=[norm]*3+[texture]*2,flags=flags,protect=guard)
 def read_uv(self):return self.u
 @staticmethod
 def cat(objs):
  items=[o for o in objs if len(o)]
  assert len(items)
  if len(items)==1:return items[0]
  totals=np.cumsum([0]+[len(o.p) for o in items[:-1]])
  t=np.concatenate([o.t+int(n) for o,n in zip(items,totals)])
  a=lambda key:np.concatenate([getattr(o,key) for o in items])
  result=Mesh(a('p'),a('n'),a('u'),a('m'),t,a('src'))
  if all(o.ao is not None for o in items):result.ao=a('ao')
  return result
 @staticmethod
 def original(data,mask=None,points=None,uvs=None,norm=None,compact=True):
  tri=data['t'];faces=data['m'];corners=data['c'];v=data['v'] if points is None else points
  if mask is not None:tri=tri[mask];corners=corners[mask];faces=faces[mask]
  idx=tri.reshape(-1);co=corners.reshape(-1)
  pos=v[idx];n=data['n'][co] if norm is None else norm[idx]
  uv=(data['u'] if uvs is None else uvs)[co]
  m=faces.repeat(3)
  if compact:
   # Merge only identical corners. Smoothly shaded normals on bevels
   # may differ by numerical noise below the stored angular precision.
   key=np.empty((len(pos),8),'i');key[:,:3]=pos.view('i');key[:,3:5]=np.rint(uv*32768.)
   key[:,5:7]=np.rint(4095.*octa(n));key[:,7]=m
   keep,remap=vertex_key(key)
   return Mesh(pos[keep],n[keep],uv[keep],m[keep],remap.reshape(-1,3),idx[keep])
  return Mesh(pos,n,uv,m,np.arange(len(idx),dtype='u4').reshape(-1,3),idx)
def rawmesh(n):
 return np.load(raw/('%04d.npz'%n))
def models():return json.loads((raw/'set.json').read_text())['objects']
if __name__=='__main__':
 meta=models()
 for n in list(map(int,sys.argv[1:])) or [0,1,90,92,119,211,230,231,394,423]:
  a=Mesh.original(rawmesh(n)).tidy();counted=[]
  for factor in [.4,.1,.016]:
   q=a.simplify(int(factor*len(a)),.35,safe=False)
   mat=a.m[q]
   counted.append([len(q),int((mat.max(1)!=mat.min(1)).sum()) if len(q) else 0])
  pt=a.p.view('B').reshape(-1,12);size=len(encode_v(pt,2,True))+len(encode_t(a.t,len(a.p),True))
  print(n,meta[n]['type'],len(a.p),len(a),counted,size,flush=True)
