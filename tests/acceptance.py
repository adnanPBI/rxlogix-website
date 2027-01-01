"""Run with BROWSER pointing to Chrome or Edge. No outbound forms."""
import os,subprocess,tempfile,json,sqlite3
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
data=tempfile.mkdtemp()
port=os.getenv('PORT','4281')
base='http://127.0.0.1:'+port
env=dict(os.environ,PORT=port,DATA_DIR=data,LIVE_LEADS='no')
server=subprocess.Popen(['node','serve.mjs'],env=env)
def check(msg):print(msg,flush=True)
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  check(b.version)
  p=b.new_page(reduced_motion="reduce",viewport={'width':720,'height':450},device_scale_factor=2)
  p.set_default_timeout(12000)
  L=p.locator
  def go(k):p.goto(base+k);p.wait_for_timeout(180)
  ax=p.context.new_cdp_session(p)
  def tree():return [x.get('name',{}).get('value') for x in ax.send('Accessibility.getFullAXTree')['nodes'] if not x['ignored']]
  def tab(sel):
   for _ in range(75):
    p.keyboard.press('Tab')
    if p.evaluate('s=>document.activeElement.matches(s)',sel):
     assert p.evaluate('getComputedStyle(document.activeElement).outlineStyle!="none"')
     return
   raise AssertionError(sel)
  go('/')
  tab('.strip .demo');p.keyboard.press('Enter')
  p.wait_for_url('**/request-a-demo/')
  tab('form button.line');p.keyboard.press('Enter')
  assert any('Work email' in str(x) for x in tree())
  tab('[name=email]');p.keyboard.press('Control+a');p.keyboard.type('invalid')
  tab('form .btn');p.keyboard.press('Enter')
  expect(L('[name=email]')).to_be_focused()
  assert any('valid work email' in str(x) for x in tree())
  p.keyboard.press('Control+a');p.keyboard.type('demo@example.invalid')
  tab('form .btn');p.keyboard.press('Enter')
  p.wait_for_url('**/confirmation/')
  expect(L('main')).to_contain_text('TEST-')
  assert any('TEST-' in str(x) for x in tree())
  check('Keyboard only, 720 x 450 at 2x, visible focus, AX field, error and receipt')
  for i,name in enumerate(['implementation','technology','services']):
   go('/partners/')
   L('.partnerDesk select').select_option(str(i))
   L('.partnerDesk button').click()
   result=L('.partnerDesk [role=status]')
   expect(result).to_contain_text(name.capitalize()+' queue')
   cli=['node','partner-queue.mjs',name]
   def run(*args):return json.loads(subprocess.check_output([*cli,*args],env=env))
   rows=run()
   assert len(rows)==1 and rows[0]['ref'] in result.inner_text()
   assert run(rows[0]['ref'])==run(rows[0]['ref'])==[]
  with sqlite3.connect(data+'/requests.db') as db:
   assert db.execute('select count(*) from receipts').fetchone()==(1,)
  check('Three isolated partner queues, acknowledgements and zero extra demo requests')
  go('/events/tokyo/')
  assert '10:00 JST' in L('.sessionTiming').inner_text()
  expect(L('.sessionTiming a[href^="mailto:"]')).to_have_count(1)
  p.evaluate("Date.now=()=>Date.parse('2027-03-16T15:00Z')")
  expect(L('.sessionTiming a')).to_have_count(0)
  expect(L('.sessionTiming')).to_contain_text('Past event')
  check('Event archive removed booking at local date boundary')
  for lang in ['/','/ja/']:
   go(lang+'why-rxlogix/')
   assert L('.evidenceList a').count()>=2
   for k in ['trust','roi','build-vs-buy']:assert L('.evidencePath a[href="'+lang+k+'/"]').count()==1
   for a in L('.evidenceList a').all():
    assert p.request.get(base+a.get_attribute('href')).ok
   check(lang+' evidence and decision routes')
   for i,f in enumerate(sorted(Path('dist'+lang+'platform').glob('pv-*/index.html'))):
    path='/'+str(f.relative_to('dist'))[:-10]
    go(path)
    L('.openTour').click()
    L('.tourChoice button').last.click()
    v=L('.overviewVideo')
    v.evaluate('e=>e.play()')
    p.wait_for_function('()=>{let v=document.querySelector(".overviewVideo");return v.currentTime>0 && v.duration===72 && [...v.textTracks].some(t=>t.mode==="showing"&&t.cues?.length>=6)}')
    assert v.locator('track').count()==2 and L('.tour details p').count()==6
    assert v.evaluate('v=>[...v.textTracks].find(t=>t.mode==="showing").language')==('ja' if lang=='/ja/' else 'en')
    if i==0:p.screenshot(path='qa/overview'+port+str(len(lang))+'.png')
    p.keyboard.press('Escape')
    expect(L('.openTour')).to_be_focused()
    check(path+' 72s playing, captions, transcript, focus')
  for width in (360,768,1024,1440):
   p.set_viewport_size({'width':width,'height':900})
   for k in ['/','/platform/module-finder/','/request-a-demo/','/platform/pv-signal/','/why-rxlogix/','/events/','/partners/']:
    go(k)
    if k=='/platform/module-finder/':L('.needChoices button').first.click();expect(L('.matches article')).to_have_count(2)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,k)
   check(str(width)+'px seven templates and filter')
finally:server.terminate();server.wait()
