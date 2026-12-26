"""Check generated bilingual pages using a local, isolated preview."""
import os,json,subprocess,tempfile,time
from pathlib import Path
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:4189'
server=subprocess.Popen(['node','serve.mjs'],env={**os.environ,'PORT':'4189','LIVE_LEADS':'no','DATA_DIR':tempfile.mkdtemp()})
issues=[];pages=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  p=b.new_page(reduced_motion="reduce")
  p.on('pageerror',lambda e:issues.append([k,str(e)]))
  for f in sorted(Path('dist').rglob('index.html')):
   k='/'+str(f.relative_to('dist'))[:-10]
   p.goto(base+k,wait_until='load')
   for w in [360,768,1024,1440,390]:
    p.set_viewport_size({'width':w,'height':844 if w==390 else 900})
    v=p.evaluate('''()=>{const c=document.querySelector(".overview .btn");return [document.documentElement.scrollWidth, c?.getBoundingClientRect().bottom||0]}''')
    if v[0]>w or (w in [390,1440] and v[1]>(844 if w==390 else 900)): issues.append([k,w,v])
   data=p.evaluate('''()=>({links:[...document.links].filter(a=>a.origin===location.origin).map(a=>a.pathname),words:Math.max(0,...[...document.querySelectorAll("main p")].map(x=>x.innerText.trim().split(/ +/).length)),icons:[...document.querySelectorAll("use")].map(e=>e.getAttribute("href")).filter(Boolean)})''')
   for u in set(data['links']):
    dest=Path('dist'+u)
    if not (dest/'index.html').exists() and not dest.is_file():issues.append([k,u])
   if not k.startswith('/ja/') and data['words']>30:issues.append([k,'words',data['words']])
   for sym in set(data['icons']):
    if sym.split('#')[-1] not in Path('dist/icons.svg').read_text():issues.append([k,sym])
   pages.append([k,len(data['links']),data['words']])
  print(len(pages),len(issues),issues[:16])
finally:
 server.terminate();Path('qa').mkdir(exist_ok=True);Path('qa/layout.json').write_text(json.dumps(dict(pages=pages,issues=issues),indent=2))
assert not issues
