# Security audit — 2026-12-03

Scope: local source and existing public/build assets; non-destructive review only. No external systems scanned or real inquiry messages sent.

## Reviewed and changed
- Terminal dispatch accepts a strict allowlist and enumerated theme arguments. No shell, eval, Function constructor, environment exposure or raw HTML rendering. Input length/history are bounded.
- Playground accepts hex colors, clamped finite numbers, enumerated components/properties/animations. CSS URLs and arbitrary HTML/JavaScript are not accepted. Injection-focused utility tests passed.
- Source scan found no uses of dangerouslySetInnerHTML, eval, new Function, innerHTML or insertAdjacentHTML.
- Pattern scan of source, public assets and the pre-enhancement dist found no matching private-key/token patterns. Only `.env.example` is tracked. This is a limited pattern scan, not proof that no secret exists; full Git-history secret scanning has not run.
- Web3Forms public form identifier is client configuration, not a private credential. Existing validation, honeypot, duplicate guard, timeout/error handling and complete brief serialization remain intact and pass mocked tests.
- Added Vercel X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy configuration. Not deployed or verified over HTTP.
- Added a **report-only CSP** candidate. It does not block script execution or provide CSP enforcement. Validate analytics/forms/fonts/assets and inspect violations before promoting it to enforcement. No reporting endpoint is configured.
- Moved inline theme bootstrap to a same-origin file. GA4 re-consent now explicitly restores analytics_storage after a prior denial.

## Blockers and remaining responsibility
`npm audit` could not reach the advisory endpoint. Three.js could not be installed. No current dependency vulnerability count or fixed-CVE claim is available. No passive browser/network scan was performed. Provider-side domain restrictions, rate limits, spam protection and delivery configuration remain the owner's responsibility; frontend validation is not server-side security. HTTPS/HSTS and effective hosting headers must be verified on an explicitly authorized staging deployment. New-tab links retain noopener/noreferrer; no credentials were printed.
