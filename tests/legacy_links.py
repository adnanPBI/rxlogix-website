"""Read-only public link inventory. No authentication, query strings or form submission."""
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import requests,csv,json,re,time
host='https://rxlogix.com'
class Links(HTMLParser):
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag not in ['a','link'] or not a.get('href'):return
  u=urlsplit(urljoin(self.base,a['href']))
  if u.scheme not in ['http','https']:return
  if re.search(r'\.(pdf|xlsx?|zip|pptx?|docx?|csv)$',u.path,re.I) or a.get('hreflang','').startswith('ja') or re.search(r'(^ja\.|/ja/|/jp/|\.jp/)',u.netloc+u.path):
   self.links.add(u.scheme+'://'+u.netloc+u.path)
def visit(path):
 try:
  time.sleep(.3)
  with requests.get(host+path,timeout=22,stream=True,allow_redirects=False) as r:
   if r.status_code!=200:return [path,r.status_code,r.headers.get('Location','').split('?')[0],[]]
   if 'pdf' in r.headers.get('Content-Type',''):return [path,200,'PDF' if next(r.iter_content(5))==b'%PDF-' else 'Check',[]]
   a=Links();a.links=set();a.base=host+path;a.feed(r.content.decode('utf8','replace'))
   return [path,r.status_code,'HTML',sorted(a.links)]
 except Exception as e:return [path,0,type(e).__name__,[]]
rows=[r['Path'] for r in csv.DictReader(open('qa/migration.csv',encoding='utf-8-sig')) if r['Origin']=='Sitemap']
assert all(re.fullmatch(r'/[a-zA-Z0-9%_./-]*',p) and not p.startswith('//') for p in rows)
with ThreadPoolExecutor(5) as pool,open('qa/legacy.jsonl','w') as f:
 for row in pool.map(visit,rows+['/ja/','/jp/']):
  print(json.dumps(row),file=f,flush=True)
 links={u[len(host):] for r in Path('qa/legacy.jsonl').read_text().splitlines() for u in json.loads(r)[3] if u.startswith(host+'/') and u.endswith('.pdf')}
 for row in pool.map(visit,sorted(links)):print(json.dumps(row),file=f,flush=True)
