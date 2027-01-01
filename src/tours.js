export function chaptersFor(m,w){
 return [
  [m[2],m[3]], [w[0],m[4]], [w[1],m[5]], [w[2],m[6]],
  ["Measure the outcome|成果を測定",w[3]],
  ["Review controls|確認事項","Check the original record and the reviewer’s decision before relying on the output.|結果を利用する前に原本と担当者の判断を照合します。"]
 ];
}
export function captions(chapters,lang){
 const stamp=n=>"00:"+String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")+".000";
 return "WEBVTT\n\n"+chapters.map(([title,body],i)=>[title,body].map((text,j)=>{
  const s=i*12+j*6;
  return stamp(s)+" --> "+stamp(s+6)+"\n"+(text.split("|")[lang]||text.split("|")[0]).replaceAll("&","&amp;").replaceAll("<","&lt;")+"\n\n";
 }).join("")).join("");
}
