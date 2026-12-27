import {test} from "node:test";
import assert from "node:assert/strict";
import {redirectMap} from "../lib/redirects.js";
test("legacy redirect requires exact approved local route, no chain, override or external target",()=>{
 const keep=new Set(["/platform/","/ja/platform/"]);
 const f={from:"/old-products",to:"/platform/",status:"approved",evidence:"fixture",owner:"fixture"};
 assert.equal(redirectMap([f],keep).get(f.from),f.to);
 assert.equal(redirectMap([{...f,status:"draft"}],keep).size,0);
 for(const patch of [{to:"https://example.com/"},{from:"/platform/"},{to:"/not-known/"},{from:"/api/old"},{owner:""},{from:"//host/"}])
 assert.throws(()=>redirectMap([{...f,...patch}],keep));
 assert.throws(()=>redirectMap([f,f],keep));
});
