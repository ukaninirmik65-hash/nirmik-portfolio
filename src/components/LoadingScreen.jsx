import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import BrandLogo from "./BrandLogo.jsx";
import { lockBodyScroll } from "../utils/interactions.js";
import "../styles/entry-privacy.css";

export default function LoadingScreen({ onComplete }) {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState("INITIALIZING EXPERIENCE");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true, completing = false, presentationTimer, holdTimer;
    const started = performance.now();
    const unlock = lockBodyScroll();
    const image = document.querySelector(".profile-photo");
    let detachImage = () => {};
    const portrait = new Promise((resolve) => {
      if (!image) { resolve(true); return; }
      if (image.complete) { resolve(image.naturalWidth > 0); return; }
      const loaded = () => resolve(true);
      const failed = () => resolve(false);
      image.addEventListener("load", loaded, { once: true });
      image.addEventListener("error", failed, { once: true });
      detachImage = () => { image.removeEventListener("load", loaded); image.removeEventListener("error", failed); };
    }).then(async (loaded) => {
      if (!loaded) return false;
      try { await image?.decode?.(); return true; } catch { return false; }
    });
    const finish = (assetsReady) => {
      if (!active || completing) return;
      completing = true;
      clearTimeout(deadline);
      const remaining = reduce ? 0 : Math.max(0, 2800 - (performance.now() - started));
      presentationTimer = setTimeout(() => {
        if (!active) return;
        // This is readiness, not an estimate of downloaded bytes. Failed/timed-out assets never show 100%.
        if (assetsReady) { setStatus("READY TO EXPLORE"); setReady(true); }
        holdTimer = setTimeout(() => { if (active) onComplete(); }, reduce ? 0 : 250);
      }, remaining);
    };
    // Fail open if a font/image request stalls indefinitely; keep progress indeterminate.
    const deadline = setTimeout(() => finish(false), 8000);
    setStatus("LOADING INTERFACE");
    const fonts = Promise.resolve(document.fonts?.ready).then(() => {
      if (active && !completing) setStatus("PREPARING PORTFOLIO");
      return !document.fonts || (document.fonts.check('400 1em "DM Sans"') && document.fonts.check('400 1em "Space Grotesk"'));
    }).catch(() => false);
    Promise.all([fonts, portrait]).then((results) => finish(results.every(Boolean)));
    return () => { active = false; clearTimeout(deadline); clearTimeout(presentationTimer); clearTimeout(holdTimer); detachImage(); unlock(); };
  }, [onComplete, reduce]);
  return <motion.div className="entry-loader" role="status" aria-live="polite" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 1.08 }} transition={{ duration: reduce ? .1 : 1, ease: [.22, .8, .22, 1] }}>
    <div className="entry-loader-content">
      <motion.div className="entry-loader-symbol" initial={reduce ? false : { opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : .6 }}>
        <span className="entry-ring entry-ring-outer" aria-hidden="true" />
        <span className="entry-ring entry-ring-inner" aria-hidden="true" />
        <BrandLogo iconOnly className="entry-loader-logo" />
      </motion.div>
      <div className={`entry-progress ${ready ? "is-ready" : ""}`} role="progressbar" aria-label="Loading interface" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ready ? 100 : undefined}><span /></div>
      <p>{status}</p>
      {ready && <span className="entry-percentage">100%</span>}
    </div>
  </motion.div>;
}
