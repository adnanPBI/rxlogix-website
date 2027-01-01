// Run on the private build host. Restore to a fresh staging directory only.
// Never include environment files, database receipts, identity keys or drafts.
import {createHash,randomUUID} from 'node:crypto';
import {cpSync,mkdirSync,readFileSync,readdirSync,renameSync,writeFileSync,lstatSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sources=['partner-queue.mjs','package.json','package-lock.json','build.mjs','editor.mjs','offline.mjs','serve.mjs','snapshot.mjs','src','lib','api','public','render.yaml','dist','.redirect-map.json'];
function inventory(root) {
 const result={};
 function visit(p){
  const abs=join(root,p), s=lstatSync(abs);
  if(s.isDirectory())for(const file of readdirSync(abs).sort())visit(join(p,file));
  else if(s.isFile()&&(p===".redirect-map.json"||!p.split('/').some(name=>name.startsWith('.'))))result[p]=createHash('sha256').update(readFileSync(abs)).digest('hex');
  else throw Error('Unsupported entry');
 }
 for(const p of sources)visit(p);
 return JSON.stringify(result);
}
export function snapshot(directory) {
 if(!directory||resolve(directory).startsWith(process.cwd()+'/')||resolve(directory)===process.cwd())throw Error('Use private storage outside the checkout');
 const sig=inventory('.');
 const path=join(directory,new Date().toISOString().replaceAll(':','-')+'-'+randomUUID());
 mkdirSync(path+'.tmp',{recursive:true,mode:0o700});
 try{
  for(const p of sources)cpSync(p,join(path+'.tmp',p),{recursive:true});
  if(inventory(path+'.tmp')!==sig)throw Error('Snapshot changed during copy');
  writeFileSync(join(path+'.tmp','manifest.json'),sig,{mode:0o600});
  renameSync(path+'.tmp',path);return path;
 }catch(err){rmSync(path+'.tmp',{force:true,recursive:true});throw err}
}
export function restore(source,dest){
 if(!dest||existsSync(dest))throw Error('Choose an unused staging directory');
 const expected=readFileSync(join(source,'manifest.json'),'utf8');
 if(inventory(source)!==expected)throw Error('Snapshot integrity mismatch');
 mkdirSync(dest,{mode:0o700});
 for(const p of sources)cpSync(join(source,p),join(dest,p),{recursive:true});
 if(inventory(dest)!==expected)throw Error('Restore integrity mismatch');
}
export async function cycle(folder,alert=process.env.BACKUP_ALERT_URL){
 try{return snapshot(folder)}
 catch(e){
  console.error('Snapshot failed');
  if(alert&&new URL(alert).protocol==='https:'){
   const response=await fetch(alert,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'rxlogix_backup_failed',time:new Date().toISOString()}),signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('Backup notification rejected');
  }
  throw e;
 }
}
export function daily(run,schedule=setInterval){return schedule(run,86400000)}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077);
 const [, ,action,source,dest]=process.argv;
 if(action==='restore')restore(source,dest);
 else if(['once','daily'].includes(action)){
  const run=async()=>{try{console.log(await cycle(process.env.BACKUP_DIR))}catch{process.exitCode=1}};
  await run();
  if(action==='daily')daily(run);
 }else throw Error('Expected once, daily or restore');
}
