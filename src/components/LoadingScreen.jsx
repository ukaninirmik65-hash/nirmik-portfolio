import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import BrandLogo from "./BrandLogo.jsx";

const portraitSource = "/images/nirmik-ukani-lossless.webp";
const minimumDisplayMs = 1750;

function waitForPortrait() {
  return new Promise((resolve) => {
    const image = new Image();
    const finish = () => resolve();
    image.onload = () => {
      if (!image.decode) {
        finish();
        return;
      }
      image.decode().catch(() => {}).finally(finish);
    };
    image.onerror = finish;
    image.src = portraitSource;
    if (image.complete) image.onload();
  });
}

function waitForFonts() {
  if (!document.fonts) return Promise.resolve();
  return Promise.all([
    document.fonts.load('400 1em "DM Sans"'),
    document.fonts.load('400 1em "Space Grotesk"'),
  ]).catch(() => {});
}

function waitForDocument() {
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
}

export default function LoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const completeRef = useRef(false);
  const targetProgress = useRef(0);
  const displayProgress = useRef(0);
  const readyRef = useRef(false);
  const startedAt = useRef(performance.now());
  const reduce = useReducedMotion();

  useEffect(() => {
    document.getElementById("app-boot-loader")?.remove();
    const tasks = [[15, Promise.resolve()], [35, waitForFonts()], [35, waitForPortrait()], [15, waitForDocument()]];
    let active = true;
    let finished = 0;
    tasks.forEach(([weight, task]) => task.finally(() => {
      if (!active) return;
      finished += weight;
      targetProgress.current = Math.min(finished, 100);
      if (targetProgress.current === 100) readyRef.current = true;
    }));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let frame;
    const animate = (timestamp) => {
      const elapsed = timestamp - startedAt.current;
      const minimumComplete = elapsed >= minimumDisplayMs;
      const target = readyRef.current && minimumComplete ? 100 : Math.min(targetProgress.current, 99);
      const current = displayProgress.current;

      if (current < target) {
        const distance = target - current;
        const step = reduce ? distance : Math.max(0.08, distance * 0.075);
        const next = Math.min(target, current + step);
        displayProgress.current = next;
        setProgress(next);
      }

      if (displayProgress.current < 100) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [reduce]);

  useEffect(() => {
    if (progress !== 100 || completeRef.current) return;
    completeRef.current = true;
    onComplete();
  }, [onComplete, progress, reduce]);

  const percentage = Math.round(progress);

  return (
    <motion.div className="loading-screen" role="status" aria-live="polite" aria-label={`Loading portfolio: ${percentage}%`} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }} transition={{ duration: reduce ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}>
      <div className="loading-screen__glow loading-screen__glow--one" aria-hidden="true" />
      <div className="loading-screen__glow loading-screen__glow--two" aria-hidden="true" />
      <div className="loading-screen__grid" aria-hidden="true" />
      <motion.div className="loading-screen__content" initial={reduce ? false : { opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: reduce ? 0 : .75, delay: reduce ? 0 : .08, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div className="loading-screen__brand" initial={reduce ? false : { opacity: 0, y: -12, scale: .9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: reduce ? 0 : .8, delay: reduce ? 0 : .15, ease: [0.22, 1, 0.36, 1] }}>
          <span className="loading-screen__brand-line" />
          <BrandLogo className="loading-screen__logo" />
          <span className="loading-screen__brand-line" />
        </motion.div>
        <p className="loading-screen__kicker">NIRMIK UKANI · FRONTEND DEVELOPER</p>
        <motion.strong className="loading-screen__percentage" key={percentage} initial={reduce ? false : { opacity: .4, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .18 }}>
          {percentage}%
        </motion.strong>
        <div className="loading-screen__progress-row">
          <div className="loading-screen__meter" aria-hidden="true"><span style={{ transform: `scaleX(${percentage / 100})` }} /></div>
          <span className="loading-screen__meter-mark" aria-hidden="true" />
        </div>
        <p className="loading-screen__progress"><span>Preparing your experience</span><span>{progress < 100 ? "Please wait" : "Ready to explore"}</span></p>
      </motion.div>
    </motion.div>
  );
}
