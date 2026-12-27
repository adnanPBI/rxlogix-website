"""Fixed 4G profile, new browser context per trial, against already-running local server.
This intentionally excludes Render instance startup and is not field measurement."""
import os,subprocess, tempfile, time, statistics, json, pathlib, urllib.request
from playwright.sync_api import sync_playwright
worker=int(os.getenv("PERF_WORKER","0"))
count=int(os.getenv("PERF_WORKERS","1"))
port=str(4310+worker)
base="http://127.0.0.1:"+port
server=subprocess.Popen(["node","serve.mjs"],env={**os.environ,"PORT":port,"DATA_DIR":tempfile.mkdtemp(prefix="rxperf-"),"LIVE_LEADS":"no","PUBLIC_INDEX":"no"},stdout=subprocess.DEVNULL)
routes=["/","/platform/","/platform/architecture/","/platform/pv-signal/","/solutions/","/solutions/human-health/","/pvone-ai/governance/","/interact/","/webinars/signal-detection/","/company/","/ownership-costs/","/request-a-demo/","/site-search/","/ja/"]
if os.getenv("ALL_ROUTES"):
 routes=sorted("/"+str(f.relative_to("dist"))[:-10] for f in pathlib.Path("dist").rglob("index.html"))[worker::count]
out=[]
try:
 for _ in range(40):
  try:
   if urllib.request.urlopen(base+"/healthz",timeout=1).status==200:break
  except Exception:time.sleep(.1)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("BROWSER"),args=["--no-sandbox"])
  for route in routes:
   samples=[]
   for j in range(3):
    c=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    p=c.new_page();cdp=c.new_cdp_session(p)
    cdp.send("Network.enable")
    cdp.send("Network.setCacheDisabled",{"cacheDisabled":True})
    cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":150,"downloadThroughput":1600000/8,"uploadThroughput":750000/8,"connectionType":"cellular4g"})
    resp=p.goto(base+route,wait_until="load",timeout=30000)
    p.wait_for_function("performance.getEntriesByType('navigation')[0].loadEventEnd > 0")
    ms=p.evaluate("Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)")
    samples.append(ms);c.close()
    assert resp.status==200
   med=statistics.median(samples);out.append({"route":route,"samples_ms":samples,"median_ms":med,"under_3000ms":med<3000})
   print(route,samples,"median",med,flush=True)
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
 pathlib.Path("qa").mkdir(exist_ok=True)
 pathlib.Path("qa/performance.json" if count==1 else f"qa/speed{worker}.json").write_text(json.dumps({"profile":{"download_bps":1600000,"upload_bps":750000,"latency_ms":150,"viewport":[390,844],"engine":"Chromium","host":"local running server; no Render startup"},"results":out},indent=2))
