"""Finish the editable scene and write its source manifest.
Run after shots.py in a clean background process. No text datablock
contains executable code and there are no frame-change callbacks."""
from pathlib import Path
from collections import Counter
import bpy as b,os,sys,math,json,re,time
src=Path(__file__).resolve().parent;sys.path.insert(0,str(src));import route
D=src.parent;work=D.parents[1]/'work/v4'
S=b.context.scene
def catalog():
 # Include only assets actually used by the shipped scene.
 index={p.name for p in (work/'assets').iterdir() if p.is_dir()}
 known={'cobblestone_floor_08','castle_brick_02_white','weathered_peeling_timber','white_plaster_02',S['atmosphere']+'_puresky'}
 for m in b.data.meshes:
  if m.get('ph') in index:known.add(m['ph'])
 for m in b.data.materials:
  a=m.get('asset','')
  for key in index:
   if a==key or a.startswith(key+'_'):known.add(key)
 return sorted(known)
def notes():
 heights=json.loads((work/'terrain/obere.json').read_text())
 ortho=json.loads((work/'terrain/plateau-15.json').read_text())
 citizen=json.loads((work/'ref/extras/city-pigeon.json').read_text())
 credits=[
 '雨上がりの広場　素材と出典', '',
 '街の設計、時計塔、回廊、彫刻、装飾、花、衣装の一部、動き、撮影はこのシーン用に制作。',
 '物語のための架空の場所です。地形資料の一部を加工し、街と遠景を組み合わせています。', '',
 '遠景の地表　'+ortho['credit'], ortho['terms'], ortho['reference'],'',
 '遠景の標高　'+heights['credit'],*heights['sources'],'',
 '人のベースと衣装の一部　MakeHuman Community / MPFB2 (CC0 assets)',
 'https://github.com/makehumancommunity/mpfb2/blob/'+json.loads((work/'people/tree.json').read_text())['sha']+'/LICENSE.ASSETS.md',
 'https://static.makehumancommunity.org/assets/assetpacks.html',
 'CC0 packs for local fitting',*['https://static.makehumancommunity.org/assets/assetpacks/'+p.stem+'.html' for p in sorted((work/'people').glob('*.zip'))],
 '', '鳩のベース　'+citizen.get('author','Mint')+' / City Pigeon (CC0)', citizen['url'],citizen['license'],'',
 '環境光、樹木、植物、陶器、青果、木箱、織物、石や木の表面　Poly Haven (CC0)',
 'https://polyhaven.com/license',*['https://polyhaven.com/a/'+a for a in catalog()]
 ]
 info=['雨上がりの広場　　Après la pluie','', '時計塔のある山あいの広場を、回廊から街の屋根まで巡ります。','',
 '単位はメートルです。北は＋Y、上は＋Z。中央の時計塔を座標原点とし、回廊の中心を半径60 mに置きました。',
 '人物、幟、風に動く木々と花、水流、時計はすべて通常のキーフレームとシェイプキーで動きます。',
 '撮影はタイムラインのマーカーで切り替わります。フレーム1から1050まで、毎秒24コマです。','',
 *['%04d–%04d    %s'%(q['start'],q['end'],q['title']) for q in route.sequence],'',
 'テンキー0でカメラと自由視点を切り替えます。Shift + ` でウォークナビゲーションを始め、WASDで移動します。',
 'F12で現在のコマを描画します。質感や反射を確認する場合はCyclesをお使いください。',
 '編集用の表示はソリッドです。複雑な形状と大きな内蔵素材があるため、表示環境によって操作の重さが変わります。',
 'すべての使用画像を内蔵しました。音は納品用の映像に収録しています。','',
 '遠景の地表　SWISSIMAGE ©swisstopo','地形と素材の出典は「02　Credits」を参照してください。']
 for title,lines in [('01　ご案内',info),('02　Credits',credits)]:
  text=b.data.texts.new(title);text.write('\n'.join(lines)+'\n');text.use_module=False;text.use_fake_user=True
 (D/'CREDITS.txt').write_text('\n'.join(credits)+'\n')
