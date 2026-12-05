export const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

// Web3Forms documents this as a public, browser-visible form identifier.
// Vercel/local environment configuration can override it; never put private credentials here.

export function getWeb3FormsAccessKey() {
  const override = (import.meta.env?.VITE_WEB3FORMS_ACCESS_KEY || "").trim();
  return hasWeb3FormsAccessKey(override) ? override : "";
}

export function hasWeb3FormsAccessKey(key) {
  return (
    typeof key === "string" && !!key.trim() && !/YOUR_|PLACEHOLDER/i.test(key)
  );
}
