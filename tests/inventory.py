"""Create a migration inventory from a built site without accessing third-party sites."""
import csv,collections
from pathlib import Path
from html.parser import HTMLParser
class Scan(HTMLParser):
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a' and a.get('href','').startswith('/'):
   dest=a['href'].split('?')[0].split('#')[0]
   inbound[dest].add(route)
  if tag=='img':assert 'alt' in a,route
  if tag=='video':assert a.get('preload')=='none',route
inbound=collections.defaultdict(set)
files={('/'+str(f.relative_to('dist'))).removesuffix('index.html'):f for f in Path('dist').rglob('*') if f.is_file()}
for route,f in files.items():
 if f.name=='index.html':Scan().feed(f.read_text())
assert not set(inbound)-set(files),set(inbound)-set(files)
Path('qa').mkdir(exist_ok=True)
with open('qa/inventory.csv','w',encoding='utf-8-sig') as out:
 w=csv.writer(out)
 w.writerow(['Route','Type','Bytes','Internal referring pages','Disposition','External backlinks','Traffic'])
 for route,f in sorted(files.items()):
  w.writerow([route,f.suffix,f.stat().st_size,len(inbound[route]),'Keep','Unknown','Unknown'])
print(len(files),'files, all internal destinations available')
