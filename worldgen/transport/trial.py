from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,subprocess,sys,json
root=Path(__file__).resolve().parents[2]
old=root/sys.argv[1]/'world'
test=root/'worldgen/transport/ultra';test.mkdir(exist_ok=True)
def work(k):
    name=old/(k+'.bin')
    raw=subprocess.check_output(['zstd','-qdc',name])
    tag=hashlib.sha256(raw).hexdigest()
    path=test/(tag+'.zst')
    if not path.is_file():
        data=subprocess.check_output(['zstd','--ultra','-22','-q','--zstd=wlog=23','-T1','--stream-size='+str(len(raw)),'-c'],input=raw)
        assert subprocess.check_output(['zstd','-qdc'],input=data)==raw
        path.write_bytes(data)
    delta=name.stat().st_size-path.stat().st_size
    print(k,delta,flush=True)
    return max(0,delta)
keys='core detail close villages landscape catalogue parameters groves'.split()
with ThreadPoolExecutor(3) as pool:print('saved',sum(pool.map(work,keys)))

