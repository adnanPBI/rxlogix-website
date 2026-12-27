import { build } from "esbuild";
import { render } from "preact-render-to-string";
import fs from "node:fs";
import {publicClaims} from "./src/claims.js";
import redirects from "./src/redirects.json" with {type:"json"};
import {redirectMap} from "./lib/redirects.js";
import claimRegister from "./src/claims.json" with {type:"json"};
import * as icons from "lucide";
import { pages as P, modules, domains, builtAt } from "./src/data.js";
const projection = publicClaims(claimRegister);
const publicEvidence = {name:"public-evidence-only",setup(build){
 build.onResolve({filter:/^\.\/claims-public\.js$/},()=>({path:"claims-public",namespace:"rx-evidence"}));
 build.onLoad({filter:/.*/,namespace:"rx-evidence"},()=>({contents:"export default "+JSON.stringify(projection),loader:"js"}));
}};
const config = {
  plugins: [publicEvidence],
  define: { BUILD_TIME: String(builtAt) },
  entryPoints: ["src/app.jsx"],
  bundle: true,
  jsxFactory: "h",
  jsxFragment: "Fragment",
  format: "esm",
};
fs.rmSync("dist", { force: true, recursive: true });
fs.cpSync("public", "dist", { recursive: true });
await build({
  ...config,
  platform: "node",
  external: ["preact", "preact/hooks"],
  outfile: ".ssr.mjs",
});
await build({ ...config, outfile: "dist/client.js", minify: true });
const { app } = await import("./.ssr.mjs");
const write = (p, v) => fs.writeFileSync("dist/" + p, v);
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
    fs.mkdirSync("dist/" + dir, { recursive: true });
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
      (p==="" ? '<link rel="preload" as="image" href="/media/hero.webp" imagesrcset="/media/hero-768.webp 768w, /media/hero.webp 1536w" imagesizes="(max-width: 760px) 100vw, 64vw">' : "") +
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
fs.writeFileSync(".redirect-map.json",JSON.stringify({keep:[...keep],aliases:Object.fromEntries(redirectMap(redirects,keep))}));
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
fs.unlinkSync(".ssr.mjs");
console.log("Built", Object.keys(P).length * 2, "pages");
