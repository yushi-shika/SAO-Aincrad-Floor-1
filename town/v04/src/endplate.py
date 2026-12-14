"""A restrained, legible tail card for the exported edits."""
from pathlib import Path
import sys,json
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4'
F=Path('/System/Library/Fonts')
def render(w,h):
 scale=2
 img=Image.new('RGB',(w*scale,h*scale),(34,39,42))
 ctx=ImageDraw.Draw(img)
 def line(y,label,size,face='Avenir Next.ttc',colour=(211,209,201),idx=0):
  font=ImageFont.truetype(str(F/face),round(h*scale*size),index=(7 if size<.04 else 5) if face.startswith('Avenir') else idx)
  bounds=ctx.textbbox((0,0),label,font=font,anchor='mm')
  if bounds[2]-bounds[0]>w*scale*.943:raise ValueError((size,label,bounds))
  ctx.text((w*scale/2,h*scale*y),label,font=font,anchor='mm',fill=colour)
 line(.196,'Après la pluie',.099,'Supplemental/Baskerville.ttc',(243,229,205))
 ctx.line((w*scale*.473,h*scale*.32,w*scale*.527,h*scale*.32),fill=(183,156,111),width=max(1,round(scale*h/1014)))
 line(.418,'SWISSIMAGE ©swisstopo',.051,'Avenir Next.ttc',(244,239,229))
 credit=json.loads((W/'terrain/obere.json').read_text())['credit']
 lines=['Europe terrain data produced using Copernicus data and information','funded by the European Union - EU-DEM layers. Global GMTED2010 and SRTM','terrain data courtesy of the U.S. Geological Survey. Adapted from','Terrain Tiles by Mapzen via AWS Open Data on 2026-12-12.']
 assert ' '.join(lines)==credit
 for i,row in enumerate(lines):line(.524+.048*i,row,.033)
 line(.829,'Poly Haven    /    MakeHuman Community & MPFB2    /    Mint · City Pigeon',.032,'Avenir Next.ttc',(199,182,151))
 out=W/'cut'/('credit-'+str(w)+'.png')
 img.resize((w,h),Image.Resampling.LANCZOS).save(out)
 return out
if __name__=='__main__':
 for v in sys.argv[1:]:print(render(int(v),int(v)//2))
