"""Fetch a small window of public elevation tiles for a dimensional study.
Elevation traces are rescaled and mixed with procedural terrain, not a map
of any one real city. Credit in the project and web notes.
"""
from pathlib import Path
from math import pi,tan,log,cos,radians,asin,atan,exp,ceil
from concurrent.futures import ThreadPoolExecutor
import sys,numpy as np,cv2 as cv,time,os,requests,json
from requests.adapters import HTTPAdapter
from urllib3.util import Retry
W=Path(__file__).resolve().parents[3]/'work/v4';D=W/'terrain';D.mkdir(exist_ok=True)
credit='Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Adapted from Terrain Tiles by Mapzen via AWS Open Data on 2026-12-12.'
sources=['https://registry.opendata.aws/terrain-tiles/','https://github.com/tilezen/joerd/blob/master/docs/attribution.md']
url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
def tiles(tag,lat,lon,span=18.,z=12):
 rad=radians(lat)
 tx=(lon+180)/360*2**z;ty=(1-log(tan(pi/4+.5*rad))/pi)*2**(z-1)
 dist=40075*cos(rad)/2**z
 lo=int(tx-span/dist);hi=ceil(tx+span/dist);top=int(ty-span/dist);bot=ceil(ty+span/dist)
 paths=[]
 def tile(xy):
  x,y=xy;f=D/f'{z}-{x}-{y}.png';uri=url.format(z=z,x=x,y=y)
  if not f.is_file():
   session=requests.Session()
   session.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=.7,status_forcelist=[408,425,429,500,502,503,504])))
   r=session.get(uri,timeout=19,headers={'User-Agent':'Cloister lighting study, desktop Blender'})
   r.raise_for_status();assert r.content[:4]==b'\x89PNG'
   f.write_bytes(r.content)
  return cv.imread(str(f))[:,:,::-1].astype('f')
 jobs=[(x,y) for y in range(top,bot) for x in range(lo,hi)]
 print('window',len(jobs),'tiles, pitch',dist*1000/256,'m',flush=True)
 with ThreadPoolExecutor(max_workers=5) as pool:res=list(pool.map(tile,jobs))
 v=np.array(res).reshape(bot-top,hi-lo,256,256,3).transpose(0,2,1,3,4).reshape((bot-top)*256,(hi-lo)*256,3)
 h=v[:,:,0]*256+v[:,:,1]+v[:,:,2]/256-32768.
 px=(tx-lo)*256-.5;py=(ty-top)*256-.5;mpp=dist*1000/256
 np.savez_compressed(D/(tag+'.npz'),heights=h,px=px,py=py,mpp=mpp)
 meta=dict(origin=[lat,lon],zoom=z,credit=credit,sources=sources,urls=[url.format(x=x,y=y,z=z) for x,y in jobs])
 (D/(tag+'.json')).write_text(json.dumps(meta,indent=1))
 see(tag)
def see(tag):
 s=np.load(D/(tag+'.npz'));h=s['heights'];cx=s['px'];cy=s['py'];mpp=s['mpp']
 h0=h[int(cy),int(cx)]
 a=np.arange(720)*np.pi/360;r=np.geomspace(450,17500,620)
 z=cv.remap(h,np.float32(cx+np.sin(a)*r[:,None]/mpp),np.float32(cy-np.cos(a)*r[:,None]/mpp),cv.INTER_CUBIC)
 skyline=np.degrees(np.arctan((z-h0)/r[:,None])).max(0)
 print('heights',np.percentile(h,[0,50,97,100]),h0)
 print('skyline 15 degree bins',np.round(skyline.reshape(-1,30).mean(1),1))
if __name__=='__main__':
 tiles('obere',46.6854,7.8551)
