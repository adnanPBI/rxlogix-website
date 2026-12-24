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
