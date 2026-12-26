import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pages, modules, domains } from "../src/data.js";
test("count and localized links", () => {
  assert.equal(modules.length, 14);
  assert.equal(domains.length, 8);
  for (let key in pages)
    for (let language of ["", "ja/"]) {
      let file = "dist/" + language + (key ? key + "/" : "") + "index.html";
      let html = fs.readFileSync(file, "utf8");
      assert.equal((html.match(/<h1[ >]/g) || []).length, 1, file);
      for (let [, link] of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) {
        assert(fs.existsSync("dist" + link), file + " -> " + link);
      }
    }
});
test("every module and domain has a unique direct route, local parent, contextual demo and illustrative data label",()=>{
 for(let lang of ["","ja/"]){
  for(let [i,m] of modules.entries()){
   const url="platform/"+m[0].toLowerCase().replaceAll(" ","-")+"/";
   const html=fs.readFileSync("dist/"+lang+url+"index.html","utf8");
   assert(html.includes('href="/'+lang+'request-a-demo/?product='+i+'"'),url);
   assert(html.includes('href="/'+lang+'platform/"'),url);
   assert(html.includes(lang?"画面例・サンプルデータ":"Illustrative interface · Sample data"),url);
  }
  for(let [i,d] of domains.entries()){
   const url="solutions/"+d[0]+"/";
   const html=fs.readFileSync("dist/"+lang+url+"index.html","utf8");
   assert(html.includes('href="/'+lang+'request-a-demo/?product='+d[5]+'&amp;domain='+i+'"'),url);
   assert(html.includes('href="/'+lang+'platform/'+modules[d[5]][0].toLowerCase().replaceAll(" ","-")+'/"'),url);
  }
 }
});

test("finder is reachable from each language and module navigation wraps", () => {
  for (const lang of ["", "ja/"]) {
    const page = slug => fs.readFileSync("dist/" + lang + slug + "index.html", "utf8");
    const url = "/" + lang + "platform/module-finder/";
    for (const slug of ["", "platform/"]) assert(page(slug).includes('href="' + url + '"'));
    assert.equal((page("platform/module-finder/").match(/aria-pressed="false"/g) || []).length, 8);
    const slugs = modules.map(m => "platform/" + m[0].toLowerCase().replaceAll(" ", "-") + "/");
    slugs.forEach((slug, i) => {
      const pager = page(slug).split('class="pager"')[1].split("</div>")[0];
      for (const offset of [-1, 1]) {
        const dest = slugs[(i + offset + slugs.length) % slugs.length];
        assert(pager.includes('href="/' + lang + dest + '"'), slug + " to " + dest);
      }
    });
  }
});
test("localized titles and descriptions are unique and JSON-LD matches the HTML",()=>{
  const titles=new Set(), descriptions=new Set();
  for(const p in pages) for(const prefix of ["","ja/"]){
    const html=fs.readFileSync("dist/"+prefix+(p?p+"/":"")+"index.html","utf8");
    const title=html.match(/<title>(.*?)<\/title>/)[1];
    const desc=html.match(/name="description" content="([^"]*)"/)[1]
      .replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&amp;","&");
    const data=JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(data.description,desc,p);
    assert.equal(data.inLanguage,prefix?"ja":"en");
    assert(!titles.has(title) && !descriptions.has(desc),p);
    titles.add(title);descriptions.add(desc);
  }
});
