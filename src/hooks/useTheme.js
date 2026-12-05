import { useSyncExternalStore } from "react";
import { normalizeTheme, resolveTheme } from "../utils/theme.js";
import { consentEvent, consentStorageKey, getCurrentConsent, syncStoredConsent } from "../utils/consent.js";

const listeners = new Set();
let preference;
let media;

function readPreference() {
  if (preference === undefined) {
    try { preference = getCurrentConsent()?.preferences ? normalizeTheme(localStorage.getItem("nirmik-theme")) : "dark"; }
    catch { preference = "dark"; }
  }
  return preference;
}

function getSnapshot() {
  return resolveTheme(readPreference(), window.matchMedia("(prefers-color-scheme: dark)").matches);
}

function applyTheme() {
  const theme = getSnapshot();
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#141714" : "#f5f4ec");
  document.querySelector('link[rel="icon"]')?.setAttribute("href", theme === "dark" ? "/favicon.svg?v=nu-fold" : "/favicon-light.svg?v=nu-fold");
  listeners.forEach((listener) => listener());
}

export function setThemePreference(value) {
  if (!["dark", "light", "system"].includes(value)) return false;
  preference = value;
  persistPreference();
  applyTheme();
  return true;
}

function onStorage(event) {
  if (event.key === consentStorageKey) { syncStoredConsent(); persistPreference(); return; }
  if (event.key !== "nirmik-theme" && event.key !== null) return;
  preference = undefined;
  applyTheme();
}

function persistPreference() {
  try {
    if (getCurrentConsent()?.preferences) localStorage.setItem("nirmik-theme", readPreference());
    else localStorage.removeItem("nirmik-theme");
  } catch { /* Session preference still works. */ }
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    window.addEventListener("storage", onStorage);
    window.addEventListener(consentEvent, persistPreference);
    persistPreference();
    applyTheme();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      media?.removeEventListener("change", applyTheme);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(consentEvent, persistPreference);
    }
  };
}

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => "dark");
  return [theme, () => setThemePreference(theme === "dark" ? "light" : "dark")];
}
