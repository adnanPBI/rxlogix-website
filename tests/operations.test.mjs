import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import {join} from 'node:path';
import {cycle,restore} from '../snapshot.mjs';
test('staged restore verifies page, media and request handler. Failed backup alerts only the mock',async t=>{
 const root=fs.mkdtempSync(join(os.tmpdir(),'rx-stage-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const copy=await cycle(root), target=join(root,'restored');
 restore(copy,target);
 for(const name of ['dist/index.html','public/media/hero.webp','api/request.js','src/regions.json'])
   assert.deepEqual(fs.readFileSync(join(target,name)),fs.readFileSync(name));
 assert.throws(()=>restore(copy,target));
 fs.appendFileSync(join(copy,'dist/index.html'),'bad data');
 assert.throws(()=>restore(copy,join(root,'bad')),/integrity/);
 let event;
 t.mock.method(global,'fetch',async (_,opts)=>{event=JSON.parse(opts.body);return {ok:true}});
 await assert.rejects(cycle('', 'https://example.invalid/fixture'));
 assert.equal(event.event,'rxlogix_backup_failed');
});
test('no private inputs or unpublished text in public artifacts',()=>{
 const js=fs.readFileSync('dist/client.js','utf8');
 for(const key of ['EDITOR_KEY','REVIEWER_KEY','SF_CLIENT_SECRET','BACKUP_ALERT_URL','private approval','sessionDraft('])assert(!js.includes(key),key);
});
