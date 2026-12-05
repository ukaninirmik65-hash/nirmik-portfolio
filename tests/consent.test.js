import test from "node:test";
import assert from "node:assert/strict";
import { consentChoices, consentStorageKey, consentVersion, readConsent, saveConsent, filterAnalyticsEvent, syncStoredConsent } from "../src/utils/consent.js";

function storage(initial = null) {
  const values = new Map([[consentStorageKey, initial]]);
  return { getItem: (key) => values.get(key), setItem: (key, next) => values.set(key, next), removeItem: (key) => values.delete(key) };
}
test("granular consent persists only explicit booleans and recognized versions", () => {
  const local = storage();
  assert.equal(readConsent(local), null);
  for (const preferences of [false, true]) for (const analytics of [false, true]) {
    const choice = { preferences, analytics };
    assert.deepEqual(saveConsent(choice, local), choice);
    assert.deepEqual(readConsent(local), choice);
    assert.equal(JSON.parse(local.getItem(consentStorageKey)).version, consentVersion);
  }
  assert.equal(saveConsent("unknown", local), null);
  assert.equal(saveConsent({ preferences: "true", analytics: true }, local), null);
  assert.equal(readConsent(storage('{"version":99,"choice":"accepted"}')), null);
  assert.equal(readConsent(storage("not json")), null);
});
test("legacy analytics consent never silently enables the new Preferences category", () => {
  assert.deepEqual(readConsent(storage('{"version":1,"choice":"accepted"}')), { preferences: false, analytics: true });
  assert.deepEqual(readConsent(storage('{"version":1,"choice":"rejected"}')), consentChoices.rejected);
});
test("withdrawing preferences removes stored theme and cursor settings", () => {
  const local = storage();
  local.setItem("nirmik-theme", "light");
  local.setItem("nirmik-developer-cursor", "off");
  saveConsent(consentChoices.rejected, local);
  assert.equal(local.getItem("nirmik-theme"), undefined);
  assert.equal(local.getItem("nirmik-developer-cursor"), undefined);
  assert.deepEqual(readConsent(local), consentChoices.rejected);
});
test("consent remains usable when browser storage rejects writes", () => {
  const unavailable = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(readConsent(unavailable), null);
  assert.deepEqual(saveConsent(consentChoices.rejected, unavailable), consentChoices.rejected);
});
test("analytics events are denied before consent and after withdrawal, including queued callbacks", () => {
  const original = globalThis.localStorage;
  const local = storage();
  globalThis.localStorage = local;
  try {
    syncStoredConsent();
    const event = { type: "pageview", url: "/" };
    assert.equal(filterAnalyticsEvent(event), null);
    saveConsent(consentChoices.accepted, local); syncStoredConsent();
    assert.equal(filterAnalyticsEvent(event), event);
    saveConsent(consentChoices.rejected, local); syncStoredConsent();
    assert.equal(filterAnalyticsEvent(event), null);
  } finally { globalThis.localStorage = original; syncStoredConsent(); }
});
