"""Reconcile saved sitemap XMLs with the local build. Optional private STATS CSV fields path,backlinks,visits."""
import csv,sys,os,subprocess,json,tempfile,time,requests
from urllib.parse import urlsplit
from xml.etree.ElementTree import parse
from pathlib import Path
from collections import Counter
m=json.load(open('.redirect-map.json'))
routes=set(m['keep']);aliases=m['aliases']
old={urlsplit(loc.text).path for f in sys.argv[1:] for loc in parse(f).findall('{*}url/{*}loc') if urlsplit(loc.text).hostname=='rxlogix.com'}
if not sys.argv[1:]:
 old={r['Path'] for r in csv.DictReader(open('qa/migration.csv',encoding='utf-8-sig')) if r['Origin']=='Sitemap'}
stats={r['path']:r for r in csv.DictReader(open(os.environ['STATS'],encoding='utf-8-sig'))} if os.getenv('STATS') else {}
out=[];base='http://127.0.0.1:4288'
proc=subprocess.Popen(['node','serve.mjs'],env=dict(os.environ,PORT='4288',DATA_DIR=tempfile.mkdtemp(),LIVE_LEADS='no'))
try:
 for _ in range(60):
  try:
   if requests.get(base+'/healthz').ok:break
  except requests.ConnectionError:time.sleep(.1)
 client=requests.Session()
 for u in sorted(old|routes|set(stats)|set(aliases)|{'/checklist0.txt','/checklist1.txt','/platform/pv-signal','/ja/platform/pv-signal'}):
  if not u.startswith('/') or u.startswith('//') or '?' in u or '#' in u:raise ValueError('Use public paths only')
  target=aliases.get(u,u+'/' if u+'/' in routes else u)
  observed='Not mapped'
  if target in routes or u.startswith('/checklist'):
   res=client.get(base+u,allow_redirects=False)
   if target!=u:
    assert res.status_code in [301,308] and res.headers['Location']==target
    observed=str(res.status_code)+' → '
    res=client.get(base+target,allow_redirects=False)
   else:observed=''
   assert res.status_code==200 and res.content,(u,res.status_code)
   observed+=str(res.status_code)
   decision='Redirect in preview' if u!=target else 'Keep'
  else:
   target=''
   decision='Keep on original site'
  row=stats.get(u,{})
  def num(key):return int(row[key]) if row.get(key) else 'Unknown'
  out.append([u,'Sitemap' if u in old else 'Other',decision,target,observed,num('backlinks'),num('visits')])
 print(len(out),Counter(r[2] for r in out if r[1]=='Sitemap'))
 with open('qa/migration.csv','w',encoding='utf-8-sig') as f:
  w=csv.writer(f);w.writerow(['Path','Origin','Proposed disposition','Preview destination','Local HTTP','Backlinks','Visits']);w.writerows(out)
finally:proc.terminate();proc.wait()
