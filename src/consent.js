// Optional analytics is a demonstrator-only local preference. Fail closed.
export const MAX_CHOICE_AGE = 180 * 24 * 60 * 60 * 1000;
export function analyticsAllowed(storage, now = Date.now()) {
 try {
  return storage.getItem("rxConsent")==="yes" &&
    Number(storage.getItem("rxConsentAt")) > 0 &&
    Number(storage.getItem("rxConsentAt")) <= now &&
    now - Number(storage.getItem("rxConsentAt")) < MAX_CHOICE_AGE;
 } catch { return false; }
}
export function rememberChoice(storage, choice, now=Date.now()) {
 try {
  storage.setItem("rxConsent", choice==="yes"?"yes":"no");
  storage.setItem("rxConsentAt", String(now));
  return analyticsAllowed(storage,now);
 } catch { return false; }
}
export function clearTracking(session, queue) {
 try{session.removeItem("rxCampaign")}catch{}
 if(Array.isArray(queue))queue.length=0;
}
