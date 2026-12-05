export const consentStorageKey = "nirmik-cookie-consent";
export const consentVersion = 2;
export const consentEvent = "nirmik:consent";
export const consentChoices = Object.freeze({
  accepted: Object.freeze({ preferences: true, analytics: true }),
  rejected: Object.freeze({ preferences: false, analytics: false }),
});
let sessionConsent;

export function normalizeConsent(choice) {
  if (choice === "accepted") return { preferences: false, analytics: true };
  if (choice === "rejected") return { ...consentChoices.rejected };
  if (!choice || typeof choice.preferences !== "boolean" || typeof choice.analytics !== "boolean") return null;
  return { preferences: choice.preferences, analytics: choice.analytics };
}
export function readConsent(storage) {
  try {
    const stored = JSON.parse((storage || globalThis.localStorage)?.getItem(consentStorageKey) || "null");
    if (stored?.version === 1 && ["accepted", "rejected"].includes(stored.choice)) return normalizeConsent(stored.choice);
    return stored?.version === consentVersion ? normalizeConsent(stored.choice) : null;
  } catch { return null; }
}
export function getCurrentConsent() { return sessionConsent === undefined ? readConsent() : sessionConsent; }
export function analyticsPermitted() { return getCurrentConsent()?.analytics === true; }
export function filterAnalyticsEvent(event) { return analyticsPermitted() ? event : null; }
export function saveConsent(choice, storage) {
  const normalized = normalizeConsent(choice);
  if (!normalized) return null;
  try {
    const store = storage || globalThis.localStorage;
    store?.setItem(consentStorageKey, JSON.stringify({ version: consentVersion, choice: normalized, savedAt: Date.now() }));
    if (!normalized.preferences) {
      store?.removeItem?.("nirmik-theme");
      store?.removeItem?.("nirmik-developer-cursor");
    }
  } catch { /* Consent and choices still work for this page session. */ }
  if (!storage) {
    sessionConsent = normalized;
    globalThis.window?.dispatchEvent(new CustomEvent(consentEvent, { detail: normalized }));
  }
  return normalized;
}
export function syncStoredConsent() {
  sessionConsent = readConsent();
  return sessionConsent;
}
