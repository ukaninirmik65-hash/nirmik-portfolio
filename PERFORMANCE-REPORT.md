# Performance report — enhancement in progress

## Measured baseline
Production build, 2026-12-02: JS 450.96 kB / 146.92 kB gzip; CSS 70.35 kB / 14.46 kB gzip. Node v24.14.0, Vite 7.3.7. Original 28 tests passed. Historical Lighthouse scores in the previous QA report are not current measurements.

## Implemented changes
- Removed the minimum 1,750ms loading gate and content wait for portrait/fonts/document.
- Developer Lab is dynamically imported near the viewport or on explicit request, with a reserved container and error boundary.
- Three scene code is dynamically imported; mobile/coarse/reduced-motion/forced-color modes retain HTML/SVG fallbacks without loading Three.
- WebGL DPR capped at 1.5; scene pauses outside viewport/hidden tab; resources disposed on unmount/context loss.
- Hero particles: 30 FPS drawing, 42 desktop/18 coarse points maximum, two links per point maximum, DPR capped at 1.5; hidden/offscreen suspension.
- Preserved original portrait and existing real project screenshots. No unverified image derivatives introduced.

## Not measured
Final build is blocked by sandbox filesystem access; Three installation is blocked by registry access. No final bundle sizes, LCP, CLS, INP, FPS, heap profile or Lighthouse scores are available. The original full-resolution portrait remains a potential mobile transfer bottleneck. Two lazy WebGL contexts may exist after visiting both orbit and Lab; only visible scenes animate.

Targets remain mobile performance ≥90, desktop ≥95, LCP ≤2.5s, CLS ≤0.1 and INP ≤200ms. These have **not** been demonstrated. Measure production preview with documented browser/version/device/throttling after dependency installation. INP field data needs actual user traffic; lab interaction results are not field measurements.
