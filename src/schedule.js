// Publication changes take effect on rebuild. Keep the editor's row IDs stable.
export function visible(row, policy, now) {
  if (policy?.status !== "published") return false;
  if (policy.until && !(now < Date.parse(policy.until))) return false;
  return now >= Date.parse(policy.from || row[3]+"T00:00:00Z");
}
export function upcoming(row, now) {
  return row[0] === "events" && now < Date.parse(row[9]);
}
export function featured(rows, now) {
  const byDate = (a,b)=>a[3].localeCompare(b[3]);
  return [
    rows.filter(r=>upcoming(r,now)).sort(byDate)[0],
    rows.find(r=>r[1]==="signal-detection"),
    rows.filter(r=>r[0]==="news").sort(byDate).at(-1)
  ].filter(Boolean);
}
