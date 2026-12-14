"""Prepare only models whose public distribution metadata explicitly marks CC0.
Unselected thumbnails stay in the local reference cache.
"""
import sys,re,json,subprocess,hashlib,struct,os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from assets import get,base
from PIL import Image,ImageDraw
import numpy as np
P=base/'ref'/'extras';P.mkdir(parents=True,exist_ok=True)
commands=sys.argv[1:];mode=commands.pop(0)
def request(key):
 url='https://mint.gg/free-3d-models/'+key
 try:
  page=P/(key+'.html')
  get(page,url)
  doc=page.read_text()
  item=next(json.loads(s) for s in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',doc,re.S) if 'contentUrl' in s and 'license' in s)
  if '@graph' in item:item=next(n for n in item['@graph'] if n.get('@type')=='3DModel')
  if not item['license'].startswith('https://creativecommons.org/publicdomain/zero/1.0'):raise ValueError('licence')
  path=P/(key+'.webp')
  get(path,url+'.webp')
  if mode=='thumb':return path
  file=P/(key+'.glb')
  if not item['contentUrl'].startswith('https://cdn.mint.gg/owned-artifacts/'):raise ValueError('source')
  get(file,item['contentUrl'])
  raw=file.read_bytes();sha=hashlib.sha256(raw).hexdigest()
  if raw[:4]!=b'glTF':raise ValueError('not glTF')
  meta={'url':url,'author':'Mint','license':item['license'],'source':item['contentUrl'],'sha256':sha}
  (P/(key+'.json')).write_text(json.dumps(meta,indent=1))
  print(key,len(raw),sha[:8],flush=True)
  return file
 except BaseException as e:print('Unavailable',key,repr(e)[:94],flush=True)
def view(items):
 n=6;w=172;h=w+21;items=[i for i in items if i];page=Image.new('RGB',(w*n,h*((len(items)+n-1)//n)),(28,29,34))
 draw=ImageDraw.Draw(page)
 for j,item in enumerate(items):
  im=Image.open(item).convert('RGB');im.thumbnail((w-2,w-2));x=j%n*w;y=j//n*h;page.paste(im,(x,y));draw.text((x+4,y+w),str(j)+' '+item.stem[:25],fill='ivory')
 if items:page.save(base/'ref'/'extras-qa.jpg',quality=87)
if mode in ['thumb','fetch']:
 with ThreadPoolExecutor(max_workers=3) as pool:items=list(pool.map(request,commands))
 if mode=='thumb':view(items)
