import os,subprocess,time,json
from playwright.sync_api import sync_playwright
from pathlib import Path
os.makedirs('qa',exist_ok=True)
base=os.getenv('BASE','http://127.0.0.1:4173')
server=None
if '127.0.0.1' in base:server=subprocess.Popen(['node','serve.mjs'])
problems=[]; checks=[]
def check(s,v):
 print(s,v,flush=True)
 if not v:problems.append(s)
 else:checks.append(s)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  p=b.new_page(viewport=dict(width=1440,height=900))
  p.set_default_timeout(15000)
  p.on('pageerror',lambda e:problems.append(str(e)))
  p.on('console',lambda s: print(s.text[:100]) if s.type=='error' else None)
  def go(path=''):
   resp=p.goto(base+'/'+path);p.wait_for_timeout(180)
   return resp.status
  L=p.locator
  go()
  p.wait_for_timeout(550)
  p.screenshot(path='qa/desktop.png',full_page=True)
  L('nav button').first.click()
  check('14 products in menu',L('.menuGrid a').count()==15)
  p.keyboard.press('Escape')
  check('escape',not L('.menuGrid').count())
  L('.film').click()
  p.wait_for_timeout(900)
  check('film plays',L('video').evaluate('v=>v.currentTime>0'))
  p.keyboard.press('Escape')
  L('.slideNav>button').last.click()
  check('slide 2','Human' in L('h1').inner_text())
  L('.ai .actions button').nth(1).click()
  L('.ai input').fill('Edited');L('.ai form button').click()
  check('review', 'Edited' in L('.ai').inner_text())
  go('site-search/')
  for s in ['PV Reprots','PVR','aggregate reporting','PVCM']:
   L('input').fill(s)
   check(s,L('.list a').first.inner_text()==('PV Reports' if s!='PVCM' else 'PV Case Management'))
  go('platform/')
  for i,n in enumerate([4,5,4,1,14]):
   L('.tabs button').nth((i+1)%5).click()
   check('module count '+str(n),L('.tile').count()==n)
  go('webinars/')
  L('select').first.select_option('4')
  check('filter',L('.article').count()==1)
  L('.article').first.click();p.go_back();p.wait_for_timeout(350)
  check('restore',L('.article').count()==1 and L('select').first.input_value()=='4')
  go('webinars/signal-detection/')
  L('video').evaluate('v=>v.play()')
  p.wait_for_timeout(350);check('signal playback',L('video').evaluate('v=>v.currentTime>0'))
  go('roi/');check('ROI','50%' in L('.calc').inner_text())
  L('.calc input').last.fill('0');check('zero cost','Unavailable' in L('.calc').inner_text())
  for w,h in [(320,720),(360,740),(390,844),(768,1024),(1024,820),(1440,900)]:
   p.set_viewport_size(dict(width=w,height=h));go();p.wait_for_timeout(550)
   p.screenshot(path=f'qa/hero{w}.png')
   if w==390:p.screenshot(path='qa/mobile.png',full_page=True)
   L('button.mobile' if w<=1020 else 'nav button').first.click()
   L('.menuGrid a[href="/platform/pv-signal/"]').click()
   check('two actions to PV Signal '+str(w),L('h1').inner_text()=='PV Signal')
   L('.overview .btn').click()
   p.wait_for_function("document.querySelector('[name=product]')?.value==='9'")
   check('context '+str(w),L('[name=product]').input_value()=='9')
   if w==390:
    L('form button.line').click();L('[name=email]').fill('bad');L('form .btn').click()
    check('focus',p.evaluate('document.activeElement.name')=='email')
    L('[name=email]').fill('test@example.org');L('form .btn').click()
    p.wait_for_timeout(500)
    check('test receipt','TEST-' in L('main').inner_text())
    p.reload();p.wait_for_function("document.querySelector('main').innerText.includes('TEST-')");check('receipt persists','TEST-' in L('main').inner_text())
  check('404',go('ja/missing/')==404)
  for w in [360,1440]:
   p.set_viewport_size(dict(width=w,height=844))
   for f in sorted(Path('dist').rglob('index.html')):
    key=str(f.relative_to('dist'))[:-10]
    r=p.goto(base+'/'+key, wait_until='domcontentloaded', timeout=25000)
    p.wait_for_function('Array.from(document.images).every(i=>i.loading==="lazy" || i.complete)', timeout=15000)
    v=p.evaluate('''()=>[document.body.scrollWidth,document.querySelectorAll("h1").length,Array.from(document.images).filter(i=>i.loading!=="lazy"&&!i.naturalWidth).length]''')
    if v!=[w,1,0] or r.status!=200:problems.append([key,w,v,r.status])
  check('all 130 bilingual routes at both 360 and 1440', not problems)
  b.close()
finally:
 if server:server.terminate()
 print('problems',problems)
 json.dump(dict(passed=checks,problems=problems),open('qa/browser.json','w'),indent=2)
assert not problems
