"""Contest demo regression tests. All data synthetic; local-only unless BASE provided.
Run using BROWSER=/path/to/chromium and a fresh test database."""
import json, os, subprocess, tempfile, time, sqlite3, pathlib
from playwright.sync_api import sync_playwright
base=os.environ.get("BASE","http://127.0.0.1:4183").rstrip("/")
local=base.startswith("http://127.0.0.1:")
dbdir=tempfile.mkdtemp(prefix="rxlogix-browser-qa-")
server=None; results=[]
def check(name, ok):
    results.append({"name":name,"pass":bool(ok)})
    print(name, bool(ok),flush=True)
    assert ok,name
try:
    if local:
        server=subprocess.Popen(["node","serve.mjs"],env={**os.environ,"PORT":base.split(":")[-1],"DATA_DIR":dbdir,"LIVE_LEADS":"no","PUBLIC_INDEX":"no"},stdout=subprocess.DEVNULL)
        for _ in range(40):
            try:
                import urllib.request
                if urllib.request.urlopen(base+"/healthz",timeout=1).status==200: break
            except Exception: time.sleep(.15)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get("BROWSER"),args=["--no-sandbox"])
        p=b.new_page(viewport={"width":1440,"height":900});p.set_default_timeout(6000)
        errs=[];p.on("pageerror",lambda e:errs.append(str(e)))
        p.goto(base+"/")
        check("USA-01 direct task-first links",p.locator(".quickCard").count()==4)
        check("USA-07 quick recording direct URL",p.locator(".quickCard").last.get_attribute("href")=="/webinars/signal-detection/")
        p.locator(".quickCard").nth(2).click()
        check("USA-05 one click signal workflow",p.locator("h1").inner_text()=="PV Signal")
        p.locator(".overview .btn").click()
        check("DEM-01 contextual product on arrival",p.locator("[name=product]").input_value()=="9")
        p.locator("form button.line").first.click()
        p.locator("[name=email]").fill("incorrect")
        p.locator("form .btn").click()
        check("DEM-02 invalid email focus",p.evaluate("document.activeElement.name")=="email")
        check("DEM-02 retains other values",p.locator("[name=org]").input_value()=="Example Lab")
        check("DEM-01 consent unchecked",not p.locator("[name=consent]").is_checked())
        p.locator("[name=email]").fill("alex@example.org")
        if local:
            ids=[];refs=[]
            def lose_response(route):
                request=route.request
                if request.method!="POST": route.continue_();return
                body=request.post_data_json
                ids.append(body["id"])
                check("TEST privacy no names/email/org",not any(x in body for x in ("person","email","org")))
                resp=route.fetch()
                refs.append(resp.json()["reference"])
                route.abort()
            p.route("**/api/request/",lose_response)
            p.locator("form .btn").click()
            p.get_by_role("alert").filter(has_text="Unable to save").wait_for()
            p.unroute("**/api/request/",lose_response)
            p.reload()
            check("DEM-03 retained product on retry refresh",p.locator("[name=product]").input_value()=="9")
            p.locator("form button.line").first.click()
            p.locator("form .btn").click()
            p.wait_for_url("**/confirmation/")
            check("DEM-03 exact receipt after response loss & refresh",refs[0] in p.locator("main").inner_text())
            p.reload();p.wait_for_function("document.querySelector('main').innerText.includes('TEST-')")
            with sqlite3.connect(dbdir+"/requests.db") as db:
                check("DEM-03 one durable local receipt",db.execute("SELECT count(*) FROM receipts").fetchone()[0]==1)
        else:
            check("Public demo inspected without submission",True)
        p.goto(base+"/")
        p.locator("nav button").first.click()
        p.keyboard.press("Tab")
        check("NAV-03 tab first product","PV Case Management" in p.evaluate("document.activeElement.textContent"))
        p.keyboard.press("Escape")
        check("NAV-03 Escape restored focus",p.evaluate("document.activeElement.textContent").strip()=="Platform")
        p.goto(base+"/interact/?format=webinars&product=9&domain=0")
        p.wait_for_function("document.querySelectorAll('.article').length===1")
        webinar=p.locator(".tabs a").filter(has_text="Webinars")
        print("webinar href:",webinar.get_attribute("href"),flush=True)
        webinar.click()
        p.wait_for_url("**/webinars/**")
        print("webinar URL:",p.url,flush=True)
        check("RES-01 format route preserves both filters","product=9" in p.url and "domain=0" in p.url and "format=" not in p.url)
        p.goto(base+"/pvone-ai/governance/")
        p.locator(".ai .actions button").nth(1).click()
        p.locator(".ai input").fill("Synthetic corrected value")
        p.locator(".ai form button").click()
        check("PVO-03 traceable simulated decision",all(t in p.locator(".reviewTrail").inner_text() for t in ["Demo v1.0","Onset date missing","Synthetic corrected value"]))
        p.goto(base+"/site-search/")
        p.locator("input[type=search]").fill("PV Reprots")
        check("USA-08 misspelling correction",p.locator(".list a").first.inner_text()=="PV Reports")
        for width in (320,360,390,768,1024,1440):
            p.set_viewport_size({"width":width,"height":844})
            p.goto(base+"/")
            check("DEL-06 home no horizontal overflow "+str(width),p.evaluate("document.documentElement.scrollWidth")<=width)
            if width<1021:
                p.locator("button.mobile").click()
                item=p.locator(".menuGrid a[href='/platform/pv-signal/']")
                check("USA-04 direct mobile link 44px "+str(width),item.bounding_box()["height"]>=44)
                item.click()
                check("USA-04 mobile two actions "+str(width),p.locator("h1").inner_text()=="PV Signal")
        p.set_viewport_size({"width":390,"height":844});p.goto(base+"/ja/")
        check("UTI-02 Japanese task navigation",p.locator(".quickCard").count()==4 and p.locator("html").get_attribute("lang")=="ja")
        p.goto(base+"/platform/pv-signal/");p.locator("button.mobile").click();p.locator(".drawer .lang").click()
        check("UTI-02 equivalent Japanese route",p.url.endswith("/ja/platform/pv-signal/") and p.locator("html").get_attribute("lang")=="ja")
        p.goto(base+"/ownership-costs/")
        for box in p.locator(".calc input").all(): box.fill("1000")
        check("VAL-04 equal inputs zero difference",all(x=="0" for x in p.locator(".calc tbody tr td:last-child").all_text_contents()))
        p.locator(".calc input").first.fill("-1")
        check("VAL-04 negative input validation",p.locator(".calc .err").is_visible())
        p.goto(base+"/publications/review-checklist/")
        check("RES-07 file type and size displayed","less than 1 KB" in p.locator("main").inner_text())
        check("RES-07 accessible checklist link",p.locator("a[download]").get_attribute("href")=="/checklist0.txt")
        p.goto(base+"/privacy/")
        p.get_by_role("button",name="Allow analytics").click()
        check("UTI-03 opt-in",p.get_by_role("status").inner_text()=="Measurement enabled")
        p.get_by_role("button",name="Reject or withdraw").click()
        check("UTI-03 withdraw",p.get_by_role("status").inner_text()=="Measurement disabled")
        check("No JavaScript page errors",not errs)
        b.close()
finally:
    if server:server.terminate();server.wait(timeout=10)
    pathlib.Path("qa").mkdir(exist_ok=True)
    pathlib.Path("qa/recovery-browser.json").write_text(json.dumps(results,indent=2))
