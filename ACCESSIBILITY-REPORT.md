# Accessibility review — enhancement in progress

Source includes semantic skills/project content outside canvases, original SVG fallback, an HTML grid on compact/coarse/reduced-motion/forced-color devices, keyboard orbit selection, pause/reset, native scrolling and open-laptop fallbacks. Decorative canvases ignore pointer hits and accessibility APIs.

Developer Lab tabs use roving focus and arrow/Home/End controls. Terminal has a named log and input, history/completion, bounded output and an explicit reopen action. Playground uses labeled native controls, focusable generated CSS, status feedback and manual-copy fallback. New control refinements target 44px touch height; terminal input uses 16px text. Exported CSS disables animation/hover transforms under reduced motion.

The existing contact dialog, mobile menu, cookie preferences, skip link and validation remain intact. Unit tests cover data/validation/scroll behavior, not screen-reader behavior.

**Unverified:** axe scan, screen-reader behavior, color contrast across user-selected playground colors, focus restoration on terminal exit, physical touch behavior, forced-color rendering, 320–2560px layout matrix and complete keyboard traversal. The browser host is unavailable; no WCAG compliance or automated accessibility score is claimed. Existing historical Lighthouse 100 scores do not apply to this version.
