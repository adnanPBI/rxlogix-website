"""Run on a clean scratch checkout only, as this exercises publication."""
import requests,os,secrets,subprocess,time,re
from pathlib import Path
assert not Path('.editor').exists() and Path('src/approved.json').read_text().strip()=='{}'
a=secrets.token_hex(20);b=secrets.token_hex(20)
base='http://127.0.0.1:4180'
p=subprocess.Popen(['node','editor.mjs'],env={**os.environ,'EDITOR_KEY':a,'REVIEWER_KEY':b})
try:
 time.sleep(.6)
 def post(w,**data):
  return requests.post(base,headers={'Origin':base},auth=('writer',a) if w else ('reviewer',b),data=data,timeout=15)
 assert requests.get(base).status_code==401
 r=post(True,act='draft',en='A test phrase',ja='テストです',source='Test')
 assert r.ok
 id=re.search('name=id value="([^"]+)"',r.text)[1]
 assert post(True,act='submit',id=id).ok
 assert post(True,act='approve',id=id).status_code==403
 assert post(False,act='approve',id=id).ok
 assert 'A test phrase' in Path('dist/index.html').read_text()
 assert post(False,act='restore',id=id).ok
 print('Editor workflow passed')
finally:p.terminate()
