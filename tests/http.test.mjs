import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
test("HTTP: readiness, content security, warm delivery, media ranges and test receipt conflict",async(t)=>{
 const port=19473,base="http://127.0.0.1:"+port;
 const child=spawn(process.execPath,["serve.mjs"],{
  env:{...process.env,PORT:String(port),DATA_DIR:mkdtempSync(tmpdir()+"/rx-http-"),LIVE_LEADS:"no",PUBLIC_INDEX:"no"},
  stdio:["ignore","pipe","pipe"]
 });
 let logs='';
 for(const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>logs+=chunk);
 t.after(()=>child.kill());
 let ready=false;
 for(let i=0;i<50;i++){try{if((await fetch(base+"/healthz")).ok){ready=true;break}}catch{} await new Promise(r=>setTimeout(r,100))}
 assert(ready,"local server readiness");
 let r=await fetch(base+"/"),html=await r.text();
 assert.equal(r.status,200);assert.match(r.headers.get("content-security-policy"),/frame-ancestors 'none'/);
 assert.match(r.headers.get("x-robots-tag"),/noindex/);
 assert.match(html,/What do you need to do\?/);assert.match(html,/hero-768.webp/);
 let head=await fetch(base+"/media/hero-768.webp",{method:"HEAD"});
 assert(head.ok);assert(Number(head.headers.get("content-length"))>0); assert.equal((await head.arrayBuffer()).byteLength,0);
 let partial=await fetch(base+"/media/brand.mp4",{headers:{Range:"bytes=0-255"}});
 assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,256);
 let suffix=await fetch(base+"/media/brand.mp4",{headers:{Range:"bytes=-128"}});
 assert.equal(suffix.status,206);assert.equal((await suffix.arrayBuffer()).byteLength,128);
 assert.equal((await fetch(base+"/media/brand.mp4",{headers:{Range:"bytes=-0"}})).status,416);
 let canonical=await fetch(base+"/ja/platform?product=9",{redirect:"manual"});
 assert.equal(canonical.status,308);assert.equal(canonical.headers.get("location"),"/ja/platform/?product=9");
 let missing=await fetch(base+"/ja/nonexistent/");
 assert.equal(missing.status,404);assert.match(await missing.text(),/lang="ja"/);
 let config=await fetch(base+"/api/request/");assert.equal((await config.json()).live,false);
 const canary="private-audit@example.invalid";const id=randomUUID(),sample={email:canary,id,country:"JP",product:"9",locale:"ja",live:false};
 const post=d=>fetch(base+"/api/request/",{method:"POST",headers:{"Content-Type":"application/json",Origin:base},body:JSON.stringify(d)});
 let a=await (await post(sample)).json(),b=await (await post(sample)).json();assert(!JSON.stringify(a).includes(canary));assert.equal(a.reference,b.reference);assert.match(a.reference,/^TEST-/);
 assert.equal((await post({...sample,product:"4"})).status,409);
 assert.equal((await post({...sample,country:"ZZ"})).status,422);
 assert.equal((await post({...sample,id:"invalid"})).status,422);
 for(let n=5;n<30;n++)assert.equal((await post(sample)).status,200);
 assert.equal((await post(sample)).status,429);
 await new Promise(resolve=>{child.once('close',resolve);child.kill()});
 assert(!logs.includes(canary)&&!logs.includes(id));
});
