"""Read-only UX checks using built routes and a disposable local server."""
import os,subprocess,tempfile,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base='http://127.0.0.1:4198/'
server=subprocess.Popen(['node','serve.mjs'],env={**os.environ,'PORT':'4198','DATA_DIR':tempfile.mkdtemp(),'LIVE_LEADS':'no'})
out={}
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  p=b.new_page(reduced_motion="reduce")
  p.set_default_timeout(18000)
  L=p.locator
  for lang in ['','ja/']:
   p.set_viewport_size(dict(width=1440,height=900))
   p.goto(base+lang)
   if not lang:assert len(L("h1").inner_text().split())<=10
   L('nav button').nth(3).click()
   L('nav .panel a[href$="/webinars/"]').click()
   expect(p).to_have_url(base+lang+'webinars/')
   expect(L('.watchNow')).to_be_visible()
   for route in ['company','contact','privacy','leadership','partners','careers','locations','pvone-ai/agents','insights/reporting-window','podcasts/reporting-questions','events','publications','trust','platform/module-finder']:
    p.goto(base+lang+route+'/')
    p.evaluate(Path(os.getenv("AXE","node_modules/axe-core/axe.min.js")).read_text())
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target])""")
    out[lang+route]=issues
    if issues: print(lang,route,issues,flush=True)
   for f in sorted(Path('dist/'+lang+'platform').glob('pv-*/index.html')):
    route=str(f.relative_to('dist'))[:-10]
    p.goto(base+route)
    for width,height in [(390,844),(1440,900)]:
     p.set_viewport_size(dict(width=width,height=height))
     for sel in ['.overview h1','.overview p','.overview .demo']:
      rect=L(sel).first.bounding_box()
      assert rect['y']+rect['height']<height,(route,width,sel,rect)
    assert L('.tour details p').count()==6
    for e in L('main details:not(.tour details) summary').all():
     e.click()
     top=e.bounding_box()['y']
     assert 0<=top<900
     e.click()
     assert abs(e.bounding_box()['y']-top)<3
    print(route,'fold, tour and expandable copy passed',flush=True)
   for f in sorted(Path("dist/"+lang+"solutions").glob('*/index.html')):
    route=str(f.relative_to('dist'))[:-10]
    p.goto(base+route)
    L('main .list a[href*="/platform/"]').first.click()
    p.wait_for_url('**/platform/pv-*/')
    p.go_back()
    expect(p).to_have_url(base+route)
    print(route,'domain to product and back passed',flush=True)
  assert not any(out.values()),out
  b.close()
finally:
 Path("qa/extra-axe.json").write_text(json.dumps(out))
 server.terminate()
