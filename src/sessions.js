// Approved session revisions use stable URLs across registration and replay.
export function sessionMode(row,now){
  if (!row[10]) return "";
  if(now<Date.parse(row[9])) return "register";
  return row[10].replay ? "replay" : "ended";
}
export function sessionDraft(form) {
  const get=k=>form.get(k)?.trim() || "";
  const slug=get("slug"), ends=get("ends"), speaker=get("speaker"), link=get("registration");
  const start=get("starts");
  let u;
  try {u=new URL(link)}catch{return null}
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug.length>60||
     !/^https:$/.test(u.protocol)||u.username||u.password||u.port||
     !(u.hostname==="rxlogix.com"||u.hostname.endsWith(".rxlogix.com"))||
     !speaker||speaker.length>100||/[<>|]/.test(speaker)||
     ![start,ends].every(x=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x)&&Number.isFinite(Date.parse(x+"Z"))&&new Date(x+"Z").toISOString().slice(0,16)===x)||
     ends<=start||!/^([0-9]|1[0-3])$/.test(get("product"))||!(/^[0-7]$/).test(get("domain"))) return null;
  const custom=get("replay")==="custom",en=get("transcriptEn"),ja=get("transcriptJa");
  if(custom&&(!en||!ja||/[<>|]/.test(en+ja)))return null;
  return {...(custom?{media:"replay-"+slug,transcript:en+"|"+ja}:{}),slug,speaker,start:start+"Z",end:ends+"Z",link:u.href,product:+get("product"),domain:+get("domain"),replay:custom||get("replay")==="signal"};
}
