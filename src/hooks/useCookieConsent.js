import { useCallback, useEffect, useState } from "react";
import { consentStorageKey, getCurrentConsent, saveConsent, syncStoredConsent } from "../utils/consent.js";

export default function useCookieConsent() {
  const [consent, setConsent] = useState(() => getCurrentConsent());
  useEffect(() => {
    const sync = (event) => {
      if (event.key === consentStorageKey || event.key === null) setConsent(syncStoredConsent());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const choose = useCallback((choice) => {
    const saved = saveConsent(choice);
    if (saved) setConsent(saved);
  }, []);
  return [consent, choose];
}
