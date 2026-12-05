// Public preference only. Never store credentials in localStorage.
try {
  const consent = JSON.parse(localStorage.getItem("nirmik-cookie-consent") || "null");
  const preference = consent?.version === 2 && consent.choice?.preferences === true ? localStorage.getItem("nirmik-theme") : "dark";
  const light = preference === "light" || (preference === "system" && !matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  document.querySelector('link[rel="icon"]').href = light ? "/favicon-light.svg?v=nu-fold" : "/favicon.svg?v=nu-fold";
  document.querySelector('meta[name="theme-color"]').content = light ? "#f5f4ec" : "#141714";
} catch { /* Default dark theme works without storage. */ }
