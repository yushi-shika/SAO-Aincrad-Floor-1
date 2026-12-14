"""Static transport input. Keep prototypes and transforms separate, exactly
as in the editor. Use the camera-independent surface colours for bounces.
The animated actors, water highlights and moving mechanisms are excluded.
"""
from pathlib import Path
import numpy as np
import json,struct,os
from scipy.spatial.transform import Rotation
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4';raw=W/'raw'
from layout import scene_layout,paving,climbing_stems,dress_counter
import windfall,orchard
scene=scene_layout(raw);sh=json.loads((raw/'surfaces.json').read_text())
def read_mesh(n):return np.load(raw/('%04d.npz'%n))
def prepare(out):
 materials=sh['materials'];sky=scene['sky']
 shapes=[];places=[];lights=[]
 fallen=windfall.distribute(scene['objects'])
 for model in scene['objects']:
  name=model['type']
  if name in ('C01','C02','C05','C06','T09','T10','T12','T13','T14'):continue
  shapeid=len(shapes);shapes.append(model)
  if name=='V05':
   for instance in fallen[model['number']]:
    r=Rotation.from_quat(instance[3:7]).as_matrix()
    T=np.column_stack((r*np.array(instance[7:10])[None,:],instance[:3]))
    places.append((shapeid,T,instance[10:13]))
   continue
  for obj in model['places']:
   p=obj['p'];r=Rotation.from_quat(obj['q'],scalar_first=True).as_matrix()
   T=np.column_stack((r*np.array(obj['s'])[None,:],p))
   places.append((shapeid,T,obj['tint'][:3]))
 z=orchard.bank(W/'district/world/relief.bin')
 lookup={model['number']:i for i,model in enumerate(shapes)}
 for ix,p in orchard.planting(z):
  a=Rotation.from_quat(p[3:7]).as_matrix()@np.diag(p[7:10])
  places.append((lookup[ix],np.column_stack((a,p[:3])),p[10:13]))
 extra=[]
 for name,mesh,instances,_ in orchard.architecture(z):
  for p in instances:
   a=Rotation.from_quat(p[3:7]).as_matrix()@np.diag(p[7:10])
   places.append((len(shapes)+len(extra),np.column_stack((a,p[:3])),p[10:13]))
  extra.append(mesh)
 for light in scene['lights']:
  if light['type']=='SUN':continue
  direction=Rotation.from_quat(light['q'],scalar_first=True).apply([0,0,-1])
  area=light['type']=='AREA'
  radius=.4*max(light['w'],light['h']) if area else light['r']
  power=light['power']*(1. if not area else 4.)/(4.*np.pi*np.pi)
  lights.append([*light['p'],radius,*(power*np.array(light['c'])),float(area),*direction,float(light['name'] in ('Walk','Arcade','Lamp','Garden','Tower','Well','Shop','Crystal','Market','Entrance'))])
 print('bake',len(materials),len(shapes)+len(extra),len(places),len(lights),flush=True)
 f=out.open('wb')
 def ints(*k):f.write(struct.pack('<'+'I'*len(k),*k))
 def F(v):f.write(np.ascontiguousarray(v,dtype='<f4').tobytes())
 def I(v):f.write(np.ascontiguousarray(v,dtype='<i4').tobytes())
 ints(20261212,len(materials),len(shapes)+len(extra),len(places),len(lights))
 sun=next(x for x in scene['lights'] if x['type']=='SUN')
 F([*sky['solar'],sun['angle']*.5,*(np.array(sun['c'])*sun['power']/np.pi)])
 env=np.load(raw/'sky_linear.npy')
 # The sun is traced separately for diffuse transport.
 dots=np.arange(env.shape[0],dtype='f')/env.shape[1];altitude=(.25-dots)*2*np.pi
 az=(np.arange(env.shape[1],dtype='f')/env.shape[1]-.5)*np.pi*2
 z=np.sin(altitude)[:,None];base=np.cos(altitude)[:,None]
 cosang=base*(np.sin(az)*sky['solar'][0]+np.cos(az)*sky['solar'][1])+z*sky['solar'][2]
 env=np.clip(env,0.,11.)
 for k in range(3):
  disc=cosang>.9991
  env[:,:,k][disc]=np.median(env[:,:,k][(cosang>.9985)&(cosang<=.9991)])
 ints(env.shape[1],env.shape[0]);F(env)
 f.write((raw/'albedo.bin').read_bytes())
 keys=sum(sh['keys'],[])
 for i,m in enumerate(materials):
  assert m['index']==i
  k=m['bank'];Y=m['params']
  mix=Y.get('mix',{'Weathered • vault':.58,'Honey limestone • coursed':.39,'Travertine • pale':.58,'Blush sandstone':.42,'Blue schist':.32,'Cedar':.44}.get(m['name'],0)) if k else 0.
  damp=(.86 if Y.get('weather') else .91)
  if Y.get('wet'):damp=.761
  if m['kind'] in [2,7,8,9,10]:damp=.986
  illum=np.array(m['light'])*m['power']
  tone=damp*np.array(m['color'])
  a=Y.get('opacity',1.0)
  if m['kind'] in (3,4,5,6):a=.033
  F([*tone,mix,*illum,a,Y.get('translucent',0.),.81 if k.startswith(('tree_small_02','jacaranda','fir_tree_01')) and m['kind']==2 else 0.])
  I([keys.index(k) if k else -1,int(m['kind'])])
 for model in shapes:
  with read_mesh(model['number']) as data:
   keys=('v','t','u','c','m')
   geo=paving(model['type'],{k:data[k] for k in keys})
   dress_counter(model,geo['v'])
   if model['type']=='V04':climbing_stems(geo['v'])
   if model['type']=='R00':
    geo['v'][:,1]=np.minimum(geo['v'][:,1],218.005)
    geo['u'][:,1]=geo['v'][:,1]/materials[59]['params']['tile']
   if model['type']=='R17':
    geo['n']=data['n']
    a=orchard.reusable_bridge(geo)
    geo=dict(v=a.p,t=a.t,u=a.u,c=a.t,m=a.m[a.t[:,0]])
   if model['type']=='V05':
    a=windfall.meshes(model['number'],materials)[0][1]
    geo=dict(v=a.p,t=a.t,u=a.u,c=a.t,m=a.m[a.t[:,0]])
   v,t,uv,idx,mat=[geo[k] for k in keys]
   ints(len(v),len(t),len(uv),model['number']);F(v);I(t);I(idx);I(mat);F(uv)
 for j,m in enumerate(extra):
  ints(len(m.p),len(m.t),len(m.u),len(scene['objects'])+j)
  F(m.p);I(m.t);I(m.t);I(m.m[m.t[:,0]]);F(m.u)
 for ix,T,tint in places:
  ints(ix);F(T);F(tint)
 F(lights);ints(20261213);f.close()
 print(out.name,out.stat().st_size,flush=True)
if __name__=='__main__':prepare(raw/'geometry.rtc')
