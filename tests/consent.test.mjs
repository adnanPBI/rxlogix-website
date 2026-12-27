import {test} from "node:test";
import assert from "node:assert/strict";
import {analyticsAllowed,rememberChoice,MAX_CHOICE_AGE,clearTracking} from "../src/consent.js";
test("optional analytics is off by default, expires and withdraws cleanly",()=>{
 const store=new Map(),s={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},now=12345;
 assert(!analyticsAllowed(s,now));s.setItem("rxConsent","yes");assert(!analyticsAllowed(s,now));
 assert(rememberChoice(s,"yes",now));assert(analyticsAllowed(s,now+MAX_CHOICE_AGE-1));
 assert(!analyticsAllowed(s,now+MAX_CHOICE_AGE));assert(!analyticsAllowed(s,now-1));
 assert(!rememberChoice(s,"no",now));s.setItem("rxCampaign","demo");const queue=[{event:"x"}];clearTracking(s,queue);assert.equal(queue.length,0);assert(!store.has("rxCampaign"));
 assert(!analyticsAllowed({getItem(){throw Error("blocked")}},now));
});
