# Portfolio 2.0 baseline

Recorded 2026-12-02 before feature implementation.

- Branch created: `enhancement/portfolio-2`; existing modification: formatting in `src/components/CookieConsent.jsx`, preserved.
- Node v24.14.0, React 19, Vite 7.3.7 installed, Motion, React Icons, Tailwind 4. Existing dependencies present.
- `npm.cmd test`: **28 passed, 0 failed**.
- `npm.cmd run build`: **passed**, after sandbox parent-directory access blocked the first attempt and an approved unrestricted retry succeeded.
- Baseline CSS: **70.35 kB / 14.46 kB gzip**. Baseline JS: **450.96 kB / 146.92 kB gzip**. HTML 2.85 kB / 1.28 kB gzip.
- Current app hides essential content until LoadingScreen finishes; minimum artificial delay 1,750 ms plus portrait/fonts/document readiness. This is the first loading issue to fix.
- Original 1122 × 1402 PNG and lossless WebP exist. Preserve both; no invented screenshots. Existing Anita and school screenshots are available; other illustrated project covers remain explicitly identified.
- Existing business form has validation, honeypot, duplicate guard, abort timeout and mock transport tests. Frontend controls do not replace provider-side spam protection.
- Theme hook currently owns independent component state and only toggles dark/light. Shared theme/system preference needed for terminal integration.
- Existing accessibility/SEO/QA reports describe historical runs; their scores are not measurements of this enhancement.
- `rg` unavailable; use PowerShell file search. `npm.ps1` blocked by PowerShell policy; use `npm.cmd`.
- Initial browser tool request has not returned; baseline screenshots and fresh Lighthouse results are **not yet verified**.
- Initial delegated agents completed read-only audits, then hit a usage limit before writing files. Restarted after the user's continuation request.
