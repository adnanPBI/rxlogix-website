import {chaptersFor,captions} from "./src/tours.js";
import {workflows} from "./src/workflows.js";
import { build } from "esbuild";
import { render } from "preact-render-to-string";
import fs from "node:fs";

import previewAliases from "./src/preview-aliases.json" with {type:"json"};
import redirects from "./src/redirects.json" with {type:"json"};
import {redirectMap} from "./lib/redirects.js";

import * as icons from "lucide";
import { pages as P, modules, domains, builtAt } from "./src/data.js";
import {catalog,projection} from "./lib/catalog.js";
import {resources} from "./src/data.js";
import schedule from "./src/schedule.json" with {type:"json"};
const stage=fs.mkdtempSync(".stage-");
const tempSSR="./"+stage+".mjs";
process.on("exit",()=>{fs.rmSync(stage,{force:true,recursive:true});fs.rmSync(tempSSR,{force:true})});
const config = {
  plugins: [catalog],
  define: { BUILD_TIME: String(builtAt) },
  entryPoints: ["src/app.jsx"],
  bundle: true,
  jsxFactory: "h",
  jsxFragment: "Fragment",
  format: "esm",
};

fs.cpSync("public", stage, { recursive: true });
await build({
  ...config,
  platform: "node",
  external: ["preact", "preact/hooks"],
  outfile: tempSSR,
});
await build({ ...config, outfile: stage+"/client.js", minify: true });
const { app } = await import(tempSSR);
const write = (p, v) => fs.writeFileSync(stage+"/" + p, v);
const names = new Set(
  [...modules, ...domains]
    .map((x) => x[1])
    .concat([
      "ArrowRight",
      "ArrowLeft",
      "ArrowUpRight",
      "ChevronDown",
      "Search",
      "Globe",
      "Menu",
      "X",
      "Play",
      "Layers",
      "Blocks",
      "BrainCircuit",
      "Ellipsis",
      "Clock",
      "CircleCheck",
      "Sparkles",
      "Download",
      "ChevronRight",
    ]),
);
write(
  "icons.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' +
    [...names]
      .map(
        (n) =>
          '<symbol id="' +
          n +
          '" viewBox="0 0 24 24">' +
          icons[n]
            .map(
              ([tag, obj]) =>
                "<" +
                tag +
                " " +
                Object.entries(obj)
                  .map(([k, v]) => k + '="' + v + '"')
                  .join(" ") +
                "/>",
            )
            .join("") +
          "</symbol>",
      )
      .join("") +
    "</svg>",
);
modules.forEach((m,i)=>["en","ja"].forEach((lang,l)=>{
 write("media/overview-"+i+"-"+lang+".vtt",captions(chaptersFor(m,workflows[i]),l));
}));
const base =
  process.env.SITE_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  "http://localhost:4173";
