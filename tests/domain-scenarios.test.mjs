import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {scenarios} from "../src/domain-scenarios.js";
import {domains,modules} from "../src/data.js";
test("all eight domain examples are specific, bilingual and preserve their corresponding product",()=>{
 assert.equal(scenarios.length,8);
 assert.equal(new Set(scenarios.map(x=>x[0])).size,8);
 scenarios.forEach((steps,i)=>{
   assert.equal(steps.length,3);
   for(const step of steps)assert.equal(step.split("|").length,2);
   for(const [j,locale] of ["","ja/"].entries()){
    const html=fs.readFileSync("dist/"+locale+"solutions/"+domains[i][0]+"/index.html","utf8");
    assert(html.includes(steps[0].split("|")[j]));
    assert(html.includes(modules[domains[i][5]][0]));
    assert(html.includes('class="domainScenario"'));
   }
 });
});
