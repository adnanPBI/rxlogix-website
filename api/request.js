import {territoryFor} from "../lib/routing.js";
import regions from "../src/regions.json" with { type: "json" };
import { modules, domains } from "../src/data.js";
import { createHash } from "node:crypto";
import { store, ready, partnerTest } from "../lib/store.js";
const rate = new Map();
export function parse(data, live) {
  const d = data || {};
  const good = (s) =>
    typeof s === "string" && s.trim() && s.length <= 120 && !/[<>\r\n]/.test(s);
  if (
    d.live !== live ||
    typeof d.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.id) ||
    typeof d.product !== "string" || !/^([0-9]|1[0-3])$/.test(d.product) ||
    !regions.includes(d.country)
  )
    return null;
  const reference =
    (live ? "RX-" : "TEST-") +
    createHash("sha256").update(d.id).digest("hex").slice(0, 20).toUpperCase();
  let out = {
    reference,
    received: new Date().toISOString(),
    product: modules[d.product][0],
    locale: d.locale === "ja" ? "ja" : "en",
  };
  if (live) {
    if (
      !good(d.person) ||
      !good(d.org) ||
      !good(d.email) ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(d.email)
    )
      return null;
    const campaign = Object.fromEntries(
      Object.entries(d.analyticsConsent===true && d.campaign && typeof d.campaign==="object" && !Array.isArray(d.campaign) ? d.campaign : {}).filter(
        ([k, v]) =>
          /^utm_(source|medium|campaign|content|term)$/.test(k) &&
          typeof v==="string" && /^[\w-]{1,80}$/.test(v),
      ),
    );
    Object.assign(out, {
      person: d.person.trim(),
      org: d.org.trim(),
      email: d.email.trim(),
      country: d.country,
      consent: d.consent === "on",
      domain: /^[0-7]$/.test(d.domain) ? domains[d.domain][0] : "",
      source: d.analyticsConsent===true && typeof d.source==="string" && /^\/[a-z0-9\/-]{0,100}$/.test(d.source) ? d.source : "",
      campaign,
    });
  } else {
    out.country=d.country;
    out.domain=typeof d.domain==="string" && /^[0-7]$/.test(d.domain)?domains[d.domain][0]:"";
  }
  return out;
}
export default async function request(req, res, partner=false) {
  const live = process.env.LIVE_LEADS === "yes" && ready();
  const send = (status, data) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (partner && live) return send(404, {});
  if (req.method === "GET") return send(200, { live });
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return send(405, {});
  if (req.headers.origin) {
    let origin; try { origin=new URL(req.headers.origin); } catch { return send(403, {}); }
    if(!["http:","https:"].includes(origin.protocol)||origin.host!==req.headers.host||origin.username||origin.password||origin.pathname!=="/") return send(403,{});
  }
  let ip = req.headers["x-real-ip"] || req.socket.remoteAddress,
    now = Date.now();
  for (let [k, v] of rate) if (v.until < now) rate.delete(k);
  let bucket = rate.get(ip) || { until: now + 60000, n: 0 };
  rate.set(ip, bucket);
  if (++bucket.n > 30) return send(429, {});
  if (Number(req.headers["content-length"]) > 5000) return send(413, {});
  if(partner){
    const {id,topic,locale}=req.body||{};
    if(typeof id!=="string"||!(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))||
       !["0","1","2"].includes(topic)||!["en","ja"].includes(locale))return send(422,{});
    try{
      const reference=partnerTest({id,topic,locale});
      return reference?send(200,{reference}):send(409,{});
    }catch{return send(503,{})}
  }
  let record = parse(req.body, live);
  if (!record) return send(422, {});
  try {
    const result = await store(record, live);
    return send(200, { reference: record.reference, storage: result, ...(!live&&result!=="test-legacy"?{territory:territoryFor(record)}:{}) });
  } catch (e) {
    return send(e?.code === "IDEMPOTENCY_CONFLICT" ? 409 : 503, {});
  }
}
