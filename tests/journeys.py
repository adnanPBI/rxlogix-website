"""Read-only browser checks. Start the server first and set BASE and BROWSER."""
import os
from playwright.sync_api import sync_playwright,expect
base=os.environ.get("BASE","http://127.0.0.1:4173").rstrip("/")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("BROWSER"),args=["--no-sandbox"])
    p=browser.new_page(viewport={"width":1440,"height":900},has_touch=True,reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    L=p.locator
    p.set_default_timeout(8000)
    for lang in ["","ja/"]:
        root=base+"/"+lang
        p.goto(root)
        p.wait_for_timeout(300)
        p.set_viewport_size(dict(width=1440,height=900))
        assert L("nav button").count()==5
        for menu in L("nav button").all():
            for mode in ["keyboard","touch"]:
                if mode=="keyboard": menu.press("Enter")
                else: menu.tap()
                expect(L(".panel")).to_be_visible()
                p.keyboard.press("Tab")
                expect(L(".panel a").first).to_be_focused()
                p.keyboard.press("Escape")
                expect(menu).to_be_focused()
                expect(L(".panel")).to_have_count(0)
        print(lang,"5 keyboard and 5 touch menus, focus return passed",flush=True)
        p.set_viewport_size(dict(width=360,height=780))
        L("button.mobile").tap()
        sizes=L(".drawer .menuGrid a").evaluate_all("a=>a.map(x=>[x.offsetWidth,x.offsetHeight])")
        assert len(sizes)>=14 and min(map(min,sizes))>=44,sizes
        assert L(".drawer").evaluate("d=>d.scrollWidth<=d.clientWidth")
        L('.drawer a[href$="/pv-reports/"]').tap()
        expect(p).to_have_url(root+"platform/pv-reports/")
        L("footer .fine a").tap()
        expect(p).to_have_url(root+"privacy/#choices")
        L("#choices + .actions button").last.tap()
        assert p.evaluate("localStorage.rxConsent")== "no"
        p.goto(root+"interact/")
        L(".watchNow").tap()
        expect(p).to_have_url(root+"webinars/signal-detection/")
        assert L("video").evaluate("v=>v.paused")
        assert L("video").bounding_box()["y"]+L("video").bounding_box()["height"]<780
        p.screenshot(path="qa/"+("ja-" if lang else "")+"player.png")
        L(".chapters button").nth(2).tap()
        p.wait_for_function("()=>document.querySelector('video').currentTime>18.5 && !document.querySelector('video').paused")
        L("video").evaluate("v=>v.pause()")
        assert p.evaluate("!window.dataLayer?.length")
        p.screenshot(path="qa/"+("ja-" if lang else "")+"chapters.png",full_page=True)
        L("header .demo").tap()
        expect(L("select[name=product]")).to_have_value("9")
        assert "domain=0" in p.url
        p.goto(root+"podcasts/reporting-questions/")
        L("audio").focus()
        p.keyboard.press("Space")
        p.wait_for_function("()=>document.querySelector('audio').currentTime>0")
        p.keyboard.press("ArrowRight")
        p.wait_for_function("()=>document.querySelector('audio').currentTime>=5")
        p.keyboard.press("Space")
        assert L("audio").evaluate("v=>v.paused")
        L("summary").last.click()
        expect(L("details p").last).to_be_visible()
        print(lang,"mobile targets, reject, chapter playback, demo context and keyboard audio passed",flush=True)
    assert not errors,errors
    browser.close()
