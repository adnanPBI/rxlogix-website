import {chaptersFor} from "./tours.js";
import {analyticsAllowed,rememberChoice,clearTracking} from "./consent.js";
import {scenarios} from "./domain-scenarios.js";
import {sessionMode} from "./sessions.js";
import {upcoming, featured} from "./schedule.js";
import {workflows} from "./workflows.js";
import regions from "./regions.json";
import { h, Fragment, hydrate, render } from "preact";
import {
  useState as state,
  useEffect as effect, useLayoutEffect,
  useRef as ref,
} from "preact/hooks";
import {
  modules as M,
  domains as D,
  core,
  group,
  pages as P,
  product as prod,
  domain as dom,
  cats,
  library as R, builtAt,
  article,
} from "./data.js";
import films from "./film.json";
import claims from "./claims-public.js";
let path, ja, idx, dx, resource;
const t = (s) =>
    typeof s === "string" ? s.split("|")[+ja] || s.split("|")[0] : s,
  url = (p) => (ja ? "/ja" : "") + "/" + (p ? p + "/" : ""),
  name = (p) => t(P[p]);
const arrow = "ArrowRight",
  rx = "https://rxlogix.com/";
const I = ({ n = arrow, size = 20 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    class="ico"
    viewBox="0 0 24 24"
  >
    <use href={"/icons.svg#" + n} />
  </svg>
);
function A({ p = "", children, c = "", icon, ...props }) {
  return (
    <a class={c} aria-current={p===path && !props.href ? "page" : undefined} href={url(p)} {...props}>
      {children || name(p)}
      {icon && <I n={icon} />}
    </a>
  );
}
const link = (p, s) => (
    <A p={p} c="line" icon={arrow}>
      {t(s)}
    </A>
  ),
  external = (p, s) => (
    <a class="line" href={p.includes(":") ? p : rx + p + "/"}>
      {t(s || "View original|公式ページ")}
      <I n="ArrowUpRight" />
    </a>
  );
const demo = () => (
  <A
    p="request-a-demo"
    c="btn demo"
    icon={arrow}
    href={
      url("request-a-demo") +
      (idx >= 0 || dx >= 0
        ? "?product=" +
          (idx >= 0 ? idx : D[dx][5]) +
          (dx >= 0 ? "&domain=" + dx : "")
        : resource ? "?product="+resource[4]+"&domain="+resource[5] : "")
    }
  />
);
const kicker = (s) => <div class="kicker">{t(s)}</div>;
const groups = [
  "Case management|症例管理",
  "Reporting|報告",
  "Signal detection|シグナル検出",
  "Shared data|共通データ",
];
const value = [
  "why-rxlogix",
  "build-vs-buy",
  "ownership-costs",
  "roi",
  "regulatory-adoption",
  "innovation",
  "trust",
];
const company = [
  "company",
  "leadership",
  "locations",
  "partners",
  "careers",
  "contact",
];
const finderPath = "platform/module-finder";
const needs = [
  ["intake", "Collect missing case details|症例の不足情報を集める", [0, 3]],
  ["urgent", "Prioritize urgent reports|緊急報告を優先する", [1, 5]],
  ["deadlines", "Meet reporting deadlines|報告期限を守る", [4, 7]],
  ["signals", "Investigate safety signals|安全性シグナルを調査する", [9, 11]],
  ["partners", "Manage partner obligations|提携先との契約を管理する", [8, 2]],
  ["data", "Connect scattered data|分散したデータを統合する", [13, 11]],
  ["quality", "Resolve quality complaints|品質苦情に対応する", [6, 0]],
  ["trials", "Monitor clinical trial risks|治験のリスクを監視する", [12, 10]],
];
function Finder() {
  const [filter, set] = useFilter("needs");
  const selected = needs.filter(([key]) => filter.split(",").includes(key));
  const matches = [...new Set(selected.flatMap(n => n[2]))];
  const toggle = key => {
    const keys = new Set(selected.map(n => n[0]));
    if (!keys.delete(key)) keys.add(key);
    set([...keys].join(","));
  };
  return <div class="wrap finder pad">
    <div>
      <h2>{t("What needs attention?|どの業務を改善したいですか？")}</h2>
      <p>{t("Choose one or more tasks to see relevant modules.|業務を選択すると関連モジュールが表示されます。複数選択できます。")}</p>
      <div class="needChoices">
        {needs.map(([key,label,ids]) => <button key={key} aria-pressed={selected.some(n=>n[0]===key)} onClick={()=>toggle(key)}>
          <I n={M[ids[0]][1]} /><span>{t(label)}</span>
          <span aria-hidden="true">{selected.some(n=>n[0]===key) ? "✓" : "+"}</span>
        </button>)}
      </div>
      <button class="line" disabled={!selected.length} onClick={()=>set("")}>{t("Clear selections|選択を解除")}</button>
    </div>
    <section class="matches">
      <h2 aria-live="polite" aria-atomic="true">{matches.length
        ? (ja ? "候補のモジュール：" + matches.length + "件" : matches.length + " matching modules")
        : t("Suggested modules|おすすめのモジュール")}</h2>
      {!matches.length && <p>{t("For example, choose reporting deadlines to explore PV Reports and PV Publisher.|例えば「報告期限を守る」を選ぶと、PV ReportsとPV Publisherが表示されます。")}</p>}
      {matches.map(i => <article key={i}>
        <A p={prod(i)} icon="ArrowUpRight"><strong>{M[i][0]}</strong></A>
        <p>{t(M[i][3])}</p>
        <A p="request-a-demo" c="line" href={url("request-a-demo")+"?product="+i}>
          {t("Request a demo|デモを依頼")} · {M[i][0]}</A>
      </article>)}
      {link("platform","Browse all 14 modules|全14モジュールを見る")}
    </section>
  </div>;
}
function ModulePager() {
  const direction = delta => {
    const target = (idx + M.length + delta) % M.length;
    return <A p={prod(target)}>
      <small>{delta<0 ? t("← Previous module|← 前のモジュール") : t("Next module →|次のモジュール →")}</small>
      <strong>{M[target][0]}</strong>
    </A>;
  };
  return <div class="pager" role="navigation" aria-label={t("Explore modules|モジュール一覧")}>
    {direction(-1)}{direction(1)}
  </div>;
}

const menus = {
  platform: ["platform", finderPath, "platform/architecture", ...value],
  solutions: ["solutions", ...D.map((_, i) => dom(i))],
  "pvone-ai": ["pvone-ai", "pvone-ai/agents", "pvone-ai/governance"],
  interact: ["interact", ...Object.keys(cats)],
  company,
};
const param = (k) =>
  typeof window === "undefined"
    ? ""
    : new URLSearchParams(location.search).get(k) || "";
function query(k, v) {
  let u = new URL(location);
  if (v !== "") u.searchParams.set(k, v);
  else u.searchParams.delete(k);
  history.replaceState(null, "", u);
}
function track(event) {
  if (analyticsAllowed(localStorage)) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, page: path, language: ja ? "ja" : "en" });
  }
}
function useFilter(k) {
  let [v, set] = state("");
  useLayoutEffect(() => set(param(k)), []);
  return [
    v,
    (x) => {
      set(x);
      query(k, x);
    },
  ];
}
function Header() {
  const [open, set] = state(""),
    box = ref(),
    trigger = ref();
  function close() {
    set("");
    trigger.current?.focus();
  }
  effect(() => {
    function out(e) {
      if (!box.current.contains(e.target)) set("");
    }
    function key(e) {
      if (e.key === "Escape" && box.current.contains(e.target)) close();
    }
    document.addEventListener("pointerdown", out);
    document.addEventListener("focusin", out);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("focusin", out);
      document.removeEventListener("keydown", key);
    };
  }, []);
  const toggle = (k) => ({
    onClick: (e) => {
      trigger.current = e.currentTarget;
      set(open === k ? "" : k);
    },
    "aria-expanded": open === k,
    "aria-controls": open === k ? "navigation-"+k : undefined,
  });
  const language = (
    <a
      class="lang"
      title={ja ? "English" : "日本語"}
      href={(ja ? "" : "/ja") + "/" + (path ? path + "/" : "")}
      onClick={(e) => {e.currentTarget.search = location.search;e.currentTarget.hash = location.hash}}
      aria-label={ja ? "EN · English" : "JA · 日本語"}
    >
      <I n="Globe" size={18} />
      {ja ? "EN" : "JA"}
      <I n="ChevronDown" size={13} />
    </a>
  );
  function panel(k) {
    return (
      <div id={"navigation-"+k} class={"panel " + (k === "platform" ? "mega" : "")}>
        <div class="wrap">
          {k === "platform" && (
            <div class="menuGrid" aria-label={t("Fourteen platform modules|14のモジュール")}>
              {groups.map((g, j) => (
                <div>
                  <strong>{t(g)}</strong>
                  {M.map((m, i) => group(i) === j && <A p={prod(i)} />)}
                  {j === 3 && <A p="platform/architecture" icon={arrow} />}
                </div>
              ))}
            </div>
          )}
          <div class="menuList">
            {menus[k]
              .filter((p) => p !== "platform/architecture")
              .map((p, i) => (
                <A c={i ? "" : "line"} p={p}>
                  {!i
                    ? t(
                        {
                          platform: "All products|全製品",
                          solutions: "Explore by business need|課題別に探す",
                          interact: "All resources|すべての資料",
                          company: "About us|企業概要",
                          "pvone-ai": "AI capabilities|AI機能",
                        }[k],
                      )
                    : name(p)}
                </A>
              ))}
            {k==="solutions"&&external("services","Implementation services|導入支援")}
            {k==="platform"&&external("cloud-operations","Cloud Operations|クラウド運用")}
          </div>
        </div>
      </div>
    );
  }
  return (
    <header ref={box}>
      <a href="#main" class="skip">
        {t("Skip to content|本文へ")}
      </a>
      <div class="wrap bar">
        <A c="logo">
          <img src="/media/logo.png" alt="RxLogix" />
        </A>
        <nav aria-label={t("Main navigation|メインナビゲーション")}>
          {Object.keys(menus).map((k) => (
            <div>
              <button {...toggle(k)}>
                {name(k)}
                <I n="ChevronDown" size={14} />
              </button>
              {open === k && panel(k)}
            </div>
          ))}
        </nav>
        <div class="tools">
          <A p="site-search" aria-label={name("site-search")} title={name("site-search")+" (Ctrl / ⌘ + K)"} aria-keyshortcuts="Control+k Meta+k /">
            <I n="Search" size={21} />
          </A>
          {language}
          {demo()}
          <button
            class="mobile"
            aria-label={t("Menu|メニュー")}
            {...toggle("mobile")}
          >
            <I n={open === "mobile" ? "X" : "Menu"} size={24} />
          </button>
        </div>
      </div>
      {open === "mobile" && (
        <div id="navigation-mobile" role="navigation" aria-label={t("Mobile navigation|モバイルナビゲーション")} class="drawer">
          <div class="wrap row">
            {language}
            <A p="site-search" icon="Search" />
          </div>
          {Object.keys(menus).map((k) => (
            <>
              <h3>{name(k)}</h3>
              {panel(k)}
            </>
          ))}
        </div>
      )}
    </header>
  );
}
function ReadingTools() {
  const meter=ref(), top=ref(), dialog=ref();
  const [active, setActive]=state(false);
  useLayoutEffect(()=>{
    const update=()=>{
      const length=document.documentElement.scrollHeight-innerHeight;
      meter.current.value=length>0 ? scrollY/length : 0;
      top.current.hidden=scrollY<600;
    };
    const shortcuts=e=>{
      if (e.defaultPrevented || e.isComposing || e.altKey || e.target.closest("input,textarea,select,[contenteditable]") || document.querySelector("dialog[open]")) return;
      if ((e.key==="/" && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==="k")) {
        e.preventDefault();
        if(path==="site-search") document.querySelector('main input[type="search"]').focus();
        else { dialog.current.showModal(); setActive(true); }
      }
    };
    const observer=new ResizeObserver(update);
    observer.observe(document.body);
    addEventListener("scroll",update,{passive:true});
    document.addEventListener("keydown",shortcuts);
    update();
    return ()=>{
      observer.disconnect();
      removeEventListener("scroll",update);
      document.removeEventListener("keydown",shortcuts);
    };
  },[]);
  function closeSearch() {
    setActive(false);
    dialog.current.close();
  }
  return <>
    <progress aria-hidden="true" class="readingProgress" ref={meter} value="0" max="1"/>
    <button ref={top} hidden class="goTop" aria-label={t("Back to top|ページ上部へ")} onClick={()=>{
      document.querySelector("header .logo").focus({preventScroll:true});
      scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }}>↑</button>
    <dialog class="quickSearch" ref={dialog} aria-label={name("site-search")} onKeyDown={e=>{
        if(e.key==="Escape" && !e.isComposing) {
          e.preventDefault();
          closeSearch();
        }
      }}
      onClose={e=>{
        // A queued close event can arrive after the next shortcut.
        if(!e.currentTarget.open) setActive(false);
      }}>
      <div class="row"><strong>{name("site-search")}</strong><button aria-label={t("Close|閉じる")} onClick={closeSearch}><I n="X"/></button></div>
      {active && <Search compact/>}
    </dialog>
  </>;
}

