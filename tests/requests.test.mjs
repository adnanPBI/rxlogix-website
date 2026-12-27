import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
process.env.DATA_DIR = mkdtempSync(tmpdir() + "/rx-test-");
process.env.LIVE_LEADS = "no";
const { parse } = await import("../api/request.js"),
  { store, flush, status } = await import("../lib/store.js");
const sample = {
  id: randomUUID(),
  person: "Sample",
  email: "sample@example.org",
  org: "Lab",
  country: "IN",
  product: "9",
  consent: "on",
  live: false,
};
test("test receipts exclude identifiable input and retain product", () => {
  let row = parse(sample, false);
  assert.equal(row.product, "PV Signal");
  assert(!("email" in row));
  assert(!("person" in row));
});
test("invalid request rejection", () => {
  for (let item of [
    { country: "" },
    { product: "17" },
    { id: "invalid" },
    { live: true },
  ])
    assert.equal(parse({ ...sample, ...item }, false), null);
  assert.equal(parse({ ...sample, live: true, email: "wrong" }, true), null);
});
test("duplicate submissions and default-off delivery", async () => {
  let a = parse(sample, false),
    b = parse(sample, false);
  await store(a, false);
  await store(b, false);
  assert.equal(a.reference, b.reference);
  assert.equal(status(a.reference).state, "test");
  assert.equal(await flush(), undefined);
});
test("mocked Salesforce failure, alert, retry and deduplication", async () => {
  Object.assign(process.env, {
    PERSISTENT_STORAGE: "yes",
    SF_INSTANCE: "https://example.salesforce.com",
    SF_ENDPOINT: "/services/apexrest/Test",
    SF_CLIENT_ID: "test",
    SF_CLIENT_SECRET: "test",
    ALERT_URL: "https://example.invalid/alert",
    LIVE_LEADS: "yes",
  });
  let record = parse(
      { ...sample, live: true, locale: "ja", domain: "0" },
      true,
    ),
    calls = 0,
    alerts = 0;
  const current = Date.now;
  globalThis.fetch = async (url, o) => {
    if (String(url).includes("token"))
      return Response.json({ access_token: "mock" });
    if (String(url).includes("alert")) {
      assert.equal(JSON.parse(o.body).reference, record.reference);
      alerts++;
      return Response.json({});
    }
    const data = JSON.parse(o.body);
    assert.equal(data.territory, "JP");
    assert.equal(data.preserveOwner, true);
    assert.equal(data.reference, record.reference);
    assert.equal(data.received, record.received);
    assert.equal(o.headers["Idempotency-Key"],record.reference);
    assert.equal(data.domain, "human-health");
    if (++calls === 1) throw Error("simulated failure");
    return Response.json({ reference: record.reference });
  };
  await store(record, true);
  await flush();
  assert.equal(status(record.reference).state, "queued");
  assert.equal(alerts, 1);
  Date.now = () => current() + 90000;
  await flush();
  await store(record, true);
  await flush();
  assert.equal(status(record.reference).state, "sent");
  assert.equal(calls, 2);
  Date.now = current;
});
test("strict country, canonical request ID and changed-payload replay guard",async()=>{
  const id=randomUUID();
  for(const changes of [{country:"ZZ"},{id:"zzzzzzzz-"+"a".repeat(27)},{product:9},{id:null}]) {
    assert.equal(parse({...sample,...changes},false),null);
  }
  let a=parse({...sample,id},false);
  await store(a,false);
  let duplicate=parse({...sample,id},false);
  assert.equal(await store(duplicate,false),"test");
  let mutated=parse({...sample,id,product:"4"},false);
  await assert.rejects(()=>store(mutated,false),e=>e.code==="IDEMPOTENCY_CONFLICT");
  assert.equal(status(a.reference).state,"test");
});
test("optional marketing attribution is independently gated by analytics preference",()=>{
 const d={...sample,live:true,source:"/platform/",campaign:{utm_source:"example",utm_term:5,email:"no"}};
 assert.deepEqual(parse(d,true).campaign,{});assert.equal(parse(d,true).source,"");
 const row=parse({...d,analyticsConsent:true},true);
 assert.deepEqual(row.campaign,{utm_source:"example"});assert.equal(row.source,"/platform/");
});
test("demonstrator routing preserves only non-identifying context and uses shared route rules",async()=>{
 const {territoryFor}=await import("../lib/routing.js");
 const id=randomUUID(),a=parse({...sample,id,locale:"ja",domain:"7"},false);
 assert.equal(a.country,"IN");assert.equal(a.domain,"medication-errors");assert.equal(territoryFor(a),"JP");assert(!("email" in a));
 assert.equal(territoryFor({locale:"en",country:"US"}),"US");
 assert.equal(territoryFor({locale:"en",country:"DE"}),"fallback");
 await store(a,false);await assert.rejects(()=>store(parse({...sample,id,locale:"ja",domain:"6"},false),false),e=>e.code==="IDEMPOTENCY_CONFLICT");
});
test("old test receipt remains retryable without fabricating newly introduced routing metadata",async()=>{
 const id=randomUUID(),incoming=parse({...sample,id},false),{country,domain,...old}=incoming;
 await store(old,false);
 assert.equal(await store(incoming,false),"test-legacy");
 await assert.rejects(()=>store(parse({...sample,id,product:"4"},false),false),e=>e.code==="IDEMPOTENCY_CONFLICT");
});