const live = process.env.PUBLIC_INDEX === "yes";
let urls = [];
for (const j of [false, true]) {
  const translate = (s) => s.split("|")[+j] || s.split("|")[0];
  if (Object.hasOwn(P,"publications/review-checklist")) write(
    "checklist" + +j + ".txt",
    translate(
      "Signal review checklist\n1. Verify the original source and report date.\n2. Link duplicates.\n3. Compare the same population over a defined period.\n4. Record the reviewer, decision and next review date.|シグナル評価チェックリスト\n1. 情報源と報告日の確認\n2. 重複の確認\n3. 同一集団・期間での比較\n4. 担当者、判断、再評価日を記録",
    ),
  );
  for (const [p, s] of Object.entries(P)) {
    let slug = p ? p + "/" : "",
      dir = (j ? "ja/" : "") + slug;
    fs.mkdirSync(stage+"/" + dir, { recursive: true });
    let main = render(app(p, j)),
      title = translate(s),
      desc =
        title + " · " + (main.split("</main>")[0].match(/<main[^>]*>.*?<p>([^<]+)<\/p>/s)?.[1] ||
          translate("RxLogix drug safety platform|RxLogix 医薬品安全性基盤"));
    const pub =
      live &&
      !["404", "confirmation", "request-a-demo", "site-search"].includes(p);
    let html =
      '<!doctype html><html lang="' +
      (j ? "ja" : "en") +
      '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      title +
      " | RxLogix · " +
      translate("Drug safety platform|医薬品安全性基盤") +
      '</title><meta name="description" content="' +
      desc.replaceAll('"', "&quot;") +
      '"><meta name="robots" content="' +
      (pub ? "index,follow" : "noindex,nofollow") +
      '"><link rel="canonical" href="' +
      base +
      "/" +
      dir +
      '"><link rel="alternate" hreflang="en" href="' +
      base +
      "/" +
      slug +
      '"><link rel="alternate" hreflang="ja" href="' +
      base +
      "/ja/" +
      slug +
      '"><link rel="preload" href="/media/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><link rel="icon" href="/favicon.svg">' +
      (p==="" ? '<link rel="preload" as="image" href="/media/hero.webp" imagesrcset="/media/hero-768.webp 768w, /media/hero.webp 1536w" imagesizes="(max-width: 760px) min(100vw, 384px), 64vw">' : "") +
      '<script type="application/ld+json">' +
      JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: title,
        description: desc.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&"),
        url: base + "/" + dir,
        inLanguage: j ? "ja" : "en",
      }).replaceAll("<", "\\u003c") +
      '</script></head><body data-path="' +
      p +
      '"><div id="app">' +
      main +
      '</div><script type="module" src="/client.js"></script></body></html>';
    write(dir + "index.html", html);
    if (p === "404") write((j ? "ja/" : "") + "404.html", html);
    if (pub) urls.push("<url><loc>" + base + "/" + dir + "</loc></url>");
  }
}
// Manifest is server-only: do not copy migration approval metadata into dist.
const keep=new Set(Object.keys(P).flatMap(p=>["/"+(p?p+"/":""),"/ja/"+(p?p+"/":"")]));
const times=[...projection.map(c=>c.expiry),...resources.flatMap(r=>{
 const rule=schedule[r[0]+"/"+r[1]];
 return [rule?.from||r[3]+"T00:00:00Z",rule?.until,r[9]];
})].map(Date.parse).filter(x=>x>builtAt && x>Date.now());
const aliases=redirectMap(redirects,keep);
// Preview-only proposals never become production redirects without owner review.
if(!live&&process.env.LIVE_LEADS!=="yes"){
 for(const [path,target] of Object.entries(previewAliases)){
  if(!keep.has(target)||!/^\/(?:[a-z0-9-]+\/)+$/.test(path)||path.startsWith("/api/"))throw Error("Bad preview alias");
  for(const key of [path,path.slice(0,-1)])if(!aliases.has(key)&&!keep.has(key)&&!keep.has(key+"/"))aliases.set(key,target);
 }
}
const manifest={keep:[...keep],aliases:Object.fromEntries(aliases),
 revision:stage,next:times.length?Math.min(...times):null};
write(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.join("") +
    "</urlset>",
);
write(
  "robots.txt",
  live
    ? "User-agent: *\nAllow: /\nSitemap: " + base + "/sitemap.xml"
    : "User-agent: *\nDisallow: /",
);
// Build completely outside the served tree. Replace only after every route renders.
const previous=stage+"-old";
const marker=stage+".json";
fs.writeFileSync(marker,JSON.stringify(manifest));
if(fs.existsSync("dist"))fs.renameSync("dist",previous);
try{
 fs.renameSync(stage,"dist");
 fs.renameSync(marker,".redirect-map.json");
}catch(e){
 if(fs.existsSync("dist"))fs.renameSync("dist",stage);
 if(fs.existsSync(previous))fs.renameSync(previous,"dist");
 throw e;
}
fs.rmSync(previous,{force:true,recursive:true});
console.log("Built", Object.keys(P).length * 2, "pages");
