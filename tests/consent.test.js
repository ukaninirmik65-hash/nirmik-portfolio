import test from "node:test";
import assert from "node:assert/strict";
import { consentChoices, consentStorageKey, readConsent, saveConsent } from "../src/utils/consent.js";

function storage(initial = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key, next) => { value = next; },
  };
}

test("cookie consent persists only recognized, versioned choices", () => {
  const local = storage();
  assert.equal(readConsent(local), null);
  assert.equal(saveConsent(consentChoices.accepted, local), consentChoices.accepted);
  assert.equal(readConsent(local), consentChoices.accepted);
  assert.equal(JSON.parse(local.getItem(consentStorageKey)).choice, consentChoices.accepted);
  assert.equal(saveConsent("unknown", local), null);
  assert.equal(readConsent(storage('{"version":99,"choice":"accepted"}')), null);
  assert.equal(readConsent(storage("not json")), null);
});

test("cookie consent remains usable when browser storage rejects writes", () => {
  const unavailable = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(readConsent(unavailable), null);
  assert.equal(saveConsent(consentChoices.rejected, unavailable), consentChoices.rejected);
});
