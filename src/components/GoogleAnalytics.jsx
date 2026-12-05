import { useEffect } from "react";
import { analyticsPermitted } from "../utils/consent.js";
import { projects, profile } from "../data/portfolio.js";

export function trackConversion() {
  if (analyticsPermitted()) window.gtag?.("event", "generate_lead", { form_name: "portfolio_inquiry" });
}

function trackLink(event) {
  if (!analyticsPermitted()) return;
  const link = event.target.closest?.("a");
  if (!link) return;
  const href = link.getAttribute("href");
  const project = projects.find((item) => href === item.live || href === item.repo);
  if (project) window.gtag?.("event", "project_click", { project_id: project.id });
  else if (profile.resume && href === profile.resume) window.gtag?.("event", "resume_download");
}

const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID?.trim() || "";
const isMeasurementId =
  /^G-[A-Z0-9]+$/i.test(measurementId) &&
  !/^(YOUR_|PLACEHOLDER|G-X+$)/i.test(measurementId);
const scriptId = "ga4-script";
const lastPageViewKey = "__nirmikGa4LastPageView";

function currentPageLocation() {
  return window.location.pathname;
}

function sendPageView() {
  if (!analyticsPermitted()) return;
  const pagePath = currentPageLocation();
  if (window[lastPageViewKey] === pagePath) return;

  window.gtag?.("event", "page_view", {
    page_title: document.title,
    page_location: window.location.origin + pagePath,
    page_referrer: "",
    page_path: pagePath,
  });
  window[lastPageViewKey] = pagePath;
}

export default function GoogleAnalytics() {
  useEffect(() => {
    if (!analyticsPermitted() || !isMeasurementId) return undefined;

    window[`ga-disable-${measurementId}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() {
      window.dataLayer.push(arguments);
    };

    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);
    }

    if (!window.__nirmikGa4Initialized) {
    window.gtag("js", new Date());
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("config", measurementId, { send_page_view: false, page_location: window.location.origin + window.location.pathname, page_referrer: "", allow_google_signals: false });
    window.__nirmikGa4Initialized = true;
    }
    sendPageView();
    document.addEventListener("click", trackLink);

    window.addEventListener("hashchange", sendPageView);
    window.addEventListener("popstate", sendPageView);
    return () => {
      document.removeEventListener("click", trackLink);
      window.removeEventListener("hashchange", sendPageView);
      window.removeEventListener("popstate", sendPageView);
    };
  }, []);

  return null;
}

export function revokeGoogleAnalytics() {
  if (isMeasurementId) window[`ga-disable-${measurementId}`] = true;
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