def pack():
 # An appended mesh can retain a weak reference to its original library.
 # Make a local datablock where appropriate to remove even those references.
 n=0
 for me in list(b.data.meshes):
  if not me.library_weak_reference or me.shape_keys:continue
  name=me.name;q=me.copy()
  if q.library_weak_reference:
   b.data.meshes.remove(q);continue
  me.user_remap(q);b.data.meshes.remove(me);q.name=name;n+=1
 print('local copies',n,flush=True)
 b.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
 b.ops.file.pack_all()
 for i,im in enumerate(b.data.images):
  if im.source!='FILE':continue
  assert im.packed_file and len(im.packed_files)==1,im.name
  orig=Path(im.filepath)
  space=im.colorspace_settings.name;size=im.packed_file.size
  key=re.sub('[^a-zA-Z0-9_.-]+','_',Path(im.name).stem).strip('_.')
  new='//surfaces/%03d-%s%s'%(i+1,key[:75] or 'image',orig.suffix.lower())
  if not im.is_property_readonly('filepath_raw') and not im.packed_files[0].is_property_readonly('filepath'):
   im.filepath_raw=new;im.packed_files[0].filepath=new
  else:
   data=im.packed_file.data
   im.unpack(method='REMOVE');im.filepath_raw=new;im.pack(data=data,data_len=len(data));del data
  assert im.packed_file and im.packed_file.size==size
  if im.colorspace_settings.name!=space:im.colorspace_settings.name=space
 assert not len(b.data.libraries)
 print('embedded',len(b.data.images),'outside',len(b.utils.blend_paths(absolute=True,packed=False,local=True)),flush=True)
def display():
 S.frame_set(1);b.context.view_layer.update();cam=S.camera
 for ob in list(S.objects):
  if ob.type=='CAMERA' and not ob.get('take'):b.data.objects.remove(ob,do_unlink=True)
  elif ob.select_get():ob.select_set(False)
 for c in list(b.data.collections):
  if not len(c.objects) and not len(c.children):b.data.collections.remove(c);continue
  if c.name.startswith('01   |'):c.name='01  /  Piazza  •  広場'
  if c.name.startswith('07   |'):c.name='07  /  Soleil  •  自然光'
 S.name='Après la pluie'
 S['design_note']='An original market square. Metres, Z up and +Y north. See the project notes and credits in the Text Editor.'
 S['director_timeline']='10 shots  /  1050 frames  /  24 fps  /  2:1'
 S['ortho_credits']='SWISSIMAGE ©swisstopo'
 for key in ('fog_start','fog_end','fade_rate'):
  if key in S:del S[key]
 b.context.view_layer.objects.active=cam;cam.select_set(True)
 for layout in b.data.screens:
  for area in layout.areas:
   if area.type=='VIEW_3D':
    view=area.spaces.active
    view.clip_start=.025;view.clip_end=24500.;view.lens=33.
    view.camera=cam;view.overlay.show_overlays=False
    view.shading.type='SOLID';view.shading.light='STUDIO';view.shading.color_type='MATERIAL'
    view.shading.show_cavity=True;view.shading.cavity_type='WORLD'
    view.shading.show_specular_highlight=True
    view.region_3d.view_perspective='CAMERA';view.region_3d.view_camera_zoom=9.
    view.region_3d.view_camera_offset=(0.,0.)
   elif area.type=='TEXT_EDITOR':
    area.spaces.active.text=b.data.texts.get('01　ご案内')
 S.sync_mode='FRAME_DROP'
 S.render.engine='CYCLES';S.render.use_persistent_data=True
 S.cycles.device='GPU';S.cycles.samples=72;S.cycles.use_denoising=True
 S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL';S.cycles.denoising_prefilter='ACCURATE'
 S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.022;S.cycles.adaptive_min_samples=8
 S.cycles.pixel_filter_type='BLACKMAN_HARRIS';S.cycles.filter_width=1.585
 S.cycles.use_animated_seed=False;S.cycles.seed=0
 S.cycles.transparent_max_bounces=18
 S.render.filepath='//frames/#####'
 S.render.image_settings.file_format='PNG';S.render.image_settings.color_depth='16';S.render.image_settings.color_mode='RGB';S.render.image_settings.compression=20
 S.render.resolution_x=3840;S.render.resolution_y=1920;S.render.resolution_percentage=100
 S.unit_settings.system='METRIC';S.unit_settings.scale_length=1.
 S.frame_set(1);b.context.view_layer.update()
 assert S.frame_end==1050 and S.camera.get('take')=='arch'
def write():
 out=Path(os.getenv('RELEASE',str(D/'04_Cloister.blend'))).resolve()
 out.parent.mkdir(parents=True,exist_ok=True)
 b.context.preferences.filepaths.save_version=0
 display();pack();notes()
 print('cameras',len(b.data.cameras),'scene',S.name,len(S.objects),'materials',len(b.data.materials),flush=True)
 print('target',out,flush=True)
 b.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False)
write()
