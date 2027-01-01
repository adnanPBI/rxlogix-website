import json,os,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
Path("qa").mkdir(exist_ok=True)
server=subprocess.Popen(['node','serve.mjs'])
out={}
base="http://127.0.0.1:4173/"
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
  p=b.new_page();p.set_default_timeout(18000)
  L=p.locator
  def go(k):
   p.goto(base+k);p.wait_for_timeout(120)
  for k in ['','platform/architecture/','platform/pv-signal/','solutions/','solutions/animal-health/','pvone-ai/governance/','interact/','webinars/signal-detection/','company/','request-a-demo/','site-search/','ownership-costs/','ja/']:
   go(k)
   if k in ['platform/architecture/','platform/pv-signal/','interact/','pvone-ai/governance/']:p.screenshot(path='qa/'+k.strip('/').replace('/','-')+'.png',full_page=True)
   p.evaluate(Path(os.getenv('AXE','node_modules/axe-core/axe.min.js')).read_text())
   v=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(x=>[x.id,x.nodes.map(y=>y.target[0]).slice(0,5)])""")
   out[k or '/']=v;print(k,v,flush=True)
  go('platform/architecture/');L('.lane button').nth(1).click();assert L('.lane a').count()==5
  go('');L('.equation a').nth(1).click();p.wait_for_url('**/#modules');assert L('#modules').bounding_box()['y']<180
  go('platform/pv-reports/');L('.segments button').last.click();assert 'ad hoc' in L('.caseView').inner_text()
  go('ownership-costs/');L('.calc .tabs button').last.click();assert L('tbody tr').count()==5
  for n in range(4):L('.calc input').nth(n).fill('10')
  assert L('tbody tr').last.locator('td').last.inner_text()=='0'
  L('.calc input').first.fill('-1');assert L('.err').is_visible()
  go('solutions/');L('select').select_option('0');assert L('.tile').count()==2
  go('ja/solutions/medical-devices/');L('.overview .btn').click();p.wait_for_function("document.querySelector('[name=product]')?.value==='1'")
  go("innovation/");L("select").select_option("9");assert L(".article").count()==1
  go("platform/pv-datahub/");assert L(".flowDiagram a").count()==2
  assert not any(out.values()),out
  print('Interaction checks passed',flush=True)
finally:
 Path('qa/axe.json').write_text(json.dumps(out,indent=2));server.terminate()
