"""Branded desktop, real profile zoom and touch-emulated test journeys on a preview."""
import json,time,os,math,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('PREVIEW_URL','https://rxlogix-website.onrender.com')
def report(*s):print(*s,flush=True)
def go(p,k):
 for delay in [2,5,12,20]:
  try:
   res=p.goto(base+k,timeout=65000)
   if res.status==200:
    expect(p.locator('html')).to_have_attribute('data-hydrated','true',timeout=25000)
    return
  except Exception:pass
  time.sleep(delay)
 raise RuntimeError('Unavailable '+k)
def demo(p):
 go(p,'/request-a-demo/')
 assert p.request.get(base+'/api/request/').json()['live'] is False
 p.locator('form button.line').click()
 expect(p.locator('.formStatus')).to_contain_text('Sample details')
 p.locator('[name=email]').fill('wrong')
 p.locator('form .btn').click()
 email=p.locator('[name=email]')
 expect(email).to_be_focused()
 assert email.evaluate('e=>e.getBoundingClientRect().top>=document.querySelector("header").getBoundingClientRect().bottom')
 email.fill('demo@example.invalid')
 p.locator('form .btn').click()
 p.wait_for_url('**/confirmation/')
 expect(p.locator('.receiptCode')).to_contain_text('TEST-')
def matrix(p,w,touch):
 p.set_viewport_size(dict(width=w,height=844))
 def hit(e):e.tap() if touch else e.click()
 go(p,'/')
 L=p.locator
 mobile=L('.mobile').is_visible()
 btn=L('.mobile') if mobile else L('nav button').first
 hit(btn)
 expect(btn).to_have_attribute('aria-expanded','true')
 target=L('.drawer' if mobile else 'nav .panel')
 expect(target).to_be_visible()
 hit(target.locator('a[href="/platform/pv-signal/"]').first)
 p.wait_for_url('**/platform/pv-signal/')
 expect(p.locator('html')).to_have_attribute('data-hydrated','true',timeout=25000)
 expect(L('.openTour')).to_be_enabled(timeout=20000)
 hit(L('.openTour'))
 expect(L('.tour')).to_be_visible(timeout=20000)
 hit(L('.tourChoice button').last)
 L('.overviewVideo').evaluate('v=>v.play()')
 for _ in range(50):
  if L('.overviewVideo').evaluate('v=>v.currentTime>0'):break
  p.wait_for_timeout(200)
 else:raise AssertionError('video did not advance')
 p.keyboard.press('Escape')
 go(p,'/platform/module-finder/')
 hit(L('.needChoices button').first)
 expect(L('.matches article')).to_have_count(2)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 demo(p)
 report('PASS',w,'navigation playback filter form')
def zoom(w,channel):
 with tempfile.TemporaryDirectory() as folder:
  d=Path(folder)/'Default';d.mkdir()
  (d/'Preferences').write_text(json.dumps({'partition':{'default_zoom_level':{'x':math.log(2,1.2)}}}))
  c=w.chromium.launch_persistent_context(folder,channel=channel,headless=True,no_viewport=True,args=['--window-size=1440,900'])
  try:
   p=c.pages[0];go(p,'/')
   report('zoom metrics',p.evaluate('[outerWidth,innerWidth,devicePixelRatio]'))
   assert p.evaluate('Math.abs(outerWidth/innerWidth-2)<0.08 && Math.abs(devicePixelRatio-2)<0.02')
   def tab(s):
    for _ in range(70):
     p.keyboard.press('Tab')
     if p.evaluate('s=>document.activeElement.matches(s)',s):return
    raise AssertionError(s)
   tab('.mobile');p.keyboard.press('Enter');expect(p.locator('.drawer')).to_be_visible()
   p.keyboard.press('Escape');tab('.strip .demo');p.keyboard.press('Enter')
   p.wait_for_url('**/request-a-demo/')
   assert p.request.get(base+'/api/request/').json()['live'] is False
   tab('form button.line');p.keyboard.press('Enter')
   tab('[name=email]');p.keyboard.press('Control+a');p.keyboard.type('invalid')
   tab('form .btn');p.keyboard.press('Enter')
   expect(p.locator('[name=email]')).to_be_focused()
   p.keyboard.press('Control+a');p.keyboard.type('demo@example.invalid')
   tab('form .btn');p.keyboard.press('Enter')
   expect(p.locator('.receiptCode')).to_contain_text('TEST-',timeout=30000)
   report('PASS 200% keyboard')
  finally:c.close()
with sync_playwright() as w:
 for channel in os.getenv('CHANNELS','chrome,msedge').split(','):
  try:
   if channel in ['chrome','msedge']:
    try:zoom(w,channel)
    except Exception as e:report(channel,'zoom incomplete',str(e)[:120])
   touch=channel in ['webkit','android-emulated']
   b=w.webkit.launch() if channel=='webkit' else w.firefox.launch() if channel=='firefox' else w.chromium.launch(executable_path=os.getenv('BROWSER')) if touch else w.chromium.launch(channel=channel)
   report(channel,b.version)
   for width in [360,768,1024,1440]:
    p=b.new_page(has_touch=touch,is_mobile=touch,reduced_motion='reduce')
    try:matrix(p,width,touch)
    except Exception as e:report('FAIL',width,str(e)[:700])
    finally:p.close()
   b.close()
  except Exception as e:report('Unavailable',channel,str(e)[:700])
