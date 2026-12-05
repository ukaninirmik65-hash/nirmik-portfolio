# Deployment prerequisites

Do not deploy this incomplete working tree yet. No deployment was performed by this task.

1. Use Node 22.12+ (verified baseline used Node 24.14.0).
2. Run `npm install` with registry access to install the declared Three.js dependency and update package-lock.json. Installation was blocked in the agent environment; `npm ci` is appropriate only after the lockfile is updated and reviewed.
3. Run `npm test`, `npm run build` and `npm audit`. Review advisories and apply compatible fixes without forced major upgrades. Geometry tests currently cannot import Three.
4. Start `npm run preview` and complete browser checks in both themes and at the requested 320–2560px widths. Mock all Web3Forms requests in automated tests. Test consent rejection/re-acceptance, navigation, filters, terminal, playground, orbit pause/reset, laptop forward/reverse scroll, reduced-motion and no-WebGL paths.
5. Inspect screenshots, axe results, console/network errors and Lighthouse production reports; record actual results. Complete remaining visual refinements described in IMPLEMENTATION-PROGRESS.md.
6. Review Vercel header configuration. CSP is report-only, with no reporting endpoint, and must be checked against real analytics and form behavior before enforcement. Do not claim CSP protection from the current candidate policy.
7. Confirm the public Web3Forms identifier and optional GA4 configuration. Vite environment values are embedded in client code; never place private secrets there.
8. Obtain explicit owner approval before deployment. Vercel settings remain Vite / `npm run build` / `dist`. Enable desired analytics in the host dashboard and verify HTTPS and effective headers after authorized deployment.

The current `dist` directory is the pre-enhancement baseline. Do not distribute it as the new site. If making a source ZIP later, exclude node_modules, .git, local environment files, logs and private credentials; no ZIP was created here.
