"""Only use public HQ previews explicitly licensed as CC0 by their authors."""
from pathlib import Path
import re,sys,subprocess,json,html,os
D=Path(__file__).resolve().parents[3]/'work/v4/sound'
def get(url,out):
 if not out.exists() or out.stat().st_size<2000:
  tmp=out.with_suffix('.tmp')
  subprocess.run(['curl','--fail','-sSL','--retry','2','--max-time','150',url,'-o',str(tmp)],check=True)
  tmp.replace(out)
def fetch(ident,url):
 page=D/(ident+'.html');get(url,page)
 data=page.read_text()
 license=re.search(r'(?i)href="https?://creativecommons\.org/publicdomain/zero/1\.0/?"',data)
 if not license:
  print(ident,'skip',flush=True);return
 src=re.search(r'data-static-file-url="(https://cdn\.freesound\.org/previews/\d+/'+ident+r'_\d+-hq\.mp3)"',data)
 title=re.search('<title>(.+?)</title>',data,re.S)
 if not src or not title:print(ident,'no share preview',flush=True);return
 name=html.unescape(' '.join(title[1].strip().split())).replace('Freesound - ','')
 dest=D/(ident+'.mp3');get(src[1],dest)
 meta=dict(id=ident,url=url,author=url.split('/people/')[1].split('/')[0],name=name,license='CC0',link='https://creativecommons.org/publicdomain/zero/1.0/',preview=src[1])
 (D/(ident+'.json')).write_text(json.dumps(meta,ensure_ascii=False,indent=2))
 print(ident,name,dest.stat().st_size,flush=True)
if __name__=='__main__':
 urls=json.loads((D/'list.json').read_text())
 for k in sys.argv[1:] or urls:
  try:fetch(k,urls[k])
  except Exception as e:print('skip',k,e,flush=True)
