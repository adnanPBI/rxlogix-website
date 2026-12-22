import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { flush } from "./lib/store.js";
import { gzipSync } from "node:zlib";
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
};
createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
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
  if (p === "/healthz") return res.writeHead(200).end("OK");
  if (p === "/api/request/" || p === "/api/request") {
    try {
      let raw = "";
      for await (const b of req) {
        raw += b;
        if (raw.length > 5000) throw Error();
      }
      req.body = raw ? JSON.parse(raw) : {};
      await request(req, res);
    } catch {
      res.writeHead(400).end();
    }
    return;
  }
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  let file = resolve("dist", "." + p + (extname(p) ? "" : "/index.html"));
  if (!file.startsWith(resolve("dist") + "/")) return res.writeHead(403).end();
  try {
    let data = await readFile(file);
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
      let m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if (!m || +m[1] >= data.length || (m[2] && +m[2] < +m[1]))
        return res
          .writeHead(416, { "Content-Range": "bytes */" + data.length })
          .end();
      let s = +m[1],
        e = m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1;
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
      data = gzipSync(data);
      res.setHeader("Content-Encoding", "gzip");
    }
    res.setHeader("Content-Length", data.length);
    res.end(data);
  } catch {
    res
      .writeHead(404, { "Content-Type": "text/html" })
      .end(
        await readFile(
          "dist/" + (p.startsWith("/ja/") ? "ja/" : "") + "404.html",
        ),
      );
  }
}).listen(port, process.env.PORT ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("RxLogix listening on " + port),
);
