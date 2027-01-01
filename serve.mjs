import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { flush } from "./lib/store.js";
import { gzipSync } from "node:zlib";
import {spawn} from "node:child_process";
let migration=JSON.parse(readFileSync(".redirect-map.json","utf8"));
let kept=new Set(migration.keep);
const port = Number(process.env.PORT || 4173);
setInterval(
  () => flush().catch(() => console.error("Delivery queue error")),
  30000,
).unref();
import request from "./api/request.js";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".vtt": "text/vtt",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};
const files = new Map();
const maxCached = 16 * 1024 * 1024;
let cachedBytes = 0;
// Follow approved editor releases and time-based publication boundaries.
let rebuilding=false,retryAfter=0,publication;
function refresh() {
 const manifest=JSON.parse(readFileSync(".redirect-map.json","utf8"));
 if(manifest.revision!==migration.revision){
  migration=manifest;kept=new Set(manifest.keep);files.clear();cachedBytes=0;
 }
 if(!rebuilding&&migration.next&&Date.now()>=Math.max(retryAfter,migration.next)){
   rebuilding=true;
   const job=spawn(process.execPath,["build.mjs"],{stdio:"ignore"});
   publication=new Promise(done=>job.once("close",done));
   job.once("error",()=>console.error("Scheduled build unavailable"));
   job.once("close",code=>{
    rebuilding=false;
    if(code!==0){retryAfter=Date.now()+30000;console.error("Scheduled build failed")}
   });
 }
}
setInterval(()=>{try{refresh()}catch{console.error("Publication manifest unavailable")}},1000).unref();
async function servedFile(file) {
  const revision=migration.revision;
  const cached=files.get(file);
  if(cached) return cached;
  const data=await readFile(file);
  const item={data, gzip:null};
  if(revision===migration.revision && data.length <= maxCached && cachedBytes+data.length<=maxCached) {
    files.set(file,item); cachedBytes+=data.length;
  }
  return item;
}
createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader("X-Robots-Tag", process.env.PUBLIC_INDEX === "yes" ? "all" : "noindex, nofollow");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  let p;
  try {
    p = new URL(req.url, "http://localhost").pathname;
  } catch {
    return res.writeHead(400).end();
  }
  if (process.env.RENDER==="true") res.setHeader("Strict-Transport-Security","max-age=31536000");
  if (p === "/healthz") {
    try { await stat("dist/index.html"); return res.writeHead(200).end("OK"); }
    catch { return res.writeHead(503).end("Build unavailable"); }
  }
  if (p === "/api/partner/" || p === "/api/request/" || p === "/api/request") {
    try {
      let raw = "";
      for await (const b of req) {
        raw += b;
        if (raw.length > 5000) throw Error();
      }
      req.body = raw ? JSON.parse(raw) : {};
      await request(req, res, p==="/api/partner/");
    } catch {
      res.writeHead(400).end();
    }
    return;
  }
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  if(migration.next && Date.now()>=migration.next){
    try{
      refresh();
      if(rebuilding) {
        await Promise.race([publication,new Promise(done=>setTimeout(done,8000).unref())]);
        refresh();
      }
    }catch{return res.writeHead(503).end()}
    if(migration.next && Date.now()>=migration.next) return res.writeHead(503,{"Retry-After":"2","Cache-Control":"no-store"}).end("Updating publication");
  }
  const target=Object.hasOwn(migration.aliases,p)?migration.aliases[p]:!p.endsWith("/")&&kept.has(p+"/")?p+"/":null;
  if(target) {
    const query=new URL(req.url,"http://localhost").search;
    res.setHeader("Location",target+query);return res.writeHead(308).end();
  }
  let file = resolve("dist", "." + p + (extname(p) ? "" : "/index.html"));
  if (!file.startsWith(resolve("dist") + "/")) return res.writeHead(403).end();
  try {
    const item=await servedFile(file);
    let data=item.data;
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "text/plain; charset=utf-8",
    );
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader(
      "Cache-Control",
      p.startsWith("/media/") ? "public, max-age=3600" : "no-cache",
    );
    if (req.headers.range) {
      let m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!m || (!m[1] && !m[2]) || data.length===0 || (m[1] && +m[1] >= data.length) || (!m[1] && +m[2]<1) || (m[1] && m[2] && +m[2] < +m[1]))
        return res
          .writeHead(416, { "Content-Range": "bytes */" + data.length })
          .end();
      let s = m[1] ? +m[1] : Math.max(0, data.length - +m[2]),
        e = m[1] && m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1;
      res.statusCode = 206;
      res.setHeader(
        "Content-Range",
        "bytes " + s + "-" + e + "/" + data.length,
      );
      data = data.subarray(s, e + 1);
    } else if (
      /gzip/.test(req.headers["accept-encoding"]) &&
      /\.(html|js|css|xml|svg)$/.test(file)
    ) {
      if(!item.gzip) {
        const compressed=gzipSync(data);
        if(files.has(file) && cachedBytes+compressed.length<=maxCached) {
          item.gzip=compressed; cachedBytes+=compressed.length;
        }
        data=compressed;
      } else data=item.gzip;
      res.setHeader("Content-Encoding", "gzip");
    }
    res.setHeader("Content-Length", data.length);
    res.end(req.method==="HEAD" ? undefined : data);
  } catch {
    try {
      const fallback=await readFile("dist/" + (p.startsWith("/ja/") ? "ja/" : "") + "404.html");
      res.writeHead(404, {"Content-Type":"text/html; charset=utf-8"}).end(req.method==="HEAD"?undefined:fallback);
    } catch { res.writeHead(503).end("Build unavailable"); }
  }
}).listen(port, process.env.PORT ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("RxLogix listening on " + port),
);
