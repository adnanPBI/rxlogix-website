// The browser gets the published catalog only. No schedules, unpublished
// entries or private editorial metadata are needed for search or hydration.
import {pages,modules,domains,core,cats,library,builtAt,group,product,domain,article} from '../src/data.js';
import {publicClaims} from '../src/claims.js';
import register from '../src/claims.json' with {type:'json'};
import fs from 'node:fs';
const privateFile='.editor/evidence.json';
const approved=fs.existsSync(privateFile)?Object.values(JSON.parse(fs.readFileSync(privateFile,'utf8'))):[];
export const projection=publicClaims([...register,...approved]);
export const catalog={name:'public-catalog',setup(build){
 build.onResolve({filter:/^\.\/(data|claims-public)\.js$/},args=>({path:args.path,namespace:'public'}));
 build.onLoad({filter:/.*/,namespace:'public'},({path})=>{
   const fields={modules,domains,core,pages,cats,library,builtAt};
   const contents=path.includes('claims-public')?'export default '+JSON.stringify(projection):
     Object.entries(fields).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';').join('\n')+
     Object.entries({group,product,domain,article}).map(([k,f])=>'export const '+k+'='+f.toString()+';').join('\n');
   return {contents,loader:'js'};
 });
}};
