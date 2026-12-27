import { test } from "node:test";
import assert from "node:assert/strict";
import { publishableClaims } from "../src/claims.js";
import register from "../src/claims.json" with {type:"json"};
test("claim register requires distinct reviewer, approved current evidence, and full provenance",()=>{
 const now=Date.parse("2026-12-24T00:00:00Z");
 const fixture={wording:"Fictional test claim",scope:"Synthetic fixture only",baseline:"100",calculation:"Example",source:"https://example.org/evidence",rights:"fixture approval",author:"writer",reviewer:"reviewer",expiry:"2027-01-01",value:"50",unit:"%",status:"approved"};
 assert.equal(publishableClaims([fixture],now).length,1);
 for(const patch of [{status:"draft"},{reviewer:"writer"},{expiry:"2026-12-01"},{baseline:""},{source:"https://example.org/signed?token=demo"},{rights:""}])
  assert.equal(publishableClaims([{...fixture,...patch}],now).length,0);
 assert.equal(register.length,0,"No customer-approved evidence has been supplied for contest");
});
test("public evidence projection excludes drafts and private approval details",async()=>{
 const {publicClaims}=await import("../src/claims.js");
 const f={wording:"Fictional test claim",scope:"Synthetic fixture",baseline:"100",calculation:"Example",source:"https://example.org/evidence",rights:"private approval",author:"writer",reviewer:"reviewer",expiry:"2027-01-01",value:"50",unit:"%",status:"approved"};
 const published=publicClaims([f,{...f,wording:"DRAFT-NEVER-PUBLIC",status:"draft"},{...f,reviewer:" WRITER "}],Date.parse("2026-12-27"));
 assert.equal(published.length,1);assert.deepEqual(Object.keys(published[0]),["wording","scope","source","expiry","value","unit"]);
});
