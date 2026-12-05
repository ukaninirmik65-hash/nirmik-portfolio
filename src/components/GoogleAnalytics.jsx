import { useEffect } from "react";
import { analyticsPermitted } from "../utils/consent.js";

const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID?.trim() || "";
const isMeasurementId =
  /^G-[A-Z0-9]+$/i.test(measurementId) &&
  !/^(YOUR_|PLACEHOLDER|G-X+$)/i.test(measurementId);
const scriptId = "ga4-script";
const lastPageViewKey = "__nirmikGa4LastPageView";

function currentPageLocation() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function sendPageView() {
  if (!analyticsPermitted()) return;
  const pagePath = currentPageLocation();
  if (window[lastPageViewKey] === pagePath) return;

  window.gtag?.("event", "page_view", {
    page_title: document.title,
    page_location: window.location.href,
    page_path: pagePath,
  });
  window[lastPageViewKey] = pagePath;
}

export default function GoogleAnalytics() {
  useEffect(() => {
    if (!import.meta.env.PROD || !isMeasurementId) return undefined;

    window[`ga-disable-${measurementId}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag(...args) {
      window.dataLayer.push(args);
    };

    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);
    }

    window.gtag("js", new Date());
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("config", measurementId, { send_page_view: false });
    sendPageView();

    window.addEventListener("hashchange", sendPageView);
    window.addEventListener("popstate", sendPageView);
    return () => {
      window.removeEventListener("hashchange", sendPageView);
      window.removeEventListener("popstate", sendPageView);
    };
  }, []);

  return null;
}

export function revokeGoogleAnalytics() {
  if (isMeasurementId) window[`ga-disable-${measurementId}`] = true;
  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  document.getElementById(scriptId)?.remove();
  delete window[lastPageViewKey];
  const domains = location.hostname.split(".");
  for (const entry of document.cookie.split(";")) {
    const name = entry.trim().split("=")[0];
    if (!/^(_ga($|_)|_gid$|_gat($|_))/.test(name)) continue;
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (let index = 0; index < domains.length - 1; index++) {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${domains.slice(index).join(".")}`;
    }
  }
}
