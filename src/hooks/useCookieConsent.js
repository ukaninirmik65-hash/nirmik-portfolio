import { useCallback, useState } from "react";
import { readConsent, saveConsent } from "../utils/consent.js";

export default function useCookieConsent() {
  const [consent, setConsent] = useState(() => readConsent());
  const choose = useCallback((choice) => {
    const saved = saveConsent(choice);
    if (saved) setConsent(saved);
  }, []);
  return [consent, choose];
}
