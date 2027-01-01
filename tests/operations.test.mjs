import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {cycle,restore,daily} from '../snapshot.mjs';
test('staged restore verifies page, media and request handler. Failed backup alerts only the mock',async t=>{
 const root=fs.mkdtempSync(join(os.tmpdir(),'rx-stage-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 let tick;
 daily(()=>cycle(root),(fn,interval)=>{assert.equal(interval,86400000);tick=fn});
 const copy=await tick(), target=join(root,'restored');
 restore(copy,target);
 for(const name of ['dist/index.html','public/media/hero.webp','api/request.js','src/regions.json'])
   assert.deepEqual(fs.readFileSync(join(target,name)),fs.readFileSync(name));
 const child=spawn(process.execPath,['serve.mjs'],{cwd:target,env:{...process.env,PORT:'19549',DATA_DIR:join(root,'test'),LIVE_LEADS:'no'}});
 try{
  const base='http://127.0.0.1:19549';
  for(let i=0;i<50;i++){try{if((await fetch(base+'/healthz')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
  assert.equal((await (await fetch(base+'/api/request/')).json()).live,false);
  for(const [url,file] of [['/','index.html'],['/media/hero.webp','media/hero.webp']])
   assert.deepEqual(Buffer.from(await (await fetch(base+url)).arrayBuffer()),fs.readFileSync('dist/'+file));
 }finally{child.kill()}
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
