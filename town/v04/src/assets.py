"""Fetch verified Poly Haven CC0 source geometry and materials into the local build cache."""
from pathlib import Path
import os,sys,hashlib,subprocess,json,concurrent.futures,time
base=Path(__file__).resolve().parents[3]/'work'/'v4'
assets=base/'assets'
models="""flower_empodium flower_gazania flower_heliophila flower_ursinia fern_02 periwinkle_plant shrub_sorrel_01 nettle_plant grass_bermuda_01 jacaranda_tree food_apple_01 food_pears_asian_01 food_pomegranate_01 lemon wicker_basket_01 wicker_basket_02 wine_barrel_01 wooden_crate_01 brass_pot_01 antique_ceramic_vase_01 ceramic_vase_03 jug_01 carved_wooden_plate planter_pot_clay wooden_barrels_01""".split()
textures="""bark_platanus dirt_floor white_sandstone_blocks_02 old_sandstone_02 monastery_stone_floor clay_roof_tiles_02 roof_slates_02 quatrefoil_jacquard_fabric worn_cracked_plaster wood_table_worn sandstone_blocks_05 stone_tiles_02 large_sandstone_blocks_01""".split()
def get(p,url,md5=None):
 if p.exists() and (not md5 or md5==hashlib.md5(p.read_bytes()).hexdigest()):return
 p.parent.mkdir(exist_ok=True,parents=True)
 tmp=p.with_suffix(p.suffix+'.part')
 subprocess.run(['curl','--max-time','240','-fLsS','--retry','3','-A','CloisterStudy/1.0 (landscape visualization)',url,'-o',str(tmp)],check=True)
 if md5 and md5!=hashlib.md5(tmp.read_bytes()).hexdigest():raise ValueError(str(p))
 tmp.replace(p)
def download(name):
 try:
  folder=assets/name;data=folder/'source.json'
  get(data,'https://api.polyhaven.com/files/'+name);j=json.load(open(data))
  if 'blend' in j and 'gltf' in j:
   res='2k' if '2k' in j['blend'] else '1k'
   f=j['blend'][res]['blend'];files={name+'.blend':f,**f.get('include',{})}
  else:
   files={}
   for k in ('Diffuse','nor_gl','Rough','Displacement','AO'):
    if k not in j:continue
    d=j[k];x=d.get('2k',d.get('1k',{}))
    if 'jpg' in x:files[k+'.jpg']=x['jpg']
  for file,r in files.items():get(folder/file,r['url'],r['md5'])
  print(name,'ok',round(sum(r['size'] for r in files.values())/1e6,1),flush=True)
 except Exception as exc:print('FAIL',name,repr(exc),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as exe:list(exe.map(download,sys.argv[1:] or models+textures))
