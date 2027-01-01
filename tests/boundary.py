"""Use a disposable copy and an expiring resource. No public calls."""
import json,shutil,subprocess,tempfile,time,os
from datetime import datetime,timezone,timedelta
from pathlib import Path
import requests
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:4293'
with tempfile.TemporaryDirectory() as folder:
 work=Path(folder)
 for d in ['src','api','lib','public']:shutil.copytree(d,work/d)
 for f in ['package.json','serve.mjs','build.mjs']:shutil.copy(f,work/f)
 (work/'node_modules').symlink_to(Path('node_modules').resolve())
 def stamp(s):return (datetime.now(timezone.utc)+timedelta(seconds=s)).isoformat(timespec='seconds').replace('+00:00','Z')
 schedule=work/'src/schedule.json'
 rules=json.loads(schedule.read_text())
 rules['insights/follow-up']['until']=stamp(15)
 schedule.write_text(json.dumps(rules))
 approved={'session.qa-only':dict(slug='qa-only',title='Session fixture|テスト',speaker='Example',start=stamp(4),end=stamp(15),product=9,domain=0,link='https://rxlogix.com/test/',replay=True,media="replay-qa-only",transcript="Example session|テスト録画")}
 for suffix in ['.mp4','0.vtt','1.vtt']:shutil.copy(work/('public/media/signal'+suffix),work/('public/media/replay-qa-only'+suffix))
 (work/'src/approved.json').write_text(json.dumps(approved))
 subprocess.run(['node','build.mjs'],cwd=work,check=True)
 proc=subprocess.Popen(['node','serve.mjs'],cwd=work,env={**os.environ,'LIVE_LEADS':'no','PORT':'4293','DATA_DIR':folder})
 try:
  with sync_playwright() as pw:
   b=pw.chromium.launch(executable_path=os.getenv('BROWSER'),args=['--no-sandbox'])
   page=b.new_page();page.set_default_timeout(7000)
   url=base+'/webinars/qa-only/'
   page.goto(url)
   assert page.locator('a[href="https://rxlogix.com/test/"]').count()==1
   assert requests.get(base+'/insights/follow-up/').status_code==200
   assert requests.get(base+'/ja/platform/pv-signal?ref=test',allow_redirects=False).headers['Location']=='/ja/platform/pv-signal/?ref=test'
   page.wait_for_selector('video',timeout=24000)
   assert page.locator('video track').count()==2 and page.locator('a[href="https://rxlogix.com/test/"]').count()==0
   for i in range(35):
    if requests.get(base+'/insights/follow-up/').status_code==404:break
    time.sleep(.4)
   assert requests.get(base+'/ja/insights/follow-up/').status_code==404
   assert 'A better follow-up question' not in requests.get(base+'/client.js').text
   page.reload();page.wait_for_selector('video');page.locator('video').evaluate('v=>v.play()')
   page.wait_for_function('document.querySelector("video").currentTime>0')
   assert 'Example session' in page.locator('.media details').text_content()
   page.goto(base+'/ja/webinars/qa-only/')
   assert 'テスト録画' in page.locator('.media details').text_content()
   print('Synthetic transition passed. Registration closed, captioned replay playing, expired routes removed in both languages, public catalog refreshed.')
 finally:proc.terminate();proc.wait()
