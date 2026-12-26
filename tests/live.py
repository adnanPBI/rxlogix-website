"""Verify the public submission. Only test-mode POSTs using synthetic data."""
import requests,uuid,concurrent.futures,json,os
from pathlib import Path
host=os.environ['BASE'].rstrip('/')
paths=['/','/ja/','/healthz','/platform/module-finder/','/ja/platform/module-finder/','/platform/pv-reports/','/platform/pv-signal/','/ja/solutions/human-health/','/webinars/signal-detection/','/request-a-demo/','/site-search/','/media/hero.webp','/media/brand.mp4','/client.js','/style.css','/icons.svg','/ja/not-a-real-page/']
def test(p):
 try:
  r=requests.get(host+p,timeout=45)
  if p.endswith('/'):assert '<h1' in r.text and ('lang="ja"' if p.startswith('/ja/') else 'lang="en"') in r.text
  if p=='/healthz':assert r.text=='OK'
  if p=='/client.js':assert r.content==Path('dist/client.js').read_bytes(),'Client build differs'
  return (p,r.status_code,len(r.content))
 except Exception as e:return (p,str(e),0)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:results=list(pool.map(test,paths))
print(results,flush=True)
endpoint=host+'/api/request/'
assert requests.get(endpoint,timeout=20).json()['live'] is False
row=dict(id=str(uuid.uuid4()),country='JP',product='9',locale='ja',live=False)
refs=[]
for i in range(2):
 r=requests.post(endpoint,json=row,timeout=25,headers={'Origin':host})
 print(r.status_code,r.text[:160],flush=True)
 refs.append(r.json()['reference'])
assert refs[0]==refs[1] and refs[0].startswith('TEST-')
assert requests.post(endpoint,json={**row,'product':'42'},timeout=25).status_code==422
Path('qa').mkdir(exist_ok=True)
Path('qa/live.json').write_text(json.dumps(dict(host=host,checks=results,same_reference=True,invalid_rejected=True),indent=2))
assert all(v[1]==(404 if 'not-a-real' in v[0] else 200) for v in results)