function Footer() {
  return (
    <>
      {!["request-a-demo", "confirmation", "safety-reporting", "404"].includes(
        path,
      ) && (
        <div class="strip" role="region" aria-label={name("request-a-demo")}>
          <div class="wrap row">
            <h2>{t("See RxLogix in action.|RxLogixを実際に体験。")}</h2>
            {demo()}
          </div>
        </div>
      )}
      <footer>
        <div class="wrap">
          <div class="foot">
            <div>
              <A c="logo">
                <img width="130" src="/media/logo.png" alt="RxLogix" />
              </A>
              <p>
                {t(
                  "Unified drug safety platform|統合医薬品安全性プラットフォーム",
                )}
              </p>
            </div>
            {[
              ["platform", "solutions", "pvone-ai", "interact"],
              ["company", "careers", "contact", "partners"],
              ["trust", "safety-reporting", "privacy"],
            ].map((l) => (
              <div>
                {l.map((p) => (
                  <A p={p} />
                ))}
              </div>
            ))}
          </div>
          <div class="row fine">
            <span>
              {t(
                "Independent website concept · Sample data only|独立したサイト提案・サンプルデータのみ",
              )}
            </span>
            <A p="privacy" href={url("privacy")+"#choices"}>{t("Cookie choices|Cookieの設定")}</A>
          </div>
        </div>
      </footer>
    </>
  );
}
function Media({ kind, auto = false, replay }) {
  const [failed, fail] = state(false), player=ref(), [current,setCurrent]=state(0);
  const chapters=[
    [0,"Review the reports|報告を確認"],
    [9.58,"Check for duplicates|重複を確認"],
    [18.5,"Compare the cases|症例を比較"],
    [26.91,"Record the decision|判断を記録"]
  ];
  return (
    <div class="media">
      <div class="mediaDisclosure"><I n="Play" size={15}/>{replay?t("Session recording|セッション録画"):t("Illustrative recording · not official product or corporate media|参考録画・公式製品／企業動画ではありません")}</div>
      {kind === "audio" ? (
        <audio ref={player} controls src="/media/audio.mp3" preload="none" aria-label={t("Illustrative audio recording|解説音声")} onError={()=>fail(true)} />
      ) : (
        <video
          ref={player}
          onTimeUpdate={kind==="signal" ? e=>setCurrent(e.currentTarget.currentTime) : undefined}
          src={"/media/" + (replay||kind) + ".mp4"}
          controls
          aria-label={replay?t("Session recording|セッション録画"):t("Illustrative video recording|解説動画")}
          onError={()=>fail(true)}
          playsInline
          autoPlay={auto}
          poster={"/media/" + (kind === "brand" ? "hero" : "network") + ".webp"}
          preload="none"
          onPlay={(e) => {
            if (!e.target.dataset.began) {
              track("film_start");
              e.target.dataset.began = "1";
            }
          }}
          onEnded={e=>{if(!e.currentTarget.dataset.finished){track("film_complete");e.currentTarget.dataset.finished="1"}}}
        >
          {["en", "ja"].map((l, i) => (
            <track
              kind="captions"
              label={i ? "日本語" : "English"}
              src={"/media/" + (replay||kind) + i + ".vtt"}
              srcLang={l}
              default={i === +ja}
            />
          ))}
        </video>
      )}
      {kind==="signal" && !failed && <div class="chapters">
        <strong>{t("Chapters|チャプター")} · 0:36</strong>
        {chapters.map(([at,title],i)=><button type="button"
          aria-current={current>=at && current<(chapters[i+1]?.[0]??Infinity) ? "true":undefined}
          onClick={()=>{
            const v=player.current;
            v.currentTime=at;
            v.play().catch(()=>{if(v.error) fail(true)});
          }}><span>0:{String(Math.floor(at)).padStart(2,"0")}</span>{t(title)}<I n="Play" size={16}/></button>)}
      </div>}
      {kind==="audio" && <><small>{t("Audio brief · 0:18 · English narration|音声解説・0:18・英語")}</small>
 {!failed&&<div class="audioTools">{[-5,5].map(n=><button onClick={()=>{const a=player.current;a.currentTime=Math.min(a.duration||18,Math.max(0,a.currentTime+n))}}>{n>0?"+5":"−5"} {t("seconds|秒")}</button>)}</div>}</>}
      {failed && <p role="alert" class="mediaNotice">{t("Recording unavailable. Read the transcript below.|録画を再生できません。以下の文字起こしをご覧ください。")}</p>}
      <details open={failed || undefined}>
        <summary>{t("Transcript|文字起こし")}</summary>
        <p>{replay?t(resource[10].transcript):films[kind].map((a) => a[+ja]).join(" ")}</p>
      </details>
    </div>
  );
}
function Hero() {
  const [slide, set] = state(0),
    modal = ref(),
    [film, show] = state(false),
    touch = ref(null);
  function swipe(e) {
    const start=touch.current, end=e.changedTouches[0];
    touch.current=null;
    if(!start || !end || e.touches.length) return;
    const dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6)
      set((slide+(dx<0?1:-1)+slides.length)%slides.length);
  }
  const slides = [
    [
      "hero",
      "Drug safety software · RxLogix|医薬品安全性ソフトウェア · RxLogix",
      <>
        You discover
        <br />
        medicines.
        <br />
        We power <em>drug safety.</em>
      </>,
      <>
        医薬品を発見するのはあなた。
        <br />
        <em>安全性を支えるのは私たち。</em>
      </>,
      "Review cases, prepare reports and detect safety signals in one pharmacovigilance platform.|症例管理、報告、シグナル検出をAIでつなぐ医薬品安全性監視プラットフォーム。",
      "platform",
      "Explore the Platform|製品を見る",
    ],
    [
      "network",
      "PVOne.AI",
      <>
        AI assistance.
        <br />
        <em>Human decisions.</em>
      </>,
      <>
        AIが支援し、
        <br />
        <em>人が判断。</em>
      </>,
      "See how a reviewer can trace an AI suggestion back to the original safety report.|AIの提案を元の報告まで追跡する方法をご覧ください。",
      "pvone-ai",
      "Explore PVOne.AI|PVOne.AIを見る",
    ],
    [
      "people",
      "Patient safety|患者安全",
      <>
        One platform.
        <br />
        <em>Eight domains.</em>
      </>,
      <>
        一つの基盤。
        <br />
        <em>八つの領域。</em>
      </>,
      "From human health to medical devices, start with the safety question your team needs to answer.|医薬品から医療機器まで、課題に合う製品を探せます。",
      "solutions",
      "Explore Solutions|領域を見る",
    ],
  ];
  let s = slides[slide];
  return (
    <>
      <section class={"hero slide" + slide}
        onTouchStart={e=>{touch.current=e.touches.length===1 && !e.target.closest("a,button") ? e.touches[0] : null}}
        onTouchEnd={swipe} onTouchCancel={()=>{touch.current=null}}
        onKeyDown={e=>{
          if(!e.target.closest(".slideNav") || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          set((slide+(e.key==="ArrowRight"?1:-1)+slides.length)%slides.length);
        }}>
        <img
          class="scene"
          key={slide}
          src={"/media/" + s[0] + ".webp"}
          srcSet={"/media/" + s[0] + "-768.webp 768w, /media/" + s[0] + ".webp 1536w"}
          sizes="(max-width: 760px) min(100vw, 384px), 64vw"
          alt=""
          fetchpriority="high"
        />
        <div class="wrap heroInner">
          <div class="heroText" aria-live="polite" key={slide}>
            {kicker(s[1])}
            <h1>{s[ja ? 3 : 2]}</h1>
            <p>{t(s[4])}</p>
            <div class="heroProof" aria-label={t("Platform approach|プラットフォームの特徴")}>
               <span><I n="Layers" size={16}/>{t("Connected workflows|連携業務")}</span>
               <span><I n="ShieldCheck" size={16}/>{t("Human review|人による確認")}</span>
              </div>
              <div class="actions">
              <A p={s[5]} c="btn" icon={arrow}>
                {t(s[6])}
              </A>
              <button
                class="film"
                onClick={() => {
                  show(true);
                  modal.current.showModal();
                }}
              >
                <span>
                  <I n="Play" size={15} />
                </span>
                {t("Watch Film|動画を見る")}
              </button>
            </div>
          </div>
          <div class="slideNav">
            <button
              aria-label={t("Previous slide|前へ")}
              onClick={() => set((slide + 2) % 3)}
            >
              <I n="ArrowLeft" />
            </button>
            <button
              aria-label={t("Next slide|次へ")}
              onClick={() => set((slide + 1) % 3)}
            >
              <I />
            </button>
            <b>0{slide + 1}</b>
            <div class="meter">
              {slides.map((_, i) => (
                <button
                  aria-label={t("Slide |スライド ") + (i + 1)}
                  aria-pressed={i === slide}
                  onClick={() => set(i)}
                />
              ))}
            </div>
            03
          </div>
        </div>
      </section>
      <dialog ref={modal} onClose={() => show(false)} aria-label="RxLogix">
        <div class="row">
          <b>RxLogix · {t("Concept film|コンセプト動画")}</b>
          <button
            aria-label={t("Close|閉じる")}
            onClick={() => modal.current.close()}
          >
            <I n="X" />
          </button>
        </div>
        {film && <Media kind="brand" auto />}
      </dialog>
    </>
  );
}
function Equation() {
  return (
    <div class="equation">
      <div class="wrap">
        {[
          ["Layers", "3", "Core Products|主要製品", "platform#core"],
          ["Blocks", "14", "Connected Modules|連携モジュール", "platform#modules"],
          ["Globe", "8", "Domains|領域", "solutions"],
          ["BrainCircuit", "1", "Intelligence Layer|AIレイヤー", "pvone-ai"],
        ].map(([ic, n, title, p], i) => (
          <>
            {i > 0 && <I n="X" size={22} />}
            <a href={p.includes("#") ? url("platform") + p.slice(p.indexOf("#")) : url(p)}>
              <I n={ic} size={45} />
              <span>
                <b>{n}</b>
                {t(title)}
              </span>
            </a>
          </>
        ))}
      </div>
    </div>
  );
}
function Preview({ i }) {
  const phases=[
    ["Intake|受付","Follow-up|追跡","Review|確認"],
    ["Incoming|受信","Prioritize|優先度","Assign|割当"],
    ["Sender|送信","Exchange|交換","Receipt|受領"],
    ["Missing field|不足項目","Response|回答","Case review|症例確認"],
    ["Period|期間","Summary|集計","Ad hoc|随時"],
    ["Queue|待機","Due today|本日期限","Owner|担当"],
    ["Finding|指摘","Source check|原資料","Resolution|解決"],
    ["Input table|入力表","Report|報告書","Output|出力"],
    ["Obligation|義務","Deadline|期限","Review|確認"],
    ["Alert|警告","Assessment|評価","Disposition|判断"],
    ["Risk|リスク","Mitigation|対策","Follow-up|追跡"],
    ["Population|集団","Compare|比較","Interpret|解釈"],
    ["Event|事象","Study group|試験群","Review|確認"],
    ["Sources|情報源","Shared data|共通データ","Linked modules|連携製品"]
  ][i];
  return (
    <div aria-hidden="true" class={"mock m"+group(i)}>
      <div class="row"><I n={M[i][1]} />{M[i][0]}<I n="Ellipsis" /></div>
      <div class="mockSample">
        <span class="mockBadge">{t("Illustrative workflow|業務例")}</span>
        {phases.map((label,j)=><div class="mockStep">
          <span class={"mockDot step"+j}>{j+1}</span>
          <span class="mockCopy"><strong>{t(label)}</strong><small>{t(M[i][4+j])}</small></span>
          <I n={j===2?"CircleCheck":"ChevronRight"} size={16}/>
        </div>)}
      </div>
    </div>
  );
}
function Core() {
  return (
    <section class="pad wrap" id="core">
      <div class="row lead">
        <div>
          {kicker("Core products|主要製品")}
          <h2>
            {t(
              "One platform. Three core products.|一つの基盤、三つの主要製品。",
            )}
          </h2>
        </div>
        {link("platform/architecture", "View architecture|構成を見る")}
      </div>
      <div class="grid">
        {core.map((i) => (
          <A p={prod(i)} c="product">
            <div class="art">
              <Preview i={i} />
            </div>
            <div class="ptext">
              <small>{t(M[i][2])}</small>
              <h3>
                {M[i][0]}
                <I n="ArrowUpRight" />
              </h3>
              <p>{t(M[i][3])}</p>
            </div>
          </A>
        ))}
      </div>
    </section>
  );
}
const recording = R.find(r=>r[1]==="signal-detection");
const study = R.find(r=>r[1]==="migration");
function QuickStart() {
  const tasks = [
    ["Files", "Manage safety cases|症例を管理", "Intake, follow-up and review|受付・追跡・評価", prod(0)],
    ["ChartColumn", "Prepare safety reports|安全性報告を作成", "Periodic and ad hoc reporting|定期報告・随時検索", prod(4)],
    ["Activity", "Investigate a signal|シグナルを調査", "Follow a sample signal review|シグナル評価の例", prod(9)],
    recording && ["Play", "Watch a product walkthrough|製品の解説を見る", "Sample recording and transcript|解説動画・文字起こし", article(recording)],
  ];
  return <section class="quickStart" aria-label={t("Start with a task|目的から探す")}>
    <div class="wrap quickLayout">
      <div class="quickIntro"><small>{t("Start here|ここから")}</small>
        <h2>{t("What do you need to do?|どの業務を行いますか？")}</h2>
        {link(finderPath)}
      </div>
      <div class="quickLinks">
        {tasks.filter(Boolean).map(([icon,title,description,p]) => <A p={p} c="quickCard" icon="ArrowUpRight">
          <span class="quickIcon"><I n={icon} size={24}/></span>
          <span><strong>{t(title)}</strong><small>{t(description)}</small></span>
        </A>)}
      </div>
    </div>
  </section>;
}
// SSR and hydration agree even when an event ends between builds.
function useClock(){
  const [now,setNow]=state(builtAt);
  effect(()=>{
    const tick=()=>setNow(Date.now());
    tick();
    const timer=setInterval(tick, 1000);
    return ()=>clearInterval(timer);
  },[]);
  return now;
}
function EvidenceMetrics() {
  const now=useClock();
  const approved = claims.filter(c=>Date.parse(c.expiry)>now);
  if(!approved.length) return null;
  return <div class="grid evidenceMetrics" aria-label={t("Approved evidence|承認済みの根拠")}>
    {approved.map(c=><a class="tile" href={c.source}><small>{t(c.wording)}</small>
      <h3>{c.value} {t(c.unit)}</h3><p>{t(c.scope)}</p><span class="line">{t("Review evidence|根拠を確認")}<I n="ArrowUpRight"/></span>
    </a>)}
  </div>;
}
function Home() {
  const now=useClock();
  return (
    <>
      <Hero />
      <Equation />
      <QuickStart />
      <Core />
      <section class="tint">
        <div class="wrap pad">
          <div class="row lead">
            <div>
              {kicker("Solutions|ソリューション")}
              <h2>{t("Find your safety domain.|安全性領域を選択。")}</h2>
            </div>
            {link("solutions", "All solutions|すべての領域")}
          </div>
          <Domains />
        </div>
      </section>
      <AI />
      {study && <section class="tint">
        <div class="wrap pad split">
          <img class="photo" loading="lazy" src="/media/people.webp" alt="" />
          <div>
            {kicker("Customer story · Source summary|導入事例・原文の要約")}
            <h2>
              {t("A new home for safety cases.|症例管理を新しい基盤へ。")}
            </h2>
            <p>{t(study[7])}</p>
            <small class="sourceNote">{t("Illustrative image. Outcomes and publication rights await confirmation.|参考画像。成果と掲載権は確認待ちです。")}</small>
            {link(article(study), "Read the case study|事例を読む")}
          </div>
        </div>
      </section>}
      <div class="wrap pad">
        <div class="row lead">
          <h2>{t("The business case|導入効果")}</h2>
          {link("why-rxlogix")}
        </div>
        <EvidenceMetrics />
        <div class="proof">{[["ownership-costs","Compare costs|費用を比較","Model the cost of building or buying over three or five years.|3年または5年の総費用を比較します。","ChartColumn"],["roi","Estimate return|投資効果を試算","Use your own cost and benefit figures to see the expected return.|費用と利益から投資効果を計算します。","Activity"],["trust","Review security|安全性の確認","Explore hosting, validation and the questions to ask before deployment.|導入前にホスティングと検証を確認します。","ShieldCheck"]].map(([p,title,b,n])=><A p={p}><I n={n} size={34}/><h3>{t(title)}</h3><p>{t(b)}</p><span>{name(p)} <I/></span></A>)}</div>
      </div>
      <section class="tint">
        <div class="wrap pad">
          <div class="row lead">
            <h2>{t("What’s new|最新情報")}</h2>
            {link("interact", "All resources|全リソース")}
          </div>
          <Articles items={featured(R,now)} />
        </div>
      </section>
    </>
  );
}
function List({ paths }) {
  return (
    <div class="list">
      {paths.map((p) => (
        <A p={p} icon="ArrowUpRight" />
      ))}
    </div>
  );
}
function Filter({ label, items, pair }) {
  return (
    <label class="filter">
      {t(label)}
      <select value={pair[0]} onChange={(e) => pair[1](e.target.value)}>
        <option value="">{t("All|すべて")}</option>
        {items.map(([k, v]) => (
          <option value={k}>{t(v)}</option>
        ))}
      </select>
    </label>
  );
}
const productOptions = M.map((m, i) => [i, m[0]]),
  domainOptions = D.map((m, i) => [i, m[2]]);
