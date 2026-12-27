"""Isolated local journeys only. No lead, partner or tracking calls leave the fixture."""
import os,subprocess,tempfile,sqlite3,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base="http://127.0.0.1:4197"
data=tempfile.mkdtemp()
server=subprocess.Popen(["node","serve.mjs"],env={**os.environ,"PORT":"4197","DATA_DIR":data,"LIVE_LEADS":"no"})
def done(s):print(s,flush=True)
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv("BROWSER"),args=["--no-sandbox"])
  p=b.new_page(viewport={"width":720,"height":820},reduced_motion="reduce",device_scale_factor=2)
  p.set_default_timeout(18000)
  errors=[]
  p.on("pageerror",lambda e:errors.append(str(e)))
  p.add_init_script("""let events=[];window.dataLayer=events;events.push=function(x){sessionStorage.audit=JSON.stringify([...JSON.parse(sessionStorage.audit||'[]'),x]);return Array.prototype.push.call(this,x)}""")
  L=p.locator
  def go(route):p.goto(base+route);p.wait_for_timeout(200)
  go('/privacy/')
  p.get_by_role("button",name="Allow analytics").click()
  go('/')
  L('.film').click()
  p.wait_for_function("()=>document.querySelector('video')?.currentTime>0")
  L('video').evaluate('v=>{v.pause();v.currentTime=v.duration-0.25;v.play()}')
  p.wait_for_function('()=>document.querySelector("video").ended')
  assert L('video track').count()==2
  L('dialog[open] summary').click()
  expect(L('dialog[open] details p')).to_be_visible()
  p.keyboard.press("Escape")
  expect(L('.film')).to_be_focused()
  done('Film captions, transcript, playback, completion, Escape and focus')
  L('.strip .demo').click()
  p.wait_for_url('**/request-a-demo/')
  L('form button.line').first.click()
  L('[name=email]').fill('invalid')
  L('form .btn').press('Enter')
  expect(L('[name=email]')).to_be_focused()
  L('[name=email]').fill('test@example.org')
  def unavailable(route):
   if route.request.method=="POST":route.fulfill(status=503,json={})
   else:route.continue_()
  p.route('**/api/request/',unavailable)
  L('form .btn').press("Enter")
  expect(L('form .btn')).to_contain_text("Retry")
  assert "demo_submit" not in p.evaluate("sessionStorage.audit")
  p.unroute('**/api/request/',unavailable)
  sent=[]
  p.on("request",lambda req:sent.append(req.post_data_json) if req.method=="POST" and req.url.endswith('/api/request/') else None)
  L('form .btn').evaluate('e=>{e.click();e.click()}')
  p.wait_for_url('**/confirmation/')
  p.reload()
  with sqlite3.connect(data+'/requests.db') as db:
   refs=db.execute('select ref from receipts').fetchall()
   assert len(refs)==len(sent)==1 and sent[0]['source']=='/',(refs,sent)
   expect(L('main')).to_contain_text(refs[0][0])
  assert p.url==base+'/confirmation/'
  go('/platform/pv-signal/')
  events=json.loads(p.evaluate("sessionStorage.audit"))
  assert sorted(x["event"] for x in events)==sorted(["product_view","film_start","film_complete","demo_start","demo_submit"]),events
  assert all(set(x)=={'event','page','language'} for x in events)
  done("503, retry, double activation, one stored reference, homepage attribution and five consented events exactly once")
  L('.openTour').click()
  L('.transport button').click()
  L('.rail button').nth(2).click()
  expect(L('.transport span')).to_have_text('0:24')
  p.screenshot(path="qa/tour.png")
  L('.tour summary').click()
  assert L('.tour details p').count()==6
  p.keyboard.press("Escape")
  expect(L('.openTour')).to_be_focused()
  go('/leadership/')
  for card in L('.profiles .tile').all():
   card.press("Enter")
   expect(L(".profiles dialog")).to_be_visible()
   p.keyboard.press("Escape")
   expect(card).to_be_focused()
  done("Guided tour, seek, transcript and four profile dialogs with keyboard return")
  go('/partners/')
  L('.partnerDesk button').click()
  expect(L('.partnerDesk [role=status]')).to_contain_text("PARTNER-TEST-")
  with sqlite3.connect(data+'/requests.db') as db:
   for table in ['partner_tests','receipts']:assert db.execute('select count(*) from '+table).fetchone()==(1,)
  done("Isolated partner queue with no additional demo")
  go('/privacy/')
  p.get_by_role("button",name="Reject or withdraw").click()
  go('/platform/pv-reports/')
  assert p.evaluate("window.dataLayer.length")==0
  p.route('**/media/brand.mp4',lambda r:r.abort())
  go('/')
  L('.film').click()
  expect(L('dialog[open] details p')).to_be_visible()
  done("Consent withdrawal and failed video transcript fallback")
  assert not errors,errors
  b.close()
finally:server.terminate()
