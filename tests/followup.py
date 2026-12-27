"""42-item release QA: no external submission; isolated data directory.
Browser engines are independently reported, never treated as physical devices."""
import os,time,subprocess,tempfile,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
port=os.environ.get("QA_PORT","4217")
base="http://127.0.0.1:"+port
server=subprocess.Popen(["node","serve.mjs"],env={**os.environ,"PORT":port,"DATA_DIR":tempfile.mkdtemp(),"LIVE_LEADS":"no"},stdout=subprocess.DEVNULL)
reports={};Path("qa").mkdir(exist_ok=True)
domains=["human-health","animal-health","medical-devices","cosmetovigilance","product-safety-complaints","medical-affairs","medical-inquiries","medication-errors"]
products=[0,0,1,9,6,11,3,4]
try:
 with sync_playwright() as w:
  for engine in os.environ.get("ENGINES","chromium,firefox,webkit").split(","):
   record={"version":None,"checks":0,"failures":[],"blocked":None}
   reports[engine]=record
   try:
    browser=getattr(w,engine).launch(executable_path=os.environ.get("BROWSER") if engine=="chromium" else None,args=["--no-sandbox"] if engine=="chromium" else [])
   except Exception as e:
    record["blocked"]=str(e)[:1200];print(engine,"unavailable",record["blocked"],flush=True);continue
   record["version"]=browser.version
   p=browser.new_page(reduced_motion="reduce",viewport={"width":1440,"height":900})
   p.set_default_timeout(7000);errors=[]
   p.on("pageerror",lambda e:errors.append(str(e)))
   try:
    for lang in ["","ja/"]:
     root=f"{base}/{lang}"
     for d,slug in enumerate(domains):
      p.goto(root+"solutions/"+slug+"/")
      steps=p.locator(".scenarioSteps button")
      expect(steps).to_have_count(3)
      values=[]
      for k in range(3):
       steps.nth(k).click();expect(steps.nth(k)).to_have_attribute("aria-pressed","true")
       values.append(p.locator(".scenarioBody h3").inner_text())
      assert len(set(values))==3
      p.locator(".marketCard select").select_option("JP")
      p.locator(".marketCard .btn").click()
      expect(p.locator("select[name=product]")).to_have_value(str(products[d]))
      expect(p.locator("select[name=country]")).to_have_value("JP")
      assert "domain="+str(d) in p.url
      p.go_back();expect(p.locator(".domainScenario")).to_be_visible()
      record["checks"]+=1
      print(engine,lang,slug,"domain journey passed",flush=True)
     p.goto(root+"platform/pv-signal/")
     p.locator(".openTour").click();expect(p.locator(".tour")).to_be_visible()
     p.locator(".rail button").nth(4).click();expect(p.locator(".transport span")).to_have_text("0:48")
     p.keyboard.press("Escape");expect(p.locator(".openTour")).to_be_focused()
     record["checks"]+=1
     p.goto(root+"platform/module-finder/");p.locator(".needChoices button").first.click();expect(p.locator(".matches article")).to_have_count(2);record["checks"]+=1
     p.goto(root+"contact/");expect(p.locator(".contactRoute")).to_have_count(6)
     p.locator(".contactRoute").nth(4).locator("a").click();assert p.url.endswith("safety-reporting/") and p.locator("form").count()==0;record["checks"]+=1
     p.goto(root+"privacy/");p.locator("#choices + .actions button").first.click();assert p.evaluate("localStorage.rxConsent")== "yes"
     assert p.evaluate("Number(localStorage.rxConsentAt)>0")
     p.locator("#choices + .actions button").last.click();assert p.evaluate("localStorage.rxConsent")== "no";record["checks"]+=1
     p.goto(root+"request-a-demo/");p.locator("form .btn").click();assert p.locator('[aria-invalid=true]').count()>0;record["checks"]+=1
     for route in ["","platform/","platform/pv-signal/","solutions/human-health/","contact/","pvone-ai/agents/","webinars/","request-a-demo/","privacy/"]:
      p.goto(root+route)
      for width in [360,768,1024,1440]:
       p.set_viewport_size({"width":width,"height":900})
       assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(engine,lang,route,width)
       record["checks"]+=1
      if os.environ.get("QA_SCREENSHOTS")=="yes" and engine=="chromium" and not lang and route in ["","solutions/human-health/","contact/","platform/pv-signal/"]:
       p.screenshot(path="qa/"+(route.replace("/","-").strip("-") or "home")+"-1440.png",full_page=False,timeout=45000)
       p.set_viewport_size({"width":390,"height":844})
       p.screenshot(path="qa/"+(route.replace("/","-").strip("-") or "home")+"-390.png",full_page=False,timeout=45000)
      p.set_viewport_size({"width":1440,"height":900})
     # 200% text reflow approximation, not physical browser zoom or screen reader.
     p.goto(root+"request-a-demo/");p.set_viewport_size({"width":720,"height":900});p.evaluate("document.documentElement.style.fontSize='200%'")
     assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(engine,lang,"reflow");record["checks"]+=1
     p.set_viewport_size({"width":1440,"height":900})
    assert not errors,errors
   except Exception as e:
    record["failures"].append(str(e));print(engine,"FAIL",e,flush=True)
   finally:
    browser.close()
   print(engine,record,flush=True)
finally:
 server.terminate()
 Path(os.environ.get("QA_REPORT","qa/followup-browser.json")).write_text(json.dumps(reports,indent=2))
assert any(r["version"] for r in reports.values()),"No browser ran"
assert not any(r["failures"] for r in reports.values()),reports
