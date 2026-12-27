// Preview and real adapter share the same deterministic routing rule.
// These are configured routing candidates, not confirmation of Salesforce ownership.
export function territoryFor({locale,country}) {
 return locale==="ja"?"JP":["JP","US","IN"].includes(country)?country:"fallback";
}
