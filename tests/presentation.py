"""Capture the built website and verify first-click destinations without network submissions."""
import os,subprocess,tempfile
from playwright.sync_api import sync_playwright
from pathlib import Path
Path("qa").mkdir(exist_ok=True)
base='http://127.0.0.1:4249'
server=subprocess.Popen(['node','serve.mjs'],env={**os.environ,'DATA_DIR':tempfile.mkdtemp(),'LIVE_LEADS':'no','PORT':'4249'})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  p=b.new_page(reduced_motion='reduce')
  errors=[]
  p.on('pageerror',lambda err:errors.append(str(err)))
  for w in (1440,390):
   p.set_viewport_size(dict(width=w,height=900 if w==1440 else 844))
   for k in ['','platform/pv-signal/','why-rxlogix/','leadership/','contact/','careers/','webinars/']:
    p.goto(base+'/'+k)
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(250)
    if k=='leadership/':p.locator('.profiles .tile').first.click();p.wait_for_selector('.profiles dialog[open] p')
    if k=='careers/':assert p.locator('.grid .tile').count()==2
    if k=='webinars/':assert p.locator('.watchNow').is_visible()
    if k=='contact/':
     assert p.locator('.contactRoute a').evaluate_all('links=>links.map(a=>a.getAttribute("href"))')==['/request-a-demo/','mailto:sales@rxlogix.com','https://rxlogix.com/cloud-operations/support-help-desk/','/careers/','/partners/','/safety-reporting/','/locations/']
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path='qa/'+(k.strip('/').replace('/','-') or 'home')+str(w)+'.png')
    if not k:
     assert len(p.locator('h1').inner_text().split())<=10
     p.evaluate("document.querySelectorAll('img').forEach(img=>img.loading='eager')")
     p.wait_for_timeout(500)
     p.screenshot(path='qa/'+('desktop' if w==1440 else 'mobile')+'.png',full_page=True)
  assert not errors,errors
  print("Both viewports and destinations passed")
finally:server.terminate()
