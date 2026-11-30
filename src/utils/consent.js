export const consentStorageKey = "nirmik-cookie-consent";
export const consentVersion = 1;
export const consentChoices = Object.freeze({
  accepted: "accepted",
  rejected: "rejected",
});

export function readConsent(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const stored = JSON.parse(store?.getItem(consentStorageKey) || "null");
    return stored?.version === consentVersion &&
      Object.values(consentChoices).includes(stored.choice)
      ? stored.choice
      : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice, storage) {
  if (!Object.values(consentChoices).includes(choice)) return null;
  try {
    const store = storage || globalThis.localStorage;
    store?.setItem(
      consentStorageKey,
      JSON.stringify({ version: consentVersion, choice, savedAt: Date.now() }),
    );
  } catch {
    // The current-session choice still works when storage is unavailable.
  }
  return choice;
}
