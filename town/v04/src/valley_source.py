"""Read a regional orthoimage window from the Swiss federal offline archive.
Only the corresponding Hilbert ranges are requested. Credit the Swiss Federal
Office of Topography with ©swisstopo on publication and distribution."""
from pmtiles.reader import Reader,deserialize_directory,zxy_to_tileid,find_tile
from pathlib import Path
import json,requests,numpy as np,os,cv2 as cv
from functools import lru_cache
from requests.adapters import HTTPAdapter
from urllib3.util import Retry
from math import *
W=Path(__file__).resolve().parents[3]/'work/v4'
D=W/'terrain';save=D/'ortho';save.mkdir(exist_ok=True)
s=requests.Session()
s.headers.update({'User-Agent':'CloisterStudy/1.0 Blender landscape rendering, local extract','Accept-Encoding':'identity'})
s.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=1,status_forcelist=[408,425,429,500,502,503,504])))
item='https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissimage/items/swissimage'
if not (D/'swissimage.json').exists():
 rr=s.get(item,timeout=21);rr.raise_for_status();(D/'swissimage.json').write_bytes(rr.content)
uri=next(i['href'] for k,i in json.loads((D/'swissimage.json').read_text())['assets'].items() if k.endswith('.pmtiles'))
def read(offset,length):
 dest=save/('%d-%d.bin'%(offset,length))
 if dest.exists() and dest.stat().st_size==length:return dest.read_bytes()
 assert length<15_000_000
 with s.get(uri,headers={'Range':f'bytes={offset}-{offset+length-1}'},stream=True,timeout=51) as rr:
  rr.raise_for_status()
  if rr.status_code!=206 or not rr.headers['Content-Range'].startswith('bytes %d-%d/'%(offset,offset+length-1)):raise OSError('range mismatch',rr.headers.get('Content-Range'))
  raw=rr.content;assert len(raw)==length
  dest.write_bytes(raw);print('range',offset,length,flush=True)
  return raw
reader=Reader(read);h=reader.header()
@lru_cache(None)
def directory(offset,length):return deserialize_directory(read(offset,length))
def get_ref(tile_id):
 offset=h['root_offset'];length=h['root_length']
 for depth in range(4):
  e=find_tile(directory(offset,length),tile_id)
  if e is None:raise KeyError(tile_id)
  if e.run_length:return h['tile_data_offset']+e.offset,e.length
  offset=h['leaf_directory_offset']+e.offset;length=e.length
 raise IOError('directory depth')
origin=json.loads((D/'obere.json').read_text())['origin']
lat,lon=origin;z=int(os.environ.get('LEVEL',15));dist=40075000.*cos(radians(lat))/2**z
cx=(lon+180.)/360.*2**z;cy=(1-log(tan(pi/4+.5*radians(lat)))/pi)*2**(z-1)
west=floor(cx-17001./dist);east=ceil(cx+17001./dist)
top=floor(cy-17001./dist);bottom=ceil(cy+17001./dist)
jobs=sorted([(*get_ref(zxy_to_tileid(z,x,y)),x,y) for x in range(west,east) for y in range(top,bottom)])
print('tiles',len(jobs),sum(t[1] for t in jobs),'geometric extent',cx,cy,east-west,bottom-top,flush=True)
groups=[]
for i,n,x,y in jobs:
 if not groups or i+n-groups[-1][0][0]>5_000_000 or i-(groups[-1][-1][0]+groups[-1][-1][1])>200000:groups.append([])
 groups[-1].append((i,n,x,y))
out=None
for group in groups:
 start=group[0][0];end=max(t[0]+t[1] for t in group);raw=read(start,end-start)
 for i,n,x,y in group:
  q=cv.imdecode(np.frombuffer(raw[i-start:i-start+n],np.uint8),cv.IMREAD_COLOR);m=len(q)
  if out is None:out=np.zeros(((bottom-top)*m,(east-west)*m,3),np.uint8)
  u=(x-west)*m;v=(y-top)*m;out[v:v+m,u:u+m]=q
dest='plateau-'+str(z)
cv.imwrite(str(D/(dest+'.jpg')),out,[cv.IMWRITE_JPEG_QUALITY,96])
meta={'origin':origin,'reference':uri,'terms':'https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices','credit':'SWISSIMAGE ©swisstopo','zoom':z,'u0':(cx-west)/(east-west),'v0':(bottom-cy)/(bottom-top),'width':dist*(east-west),'height':dist*(bottom-top),'texels':[out.shape[1],out.shape[0]],'mpp':dist/m}
(D/(dest+'.json')).write_text(json.dumps(meta,indent=1))
print(meta)
