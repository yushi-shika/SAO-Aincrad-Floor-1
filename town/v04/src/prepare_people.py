"""Read uncompressed PBR buffers, retaining the actual UV seams. Model units
are normalised by the asset creators. Convert Y-up to Blender Z-up, sole at 0.
"""
from pathlib import Path
import struct,io,hashlib,json,sys,numpy as np
from PIL import Image
D=Path(__file__).resolve().parents[1];W=D.parents[1]/'work/v4';folder=W/'ref'/'extras'
def decode(file):
 data=file.read_bytes()
 meta=json.loads(file.with_suffix('.json').read_text())
 assert meta['license']=='https://creativecommons.org/publicdomain/zero/1.0/' and meta['sha256']==hashlib.sha256(data).hexdigest()
 a=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+a]);buf=memoryview(data)[28+a:]
 def get_view(i):
  node=doc['bufferViews'][i]
  assert 'byteStride' not in node
  p=node.get('byteOffset',0)
  return buf[p:p+node['byteLength']]
 def array(i):
  node=doc['accessors'][i];b=get_view(node['bufferView']);t={5123:'<u2',5125:'<u4',5126:'<f4'}[node['componentType']];k={'SCALAR':1,'VEC3':3,'VEC2':2}[node['type']]
  return np.frombuffer(b,dtype=t,count=node['count']*k,offset=node.get('byteOffset',0)).reshape(-1,k)
 assert len(doc['meshes'])==1 and len(doc['meshes'][0]['primitives'])==1
 p=doc['meshes'][0]['primitives'][0];att=p['attributes'];xyz=array(att['POSITION']).copy();normal=array(att['NORMAL']).copy();uv=array(att['TEXCOORD_0']).copy()
 faces=array(p['indices']).reshape(-1,3).astype('i')
 xyz=xyz[:,[0,2,1]];normal=normal[:,[0,2,1]];xyz[:,1]*=-1.;normal[:,1]*=-1.
 height=np.ptp(xyz[:,2]);xyz[:,2]-=xyz[:,2].min();xyz/=height;uv[:,1]=1.-uv[:,1]
 base=W/'library'/('people_'+file.stem);base.mkdir(parents=True,exist_ok=True)
 for im in doc['images']:
  raw=get_view(im['bufferView']);n=im['name']
  if n=='orm':Image.open(io.BytesIO(raw)).getchannel(1).save(base/'rough.jpg',quality=94)
  elif n in ['diffuse','normal']:
   assert im['mimeType']=='image/jpeg'
   (base/('normal.jpg' if n=='normal' else 'colour.jpg')).write_bytes(raw)
  else:raise ValueError([file.name,n])
 np.savez_compressed(base/'geo.npz',xyz=xyz,normal=normal,uv=uv,idx=faces)
 face=xyz[(xyz[:,2]>.8)&(xyz[:,2]<.94)];feet=xyz[xyz[:,2]<.12]
 print(file.stem[:17],len(faces),np.ptp(xyz,axis=0).round(2),face.mean(0)[:2].round(3),feet.mean(0)[:2].round(3),flush=True)
for f in sorted(folder.glob('*.glb')):
 if f.with_suffix('.json').exists():decode(f)
