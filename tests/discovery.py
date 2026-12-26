"""Run against a built site with BASE and BROWSER set. No form submissions."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get("BASE","http://127.0.0.1:4173").rstrip("/")
Path("qa").mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("BROWSER"),args=["--no-sandbox"])
    p = browser.new_page(viewport={"width":1366,"height":900},reduced_motion="reduce",has_touch=True)
    p.set_default_timeout(7000)
    errors = []
    p.on("pageerror",lambda e: errors.append(str(e)))
    loc = p.locator
    p.goto(base+"/")
    loc(".quickIntro a").click()
    expect(loc("h1")).to_have_text("Find your modules")
    choices = loc(".needChoices button")
    expect(choices).to_have_count(8)
    choices.nth(3).click()
    choices.nth(5).click()
    expect(loc(".matches article")).to_have_count(3)
    p.reload()
    expect(loc(".matches article")).to_have_count(3)
    p.screenshot(path="qa/finder.png")
    loc(".tools .lang").click()
    expect(loc("h1")).to_have_text("モジュールを探す")
    expect(loc(".matches article")).to_have_count(3)
    for width in [320,390,768,1024,1440]:
        p.set_viewport_size({"width":width,"height":850})
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
        if width==390: p.screenshot(path="qa/mobile-finder.png",full_page=True)
    loc(".matches article .line").first.click()
    expect(loc("[name=product]")).to_have_value("9")
    loc("[name=email]").fill("wrong")
    p.keyboard.press("Tab")
    expect(loc("#emailErr")).to_be_visible()
    loc("[name=email]").fill("sample@example.org")
    expect(loc("#emailErr")).to_have_count(0)
    loc("[name=person]").press("/")
    expect(loc("dialog[open]")).to_have_count(0)
    p.goto(base+"/platform/module-finder/")
    for button in choices.all(): button.click()
    expect(loc(".matches article")).to_have_count(14)
    loc(".finder button.line").click()
    expect(loc(".matches article")).to_have_count(0)
    p.keyboard.press("Control+k")
    q = loc(".quickSearch input")
    expect(q).to_be_focused()
    q.fill("missing information")
    p.keyboard.press("ArrowDown")
    expect(loc(".quickSearch a").first).to_be_focused()
    expect(loc(".quickSearch a").first).to_have_text("PV Portal")
    p.keyboard.press("ArrowUp")
    expect(q).to_be_focused()
    p.keyboard.press("Escape")
    expect(loc("dialog[open]")).to_have_count(0)
    p.keyboard.press("/")
    q.fill("PV Reprots")
    q.press("Enter")
    expect(loc("h1")).to_have_text("PV Reports")
    loc(".pager a").last.click()
    expect(loc("h1")).to_have_text("PV Central")
    p.evaluate("window.scrollTo(0,document.body.scrollHeight)")
    loc(".goTop").click()
    expect(loc("header .logo")).to_be_focused()
    p.goto(base+"/")
    loc(".slideNav button").first.press("ArrowRight")
    expect(loc("h1")).to_contain_text("Human")
    p.evaluate("""() => {
      const hero=document.querySelector('.hero');
      const point=x=>new Touch({identifier:1,target:hero,clientX:x,clientY:120});
      hero.dispatchEvent(new TouchEvent('touchstart',{touches:[point(280)],bubbles:true}));
      hero.dispatchEvent(new TouchEvent('touchend',{changedTouches:[point(70)],bubbles:true}));
    }""")
    expect(loc("h1")).to_contain_text("Eight")
    assert not errors,errors
    browser.close()
    print("Bilingual discovery, responsive layout, search, gestures, module paging and validation passed")
