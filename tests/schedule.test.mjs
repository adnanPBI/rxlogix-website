import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visible,upcoming,featured} from '../src/schedule.js';
import {resources} from '../src/data.js';
test('missing approvals, drafts and withdrawn resources are excluded at build time',()=>{
 for(const row of resources){
  const date=Date.parse('2026-12-26T10:00Z');
  for(const policy of [undefined,{status:'draft'},{status:'published',from:'2027-01-01'},{status:'published',until:new Date(date).toISOString()}])
   assert.equal(visible(row,policy,date),false);
  assert.equal(visible(row,{status:'published',from:new Date(date).toISOString()},date),true);
 }
});
test('time zone boundary closes booking and advances the next feature',()=>{
 const event=resources.find(r=>r[1]==='tokyo'), end=Date.parse('2027-03-16T15:00Z');
 const later=[...event];later[3]='2027-04-01';later[9]='2027-04-02T00:00:00Z';
 assert.equal(upcoming(event,end),false);
 assert.equal(featured([later,event],end-1)[0],event);
 assert.equal(featured([later,event],end)[0],later);
 assert.deepEqual(featured([event],end),[]);
});
import {sessionMode,sessionDraft} from '../src/sessions.js';
test('reviewed webinar closes registration at cutoff and only a selected replay appears',()=>{
 const form=new URLSearchParams({starts:'2027-01-01T11:00',ends:'2027-01-01T12:00',registration:'https://rxlogix.com/test/',slug:'safe-session',speaker:'Example',domain:'0',product:'9'});
 const session=sessionDraft(form);
 const row=['webinars',session.slug, '', '',9,0,'','',session.link,session.end,session];
 const cutoff=Date.parse(session.end);
 assert.equal(sessionMode(row,cutoff-1),'register');
 assert.equal(sessionMode(row,cutoff),'ended');
 session.replay=true;
 assert.equal(sessionMode(row,cutoff),'replay');
 form.set('registration','https://example.invalid/');
 assert.equal(sessionDraft(form),null);
});
test('a newer announcement replaces its predecessor only after publication',()=>{
 const old=['news','previous','','2026-12-01'],latest=['news','new','','2026-12-25'];
 for(const [day,expected] of [['2026-12-24',old],['2026-12-26',latest]]){
   const clock=Date.parse(day);
   assert.equal(featured([latest,old].filter(r=>visible(r,{status:"published"},clock)),clock)[0],expected);
 }
});
test("reviewed session rejects impossible calendar dates rather than silently normalizing",()=>{
 const f=new URLSearchParams({starts:"2027-02-30T11:00",ends:"2027-03-04T12:00",registration:"https://rxlogix.com/test/",slug:"safe-session",speaker:"Example",domain:"0",product:"9"});
 assert.equal(sessionDraft(f),null);
 f.set("starts","2027-02-28T11:00");assert(sessionDraft(f));
});
