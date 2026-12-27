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
