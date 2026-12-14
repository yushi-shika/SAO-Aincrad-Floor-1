"""Prepare a bounded, allow-listed copy of the existing static walking app; the rest of the site stays in place."""
import json,sys,hashlib,subprocess,re,os,shutil
from pathlib import Path
X=Path(__file__).resolve().parent
base=X
public=base/'public'
v='v13b'
stage=X/'work/v4/district'
dest=X/'rebuilt'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files=set(json.loads((X/'v13b-files.json').read_text()))
assert len(files)==(44 if v=='v11' else 46)
def copy(a,b):
 b.parent.mkdir(exist_ok=True,parents=True)
 assert a.is_file() and not a.is_symlink() and not b.is_symlink()
 if b.exists() and sha(a)==sha(b):return
 subprocess.run(['/bin/cp','-c',str(a),str(b)],check=True)
def repack(s,t,width,q):
 subprocess.run(['cwebp','-quiet','-m','6','-q',str(q),'-resize',str(width),'0',str(s),'-o',str(t)],check=True)
def size(p):return sum(f.stat().st_size for f in p.rglob('*') if f.is_file())
def inventory(p):return {str(f.relative_to(p)):sha(f) for f in p.rglob('*') if f.is_file()}
def make():
 for name in sorted(files):copy(stage/name,dest/name)
 # The display copy in the archive retains full-size artwork.
 repack(stage/'cover.webp',dest/'cover.webp',1376,86)
 repack(stage/'world/waybill.webp',dest/'world/waybill.webp',1504,88)
 packed=int(v[1:3])>=13
 if packed:
  from worldgen.transport.pack import pack, bundle
  frames=pack(dest)
 js=(stage/'walk.js').read_text()
 touched=['world/waybill.webp']
 if v!='v11':
  bank='world/paint0.bin'
  overhead=size(public)-size(public/'walk')+size(dest)-(dest/bank).stat().st_size
  choices=[stage/bank]+sorted((X/'worldgen').glob('desktop-??.bin'),reverse=True)
  reserve=49000 if packed else 0
  best=next((f for f in choices if overhead+f.stat().st_size+reserve<99990000),None)
  if not best:raise ValueError(f'Desktop texture budget {99990000-overhead-reserve:,} bytes, minimum {choices[-1].stat().st_size:,}')
  print('Desktop texture bank:',best.name,flush=True)
  copy(best,dest/bank)
  touched.append(bank)
 for name in touched:
  old=sha(stage/name)[:12];new=sha(dest/name)[:12];assert old in js
  js=js.replace(old,new)
 if packed:
  licence=bundle(dest,frames)
  (dest/'credits.txt').write_text((stage/'credits.txt').read_text()+licence)
 else:(dest/'walk.js').write_text(js)
 ver=sha(dest/'walk.js')[:9]
 page=(stage/'index.html').read_text()
 page=page.replace('href="credits.txt"', 'href="/walk/credits.txt"')
 page=page.replace(sha(stage/'walk.js')[:9],ver)
 page=page.replace('src="walk.js?', 'src="/walk/walk.js?').replace('href="stroll.css?','href="/walk/stroll.css?').replace('href="emblem.svg"', 'href="/walk/emblem.svg"')
 page=page.replace('<!-- launcher -->','<link rel="manifest" href="/walk/manifest.webmanifest"><link rel="apple-touch-icon" sizes="180x180" href="/walk/clock-apple.png">')
 assert ver in page and 'href="/walk/stroll.css?' in page
 (dest/'index.html').write_text(page)
 manifest=json.loads((stage/'manifest.webmanifest').read_text())
 manifest['name']='雨上がりの広場 ｜ 雲海と草原' if v=='v11' else '雨上がりの広場 ｜ 第一層を歩く'
 manifest['description']='時計塔から草原へ。南の壁に立つと雲海が広がります。' if v=='v11' else '雨上がりの街を抜け、森、平原、湖を巡って北の塔へ。'
 (dest/'manifest.webmanifest').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 info=inventory(dest); assert set(info)==files,set(info)^files
 total=size(public)-size(public/'walk')+size(dest)
 print(v,len(files),total,ver,flush=True)
 assert total<100000000
 for name in ['index.html','walk.js','credits.txt','stroll.css']:
  content=(dest/name).read_text()
  assert not any(x in content for x in ['/Users/yushi','/content/','VAST_API','ssh-ed25519','PRIVATE KEY','localhost:','file:///'])
 for p in dest.rglob('*'):assert not p.is_symlink()

make()
