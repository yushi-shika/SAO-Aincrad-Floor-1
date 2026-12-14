"""Build the local walking study. Its output folder is separate from the public project."""
import base64,subprocess,sys,re,json,os,shutil,hashlib,gzip
from pathlib import Path
S=Path(__file__).resolve().parent;D=S.parent;root=D.parents[1];W=root/'work/v4';deps=root/'work/node_modules'
stage=Path(os.environ.get('DISTRICT',W/'district')).resolve();assets=stage/'world'
assert stage.parent==W.resolve()
assert assets.is_dir() and not assets.is_symlink()
temp='--draft' in sys.argv or '--fast' in sys.argv
bundles=['catalogue.bin','bodies.bin','splash.bin','core.bin','detail.bin','close.bin','display.bin','parameters.bin','landscape.bin','earth.bin','villages.bin','groves.bin','woods.bin']
bundles.append('rain-light.webp')
for suffix in ('','-s'):
 bundles.extend(f'{b}{suffix}.webp' for b in ('indirect','land','sky','rain','stone-light'))
 bundles.extend(f'paint{b}{suffix}.bin' for b in (0,1))
if not temp or (assets/'chart.webp').exists():bundles.append('chart.webp')
if (assets/'waybill.webp').is_file():bundles.append('waybill.webp')
elif not temp:raise RuntimeError('The printed shelter map is missing')
voice=[f'audio/{b}.mp3' for b in ('market','chime','basin','detail','garden')]
assert all((assets/b).is_file() and not (assets/b).is_symlink() for b in bundles+voice)
def compact_streams(names):
 # Optional build-time compression. The browser still reads ordinary
 # gzip, with precisely the same decoded geometry and offsets.
 exe=shutil.which('libdeflate-gzip')
 if not exe:return
 cache=W/'compressed';cache.mkdir(exist_ok=True)
 saved=0
 for name in names:
  if not name.endswith('.bin'):continue
  f=assets/name
  with f.open('rb') as src:
   if src.read(2)!=b'\x1f\x8b':continue
  raw=gzip.decompress(f.read_bytes())
  target=cache/(hashlib.sha256(raw).hexdigest()+'.gz')
  if not target.is_file():
   result=subprocess.check_output([exe,'-12','-c'],input=raw)
   assert gzip.decompress(result)==raw
   tmp=target.with_suffix('.part');tmp.write_bytes(result);tmp.replace(target)
  packed=target.read_bytes()
  assert gzip.decompress(packed)==raw
  if len(packed)>=f.stat().st_size:continue
  saved+=f.stat().st_size-len(packed)
  tmp=f.with_suffix('.part');tmp.write_bytes(packed);tmp.replace(f)
 print('lossless byte reduction',saved,flush=True)
if not temp and "--pack" in sys.argv:compact_streams(bundles)
def b64(path):
 return base64.b64encode(path.read_bytes()).decode('ascii')
def write(p,s):p.write_text(s,encoding='utf8')
def same(a,b):
 if b.is_file() and b.stat().st_size==a.stat().st_size and b.stat().st_mtime_ns==a.stat().st_mtime_ns:return
 b.parent.mkdir(parents=True,exist_ok=True)
 shutil.copy2(a,b)
for f in ('stroll.css','emblem.svg'):same(S/f,stage/f)
same(S/'manifest.webmanifest',stage/'manifest.webmanifest')
subprocess.run(['node',S/'launcher.cjs',stage],check=True)
def total(group):return sum((assets/f).stat().st_size for f in group)
sizes={'common':total([f for f in bundles if f.endswith('.bin') and not f.startswith(('paint','detail','close'))]),
       'wet':total(['rain-light.webp']),
       'street':total(['detail.bin']),'garden':total(['close.bin'])}
for label,suffix,paint in [('large','','full'),('small','-s','lite')]:
 sizes[label]=total([f'{b}{suffix}.webp' for b in ('indirect','land','sky','rain','stone-light')])
 sizes[paint]=total([f'paint{b}{suffix}.bin' for b in (0,1)])
digests={f:hashlib.sha256((assets/f).read_bytes()).hexdigest()[:12] for f in bundles+voice}
subprocess.run([deps/'.bin/esbuild',S/'entry.js','--banner:js=(function firstFloorApplication(){','--footer:js=})();','--charset=utf8','--bundle','--target=es2021','--format=iife','--minify','--legal-comments=none','--define:__TOWN_SIZES__='+json.dumps(sizes,separators=(',',':')),'--define:__TOWN_DIGESTS__='+json.dumps(digests,separators=(',',':')),'--outfile='+str(stage/'walk.js')],check=True)
assert (stage/'cover.webp').is_file()
license_paths=[D/'CREDITS.txt',S/'soundscape-credits.txt',deps/'three/LICENSE',W/'meshopt/LICENSE.md']
credits='\n\n'.join(f.read_text().strip() for f in license_paths)
write(stage/'credits.txt',credits+'\n')
page=(S/'district.html').read_text()
prod=page.replace('</head>', '<link rel="license" href="credits.txt">\n</head>').replace('src="walk.js"','src="walk.js?v='+hashlib.sha256((stage/'walk.js').read_bytes()).hexdigest()[:9]+'"').replace('href="stroll.css"','href="stroll.css?v='+hashlib.sha256((stage/'stroll.css').read_bytes()).hexdigest()[:9]+'"')
write(stage/'index.html',prod)
top=['index.html','walk.js','emblem.svg','stroll.css','credits.txt','cover.webp','manifest.webmanifest']
top.extend(['clock-'+name+'.png' for name in ['192','512','mask','apple']])
live=top+['world/'+b for b in bundles+voice]
print('assets',len(live),'total',sum((stage/a).stat().st_size for a in live))
if '--offline' in sys.argv:
 assert 'chart.webp' in bundles
 base=D/'第一層を歩く.html'
 css=(S/'stroll.css').read_text().replace("url('cover.webp')","url('data:image/webp;base64,"+b64(stage/'cover.webp')+"')")
 # Preserve notices with the self-contained copy, outside the interface.
 assert '-->' not in credits
 single=page.replace('</head>', '<!--\n'+credits+'\n-->\n</head>').replace('<link rel="stylesheet" href="stroll.css">','<style>'+css+'</style>').replace('href="emblem.svg"','href="data:image/svg+xml;base64,'+b64(stage/'emblem.svg')+'"')
 parts=single.split('<script src="walk.js"></script>');assert len(parts)==2
 app=(stage/'walk.js').read_text()
 assert '</script' not in app.lower()
 with base.with_suffix('.part').open('w',encoding='utf8') as file:
  file.write(parts[0]+'<script>window.__ultra=true;window.walkFiles={')
  for a in bundles+['paint0-x.bin']:
   file.write('"world/'+a+'":"'+b64(assets/a)+'",')
  file.write('};window.__soundFiles={')
  for a in voice:file.write('"'+Path(a).name+'":"data:audio/mpeg;base64,'+b64(assets/a)+'",')
  file.write('};</script><script>'+app+'</script>'+parts[1])
 base.with_suffix('.part').replace(base)
 print('portable',base,base.stat().st_size)
