/** Contest register is empty until the brand owner supplies reviewed evidence.
 * This intentionally does not infer approval from a source URL or generated copy. */
const fields=["wording","scope","baseline","calculation","source","rights","author","reviewer","expiry","value","unit"];
export function publishableClaims(records,now=Date.now()) {
 return records.filter(c=>{
   if(c?.status!=="approved" || !fields.every(k=>typeof c[k]==="string" && c[k].trim())) return false;
   if(c.author===c.reviewer || !/^https:\/\//.test(c.source)) return false;
   const expiry=Date.parse(c.expiry); if(!Number.isFinite(expiry)||expiry<=now)return false;
   // Restrict public evidence to the already-approved public URL, never private files.
   let source;try{source=new URL(c.source);}catch{return false}
   if(source.username||source.password||source.search||source.hash)return false;
   return true;
 });
}
