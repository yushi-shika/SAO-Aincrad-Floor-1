"""Spatially stratified subsets of whole, bent leaves.

Never decimate a foliage canopy by deleting arbitrary triangles. A connected
spray retains its own UV boundary, normals, and curvature. Thin the lower
levels by sampling the crown and compensating projected leaf area in place.
"""
import numpy as np
import scipy.sparse as sp
from reduce import Mesh,normalize,rawmesh
def aggregate(v,t,u):
 idx,flat=np.unique(t,return_inverse=True)
 fc=flat.reshape(-1,3)
 s=sp.coo_matrix((np.ones(fc.size,'B'),(fc.ravel(),np.roll(fc,1,axis=1).ravel())),shape=(len(idx),len(idx)))
 count,ids=sp.csgraph.connected_components(s,directed=False)
 q=ids[fc[:,0]];n=np.bincount(q,minlength=count)
 d=v[t];pa=np.cross(d[:,1]-d[:,0],d[:,2]-d[:,0])
 area=np.bincount(q,weights=np.linalg.norm(pa,axis=1)*.5,minlength=count)
 average=lambda elem:np.column_stack([np.bincount(q,weights=col,minlength=count)/n for col in elem.T])
 pos=average(d.mean(axis=1));uv=average(u.mean(axis=1))
 return q,n,area,pos,uv
if __name__=='__main__':
 for k,mat in [(10,30),(11,32),(19,56),(20,56)]:
  d=rawmesh(k);mask=d['m']==mat
  v,t,c,u=d['v'],d['t'][mask],d['c'][mask],d['u']
  g,n,a,p,uv=aggregate(v,t,u[c]);print(k,len(n),a.sum().round(2))
  for lo,hi in [(0,4),(5,8),(9,14),(15,25),(26,55),(56,3000)]:
   select=(n>=lo)&(n<=hi)
   if np.any(select):print(lo,hi,select.sum(),n[select].sum(),np.round([a[select].sum()/a.sum(),np.median(a[select])],5),np.round(np.median(uv[select],axis=0),2))
def leaf_samples(v,t,c,u,selected,cells,areas,centres,random,count):
 # Stratify in three dimensions. A pile of co-incident leaves is a worse
 # representative for a spray than one near the tip of an open branch.
 points=centres[selected]
 width=(points.max(0)-points.min(0)).clip(.0001)
 unit=(points-points.min(0))/width
 ids=np.floor(unit*np.cbrt(2.14*count)).astype('i')
 d=(ids[:,0]*277+ids[:,1])*277+ids[:,2]
 _,order,k=np.unique(d,return_counts=True,return_inverse=True)
 significance=random[selected]*np.power(areas[selected]/np.maximum(k[order],1),-.191)
 draw=selected[np.argpartition(significance,count-1)[:count]] if count<len(selected) else selected
 size=np.sqrt(areas.sum()/areas[draw].sum())
 return draw,size
def tiers(d,key):
 from reduce import simple_indexes
 t,c,m,u,p,n=(d[x] for x in ['t','c','m','u','v','n'])
 jac=key==10;maple=key==11
 leaf=30 if jac else 32 if maple else 56
 mask=m==leaf;stems=(~mask)
 tleaf=t[mask];cleaf=c[mask]
 labels,nl,a,mid,uv=aggregate(p,tleaf,u[cleaf])
 g=np.random.default_rng(1915+key)
 eligible=np.where(a>(.00283 if jac else 1.5e-8))[0]
 random=-np.log(np.maximum(g.uniform(size=len(nl)),1.e-6))
 if jac:config=[(23540,154840,.939),(8990,61600,.894),(2760,20300,.828),(912,6680,.739)]
 elif maple:config=[(22750,70500,.997),(7830,25800,.964),(2210,8311,.922),(612,2752,.849)]
 elif key==19:config=[(5500,24900,1.),(2670,13421,.963),(1160,5014,.894),(396,2330,.833)]
 else:config=[(1612,7560,1.),(918,4510,.975),(530,2212,.92),(185,914,.872)]
 result=[]
 # Branch and trunk materials are simplified independently, as their
 # UV charts use quite different scales.
 woodtiers=[]
 for material in sorted(set(m[stems].tolist())):
  wood=Mesh.original(d,m==material)
  if jac:targets=([8944,3743,1208,488] if material==28 else [39620,14232,5678,1620])
  elif maple:targets=([5905,2742,980,331] if material==33 else [18211,8186,3000,774])
  else:targets=([3414,1672,732,279] if material in (54,57) else [4389,1960,649,227])
  for j,target in enumerate(targets):
   q=wood.simplify(target,.035 if j<2 else .094,norm=.000739,texture=.000001,safe=False)
   if len(woodtiers)<=j:woodtiers.append([])
   if len(q):woodtiers[j].append(wood.subset(q))
 # Each level is a strict subset of its predecessor. Sprays common to
 # successive levels retain their original pivots. The vertices of the
 # others can be folded back into their own centre over several metres.
 # A screen-space threshold would draw a different set of holes on each
 # pixel as the camera turns.
 group=np.zeros(len(p),'i')
 group[tleaf.ravel()]=np.repeat(labels,3)
 patches=[];candidate=eligible
 for j,(count,target,area_multiplier) in enumerate(config):
  pick,size=leaf_samples(p,tleaf,cleaf,u,candidate,labels,a,mid,random,count)
  patches.append((pick,size*area_multiplier))
  candidate=pick
 for j,(count,target,area_multiplier) in enumerate(config):
  pick,size=patches[j]
  kept=np.zeros(len(nl),'?');kept[pick]=True
  part=kept[labels]
  # Work on a compact group, with one source vertex per original
  # corner, to retain UV overlaps and original smooth shading.
  centres=mid[labels[part]]
  tsub=tleaf[part];ix=np.unique(tsub);v=p.copy()
  o=tsub.ravel()
  v[o]=(p[o]-np.repeat(centres,3,axis=0))*size+np.repeat(centres,3,axis=0)
  clipped={'t':tsub,'v':v,'m':np.full(len(tsub),leaf,'i'),'c':cleaf[part],'n':n,'u':u}
  ch=Mesh.original(clipped)
  if len(ch)>target:
   attr=np.column_stack([ch.u,ch.n])
   q=simple_indexes(ch.t,ch.p,target,.19,features=attr,weights=[.005,.005,.009,.009,.009],flags=32+64)
   reduced=ch.subset(q)
   # A collapse may have removed a few of the tiny isolated leaflets.
   if j<2 and len(q)<target//3:raise ValueError(('oversimplified',key))
   ch=reduced
  ch=ch.tidy()
  tree=Mesh.cat([*woodtiers[j],ch])
  hinge=tree.m==leaf
  label=group[tree.src[hinge]]
  ratio=np.ones(len(tree.p),'f');pivot=np.zeros_like(tree.p)
  if j+1<len(config):
   reduced,other=patches[j+1]
   factors=np.zeros(len(nl),'f');factors[reduced]=other/size
   ratio[hinge]=factors[label]
   pivot[hinge]=mid[label]
   assert ratio.max()<7.99
   target_pos=pivot+(tree.p-pivot)*ratio[:,None]
   # Collapsed triangles have negligible area at the end of the move.
   gone=tree.t[np.all(ratio[tree.t]==0,axis=1)]
   if len(gone):assert np.max(np.ptp(target_pos[gone],axis=1))<1.e-5
  tree.hinge=np.column_stack([pivot,ratio])
  result.append(tree)
 return result
