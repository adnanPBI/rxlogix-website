// Exact one-hop local migration map. No inferred legacy routes, query URLs,
// wildcard destinations, or redirect chains. Populate only from approved inventory.
const safe = p => typeof p==="string" && /^\/(?:[a-z0-9][a-z0-9-]*\/)*[a-z0-9][a-z0-9-]*\/?$/.test(p);
export function redirectMap(records, keep) {
 const map=new Map();
 for (const r of records) {
  if(r?.status!=="approved") continue;
  if(!safe(r.from)||!safe(r.to)||!r.to.endsWith("/")||r.from===r.to||
   !keep.has(r.to)||keep.has(r.from)||map.has(r.from)||r.from.startsWith("/api/")||
   typeof r.owner!=="string"||!r.owner.trim()||typeof r.evidence!=="string"||!r.evidence.trim())
   throw Error("Invalid approved migration mapping");
  map.set(r.from,r.to);
 }
 for(const dest of map.values()) if(map.has(dest))throw Error("Redirect chain");
 return map;
}
