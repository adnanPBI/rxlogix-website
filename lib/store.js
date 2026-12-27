import {territoryFor} from "./routing.js";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const env = process.env;
const dir = env.DATA_DIR || ".receipts";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(resolve(dir, "requests.db"));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS receipts(ref TEXT PRIMARY KEY, payload TEXT NOT NULL, state TEXT NOT NULL, attempts INTEGER DEFAULT 0, next_attempt INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS due ON receipts(state,next_attempt);`);
if (!db.prepare("PRAGMA table_info(receipts)").all().some(c=>c.name==="request_hash")) {
  db.exec("ALTER TABLE receipts ADD COLUMN request_hash TEXT");
}
const fingerprint = ({received,...row}) => createHash("sha256").update(JSON.stringify(row)).digest("hex");
export const ready = () =>
  !!(
    env.DATA_DIR &&
    env.PERSISTENT_STORAGE === "yes" &&
    env.SF_INSTANCE &&
    env.SF_CLIENT_ID &&
    env.SF_CLIENT_SECRET &&
    env.SF_ENDPOINT &&
    env.ALERT_URL
  );
export async function store(row, live) {
  if (live && !ready()) throw Error("Storage not configured");
  const state = live ? "queued" : "test";
  const hash=fingerprint(row);
  const existing=db.prepare("SELECT payload,request_hash FROM receipts WHERE ref=?").get(row.reference);
  if(existing) {
    let old=existing.request_hash;
    // Legacy stored test/queued payloads still prove their exact identity; sent records
    // have already discarded personal data and cannot safely be reinterpreted.
    if(!old) {
      try { const parsed=JSON.parse(existing.payload); if(parsed.reference) old=fingerprint(parsed); } catch {}
    }
    if(old && old!==hash) {
      // A pre-upgrade test record lacked country/domain. Retain the old exact
      // reference if its original observable payload matches. Never enrich it
      // retroactively or apply this compatibility path to real leads.
      if(!live){
        try {
          const saved=JSON.parse(existing.payload);
          const {country,domain,...legacy}=row;
          if(!("country" in saved)&&!("domain" in saved)&&saved.reference===row.reference&&old===fingerprint(legacy)) return "test-legacy";
        }catch{}
      }
      const err=Error("Request identifier already used for different data"); err.code="IDEMPOTENCY_CONFLICT"; throw err;
    }
    if(!old && existing.payload==="{}") return state;
  }
  db.prepare("INSERT OR IGNORE INTO receipts (ref,payload,state,request_hash) VALUES(?,?,?,?)")
    .run(row.reference, JSON.stringify(row), state, hash);
  if (!live)
    db.exec(
      "DELETE FROM receipts WHERE state='test' AND rowid <= (SELECT MAX(rowid)-5000 FROM receipts)",
    );
  return state;
}
export const status = (ref) =>
  db.prepare("SELECT state, attempts FROM receipts WHERE ref=?").get(ref);
async function deliver(row) {
  let root = new URL(env.SF_INSTANCE);
  if (
    root.protocol !== "https:" ||
    !root.hostname.endsWith(".salesforce.com") ||
    !/^\/services\/apexrest\/[a-z0-9_/.-]+$/i.test(env.SF_ENDPOINT)
  )
    throw Error("Configuration");
  const auth = await fetch(root.origin + "/services/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.SF_CLIENT_ID,
      client_secret: env.SF_CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const token = (await auth.json()).access_token;
  if (!token) throw Error("Authentication");
  const territory=territoryFor(row);
  const resp = await fetch(root.origin + env.SF_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "Idempotency-Key": row.reference,
    },
    body: JSON.stringify({ ...row, territory, preserveOwner: true }),
    signal: AbortSignal.timeout(9000),
  });
  if (!resp.ok || (await resp.json()).reference !== row.reference)
    throw Error("Delivery");
}

let busy = false;
export async function flush() {
  if (busy || !ready() || env.LIVE_LEADS !== "yes") return;
  busy = true;
  try {
    for (const job of db
      .prepare(
        "SELECT * FROM receipts WHERE state='queued' AND next_attempt<=? ORDER BY next_attempt LIMIT 10",
      )
      .all(Date.now())) {
      try {
        await deliver(JSON.parse(job.payload));
        db.prepare(
          "UPDATE receipts SET state='sent', payload='{}' WHERE ref=?",
        ).run(job.ref);
      } catch {
        db.prepare(
          "UPDATE receipts SET attempts=attempts+1,next_attempt=? WHERE ref=?",
        ).run(
          Date.now() + Math.min(3600000, 30000 * 2 ** job.attempts),
          job.ref,
        );
        if ([0, 3, 10].includes(job.attempts))
          await fetch(env.ALERT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              issue: "Salesforce delivery pending",
              reference: job.ref,
            }),
            signal: AbortSignal.timeout(3000),
          }).catch(() => {});
      }
    }
  } finally {
    busy = false;
  }
}

// Isolated simulation. No partner request enters the Salesforce delivery worker.
db.exec("CREATE TABLE IF NOT EXISTS partner_tests (ref TEXT PRIMARY KEY, topic TEXT, locale TEXT, received TEXT)");
export function partnerTest({id,topic,locale}) {
  const reference="PARTNER-TEST-"+createHash("sha256").update(id).digest("hex").slice(0,20).toUpperCase();
  db.prepare("INSERT OR IGNORE INTO partner_tests VALUES (?,?,?,?)").run(reference,topic,locale,new Date().toISOString());
  const saved=db.prepare("SELECT topic,locale FROM partner_tests WHERE ref=?").get(reference);
  db.exec("DELETE FROM partner_tests WHERE rowid <= (SELECT MAX(rowid)-1000 FROM partner_tests)");
  return saved.topic===topic && saved.locale===locale ? reference : null;
}
