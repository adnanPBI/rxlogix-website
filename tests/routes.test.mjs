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
