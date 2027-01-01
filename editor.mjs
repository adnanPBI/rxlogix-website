import {publishableClaims} from "./src/claims.js";
import {sessionDraft} from "./src/sessions.js";
import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  renameSync,
} from "node:fs";
import { modules, domains, resources } from "./src/data.js";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {challenge} from "./lib/editor-access.js";
const verified=challenge(process.env);
const editors = {
  writer: process.env.EDITOR_KEY,
  reviewer: process.env.REVIEWER_KEY,
};
if (
  !editors.writer ||
  !editors.reviewer ||
  editors.writer === editors.reviewer ||
  [editors.writer, editors.reviewer].some((x) => x.length < 16)
)
  throw Error(
    "Set distinct EDITOR_KEY and REVIEWER_KEY of at least 16 characters in the local environment.",
  );
const address = "127.0.0.1:4180";
mkdirSync(".editor", { recursive: true, mode: 0o700 });
const file = ".editor/history.json",
  target = "src/approved.json";
const load = (p) => JSON.parse(readFileSync(p, "utf8"));
const write = (p, v) => {
  writeFileSync(p + ".new", JSON.stringify(v, null, 2));
  renameSync(p + ".new", p);
};
const history = existsSync(file) ? load(file) : [];
const fields = {};
for (const [kind, rows, cols] of [
  ["modules", modules, [2, 3, 4, 5, 6]],
  ["domains", domains, [3, 4]],
  ["resources", resources, [2, 6, 7]],
]) {
  rows.forEach((r, i) =>
    cols.forEach((j) => {
      let k = kind + "." + i + "." + j;
      fields[k] = {
        title: r[kind === "modules" ? 0 : 2].split("|")[0] + " / " + j,
        copy: r[j],
      };
    }),
  );
}
fields.webinar={title:"Webinars / Create or revise a session",copy:"New webinar|新しいウェビナー"};
const clean = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
fields.evidence={title:"Evidence / Create or revise a metric",copy:"|"};
const evidenceFile=".editor/evidence.json";
const evidenceKeys=["slug","source","scope","baseline","calculation","rights","expiry","value","unit"];
function evidenceDraft(post,wording) {
 const record=Object.fromEntries(evidenceKeys.map(k=>[k,post.get(k)?.trim()||""]));
 if(!/^[a-z0-9-]{1,64}$/.test(record.slug)||Object.values(record).some(v=>!v||/[<>]/.test(v)||v.length>400))return null;
 if(!/^https:\/\//.test(record.source)||!/^\d{4}-\d{2}-\d{2}$/.test(record.expiry))return null;
 try{
  if(new Date(record.expiry).toISOString().slice(0,10)!==record.expiry)return null;
  const u=new URL(record.source);
  if(u.search||u.hash||u.username||u.password)return null;
 }catch{return null}
 return {...record,wording,author:"writer"};
}
function publish() {
  const now = Date.now(),
    due = history
      .filter((v) => v.state === "scheduled" && v.when <= now)
      .sort((a, b) => a.when - b.when);
  if (!due.length) return;
  const previous=existsSync(evidenceFile)?load(evidenceFile):{};
  const approved={...previous};
  const old = load(target),
    next = { ...old };
  for (const v of due) {
    if(v.evidence){
      const claim={...v.evidence,status:"approved",reviewer:v.reviewer};
      if(!publishableClaims([claim]).length){v.state="expired";continue}
      approved[claim.slug]=claim;
    }else if (v.session) next["session."+v.session.slug]={...v.session,title:v.copy};
    else next[v.key]=v.copy;
  }
  write(evidenceFile,approved);
  write(target, next);
  const build = () =>
    spawnSync(process.execPath, ["build.mjs"], { stdio: "inherit" }).status ===
    0;
  if (!build()) {
    write(evidenceFile,previous);
    write(target, old);
    build();
    for (const v of due) v.state = "failed";
  } else
    for (const v of due) {
      if(v.state==="expired")continue;
      v.state = "published";
      v.released = new Date().toISOString();
      fields[v.key].copy = v.copy;
    }
  write(file, history);
}
setInterval(publish, 15000);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
  );
  if (req.headers.host !== address) return res.writeHead(403).end();
  const [role, key] = Buffer.from(
    (req.headers.authorization || "").split(" ")[1] || "",
    "base64",
  )
    .toString()
    .split(":");
  if (!Object.hasOwn(editors, role) || editors[role] !== key)
    return res
      .writeHead(401, { "WWW-Authenticate": 'Basic realm="Editorial"' })
      .end();
  if(!await verified(req,res,role))return;
  const url = new URL(req.url, "http://" + address),
    k = url.searchParams.get("key") || "modules.0.3";
  if (!Object.hasOwn(fields, k)) return res.writeHead(404).end();
  if (req.method === "POST") {
    if (req.headers.origin !== "http://" + address)
      return res.writeHead(403).end();
    let body = "";
    for await (const part of req) {
      body += part;
      if (body.length > 20000) return res.writeHead(413).end();
    }
    const post = new URLSearchParams(body),
      act = post.get("act"),
      v = history.find((x) => x.id === post.get("id") && x.key === k);
    if (role === "writer" && act === "draft") {
      const a = post.get("en")?.trim(),
        b = post.get("ja")?.trim();
      if (
        !a ||
        !b ||
        a.split(/\s+/).length > 30 ||
        /[<>|]/.test(a + b) ||
        a.length + b.length > 1500
      )
        return res
          .writeHead(422)
          .end("Use both languages, plain text and up to 30 English words.");
      const session=k==="webinar" ? sessionDraft(post) : null;
      if (k==="webinar" && (!session || !post.get("source")?.trim() ||
        resources.some(r=>r[0]==="webinars"&&r[1]===session.slug&&!r[10])))
        return res.writeHead(422).end("Use a unique session slug, valid dates and an official HTTPS registration URL.");
      if(session?.media){
        const base='public/media/'+session.media;
        if(!existsSync(base+'.mp4')||![0,1].every(i=>{
          const file=base+i+'.vtt';
          return existsSync(file)&&/^WEBVTT[\s\S]*-->/.test(readFileSync(file,'utf8'));
        }))return res.writeHead(422).end('Supply the public MP4 and both WebVTT caption files before linking a replay.');
      }
      const evidence=k==="evidence"?evidenceDraft(post,a+"|"+b):null;
      if(k==="evidence"&&(!evidence||Date.parse(evidence.expiry)<=Date.now()))return res.writeHead(422).end("Enter a future expiry and complete evidence with a public HTTPS source.");
      history.push({
        evidence,
        session,
        key: k,
        id: randomUUID(),
        copy: a + "|" + b,
        by: role,
        version: history.length + 1,
        time: new Date().toISOString(),
        state: "draft",
        source: post.get("source") || "",
      });
    } else if (role === "writer" && act === "submit" && v?.state === "draft")
      v.state = "review";
    else if (
      role === "reviewer" &&
      v &&
      ((act === "approve" && v.state === "review") ||
        (act === "restore" && v.state === "published"))
    ) {
      const when = post.get("when")
        ? Date.parse(post.get("when") + "Z")
        : Date.now();
      if (!Number.isFinite(when)||v.evidence&&Date.parse(v.evidence.expiry)<=Math.max(when,Date.now())) return res.writeHead(422).end();
      let job = v;
      if (act === "restore") {
        job = {
          ...v,
          version: history.length + 1,
          id: randomUUID(),
          restoredFrom: v.version,
        };
        history.push(job);
      }
      Object.assign(job, {
        state: "scheduled",
        when,
        reviewer: role,
        reviewed: new Date().toISOString(),
      });
    } else if (
      role === "reviewer" &&
      ["review", "scheduled"].includes(v?.state) &&
      act === "reject"
    )
      v.state = "rejected";
    else return res.writeHead(403).end();
    write(file, history);
    publish();
    return res.writeHead(303, { Location: "/?key=" + k }).end();
  }
  const sessionForm=k==="evidence" ? '<fieldset><legend>Public metric · private review</legend>Use the same slug for revisions. Wording, scope, value, unit, expiry and source become public. Expiry is midnight UTC.'+
    evidenceKeys.filter(f=>f!=="source").map(f=>'<label style="display:block">'+f+' <input required name="'+f+'" type="'+(f==="expiry"?"date":"text")+'"></label>').join("")+'</fieldset>':k==="webinar" ? `
    <fieldset><legend>Webinar preview and publication</legend>
    <label>Session slug (reuse to revise) <input required name=slug pattern="[a-z0-9]+(-[a-z0-9]+)*"></label>
    <label>Speaker <input required name=speaker></label>
    <label>Start UTC <input type=datetime-local name=starts required></label>
    <label>Close registration UTC <input type=datetime-local name=ends required></label>
    <label>Registration on rxlogix.com <input type=url name=registration required></label>
    <label>Product <select name=product>${modules.map((m,i)=>'<option value="'+i+'">'+clean(m[0])+'</option>').join("")}</select></label>
    <label>Domain <select name=domain>${domains.map((d,i)=>'<option value="'+i+'">'+clean(d[2].split("|")[0])+'</option>').join("")}</select></label>
    <label>After close <select name=replay><option value="">No replay yet</option><option value=signal>Illustrative signal recording with captions</option><option value=custom>Already public recording with captions</option></select></label>
    <p>For a public recording supply replay-&lt;slug&gt;.mp4 and replay-&lt;slug&gt;0.vtt (EN), 1.vtt (JA) in public/media. Never stage confidential material here.</p>
    <label>English transcript<textarea name=transcriptEn></textarea></label><label>Japanese transcript<textarea name=transcriptJa></textarea></label>
    </fieldset>` : "";
  const field = fields[k],
    [en, ja] = field.copy.split("|");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(
    `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><title>RxLogix · Content editor</title><style>body{font:16px/1.55 system-ui;max-width:840px;margin:auto;padding:36px;color:#132745}h1{letter-spacing:-.05em}article,section{padding:24px;background:#f0f5fa;border-radius:14px;margin-block:24px}input,textarea,button,select{font:inherit;border:1px solid #abbccc;border-radius:9px;padding:9px;margin-block:6px;max-width:100%}textarea{width:95%;display:block}button{background:#153051;color:white;cursor:pointer}small{color:#ad4100}p{overflow-wrap:anywhere}</style><small>RXLOGIX / ${role.toUpperCase()}</small><h1>Content editor</h1><form><select name=key>${Object.entries(
      fields,
    )
      .map(
        ([key, f]) =>
          '<option value="' +
          key +
          '" ' +
          (key === k ? "selected" : "") +
          ">" +
          clean(f.title) +
          "</option>",
      )
      .join(
        "",
      )}</select> <button>Load field</button></form><section><b>Published copy</b><p>${clean(en)}</p><p lang=ja>${clean(ja)}</p></section>${role === "writer" ? "<form method=post>"+sessionForm+"English · up to 30 words<textarea rows=3 required name=en>" + clean(en) + "</textarea>Japanese<textarea rows=3 required name=ja>" + clean(ja) + "</textarea>Evidence source URL or notes <input name=source required> <button name=act value=draft>Save draft</button></form>" : ""}<h2>Version history</h2>${history
      .filter((x) => x.key === k)
      .reverse()
      .map(
        (v) =>
          "<article><small>Version " +
          v.version +
          " · " +
          v.state +
          " · " +
          v.time +
          "</small><p>" +
          clean(v.copy).replace("|", "<br>") +
          "</p><p>" +
          (v.evidence ? "<b>Evidence</b> "+clean(JSON.stringify(v.evidence))+"<br>" : "")+
          (v.session ? "<b>Preview</b> · "+clean(v.session.speaker+" · "+v.session.start+" – "+v.session.end+" · /webinars/"+v.session.slug+"/ · "+v.session.link+" · "+modules[v.session.product][0]+" · "+domains[v.session.domain][0]+(v.session.media?" · "+v.session.media+" · "+v.session.transcript:v.session.replay?" · Signal replay":""))+"<br>" : "")+
          clean(v.source) +
          '</p><form method=post><input type=hidden name=id value="' +
          v.id +
          '">' +
          (role === "writer" && v.state === "draft"
            ? "<button name=act value=submit>Submit for review</button>"
            : role === "reviewer" && ["review", "published"].includes(v.state)
              ? "Schedule (UTC, optional) <input type=datetime-local name=when> <button name=act value=" +
                (v.state === "review" ? "approve>Approve" : "restore>Restore") +
                "</button>"
              : "") +
          (role === "reviewer" && ["scheduled", "review"].includes(v.state)
            ? "<button name=act value=reject>Reject</button>"
            : "") +
          "</form></article>",
      )
      .join("")}`,
  );
}).listen(4180, "127.0.0.1", () =>
  console.log("Local editorial desk at http://" + address),
);
