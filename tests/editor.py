"""Run on a clean scratch checkout only, as this exercises publication."""
import requests,os,secrets,subprocess,time,re
from pathlib import Path
assert not Path('.editor').exists() and Path('src/approved.json').read_text().strip()=='{}'
a=secrets.token_hex(20);b=secrets.token_hex(20)
base='http://127.0.0.1:4180'
p=subprocess.Popen(['node','editor.mjs'],env={**os.environ,'EDITOR_KEY':a,'REVIEWER_KEY':b})
try:
 for _ in range(100):
  try:
   if requests.get(base,timeout=1).status_code==401: break
  except requests.ConnectionError: time.sleep(.15)
 def post(w,**data):
  return requests.post(base,headers={"Origin":base.split("?")[0]},auth=('writer',a) if w else ('reviewer',b),data=data,timeout=45)
 assert requests.get(base).status_code==401
 r=post(True,act='draft',en='A test phrase',ja='テストです',source='Test')
 assert r.ok
 id=re.search('name=id value="([^"]+)"',r.text)[1]
 assert post(True,act='submit',id=id).ok
 assert post(True,act='approve',id=id).status_code==403
 assert post(False,act='approve',id=id).ok
 assert 'A test phrase' in Path('dist/index.html').read_text()
 assert post(False,act='restore',id=id).ok
 base+="?key=webinar"
 def session(title):
  draft=post(True,act="draft",slug="test-signal",en=title,ja="研修",speaker="Sample speaker",starts="2031-02-01T10:00",ends="2031-02-01T11:00",registration="https://rxlogix.com/test/",domain="0",product="9",source="Test fixture",replay="signal")
  assert draft.ok,draft.text[:100]
  version=re.search('name=id value="([^"]+)"',draft.text)[1]
  assert title not in Path("dist/client.js").read_text()
  assert post(True,act="submit",id=version).ok
  assert post(False,act="approve",id=version).ok
  assert title in Path("dist/webinars/test-signal/index.html").read_text()
  return version
 original=session("Signal training")
 session("Updated training")
 assert post(False,act="restore",id=original).ok
 assert "Signal training" in Path("dist/webinars/test-signal/index.html").read_text()
 base="http://127.0.0.1:4180?key=evidence"
 fields=dict(act="draft",en="Fictional measurement",ja="テスト指標",slug="test-only",scope="Demo only",source="https://example.org/test",value="17",unit="days",baseline="internal baseline marker",rights="private permission marker",calculation="test arithmetic")
 assert post(True,**fields,expiry="2020-01-01").status_code==422
 d=post(True,**fields,expiry="2035-01-01")
 assert d.ok
 v=re.search('name=id value="([^"]+)"',d.text)[1]
 assert post(True,act="submit",id=v).ok
 assert post(True,act="approve",id=v).status_code==403
 assert "Fictional measurement" not in Path("dist/client.js").read_text()
 assert post(False,act="approve",id=v).ok
 assert "Fictional measurement" in Path("dist/index.html").read_text()
 assert "permission marker" not in Path("dist/client.js").read_text()
 print('Editor workflow passed')
finally:p.terminate()
