"""Group the actual grove behind fixed solids using world-space extents."""

import numpy as np,gzip,struct
def cover(path,limit=12):
 raw=gzip.decompress((path/'woods.bin').read_bytes())
 count,revision=struct.unpack_from('<II',raw,0)
 assert revision==1
 pos=8;low=[];high=[]
 for i in range(count):
  nv,nf,n,tree=struct.unpack_from('<4I',raw,pos);pos+=16
  vp=np.frombuffer(raw,'<f4',count=nv*9,offset=pos).reshape(-1,9)[:,:3]
  pos+=36*nv+6*nf+2*(nf%2)
  p=np.frombuffer(raw,'<i2',count=n*7,offset=pos).reshape(-1,7).astype(float);pos+=14*n+2*(n%2)
  # The distant middle-distance crown tier extends to 3.5 km. Decode
  # its eighth-metre centres exactly as in relief.js.
  p[:,:3]/=8 if tree==2 else 16;p[:,3:]/=10000
  q=vp[None,:,:]*p[:,None,4:]
  c=np.cos(p[:,3:4]);s=np.sin(p[:,3:4])
  q[:,:,0],q[:,:,1]=c*q[:,:,0]-s*q[:,:,1],s*q[:,:,0]+c*q[:,:,1]
  low.append(p[:,:3]+q.min(1)-.13)
  high.append(p[:,:3]+q.max(1)+.13)
 assert pos==len(raw)
 a=np.vstack(low);b=np.vstack(high);mid=.5*(a+b)
 order=np.empty(len(a),'i')
 bounds=[]
 # Distant objects at like bearings often share the same street wall.
 # Split on the longest spread, retaining the curved skyline in height.
 def visit(ids):
  lo=a[ids].min(axis=0);hi=b[ids].max(axis=0)
  v=mid[ids]
  axis=np.argmax(np.ptp(v,axis=0)*[1.,1.,1.48])
  m=len(v)//2
  if len(v)<=limit:
   order[ids]=len(bounds)
   bounds.append(np.r_[.5*(lo+hi),.5*(hi-lo)])
   return
  ix=ids[np.argpartition(v[:,axis],m)]
  visit(ix[:m]);visit(ix[m:])
 visit(np.arange(len(mid)))
 return np.array(bounds),order.tolist()
