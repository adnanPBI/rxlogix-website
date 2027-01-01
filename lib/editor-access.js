import {TOTP} from "otpauth";
import {randomUUID} from "node:crypto";
export function challenge(env){
 const seeds=[env.EDITOR_TOTP,env.REVIEWER_TOTP].map(s=>s?.toUpperCase().trim());
 if(seeds.some(s=>!s||!/^[A-Z2-7]{32}$/.test(s))||seeds[0]===seeds[1])throw Error("Configure separate 32-character Base32 TOTP secrets for writer and reviewer");
 const factors=Object.fromEntries(['writer','reviewer'].map((role,i)=>[role,{otp:new TOTP({secret:seeds[i]}),last:-1,errors:[]}]));
 return async(req,res,role)=>{
   const state=factors[role],now=Date.now();
   const cookie=(req.headers.cookie||'').split(/; */).find(v=>v.startsWith("rxDesk="))?.slice(7);
   if(cookie&&cookie===state.ticket&&now<state.until)return true;
   if(req.method==='POST'&&req.url==='/verify'&&req.headers.origin==='http://127.0.0.1:4180'){
     state.errors=state.errors.filter(t=>now-t<60000);
     if(state.errors.length>=5){res.writeHead(429).end("Try again in a minute.");return false}
     let body='';
     for await(const chunk of req){body+=chunk;if(body.length>128){res.writeHead(413).end();return false}}
     const token=new URLSearchParams(body).get('code');
     const delta=/^\d{6}$/.test(token)?state.otp.validate({token,timestamp:now,window:1}):null;
     const counter=Math.floor(now/30000)+delta;
     if(delta!==null&&counter>state.last){
       state.ticket=randomUUID();state.last=counter;state.until=now+900000;
       res.writeHead(303,{'Set-Cookie':'rxDesk='+state.ticket+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=900',Location:'/'}).end();
       return false;
     }
     state.errors.push(now);
   }
   res.writeHead(403,{"Content-Type":"text/html; charset=utf-8"}).end('<!doctype html><title>Verify access</title><h1>Verify editor access</h1><form method=post action="/verify"><label>Authenticator code <input name=code autocomplete=one-time-code inputmode=numeric pattern="[0-9]{6}" required></label> <button>Verify</button></form>');
   return false;
 };
}
