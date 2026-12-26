import requests,concurrent.futures,json,sys,re,time
from pathlib import Path
base='https://rxlogix-website.onrender.com/'
def visit(f):
 k=str(f.relative_to('dist'))[:-10]
 for attempt in range(2):
  try:
   t=time.monotonic();r=requests.get(base+k,timeout=45);s=r.content.decode()
   ok=r.status_code==200 and s.count('<h1')==1 and ('lang="ja"' if k.startswith('ja/') else 'lang="en"') in s and ('href="'+base+k+'"') in s
   if ok or attempt:return [k or '/',r.status_code,ok,round(time.monotonic()-t,2)]
  except Exception as e:
   if attempt:return [k,0,False,str(e)]
with concurrent.futures.ThreadPoolExecutor(8) as pool:
 data=list(pool.map(visit,sorted(Path('dist').rglob('index.html'))))
print(len(data),[r for r in data if not r[2]][:8]);Path(sys.argv[1]).write_text(json.dumps(data,indent=1))
