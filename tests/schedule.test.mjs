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