function Domains({ full }) {
  const filter = useFilter("product");
  return (
    <>
      {full && (
        <div class="filters">
          <Filter
            label="Product|製品"
            items={productOptions.filter(([i]) => D.some((d) => d[5] === i))}
            pair={filter}
          />
          <button onClick={() => filter[1]("")}>{t("Reset|リセット")}</button>
        </div>
      )}
      <div class="grid four">
        {D.map(
          (d, i) =>
            (!full || !filter[0] || d[5] == filter[0]) && (
              <A p={dom(i)} c="tile">
                <I n={d[1]} size={31} />
                <h3>{t(d[2])}</h3>
                <p>{t(d[3])}</p>
                <I n="ArrowUpRight" />
              </A>
            ),
        )}
      </div>
    </>
  );
}
function MapView(){
 const [filter,set]=useFilter("lane")
 const active=core.some(i=>String(i)===filter)?filter:""
 return <section class="wrap pad"><div class="row lead"><h2>{t("How the platform connects|連携の仕組み")}</h2><button class="line" onClick={()=>set("")}>{t("Show all modules|すべて表示")}</button></div>
 <div class="mapView"><A c="hub" p="pvone-ai"><I n="BrainCircuit" size={34}/> PVOne.AI <span>{t("Shared intelligence|共通AI")}</span><I/></A>
 <div class="lanes">{core.map(i=><div class="lane"><button aria-expanded={!active||active==i} onClick={()=>set(active==i?"":String(i))}><I n={M[i][1]}/>{t(M[i][2])}<I n="ChevronDown"/></button>
 {(!active||active==i)&&M.map((m,j)=>group(j)===group(i)&&<A p={prod(j)} icon="ArrowUpRight"/>)}</div>)}</div>
 <A c="hub" p={prod(13)}><I n="Database" size={34}/> PV DataHub <span>{t("Shared data foundation|共通データ基盤")}</span><I/></A></div>
 <details><summary>{t("Browse all 14 modules as a list|14製品を一覧表示")}</summary><List paths={M.map((_,i)=>prod(i))}/></details></section>
}
function Platform() {
  const [f,set]=useFilter("group");
  if(path!=="platform")return <MapView/>;
  return (
    <>
      <Core />
      <div class="wrap pad" id="modules">
        <div class="row lead">
          <h2>{t("All 14 modules|14のモジュール")}</h2>
          {link(finderPath)}
        </div>
        <div class="tabs">
          {["All|すべて", ...groups].map((g, j) => (
            <button
              aria-pressed={f === (j ? String(j - 1) : "")}
              onClick={() => set(j ? String(j - 1) : "")}
            >
              {t(g)}
            </button>
          ))}
        </div>
        <div class="grid">
          {M.map(
            (m, i) =>
              (f === "" || group(i) == f) && (
                <A p={prod(i)} c="tile">
                  <I n={m[1]} size={30} />
                  <small>{t(m[2])}</small>
                  <h3>{m[0]}</h3>
                  <p>{t(m[3])}</p>
                  <I n="ArrowUpRight" />
                </A>
              ),
          )}
        </div>
      </div>
    </>
  );
}
function Workflow({ lines }) {
  return (
    <div class="flow">
      {lines.map((s, i) => (
        <div>
          <b>0{i + 1}</b>
          <span>{t(s)}</span>
        </div>
      ))}
    </div>
  );
}
function Tour({i}){
 const dialog=ref(), [time,seek]=state(0), [playing,play]=state(false), [ready,setReady]=state(false);
 useLayoutEffect(()=>{setReady(true)},[]);
 const m=M[i], w=workflows[i];
 const chapters=chaptersFor(m,w);
 const video=ref(),[film,setFilm]=state(false);
 function mode(show){
   play(false);
   if(!show && video.current)seek(Math.floor(video.current.currentTime));
   setFilm(show)
 }
 const active=Math.min(5,Math.floor(time/12));
 effect(()=>{
   if(!playing)return;
   const start=performance.now()-time*1000;
   const id=setInterval(()=>{
     const elapsed=Math.floor((performance.now()-start)/1000);
     seek(Math.min(72,elapsed));
     if(elapsed>=72)play(false);
   },250);
   return ()=>clearInterval(id);
 },[playing]);
 function jump(s){play(false);seek(s)}
 const stamp=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
 return <>
 <button class="openTour" disabled={!ready} onClick={()=>{seek(0);dialog.current.showModal();play(!matchMedia("(prefers-reduced-motion: reduce)").matches)}}><I n="Play" size={16}/>{t("Guided example|操作例")} · 1:12</button>
 <dialog class="tour" ref={dialog} aria-label={m[0]} onClose={()=>{play(false);setFilm(false)}}>
 <div class="row"><strong>{m[0]}</strong><button aria-label={t("Close|閉じる")} onClick={()=>dialog.current.close()}><I n="X"/></button></div>
 <div class="tourChoice">
  <button aria-pressed={!film} onClick={()=>mode(false)}>{t("Step by step|ステップ表示")}</button>
  <button aria-pressed={film} onClick={()=>mode(true)}><I n="Play" size={16}/>{t("Watch video|動画を見る")} · 1:12</button>
 </div>
 {film?<video class="overviewVideo" ref={video} controls playsInline autoPlay preload="none" aria-label={m[0]+t(" example workflow|の操作例")} src={"/media/overview-"+i+".mp4"} onLoadedMetadata={e=>e.currentTarget.currentTime=time>=72?0:time}>
 {["en","ja"].map((lang,j)=><track kind="captions" label={j?"日本語":"English"} srcLang={lang} default={j===+ja} src={"/media/overview-"+i+"-"+lang+".vtt"}/>)}
 </video>:<>
 <div class="stage"><small>{t("Illustrative workflow|業務例")} · 0{active+1} / 06</small>
 <div class="rail" aria-label={t("Tour chapters|操作例の章")}>{chapters.map((c,k)=><button aria-label={stamp(k*12)+" "+t(c[0])} aria-pressed={active===k} onClick={()=>jump(k*12)}><I n={[m[1],"Files","Search","ShieldCheck","ChartColumn","Activity"][k]}/><span aria-hidden="true">0{k+1}</span></button>)}</div>
 <div class="tourVisual" aria-hidden="true"><I n={[m[1],"Files","Search","ShieldCheck","ChartColumn","Activity"][active]} size={34}/><div><strong>{m[0]}</strong><progress max="72" value={time}/></div></div>
 <h2>{t(chapters[active][0])}</h2><p aria-live="polite">{t(chapters[active][1])}</p></div>
 <div class="transport"><button onClick={()=>{if(time===72)seek(0);play(!playing)}}>{t(playing?"Pause|一時停止":time===72?"Replay|再生し直す":"Play|再生")}</button>
 <input aria-label={t("Playback position|再生位置")} type="range" min="0" max="72" value={time} onInput={e=>jump(+e.currentTarget.value)}/><span>{stamp(time)}</span></div></>}
 <details><summary>{t("Transcript|文字起こし")}</summary>{chapters.map(([a,b],k)=><p><b>{stamp(k*12)} · {t(a)}</b><br/>{t(b)}</p>)}</details>
 </dialog></>
}
function Directory(){
 const dialog=ref(), [index,pick]=state(0);
 const activePeople=people.filter(x=>x[3]!==false); if(!activePeople.length)return null; const [name,role,slug]=activePeople[index];
 return <div class="grid profiles">{activePeople.map((person,n)=>
   <button class="tile" onClick={()=>{pick(n);requestAnimationFrame(()=>dialog.current?.showModal())}}>
    <span class="monogram" aria-hidden="true">{person[0].split(" ").map(x=>x[0]).join("")}</span>
    <strong>{person[0]}</strong><span>{t(person[1])}</span><span class="line">{t("View profile|プロフィール")} <I/></span>
   </button>)}
   <dialog ref={dialog} aria-label={name}><div class="row"><h2>{name}</h2><button aria-label={t("Close|閉じる")} onClick={()=>dialog.current.close()}><I n="X"/></button></div>
   <strong>{t(role)}</strong><p>{t(bios[people.indexOf(activePeople[index])])}</p>{external(slug,"Read official biography|公式略歴を読む")}</dialog>
 </div>
}
function PartnerDesk(){
 const [available,enable]=state(false);
 effect(()=>{fetch("/api/request/").then(r=>r.json()).then(d=>enable(d.live===false)).catch(()=>{})},[]);
 const [topicIndex,chooseTopic]=state(0);
 const [receipt,set]=state(""),[error,fail]=state(false),[busy,lock]=state(false),id=ref(),sending=ref(false);
 async function send(e){
   e.preventDefault();
   if(sending.current)return;
   sending.current=true;lock(true);fail(false);
   const topic=e.currentTarget.elements.topic.value;
   id.current ||= crypto.randomUUID();
   try{
     const res=await fetch("/api/partner/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:id.current,topic,locale:ja?"ja":"en"})});
     const result=await res.json();
     if(!res.ok||!result.reference)throw Error();
     set(result.reference);
   }catch{fail(true)}finally{sending.current=false;lock(false)}
 }
 if(!available)return null;
 return <form class="partnerDesk" onSubmit={send}>
   <h3>{t("Find your partnership team|提携窓口を選ぶ")}</h3>
   <p>{t("This demonstration saves only the selected topic and language in a separate test queue. For a response, use Partner inquiries above.|テスト用に分野と言語のみを保存します。実際のご相談は上の提携窓口をご利用ください。")}</p>
   {receipt?<p role="status">{t(["Implementation queue|導入窓口","Technology queue|技術窓口","Services queue|サービス窓口"][topicIndex])} · {receipt}</p>:<>
   <label>{t("Partnership|提携の分野")}<select name="topic" disabled={busy} value={topicIndex} onChange={e=>{id.current=null;chooseTopic(+e.currentTarget.value)}}>{["Implementation|導入","Technology|技術","Services|サービス"].map((x,i)=><option value={i}>{t(x)}</option>)}</select></label>
   <p class="partnerSummary">{t(["Implementation partners help plan configuration, migration and rollout.|導入パートナーは設定、移行、展開を支援します。","Technology partners connect data sources and integrate tools.|技術パートナーはデータやツールの連携を支援します。","Service partners support operations, training and ongoing review.|サービスパートナーは運用や研修、継続的な評価を支援します。"][topicIndex])}</p>
   <button class="btn" disabled={busy}>{t("Send test inquiry|テスト送信")}</button>
   {error&&<p role="alert">{t("Could not save. Please retry.|保存できません。再試行してください。")}</p>}</>}
 </form>
}

function CaseView({i}){
 const [step,pick]=state(0),m=M[i]
 const labels=i===4?["Cohort|対象","Periodic|定期","Ad hoc|随時"]:i===13?["Sources|情報源","Align|統合","Use|利用"]:["Input|入力","Review|確認","Outcome|結果"]
 return <div class="caseView"><div class="row"><strong><I n={m[1]}/> {m[0]}</strong><small>{t("Sample|例")}</small></div>
 <div class="segments">{labels.map((s,j)=><button aria-pressed={step===j} onClick={()=>pick(j)}>{t(s)}</button>)}</div>
 <div class="caseProgress" aria-hidden="true">{labels.map((_,j)=><i class={j<=step?"done":""}/>)}</div>
 <div aria-live="polite"><small>{t(labels[step])} · 0{step+1} / 03</small><h3>{t(m[4+step])}</h3>
 {i===3&&step===1&&<label>{t("Batch number|ロット番号")}<input readOnly value="B12"/></label>}

 {i===13&&step===2&&<List paths={[prod(4),prod(9)]}/>}</div>
 <button class="line nextStep" onClick={()=>pick((step+1)%3)}>{t(step===2?"Start again|最初から":"Next step|次へ")}<I/></button></div>
}
function DomainScenario({d,i}) {
 const [step,setStep]=state(0);
 const names=["Report / question|報告・照会","Next action|次の対応","Human review|担当者の確認"];
 return <div class="domainScenario">
   <div class="scenarioHeading"><I n={D[d][1]} size={26}/><div><small>{t("Synthetic scenario|架空事例")}</small><strong>{t(D[d][2])}</strong></div><span class="statusPill">{t("Illustrative|例示")}</span></div>
   <div class="scenarioSteps">{names.map((label,k)=><button type="button" aria-pressed={step===k} onClick={()=>setStep(k)}><span>0{k+1}</span>{t(label)}</button>)}</div>
   <div class="scenarioBody" aria-live="polite"><small>{t(names[step])}</small><h3>{t(scenarios[d][step])}</h3></div>
   <div class="scenarioFoot"><span>{t("Proposed starting module|候補モジュール")}</span><A p={prod(i)} c="line" icon="ArrowUpRight">{M[i][0]}</A></div>
 </div>;
}
function MarketAvailability({i}) {
 const [market,choose]=state("");
 return <div class="market marketCard"><div><small>{t("Availability checkpoint|提供状況の確認")}</small><h3>{t("Confirm your market|対象地域を確認")}</h3><p>{t("Product availability, configuration and intended use require confirmation. No release or regional entitlement is implied.|製品の提供状況、構成、用途は確認が必要です。提供を保証するものではありません。")}</p></div>
 <label>{t("Market|対象地域")}<select value={market} onChange={e=>choose(e.currentTarget.value)}><option value="">{t("Choose a market|地域を選択")}</option>{[["JP","Japan|日本"],["US","United States|米国"],["IN","India|インド"],["EU","Europe|欧州"],["OTHER","Other|その他"]].map(([key,label])=><option value={key}>{t(label)}</option>)}</select></label>
 <p role="status">{market?t("Availability not verified for the selected market. Ask the product team.|選択した地域の提供状況は未確認です。製品担当者にご確認ください。"):t("Select a market to prepare a contextual inquiry.|地域を選択して問い合わせを準備できます。")}</p>
 <A c="btn" icon={arrow} p="request-a-demo" href={url("request-a-demo")+"?product="+i+(dx>=0?"&domain="+dx:"")+(["JP","US","IN"].includes(market)?"&country="+market:"")}>{name("request-a-demo")}</A></div>;
}
function Detail() {
  let m = idx >= 0 ? M[idx] : D[dx],
    i = idx >= 0 ? idx : m[5],
    next =
      idx >= 0
        ? M.map((x, k) => k)
            .filter(
              (k) =>
                k !== idx &&
                (group(k) === group(i) || (i === 13 && core.includes(k))),
            )
            .slice(0, 3)
        : [i];
  return (
    <>
      <div class="wrap split overview">
        <div>
          {kicker(idx >= 0 ? m[2] : "Solutions|ソリューション")}
          <h1>{name(path)}</h1>
          <p>{t(m[3])}</p>
          <div class="tourActions">{demo()}{idx>=0&&<Tour i={i}/>}</div>
        </div>
        <div class="productDemo">
          {dx>=0?<DomainScenario d={dx} i={i}/>:<CaseView i={i} />}
          <small>
            {t("Illustrative interface · Sample data|画面例・サンプルデータ")}
          </small>
        </div>
      </div>
      <div class="tint">
        <div class="wrap pad split">
          <div>
            {kicker(dx>=0?"Example workflow|業務例":"Capabilities|主な機能")}
            <h2>{t(idx >= 0 ? m[2] : m[3])}</h2>
            <p>
              {t(
                idx >= 0
                  ? "Compare this measure before and after rollout, using the same reporting period and workload.|同一期間と業務量で導入前後を比較します。"
                  : m[4],
              )}
            </p>
            {idx===13&&<div class="flowDiagram"><div><span>{t("Case database|症例DB")}</span><span>{t("Partner feed|提携先データ")}</span></div><I n="ChevronDown"/><strong>PV DataHub · {t("Shared|共通")}</strong><I n="ChevronDown"/><div><A p={prod(4)}/><A p={prod(9)}/></div></div>}{idx>=0&&<strong class="metric"><I n="Activity"/> {t(workflows[i][3])}</strong>}{idx === 11 && (
              <div class="compare">
                <small>{t("Synthetic adult safety reports · same population|架空の成人安全性報告・同一集団")}</small><br />Q1 <meter value="12" max="20" />
                12
                <br />
                Q2 <meter value="18" max="20" />
                18
              </div>
            )}
            {idx>=0&&<div class="sourceLink">{external([0,2,4,5,6,7,9,10,13].includes(i)?prod(i):"platform/products",[0,2,4,5,6,7,9,10,13].includes(i)?"Official product information|公式製品情報":"Official product catalog|公式製品一覧")}</div>}
            {idx === 9 && recording &&
              link(article(recording), "Watch signal review|シグナル評価を見る")}
          </div>
          <div>
            {dx>=0 && <div class="domainContext"><small>{t("Domain scenario · fictional|領域の架空事例")}</small><br/><strong>{t("Proposed starting product|推奨製品")} · {M[i][0]}</strong></div>}
            <Workflow lines={dx>=0?scenarios[dx]:workflows[i].slice(0,3)} />
          </div>
        </div>
      </div>
      <div class="wrap pad">
        <h2>
          {t(
            dx >= 0
              ? "Where to start|おすすめ製品"
              : "Related products|関連製品",
          )}
        </h2>
        {dx >= 0 && <p>{t(M[i][3])}</p>}
        <List paths={next.map(prod)} />
        {dx>=0 && <MarketAvailability i={i}/>}
        {idx>=0&&<details class="evidence"><summary>{t("How to evaluate this workflow|業務の評価方法")}</summary>
         <p>{t(m[4])} {t(m[5])} {t(m[6])}</p>
         <p>{t("Measure|評価指標")} · {t(workflows[i][3])}</p>
         <A c="line" href={url("interact")+"?product="+i} icon={arrow}>{t("Find related resources|関連資料を探す")}</A></details>}
        <details>
          <summary>
            {t("Business value and availability|導入効果と提供地域")}
          </summary>
          <p>
            {t(
              "Compare review time and rework before and after implementation. Confirm regional availability and configuration with the product team.|導入前後の評価時間と手戻りを比較します。提供地域と設定は製品担当にご確認ください。",
            )}
          </p>
          {link("roi")}
        </details>
        <details>
          <summary>{t("How AI review works|AIによる支援")}</summary>
          <p>
            {t(
              "Explore sample suggestions and reviewer controls. Specific module support depends on your configuration.|提案と確認手順の例をご覧ください。対応機能は構成により異なります。",
            )}
          </p>
          <A c="line" href={url("pvone-ai/governance")+"?workflow="+Math.min(group(i),2)} icon={arrow}>{name("pvone-ai/governance")}</A>
        </details>
        {idx >= 0 && <ModulePager />}
      </div>
    </>
  );
}
const agents = [
  [
    "Complete a case|症例の補完",
    "Onset date missing|発現日なし",
    "Ask for the onset date|発現日を照会",
    "Case specialist|症例担当者",
  ],
  [
    "Check a report|報告を確認",
    "Q1 table lacks a filter|第1四半期の表に条件なし",
    "Limit to Q1 records|第1四半期に限定",
    "Reporting lead|報告責任者",
  ],
  [
    "Check a signal|シグナル確認",
    "Two reports share a reference|2件の参照番号が一致",
    "Compare for duplication|重複の可能性を確認",
    "Signal assessor|評価者",
  ],
];
function AI() {
  let [a, set] = state(0),
    [result, save] = state(""),
    [edit, change] = state(false),
    [note, update] = state(""),
    m = agents[a];
 useLayoutEffect(()=>{if(path&&/^[012]$/.test(param("workflow")))set(+param("workflow"))},[]);
  return (
    <section class="wrap pad split" id="review">
      <div>
        {kicker("PVOne.AI")}
        <h2>{t("AI suggests. You decide.|AIが提案し、人が判断。")}</h2>
        <p>
          {t(
            "Trace a suggestion back to the original information. Review, correct or decline it before recording a decision.|元情報から提案を確認し、修正や却下を経て判断を記録します。",
          )}
        </p>
        {path && (
          <div class="tabs">
            {agents.map((g, i) => (
              <button
                aria-pressed={a === i}
                onClick={() => {
                  set(i);query("workflow",String(i));
                  save("");
                  update("");
                  change(false);
                }}
              >
                {t(g[0])}
              </button>
            ))}
          </div>
        )}
        {path==="pvone-ai/agents"&&<div class="agent"><strong>{t(["Case follow-up assistant|症例追跡支援","Reporting assistant|報告支援","Duplicate review assistant|重複確認支援"][a])}</strong><p>{t("Simulation · Release unconfirmed · Human approval required|シミュレーション・提供未確認・人の承認が必要")}</p><dl class="reviewTrail">{["Trigger|開始条件","Proposed output|提案","Review owner|確認担当"].map((label,j)=><div><dt>{t(label)}</dt><dd>{t(m[j+1])}</dd></div>)}</dl></div>}
 {path==="pvone-ai/governance"&&<p>{t("Compare the original suggestion with your final decision. This exercise uses fictional data and resets when you leave.|提案と判断を比較します。架空のデータを使用し、ページを離れるとリセットされます。")}</p>}
 {path
          ? link(prod(core[a]))
          : link("pvone-ai", "Explore PVOne.AI|PVOne.AIを見る")}
      </div>
      <div class="ai">
        <div class="row">
          <strong>
            <I n="Sparkles" /> PVOne.AI
          </strong>
          <small>{t("Simulation|シミュレーション")} · v1.0</small>
        </div>
        <p>
          {t(m[3])} · {t(m[1])}
        </p>
        <div class="suggest">
          <small>{t("Suggested action|提案")} · 94%</small>
          <h3>{t(m[2])}</h3>
        </div>
        {result ? (
          <div role="status">
            <p>{t("Decision|判断")} · {result}</p><p>{t(m[3])} · {t(result===t(m[2])?"Approved as suggested|提案を承認":result===t("Declined|却下")?"Declined|却下":"Corrected by reviewer|担当者が修正")}</p>
            {path==="pvone-ai/governance" && <dl class="reviewTrail">
              <div><dt>{t("Model version|モデル版")}</dt><dd>Demo v1.0</dd></div>
              <div><dt>{t("Original input|元の入力")}</dt><dd>{t(m[1])}</dd></div>
              <div><dt>{t("Suggestion|提案")}</dt><dd>{t(m[2])} · 94%</dd></div>
              <div><dt>{t("Responsible reviewer|担当者")}</dt><dd>{t(m[3])}</dd></div>
              <div><dt>{t("Reviewer correction / outcome|修正・結果")}</dt><dd>{result}</dd></div>
              <small>{t("Simulation only; no clinical record is saved.|シミュレーションのみ。診療記録は保存されません。")}</small>
            </dl>}
            {path==="pvone-ai/governance" && <A c="line" href={url("request-a-demo")+"?product="+core[a]} icon={arrow}>{name("request-a-demo")}</A>}
            <button
              class="line"
              onClick={() => {
                save("");
                change(false);
              }}
            >
              {t("Reset|リセット")}
            </button>
          </div>
        ) : edit ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) save(note);
            }}
          >
            <input
              aria-label={t("Correction|修正")}
              value={note}
              onInput={(e) => update(e.target.value)}
              required
            />
            <button class="line">{t("Save decision|判断を保存")}</button>
          </form>
        ) : (
          <div class="actions">
            <button class="btn" onClick={() => save(t(m[2]))}>
              {t("Approve|承認")}
            </button>
            <button
              onClick={() => {
                update(t(m[2]));
                change(true);
              }}
            >
              {t("Edit|編集")}
            </button>
            <button onClick={() => save(t("Declined|却下"))}>
              {t("Decline|却下")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
function Articles({ items }) {
  const now=useClock();
  return (
    <div class="grid">
      {items.map((r) => (
        <A c="tile article" p={article(r)}><div class={"cover art-"+r[0]} aria-hidden="true">
          {r[0]==="events" ? <div class="dateBlock"><b>{r[3].slice(-2)}</b>{new Date(r[3]+"T00:00:00Z").toLocaleString(ja?"ja-JP":"en-US",{month:"short",timeZone:"UTC"})}</div>
          : r[0]==="podcasts" ? <div class="wave">{Array.from({length:42},(_,i)=><i style={{height:12+Math.abs(Math.sin(i*8)*Math.cos(i*.18))*80+"%"}}/>)}</div>
          : r[0]==="publications" ? <div class="paper">TXT</div> :
          <><img loading="lazy" alt="" src={"/media/"+(["webinars","insights","events"].includes(r[0])?"network-768":r[0]==="case-studies"||r[0]==="podcasts"?"people-768":"hero-768")+".webp"}/><I n={({events:"Globe",webinars:"Play",podcasts:"Activity",news:"BookOpen",publications:"Download"})[r[0]]||"Files"} size={24}/></>}</div>
          <small>
            {name(r[0])} · {r[3]}
          </small>
          <h3>{t(r[2])}</h3>
          <p>{t(r[6])}{r[0]==="publications" && t(" · < 1 KB| · 1 KB未満")}</p>
          <span class="line">
            {t(
              sessionMode(r,now)==="register" ? "Register|参加申込" : r[1] === "signal-detection" || sessionMode(r,now)==="replay"
                ? "Watch|視聴"
                : r[0] === "podcasts"
                  ? "Listen|聴く"
                  : upcoming(r,now)
                    ? "Event details|イベント詳細"
                    : "View details|詳細",
            )}
            <I />
          </span>
        </A>
      ))}
    </div>
  );
}
function Library() {
  let type = useFilter("format"),
    mod = useFilter("product"),
    d = useFilter("domain"),
    f = type[0] || (path in cats ? path : ""),
    items = R.filter(
      (r) =>
        (!f || f === r[0]) &&
        (!mod[0] || mod[0] == r[4]) &&
        (!d[0] || d[0] == r[5]),
    ).sort((a, b) => b[3].localeCompare(a[3]));
  const now=useClock(), past=r=>!upcoming(r,now);
  const registration = items.filter(r=>sessionMode(r,now)==="register").sort((a,b)=>a[10].start.localeCompare(b[10].start));
  const rest=items.filter(r=>!registration.includes(r));
  // Drive URLs from hydrated filters, not location during the first client render.
  // Server markup and initial virtual DOM must agree, then the effects update both.
  const filterQuery = new URLSearchParams();
  if(mod[0]) filterQuery.set("product",mod[0]);
  if(d[0]) filterQuery.set("domain",d[0]);
  const filterSuffix=filterQuery.size ? "?"+filterQuery.toString() : "";
  return (
    <div class="wrap pad">
      <div class="tabs">
        <A p="interact" href={url("interact")+filterSuffix} aria-current={!f ? "page" : null}>
          {t("All|すべて")}
        </A>
        {Object.keys(cats).map((k) => (
          <A
            p={k}
            href={url(k)+filterSuffix}
            aria-current={f === k ? "page" : null}
          />
        ))}
      </div>
      <div class="filters">
        <Filter label="Product|製品" pair={mod} items={productOptions} />
        <Filter label="Domain|領域" pair={d} items={domainOptions} />
        <button
          onClick={() => {
            mod[1]("");
            d[1]("");
            type[1]("");
            if(path in cats) location.assign(url("interact"));
          }}
        >
          {t("Reset filters|絞り込みを解除")}
        </button>
      </div>
      <p class="resultCount" role="status" aria-live="polite">{items.length} {t("resources|件の資料")}</p>
      {!items.length ? (
        <p>
          {t(
            "No matches. Reset the filters to see more.|該当なし。絞り込みを解除してください。",
          )}
        </p>
      ) : f==="webinars"&&registration.length ? (<><h3>{t("Upcoming webinars|開催予定のウェビナー")}</h3><Articles items={registration}/>{rest.length>0&&<><h3>{t("Recordings and past sessions|録画・過去のウェビナー")}</h3><Articles items={rest}/></>}</>) : f === "events" ? (
        <>
          <h3>{t("Upcoming|開催予定")}</h3>
          {items.every(past)?<p role="status">{t("No upcoming events match these filters.|該当する開催予定のイベントはありません。")}</p>:<Articles items={items.filter((r) => !past(r)).sort((a,b)=>a[3].localeCompare(b[3]))} />}
          <h3>{t("Past events|過去のイベント")}</h3>
          <Articles items={items.filter(past)} />
        </>
      ) : (
        <Articles items={items} />
      )}
    </div>
  );
}
function SessionTiming({r,now}) {
 const [localeTime,setTime]=state("");
 const session=r[10];
 effect(()=>{
   if(!session)return;
   try{setTime(new Intl.DateTimeFormat(ja?"ja-JP":"en-US",{dateStyle:"medium",timeStyle:"short"}).format(new Date(session.start)))}catch{}
 },[]);
 if(!session)return null;
 const mode=sessionMode(r,now);
 return <div class="sessionTiming"><I n="Clock" size={24}/><div><small>{t("Reviewed session schedule|確認済みの日程")}</small>
 <strong>{session.start.slice(0,16).replace("T"," ")} UTC</strong>{localeTime&&<span>{t("Your local time|現地時間")} · {localeTime}</span>}
 <span>{t("Speaker|講師")} · {session.speaker}</span>
 <span>{t(mode==="register"?"Registration open|受付中":mode==="replay"?"Replay available|録画あり":"Registration closed|受付終了")}</span></div></div>;
}
function Article() {
  const r = resource, now=useClock();
  const related=R.find(x=>r[0]==="insights"&&x!==r&&x[0]==="insights")||R.find(x=>x!==r&&(x[4]===r[4]||x[5]===r[5])) || R.find(x=>x!==r);
  return (
    <div class="wrap pad split story">
      <div>
        {kicker(r[6])}
        <h1>{t(r[2])}</h1>
        <small>
          {r[3]} · {name(r[0])}
        </small>
        <p>{t(r[7])}</p>
        <SessionTiming r={r} now={now}/>
        {r[0]==="events"&&<div class="sessionTiming"><I n="Clock"/><div>
         <strong>{t(upcoming(r,now)?"Upcoming event|開催予定":"Past event|終了済み")}</strong>
         <span>{r[3]} · {t(r[6])}</span>
         {upcoming(r,now)&&r[1]==="tokyo"&&<>{external(r[8],"Organizer and event details|主催者と詳細")}{external("mailto:info@rxlogix.com?subject=PV%20Innovation%20Conference%20Japan%202027%20meeting","Request a meeting by email|面談をメールで依頼")}</>}
        </div></div>}
      </div>
      {r[1] === "signal-detection" || sessionMode(r,now)==="replay" ? (
        <Media kind={r[10]?.media?"webinar":"signal"} replay={r[10]?.media}/>
      ) : r[0] === "podcasts" ? (
        <Media kind="audio" />
      ) : (
        <img
          class="photo"
          src={
            "/media/" +
            (r[0] === "case-studies" ? "people" : "network") +
            ".webp"
          }
          alt=""
        />
      )}
      <div class="storyLinks">
        <div class="sourceNote">{t("Reference content. Dates, permissions and claims should be confirmed with the source owner before corporate publication.|参考情報です。公開前に日付、権利、記載内容を提供元に確認してください。")}</div>
        {r[1]==="migration"&&<div class="market"><strong>{t("Migration scope|移行範囲")}</strong><p>{t("Legacy case management to the RxLogix platform. The publication date does not establish the rollout period or a measured improvement.|既存の症例管理からRxLogixへの移行事例です。掲載日は導入期間や効果を示すものではありません。")}</p></div>}
        {r[0]==="insights" && <p class="byline">{t("Illustrative editorial note · RxLogix website concept team|編集例・ウェブサイト提案チーム")}</p>}
        {r[0]==="publications" && <p class="byline">{t("Plain text file · UTF-8 · less than 1 KB|テキスト・UTF-8・1 KB未満")}</p>}
        {sessionMode(r,now)==="ended"&&<p>{t("Registration closed. A recording is not yet available.|受付終了。録画は未公開です。")}</p>}
        {r[8] && r[1]!=="tokyo" && (r[0]!=="events"||upcoming(r,now)) && (!r[10]||sessionMode(r,now)==="register") &&
          external(
            r[8],
            (upcoming(r,now)||sessionMode(r,now)==="register")
              ? "Registration & agenda|申込と日程"
              : r[0] === "webinars"
                ? "Official webinar|公式ウェビナー"
                : "Read original|原文を読む",
          )}
        {r[0] === "publications" && (
          <a class="line" download href={"/checklist" + +ja + ".txt"}>
            {t("Download checklist|資料をダウンロード")}
            <I n="Download" />
          </a>
        )}
        <List paths={[prod(r[4]), dom(r[5]), r[0],...(related?[article(related)]:[])]}/>
      </div>
    </div>
  );
}
function dist(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    let prev = row;
    row = [i + 1];
    for (let j = 0; j < b.length; j++)
      row.push(
        Math.min(
          prev[j] + (a[i] === b[j] ? 0 : 1),
          prev[j + 1] + 1,
          row[j] + 1,
        ),
      );
  }
  return row[b.length];
}
function Search({ compact = false }) {
  const [q, update] = state("");
  effect(()=>{ if(!compact) update(param("q")); },[]);
  function set(value) {
    update(value);
    if (!compact) query("q",value);
  }
  function navigate(e) {
    if (e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
    const links=[...e.currentTarget.querySelectorAll(".list a")];
    if (e.key==="Enter" && e.target===u.current && x && rank.length) {
      e.preventDefault();links[0]?.click();
    }
    if (e.key==="ArrowDown" || e.key==="ArrowUp") {
      e.preventDefault();
      const index=links.indexOf(e.target)+(e.key==="ArrowDown"?1:-1);
      (links[Math.min(index,links.length-1)] || u.current).focus();
    }
  }
  let
    x = q.toLowerCase().trim(),
    u = ref();
  effect(() => u.current.focus(), []);
  let rank = Object.keys(P)
    .filter((k) => k && !["confirmation", "404", "site-search"].includes(k))
    .map((p) => {
      let m = M.find((_, i) => prod(i) === p),
        r = R.find((r) => article(r) === p),
        titles = P[p].toLowerCase().split("|"),
        w = [P[p], ...(m || []), ...(r || [])].join(" ").toLowerCase();
      return [
        p,
        titles.includes(x)
          ? 1
          : titles.some(s=>s.includes(x))
            ? 2
            : x.split(/\s+/).every((a) => w.includes(a))
              ? 3
              : x.length >= 5 && x.length < 40 && titles.some(s=>dist(x,s)<=2)
                ? 4
                : 5,
      ];
    })
    .filter((a) => a[1] < 5)
    .sort((a, b) => a[1] - b[1]);
  return (
    <div class={compact ? "searchBody" : "wrap pad"} onKeyDown={navigate}>
      <input
        type="search"
        ref={u}
        placeholder={t(
          "Try “aggregate reporting” or “PV Signal”|「症例管理」や「PV Signal」で検索",
        )}
        aria-label={name("site-search")}
        value={q}
        maxLength="90"
        onInput={(e) => set(e.target.value)}
      />
      <p aria-live="polite">
        {t(
          !x
            ? "Popular destinations|よく見られるページ"
            : !rank.length
              ? "No results. Try these pages.|該当なし。こちらをご覧ください。"
              : rank[0][1] === 4
                ? "Did you mean…|もしかして"
                : "Results|検索結果",
        )}
      </p>
      <List
        paths={
          x && rank.length
            ? rank.slice(0,compact ? 6 : rank.length).map((a) => a[0])
            : [finderPath, "platform", "solutions", "webinars", "contact"]
        }
      />
    </div>
  );
}
function Demo() {
  let [busy, lock] = state(false),
    [sample,setSample] = state(false),
    [err, error] = state({}),
    [live, mode] = state(false),
    [id, idSet] = state(""),
    [receipt, setReceipt] = state(""),
    [testRoute, setTestRoute] = state(""),
    [product, choose] = state(""),
    [country, select] = state(""),
    form = ref(), submitting = ref(false);
  const draftKey = "rxDemoDraft-" + (ja ? "ja" : "en");
  const readDraft = () => {
    try { const value=JSON.parse(sessionStorage.getItem(draftKey) || "{}"); return value && typeof value==="object" ? value : {}; }
    catch { return {}; }
  };
  const writeDraft = (value) => { try { sessionStorage.setItem(draftKey, JSON.stringify(value)); } catch {} };
  const newId = () => crypto.randomUUID();
  useLayoutEffect(() => {
    if (path === "confirmation") {
      setReceipt(sessionStorage.rxReceipt || "");
      setTestRoute(sessionStorage.rxTestRoute || "");
      return;
    }
    const d=readDraft();
    const initial=/^(?:[0-9]|1[0-3])$/.test(param("product")) ? param("product") : "";
    const compatible=d.id && (!initial || initial===d.product) && (d.domain||"")===param("domain");
    const nextId=compatible ? d.id : newId();
    const chosen=initial || (compatible && M[d.product] ? d.product : "");
    choose(chosen);
    const market=regions.includes(param("country"))?param("country"):"";
    if(compatible && d.country) select(d.country); else if(market) select(market);
    idSet(nextId);
    writeDraft({id:nextId,product:chosen,country:compatible?d.country:market,domain:param("domain")});
    track("demo_start");
    fetch("/api/request/")
      .then((r) => r.json())
      .then((a) => mode(!!a.live))
      .catch(() => {});
  }, []);
  if (path === "confirmation")
    return (
      <div class="wrap pad">
        <h1>
          {receipt
            ? t(
                receipt.startsWith("TEST")
                  ? "Test completed|テスト完了"
                  : "Request received|受付完了",
              )
            : t("No recent request|最近の依頼はありません")}
        </h1>
        <p class="receiptCode" role="status" aria-atomic="true">{receipt}</p>
        {receipt.startsWith("TEST") && testRoute && <div class="receiptRoute"><I n="CircleCheck" size={25}/><div><strong>{t("Test routing result|テスト振り分け結果")} · {testRoute}</strong><p>{t("Synthetic route only. No Salesforce or sales-team delivery was made.|テスト用の振り分けです。Salesforceや営業部門への送信は行われません。")}</p></div></div>}
        <p>
          {receipt &&
            t(
              receipt.startsWith("TEST")
                ? "Test only. No contact information was sent to sales. For a real meeting, use the official RxLogix contact page.|テスト用です。営業への送信はありません。実際の申込は公式ページへ。"
                : "The sales team will follow up by email.|営業担当からメールでご連絡します。",
            )}
        </p>
        {external("contact-us", "Official contact page|公式お問い合わせ")}
        <List paths={["", "platform", "request-a-demo"]} />
      </div>
    );
  function issue(k, value) {
    if (!value.trim()) return t("Required|必須");
    if (k==="email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))
      return t("Enter a valid work email.|有効なメールを入力してください。");
    if (/[<>\r\n]/.test(value)) return t("Remove angle brackets.|山かっこを削除してください。");
  }
  async function submit(e) {
    e.preventDefault();
    if (submitting.current) return;
    const data = Object.fromEntries(new FormData(e.currentTarget)),
      errors = {};
    for (let k of ["person", "email", "org", "country", "product"])
      if (issue(k,data[k] || "")) errors[k] = issue(k,data[k] || "");
    error(errors);
    if (Object.keys(errors).length) {
      const first=Object.keys(errors)[0];
      requestAnimationFrame(()=>{
        const field=form.current?.elements[first];
        if(!field)return;
        field.focus({preventScroll:true});
        field.scrollIntoView({block:"center",behavior:"instant"});
      });
      return;
    }
    submitting.current=true;
    lock(true);
    const prior=readDraft();
    const requestId=prior.id && prior.product===data.product && (!prior.country || prior.country===data.country) ? prior.id : (prior.id ? newId() : id || newId());
    idSet(requestId);
    writeDraft({id:requestId,product:data.product,country:data.country,domain:param("domain")});
    try {
      const source = document.referrer && new URL(document.referrer),
        campaign =
          analyticsAllowed(localStorage)
            ? JSON.parse(sessionStorage.rxCampaign || "{}")
            : {};
      let res = await fetch("/api/request/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(live
            ? data
            : {
                product: data.product,
                country: data.country,
                consent: data.consent,
              }),
          live,
          id: requestId,
          domain: param("domain"),
          locale: ja ? "ja" : "en",
          source: analyticsAllowed(localStorage) && source?.origin === location.origin ? source.pathname : "",
          analyticsConsent: analyticsAllowed(localStorage),
          campaign,
        }),
      });
      let out = await res.json();
      if (res.status===409) {
        error({server:t("This reference belongs to a different request. Start a new test request only if you intended a new submission.|別の依頼に使用済みです。新たな依頼を意図した場合のみ再入力してください。"), conflict:true});
        submitting.current=false;lock(false);return;
      }
      if (!res.ok || !out.reference) throw Error();
      if (out.storage === "browser")
        localStorage.setItem(
          "demo-" + out.reference,
          JSON.stringify({ reference: out.reference, product: data.product }),
        );
      sessionStorage.rxReceipt = out.reference;
      if(!live && ["JP","US","IN","fallback"].includes(out.territory))sessionStorage.rxTestRoute=out.territory;else sessionStorage.removeItem("rxTestRoute");
      sessionStorage.removeItem(draftKey);
      track("demo_submit");
      location.assign(url("confirmation"));
    } catch {
      error({
        server: t(
          "Unable to save. Check the fields and retry.|保存できません。再試行してください。",
        ),
      });
      submitting.current=false;
      lock(false);
    }
  }
  let labels = {
    person: "Full name|氏名",
    email: "Work email|勤務先メール",
    org: "Organization|組織名",
    country: "Country|国",
    product: "Product interest|関心のある製品",
  };
  let locale = new Intl.DisplayNames([ja ? "ja" : "en"], { type: "region" });
  return (
    <div class="wrap pad split">
      <div>
        <h1>{name(path)}</h1>
        <p>
          {t(
            live
              ? "Tell our team what you would like to see.|ご希望の製品をお選びください。"
              : "Test form. Use fictional details. Your name, email and organization stay in this browser. No meeting will be booked.|テスト用です。架空の情報を使用してください。氏名、メール、会社名は送信されず、予約も行われません。",
          )}
        </p>
        {!live &&
          external(
            "contact-us",
            "Request a real demo on RxLogix.com|公式サイトでデモを依頼",
          )}
        <p>
          {t(
            "Do not enter patient information or safety reports.|患者情報や安全性報告は入力しないでください。",
          )}
        </p>
        {link("safety-reporting")}
        {product!=="" && M[product] && <aside class="demoContext"><small>{t("Selected product|選択製品")}</small><strong>{M[product][0]}</strong><p>{t(M[product][3])}</p><A p={prod(Number(product))} c="line" icon="ArrowUpRight">{t("Review product|製品を見る")}</A></aside>}
      </div>
      <form class="request" aria-label={t("Demo request|デモ依頼")} ref={form} onInput={()=>setSample(false)} onSubmit={submit} noValidate>
        {!live && (
          <button
            type="button"
            class="line"
            onClick={() => {
              error(previous=>({server:previous.server,conflict:previous.conflict}));
              let f = form.current.elements;
              setSample(true);
              f.person.value = "Alex Example";
              f.email.value = "alex@example.org";
              f.org.value = "Example Lab";
              select(ja ? "JP" : "US");
              choose(product || "0");
            }}
          >
            {t("Fill sample details|入力例を使用")}
          </button>
        )}
        <span class="formStatus" role="status" aria-atomic="true">{busy?t("Sending request…|送信中…"):sample?t("Sample details filled. Review the five fields before submitting.|入力例を反映しました。送信前に5項目をご確認ください。"):""}</span>
        {Object.keys(labels).map((k) => {
          let props = {
            name: k,
            required: true,
            onBlur: e=>{
              const value=e.currentTarget.value;
              if(value || err[k]) error(prev=>({...prev,[k]:issue(k,value)}));
            },
            onInput: e=>{
              if(err[k] && !issue(k,e.currentTarget.value)) error(prev=>({...prev,[k]:undefined}));
            },
            "aria-labelledby": "field-"+k,
            "aria-invalid": !!err[k],
            "aria-describedby": err[k] ? k + "Err" : undefined,
          };
          return (
            <label>
              <span id={"field-"+k}>{t(labels[k])}</span>
              {k === "country" || k === "product" ? (
                <select
                  {...props}
                  value={k === "country" ? country : product}
                  onChange={(e) =>
                    (k === "country" ? select : choose)(e.target.value)
                  }
                >
                  <option value="">{t("Select|選択")}</option>
                  {k === "product"
                    ? productOptions.map(([i, n]) => (
                        <option value={i}>{n}</option>
                      ))
                    : regions.map((c) => (
                        <option value={c}>{locale.of(c)}</option>
                      ))}
                </select>
              ) : (
                <input
                  {...props}
                  type={k === "email" ? "email" : "text"}
                  maxLength="120"
                  autoComplete={
                    { person: "name", org: "organization", email: "email" }[k]
                  }
                />
              )}
              {err[k] && (
                <span id={k + "Err"} class="err" role="alert">
                  {err[k]}
                </span>
              )}
            </label>
          );
        })}
        <label class="check">
          <input type="checkbox" name="consent" />
          {t(
            "Email me product updates (optional)|製品情報の受信を希望（任意）",
          )}
        </label>
        <A c="line" p="privacy" />
        {err.server && (
          <p role="alert" class="err">
            {err.server}
          </p>
        )}
        {err.conflict && <button type="button" class="line" onClick={()=>{
          const fresh=newId(); idSet(fresh); writeDraft({id:fresh,product,country,domain:param("domain")}); error({});
        }}>{t("Start a new request|新規依頼を開始")}</button>}
        <button disabled={busy || !id || !!err.conflict} class="btn">
          {busy
            ? t("Sending…|送信中…")
            : t(
                err.server
                  ? "Retry|再試行"
                  : live
                    ? "Request a Demo|デモを依頼"
                    : "Submit test request|テスト送信",
              )}
          <I />
        </button>
      </form>
    </div>
  );
}
function Calculator() {
  const roi = path === "roi",
    [v, set] = state(roi ? [150, 100] : [50000, 30000, 10000, 24000]),
    [year, years] = state(3);
  let labels = roi
    ? ["Benefit|利益", "Cost|費用"]
    : [
        "Build · upfront|開発・初期",
        "Build · annual|開発・年間",
        "Buy · upfront|購入・初期",
        "Buy · annual|購入・年間",
      ];
  return (
    <div class="calc">
      <h3>{t("Illustrative model · USD|試算・米ドル")}</h3>
      <p>
        {t(
          roi
            ? "Use benefits and costs for the same period.|同一期間の利益と費用を入力します。"
            : "Include staffing, hosting, validation, integration, upgrades and licensing.|人員、設備、検証、連携、更新、ライセンスを含めます。",
        )}
      </p>
      <div class="inputs">
        {labels.map((l, i) => (
          <label>
            {t(l)}
            <input
              type="number"
              min="0"
              step="any"
              value={v[i]}
              onInput={(e) =>
                set(v.map((x, j) => (j === i ? e.target.value : x)))
              }
            />
          </label>
        ))}
      </div>
      {!roi && (
        <div class="tabs">
          {[3, 5].map((n) => (
            <button aria-pressed={n === year} onClick={() => years(n)}>
              {n}
              {t(" years|年")}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite">
        {v.some((x) => x < 0 || x === "") ? (
          <p class="err">
            {t("Enter nonnegative amounts.|0以上を入力してください。")}
          </p>
        ) : roi ? (
          <h2>
            ROI ·{" "}
            {Number(v[1])
              ? Math.round(((v[0] - v[1]) / v[1]) * 1000) / 10 + "%"
              : t("Unavailable|算出不可")}
          </h2>
        ) : (
          <table>
            <thead>
              <tr>
                {["Year|年", "Build|開発", "Buy|購入", "Difference|差"].map(
                  (x) => (
                    <th>{t(x)}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: year }, (_, i) => {
                let a = +v[0] + v[1] * (i + 1),
                  b = +v[2] + v[3] * (i + 1);
                return (
                  <tr>
                    {[i + 1, a, b, a - b].map((x) => (
                      <td>{x.toLocaleString()}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
const info = {
  company: [
    "Technology for the people who monitor medicine safety across the world.|世界の医薬品安全性を支える技術。",
    "RxLogix brings together pharmacovigilance software, implementation services and operational support. Explore the teams and offices behind the platform.|RxLogixは医薬品安全性監視ソフトウェア、導入支援、運用支援を提供しています。",
    "company",
  ],
  partners: [
    "Work with RxLogix|提携のご相談",
    "Explore implementation, technology and service partnerships with the alliances team. Use the dedicated partner channel for inquiries.|導入・技術・サービス提携のお問い合わせは専用窓口をご利用ください。",
    "partnership",
  ],
  "why-rxlogix": [
    "From intake to signal review|受付からシグナル評価まで",
    "Compare migration work, recurring costs and review time. Check the evidence for each workflow before estimating a return.|移行作業、継続費用、レビュー時間を比較し、収益を見積もる前に各業務の根拠を確認します。",
    "platform",
  ],
  "build-vs-buy": [
    "Who will maintain your safety system?|安全性システムを誰が保守しますか",
    "Compare delivery and ongoing work over the same period. Include the work needed for changing regional reporting rules.|地域ごとの報告ルールの変更対応も含め、同じ期間で比較します。",
  ],
  "ownership-costs": [
    "Plan beyond the first year.|初年度以降の計画",
    "Separate one-time migration and setup from recurring validation, staffing and subscription costs. The table shows cumulative costs.|初期移行と設定を継続費用から分け、累積費用を比較します。",
  ],
  roi: [
    "Make the baseline explicit.|基準を明確に。",
    "Measure hours saved against your current process. Subtract implementation and operating costs from the benefit, then divide by total cost.|短縮時間を従来と比較し、利益から費用を引いて総費用で割ります。",
  ],
  trust: [
    "Prepare for a security review.|セキュリティ審査の準備",
    "Ask the team for current hosting, integration and validation documentation. Confirm scope and dates before relying on a certification.|最新のホスティング、連携、検証資料を担当者に依頼し、認証範囲と日付をご確認ください。",
    "cloud-operations/hosting",
  ],
  "regulatory-adoption": [
    "Safety surveillance in practice|安全性監視の実際",
    "Review published examples of surveillance, signal management and analytics in the company’s case study library. References describe deployments and imply no endorsement.|公開導入事例から監視、シグナル管理、分析の実例をご覧ください。導入は推奨を意味しません。",
    "case-study",
  ],
  innovation: [
    "Product developments|製品の進化",
    "Follow published software deployments and explore the workflows behind each update.|公開された導入情報と関連業務をご覧ください。",
    "news",
  ],
  "safety-reporting": [
    "This site cannot receive safety reports.|このサイトでは安全性報告を受け付けていません。",
    "Use the official reporting channel identified by the product manufacturer or your local medicines authority. Do not send a report through sales, search or a demo form.|製造販売業者または各国の規制当局が指定する公式窓口をご利用ください。営業、検索、デモフォームには送信しないでください。",
  ],
  privacy: [
    "Your preferences|設定",
    "This submission uses browser storage for preferences and a test reference. Optional measurement is off by default. Only page and action names enter the local analytics queue.|設定とテスト番号をブラウザに保存します。任意の測定は初期設定で無効です。ページと操作名のみが分析用に記録されます。",
    "rxlogix-privacy-policy",
  ],
};
const locations = [
  [
    "United States",
    "Aventura",
    "20801 Biscayne Boulevard, Suite 302, FL 33180",
  ],
  ["United States", "Princeton", "300 Carnegie Center Dr, Suite 150, NJ"],
  ["United States", "Irvine", "7545 Irvine Center Drive, Suite 200, CA"],
  ["Japan", "Tokyo", "18F JR Shinjuku Miraina Tower, 4-1-6 Shinjuku"],
  ["India", "Noida", "A-1 Windsor IT Park, Sector 125"],
  ["India", "Bengaluru", "30/A 14th Cross, 9th Main Rd, HSR Layout"],
  ["United Kingdom", "Essex", "1760, 321–323 High Road, Chadwell Heath"],
  ["Germany", "Lörrach", "Wallbrunnstraße 24"],
];
const bios=[
 "Raj founded RxLogix in 2010 after leading pharmacovigilance implementations at Relsys and Oracle.|RajはRelsysとOracleで医薬品安全性監視システムの導入を指揮し、2010年にRxLogixを設立しました。",
 "James worked in capital markets and corporate finance before joining RxLogix. He previously served as CFO of Renalytix.|Jamesは資本市場や企業財務で経験を積み、Renalytixの最高財務責任者を務めました。",
 "Stefan has led international sales teams for life sciences software, including products for clinical operations and quality management.|Stefanは臨床業務や品質管理を含むライフサイエンス向けソフトウェアの国際営業チームを率いてきました。",
 "Suranjan’s work brings together regulatory science, health informatics and drug safety. He studied mathematics and computer science.|Suranjanは数学とコンピュータサイエンスを学び、規制科学、医療情報学、医薬品安全性に携わってきました。"
];
const people = [
  [
    "Raj More",
    "Chief Architect & CEO|最高経営責任者",
    "raj-more-chief-architect-ceo",
  ],
  [
    "James Sterling",
    "Chief Financial Officer|最高財務責任者",
    "james-sterling",
  ],
  ["Stefan Rupp", "VP, Business Development|事業開発担当副社長", "stefan-rupp"],
  [
    "Suranjan De",
    "VP, Client Relations & Product Innovation|顧客関係・製品革新担当副社長",
    "suranjan-de",
  ],
];
const jobs = [
  ["Technical Architect", "Engineering", "technical-architect"],
  ["ETL Test Lead", "Quality", "etl-test-lead"],

];
function Other() {
  const updateFilter=useFilter("module"),city=useFilter("city"),area = useFilter("area"),
    [consent, set] = state("");
  effect(() => {
    const sync=()=>{const allowed=analyticsAllowed(localStorage);set(allowed?"yes":"no");if(!allowed)clearTracking(sessionStorage,window.dataLayer)};
    sync();window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);
  }, []);
  const updates = R.filter(r=>r[0]==="news").sort((a,b)=>b[3].localeCompare(a[3]));
  let entry = info[path],
    arr = path === "locations" ? locations : jobs.filter(j=>j[3]!==false),
    options = Array.from(
      new Set(arr.map((x) => x[path === "locations" ? 0 : 1])),
    ).map((x) => [x, x]);
  const matches = arr.filter(x=>x[3]!==false&&(!area[0]||x[path==="locations"?0:1]===area[0])&&(path!=="careers"||!city[0]||city[0]==="Noida"));
  return (
    <section class="wrap pad">
      <div class="reading">
        {entry && (
          <>
            <h2>{t(entry[0])}</h2>
            <p>{t(entry[1])}</p>
            {entry[2] &&
              external(
                entry[2],
                path === "partners"
                  ? "Partner inquiries|提携窓口"
                  : path === "privacy"
                    ? "Corporate privacy policy|公式ポリシー"
                    : "Visit RxLogix.com|公式サイト",
              )}
          </>
        )}
        {path === "privacy" && (
          <>
            <small class="sourceNote">{t("Preview preference expires after 180 days. Corporate regional wording and retention require Privacy approval.|提案サイトの設定は180日で失効します。地域別の法的文言と保存期間は確認が必要です。")}</small>
            <p id="choices" tabindex="-1" role="status">
              {t(
                consent === "yes"
                  ? "Measurement enabled|測定有効"
                  : "Measurement disabled|測定無効",
              )}
            </p>
            <div class="actions">
              {["yes", "no"].map((k) => (
                <button
                  class="btn"
                  onClick={() => {
                    const allowed=rememberChoice(localStorage,k);
                    set(allowed?"yes":"no");
                    if (!allowed) clearTracking(sessionStorage,window.dataLayer);
                  }}
                >
                  {t(
                    k === "yes"
                      ? "Allow analytics|分析を許可"
                      : "Reject or withdraw|拒否・撤回",
                  )}
                </button>
              ))}
            </div>
          </>
        )}
        {path === "build-vs-buy" &&
          [
            [
              "Cost|費用",
              "Build budgets include engineering and infrastructure. Compare them with implementation and subscription fees.|開発費とインフラ費を導入費と利用料に対比します。",
            ],
            [
              "Ongoing work|継続作業",
              "Compare internal maintenance and validation with vendor updates, internal acceptance tests and duplicate data entry.|自社保守と検証をベンダー更新、受入試験、重複入力と比較します。",
            ],
            [
              "AI costs|AI費用",
              "Include usage, monitoring and reviewer time in both options.|両方で利用費、監視、確認時間を計算します。",
            ],
          ].map(([s, b]) => (
            <details>
              <summary>{t(s)}</summary>
              <p>{t(b)}</p>
            </details>
          ))}
        {["ownership-costs", "roi"].includes(path) && <Calculator />}
        {path === "contact" && (
          <div class="contactRoutes">
          {[
            ["Request a demonstration|デモを依頼","Discuss software and evaluation.|製品と評価について相談。","request-a-demo","Play"],
            ["Customer support|サポート","Use the official help desk.|公式サポート窓口。","cloud-operations/support-help-desk","MessagesSquare",true],
            ["Careers|採用","Find current opportunities.|採用情報を見る。","careers","Files"],
            ["Partnerships|提携","Explore the partner inquiry route.|提携の問い合わせ。","partners","Handshake"],
            ["Safety reporting|安全性報告","Use the authorized safety channel, not a marketing form.|営業フォームではなく公式の安全性窓口へ。","safety-reporting","ShieldCheck"],
            ["Office directory|拠点一覧","Find the official regional contact.|地域の公式窓口を確認。","locations","Globe"]
          ].map(([title,body,p,icon,isExternal])=><article class="contactRoute"><I n={icon} size={25}/><div><h3>{t(title)}</h3><p>{t(body)}</p>{isExternal?external(p,"Official help desk|公式窓口"):link(p,({"request-a-demo":"Open demo form|デモフォーム","careers":"Explore careers|採用情報","partners":"Explore partnerships|提携情報","safety-reporting":"Read safety reporting guidance|安全性報告の案内","locations":"Find an office|拠点を探す"})[p])}{p==="request-a-demo"&&external("mailto:sales@rxlogix.com","Official sales contact|公式営業窓口")}</div></article>)}
          </div>
        )}
        {path === "404" && <List paths={["", "site-search", "contact"]} />}
        {path === "company" && <><List paths={company.slice(1)} />
          <h3>{t("Company milestones|主な出来事")}</h3><Articles items={R.filter(r=>r[0]==="news"||r[0]==="case-studies").sort((a,b)=>b[3].localeCompare(a[3]))}/></>}
        {path==="regulatory-adoption"&&<div class="trustPreview"><I n="ShieldCheck" size={28}/><div><h3>{t("No endorsement implied|推奨を意味しません")}</h3><p>{t("No regulator logos, names or certification claims are published without dated permissions and scope.|日付付きの許可および適用範囲がない規制当局のロゴ・名称・認証主張は掲載しません。")}</p>{link("trust","Review evidence requirements|根拠の要件")}</div></div>}
        {path==="why-rxlogix"&&<>
 <div class="evidencePath">{[
 ["build-vs-buy","01","Who maintains the system?|運用の担当は？","Compare validation, staffing and updates.|検証、人員、更新を比較します。"],
 ["roi","02","What could change?|導入効果は？","Use your own cost and time estimates.|自社の費用と時間の見積もりを使用します。"],
 ["trust","03","What needs verification?|確認事項は？","Review hosting and evidence requests.|ホスティングと必要な証拠を確認します。"]
 ].map(([p,n,title,body])=><A p={p}><b>{n}</b><span><strong>{t(title)}</strong>{t(body)}</span><I n="ArrowUpRight"/></A>)}</div>
 <h3>{t("Check the sources|資料を確認")}</h3>
 <div class="evidenceList">
 {study&&<A p={article(study)}><small>{t("Case study|導入事例")} · {study[3]}</small><strong>{t(study[2])}</strong><I n="ArrowUpRight"/></A>}
 {updates.map(r=><A p={article(r)}><small>{t("Deployment|導入情報")} · {r[3]}</small><strong>{t(r[2])}</strong><I n="ArrowUpRight"/></A>)}
 </div>
 <List paths={["platform/architecture","regulatory-adoption","innovation"]}/><EvidenceMetrics/></>}
        {path === "innovation" && <><h3>{t("Published deployments|公表済みの導入事例")}</h3><Filter label="Product|製品" pair={updateFilter} items={productOptions.filter(([i])=>updates.some(r=>r[4]===i || (r[1]==="analytics"&&i===9)))}/>
          <Articles items={updates.filter(r=>!updateFilter[0]||r[4]==updateFilter[0]||r[1]==="analytics"&&updateFilter[0]==="9")}/>
          <details><summary>{t("Planned releases|リリース予定")}</summary><p>{t("No future release dates are confirmed here. Ask the product team for the current roadmap.|ここでは今後の日程は未確定です。最新の計画は製品担当者にお問い合わせください。")}</p>{link("contact")}</details></>}
        {path==="trust"&&<><div class="trustPreview"><I n="ShieldCheck" size={32}/><div><h3>{t("Evidence review, not certification|認証ではなく根拠確認")}</h3><p>{t("Current certificates and restricted documentation must be supplied by the authorized team. This preview publishes no private material.|現行の認証資料と制限資料は担当者から提供されます。この提案サイトには非公開資料を掲載しません。")}</p>{link("contact","Contact the appropriate team|担当窓口へ")}</div></div><div class="verify">{[["Hosting & access|ホスティングとアクセス","Confirm data regions, retention, access roles and recovery targets with the hosting team.|データ所在地、保持期間、権限と復旧目標を確認します。"],["Integration & migration|統合と移行","Ask for the interface inventory and checks that reconcile imported cases with source totals.|移行前後の症例数の照合方法を確認します。"],["Validation evidence|検証の根拠","Request the current validation package, release scope, change history and dated security evidence.|最新の検証資料、対象範囲、変更履歴と日付付きの証拠を依頼します。"]].map(([a,b])=><details><summary>{t(a)}</summary><p>{t(b)}</p></details>)}</div><List paths={["privacy","contact","regulatory-adoption"]}/></>}
        {value.includes(path) && (
          <List paths={value.filter((x) => x !== path).concat("webinars")} />
        )}
      </div>
      {path === "leadership" && <><p class="directoryNote">{t("Profiles link to official biographies; portraits and current roles require confirmation.|公式略歴へのリンクです。写真と役職は確認が必要です。")}</p><Directory/></>}
      {path === "partners" && <PartnerDesk/>}
      {["careers", "locations"].includes(path) && (
        <>
          <p class="directoryNote">{t("Reference listings, not verified current vacancies or office availability. Confirm with the official directory before relying on them.|参考情報です。求人や拠点の現状は公式一覧でご確認ください。")}</p>
          <div class="filters">
            <Filter
              label={
                path === "locations"
                  ? "Country|国"
                  : "Team|チーム"
              }
              items={options}
              pair={area}
            />
            {path==="careers"&&<Filter label="Location|勤務地" pair={city} items={[[ "Noida","Noida, India|ノイダ・インド" ]]}/>}
            <button onClick={()=>{area[1]("");city[1]("")}}>{t("Reset|リセット")}</button>
            {external(
              path === "locations" ? "contact-us" : "careers",
              path === "locations"
                ? "Official directory|公式一覧"
                : "Check current openings|最新の求人を確認",
            )}
          </div>
          <div class="grid">
            {!matches.length&&<p role="status">{t("No matches. Reset the filters to see all listings.|該当なし。リセットして一覧を表示します。")}</p>}
            {matches
              .map(([x, y, z]) => (
                <div class="tile">
                  <small>{path === "locations" ? x : y + t(" · Noida, India| · ノイダ・インド")}</small>
                  <h3>{path === "locations" ? y : x}</h3>
                  {path === "locations" ? (
                    <><p>{z}</p>{external("contact-us","Office contacts|オフィス連絡先")}</>
                  ) : (
                    external(z, "View role and apply|募集内容・応募")
                  )}
                </div>
              ))}
          </div>
        </>
      )}
    </section>
  );
}
function Parent() {
  let p = path.includes("/")
    ? path.split("/")[0]
    : value.includes(path)
      ? "platform"
      : company.includes(path)
        ? "company"
        : path in cats
          ? "interact"
          : "";
  return (
    path && (
      <div role="navigation" class="wrap crumb" aria-label={t("Breadcrumb|パンくず")}>
        <A />
        {p && p !== path && (
          <>
            <I n="ChevronRight" size={14} />
            <A p={p} />
          </>
        )}
        <I n="ChevronRight" size={14} />
        <span aria-current="page">{name(path)}</span>
      </div>
    )
  );
}
function Content() {
  if (!path) return <Home />;
  if (idx >= 0 || dx >= 0) return <Detail />;
  if (resource) return <Article />;
  if (path === "request-a-demo" || path === "confirmation") return <Demo />;
  return (
    <>
      <div class={"banner"+(path==="interact" || path in cats ? " resourceBanner":"")}>
        <div class="wrap">
          <h1>{name(path)}</h1>
          {(path==="interact" || path==="webinars") && recording &&
            <A p={article(recording)} c="watchNow"><I n="Play"/><span>{t("Watch signal review|シグナル評価を見る")} · 0:36</span></A>}
        </div>
      </div>
      {path === finderPath ? <Finder /> : path.startsWith("platform") ? (
        <Platform />
      ) : path === "solutions" ? (
        <div class="wrap pad">
          <Domains full />
        </div>
      ) : path.startsWith("pvone-ai") ? (
        <>
          <AI />
          <div class="wrap">
            <List paths={menus["pvone-ai"].filter((p) => p !== path)} />
          </div>
        </>
      ) : path === "interact" || path in cats ? (
        <Library />
      ) : path === "site-search" ? (
        <Search />
      ) : (
        <Other />
      )}
    </>
  );
}
export function app(p, j) {
  path = p;
  ja = j;
  idx = M.findIndex((m, i) => prod(i) === p);
  dx = D.findIndex((m, i) => dom(i) === p);
  resource = R.find((r) => article(r) === p);
  return (
    <>
      <Header />
      <main id="main" tabindex="-1">
        <Parent />
        <Content />
      </main>
      <Footer />
      <ReadingTools />
    </>
  );
}
if (typeof document !== "undefined") {
  const p = document.body.dataset.path;
  hydrate(
    app(p, document.documentElement.lang === "ja"),
    document.getElementById("app"),
  );
  document.documentElement.dataset.hydrated="true";
  if(!analyticsAllowed(localStorage)) clearTracking(sessionStorage,window.dataLayer);
  window.addEventListener("storage",e=>{if(e.key==="rxConsent"||e.key==="rxConsentAt"||e.key===null)if(!analyticsAllowed(localStorage))clearTracking(sessionStorage,window.dataLayer)});
  if (idx >= 0) track("product_view");
  if (analyticsAllowed(localStorage)) {
    const values = Object.fromEntries(
      [...new URLSearchParams(location.search)].filter(
        ([k, v]) =>
          /^utm_(source|medium|campaign|content|term)$/.test(k) &&
          /^[\w-]{1,80}$/.test(v),
      ),
    );
    if (Object.keys(values).length)
      sessionStorage.rxCampaign = JSON.stringify(values);
  }
}
