import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./UI.jsx";
import LiquidCursor from "./LiquidCursor.jsx";
import { consentEvent, getCurrentConsent } from "../utils/consent.js";

const supportQuery =
  "(hover: hover) and (pointer: fine) and (min-width: 781px) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";
const preferenceKey = "nirmik-developer-cursor";

/**
 * Toggle + lifecycle owner for the liquid cursor. Keeps the user's on/off
 * preference (consent-aware) and only mounts the GPU fluid overlay on
 * pointer-capable, motion-OK, non-forced-colors displays — so it is disabled on
 * touch devices and for reduced-motion users by construction.
 */
export default function DeveloperCursor() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return !getCurrentConsent()?.preferences || localStorage.getItem(preferenceKey) !== "off";
    } catch {
      return true;
    }
  });
  const [supported, setSupported] = useState(() => {
    try {
      return window.matchMedia(supportQuery).matches;
    } catch {
      return false;
    }
  });
  const mounted = useRef(false);

  useEffect(() => {
    const media = window.matchMedia(supportQuery);
    const update = () => setSupported(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    // Skip the first run so toggling (not initial mount) is what writes storage.
    if (!mounted.current) {
      mounted.current = true;
    }
    const persist = () => {
      try {
        if (getCurrentConsent()?.preferences) localStorage.setItem(preferenceKey, enabled ? "on" : "off");
        else localStorage.removeItem(preferenceKey);
      } catch {
        /* Session preference still works without storage. */
      }
    };
    persist();
    window.addEventListener(consentEvent, persist);
    return () => window.removeEventListener(consentEvent, persist);
  }, [enabled]);

  const toggle = () => setEnabled((current) => !current);
  const active = enabled && supported;

  return (
    <>
      <button
        type="button"
        className="icon-button cursor-toggle"
        data-native-cursor
        aria-label={enabled ? "Disable liquid cursor" : "Enable liquid cursor"}
        aria-pressed={enabled}
        title={enabled ? "Disable liquid cursor" : "Enable liquid cursor"}
        onClick={toggle}
      >
        <Icon name="code" size={18} />
      </button>
      {active && createPortal(<LiquidCursor />, document.body)}
    </>
  );
}
