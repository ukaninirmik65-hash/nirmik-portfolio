import { useEffect, useRef, useState, useCallback } from "react";
import { useReducedMotion } from "motion/react";
import { profile } from "../data/portfolio.js";
import "../styles/particle-demo.css";

/**
 * Isolated particle-portrait demo (route: /particle-demo).
 *
 * Self-contained: it does not mount any portfolio section, and its chunk is
 * lazy-loaded only on this route (see main.jsx), so the main site never pays
 * for it.
 *
 * Sequence:
 *   1. Scattered particles with subtle drift.
 *   2. Particles ease to their sampled positions and reconstruct the face.
 *   3. Crossfade from the particle reconstruction to the ORIGINAL image drawn at
 *      device-pixel resolution — a genuinely sharp final portrait, not a mosaic.
 *
 * Performance: one canvas, a single rAF timeline (pausable), particle count
 * scaled to the viewport, DPR handled, progress/percent pushed to the DOM (not
 * React state) so the animation never triggers re-renders. Everything is cleaned
 * up on unmount. prefers-reduced-motion skips straight to the sharp portrait.
 */

const SCATTER_MS = 700;
const ASSEMBLE_MS = 2600;
const RESOLVE_MS = 1000;
const TOTAL_MS = SCATTER_MS + ASSEMBLE_MS + RESOLVE_MS;

const STATUS_TEXT = {
  loading: "Loading portrait…",
  scatter: "Scattering particles…",
  assembling: "Particles assembling…",
  resolving: "Rendering portrait…",
  complete: "Portrait complete",
  error: "Could not load the portrait image",
};

function targetParticleCount() {
  if (typeof window === "undefined") return 14000;
  const w = window.innerWidth;
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 8;
  if (w < 560) return 4200;
  if (w < 1024) return 8000;
  if (cores <= 4 || mem <= 4) return 10000;
  return 14000;
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function ParticleDemo() {
  const reduce = useReducedMotion();
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const progressFillRef = useRef(null);
  const percentRef = useRef(null);
  const engineRef = useRef(null);

  const [status, setStatus] = useState("loading");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !stage || !ctx) return;

    let disposed = false;
    let frame = 0;
    let W = 0, H = 0;
    let clock = 0;            // accumulated animation time (ms), pausable
    let last = 0;             // last rAF timestamp
    let particles = [];
    let image = null;
    let imageReady = false;
    let paused = false;
    let reduceMotion = reduce;
    let lastStage = "";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setStage = (s) => {
      if (s !== lastStage) {
        lastStage = s;
        if (!disposed) setStatus(s);
      }
    };
    const pushProgress = (p) => {
      const pct = Math.round(p * 100);
      if (progressFillRef.current) progressFillRef.current.style.transform = `scaleX(${p})`;
      if (percentRef.current) percentRef.current.textContent = `${pct}%`;
    };

    const buildParticles = () => {
      const iw = image.naturalWidth;
      const ih = image.naturalHeight;
      const target = targetParticleCount();
      const cols = Math.max(40, Math.round(Math.sqrt(target * (iw / ih))));
      const rows = Math.max(1, Math.round((cols * ih) / iw));
      const sc = document.createElement("canvas");
      sc.width = cols;
      sc.height = rows;
      const sctx = sc.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(image, 0, 0, cols, rows);
      const data = sctx.getImageData(0, 0, cols, rows).data;
      const next = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const p = (j * cols + i) * 4;
          if (data[p + 3] < 24) continue;
          next.push({
            // normalized home with a small organic jitter so it never looks grid-like
            fx: (i + 0.5) / cols + (Math.random() - 0.5) / cols * 0.7,
            fy: (j + 0.5) / rows + (Math.random() - 0.5) / rows * 0.7,
            color: `rgb(${data[p]},${data[p + 1]},${data[p + 2]})`,
            size: 1.1 + Math.random() * 1.5,
            seed: Math.random() * Math.PI * 2,
            speed: 0.5 + Math.random() * 0.8,
            delay: Math.random() * 420,
            z: Math.random(),
            sx: 0, sy: 0, hx: 0, hy: 0,
          });
        }
      }
      particles = next;
      placeHomes(true);
    };

    const placeHomes = (scatter) => {
      const cx = W / 2;
      const cy = H / 2;
      const spread = Math.max(W, H) * 1.15;
      for (const d of particles) {
        d.hx = d.fx * W;
        d.hy = d.fy * H;
        if (scatter) {
          const a = Math.random() * Math.PI * 2;
          const r = (0.25 + Math.random() * 0.9) * spread;
          d.sx = cx + Math.cos(a) * r;
          d.sy = cy + Math.sin(a) * r;
        }
      }
    };

    const resize = () => {
      const box = stage.getBoundingClientRect();
      W = Math.max(1, box.width);
      H = Math.max(1, box.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length) placeHomes(clock < SCATTER_MS + ASSEMBLE_MS ? false : false);
      if (particles.length) for (const d of particles) { d.hx = d.fx * W; d.hy = d.fy * H; }
      if (imageReady && clock >= TOTAL_MS) drawSharp();
    };

    const drawSharp = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, W, H);
    };

    const render = () => {
      const elapsed = clock;
      ctx.clearRect(0, 0, W, H);

      // Phase boundaries
      const inResolve = elapsed > SCATTER_MS + ASSEMBLE_MS;
      const resolveT = inResolve
        ? Math.min(1, (elapsed - SCATTER_MS - ASSEMBLE_MS) / RESOLVE_MS)
        : 0;

      // Particle layer (fades out during resolve)
      const particleAlpha = 1 - easeInOutCubic(resolveT);
      if (particleAlpha > 0.001) {
        ctx.globalAlpha = 1;
        for (const d of particles) {
          const local = (elapsed - d.delay) / (SCATTER_MS + ASSEMBLE_MS);
          const e = easeInOutCubic(Math.max(0, Math.min(1, local)));
          // drift fades as the particle settles
          const drift = (1 - e) * 10 + 1.5;
          const dxo = Math.sin(elapsed * 0.0012 * d.speed + d.seed) * drift;
          const dyo = Math.cos(elapsed * 0.001 * d.speed + d.seed) * drift;
          const x = d.sx + (d.hx - d.sx) * e + dxo;
          const y = d.sy + (d.hy - d.sy) * e + dyo;
          const s = d.size * (0.75 + d.z * 0.5) * particleAlpha;
          ctx.globalAlpha = particleAlpha * (0.6 + d.z * 0.4);
          ctx.fillStyle = d.color;
          ctx.fillRect(x, y, s, s);
        }
        ctx.globalAlpha = 1;
      }

      // Sharp original fades in on top during resolve → crystal-clear finish
      if (resolveT > 0) {
        ctx.globalAlpha = easeInOutCubic(resolveT);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    };

    const stageFor = (elapsed) => {
      if (elapsed >= TOTAL_MS) return "complete";
      if (elapsed > SCATTER_MS + ASSEMBLE_MS) return "resolving";
      if (elapsed > SCATTER_MS) return "assembling";
      return "scatter";
    };

    const loop = (ts) => {
      if (disposed) { frame = 0; return; }
      if (!imageReady) { frame = requestAnimationFrame(loop); last = ts; return; }
      const delta = last ? Math.min(48, ts - last) : 0;
      last = ts;
      if (!paused) clock += delta;

      if (clock >= TOTAL_MS) {
        clock = TOTAL_MS;
        drawSharp();
        pushProgress(1);
        setStage("complete");
        frame = 0; // sleep — final sharp frame stays on screen
        return;
      }

      render();
      pushProgress(clock / TOTAL_MS);
      setStage(stageFor(clock));
      frame = requestAnimationFrame(loop);
    };

    const ensureLoop = () => {
      if (!frame && !disposed) { last = 0; frame = requestAnimationFrame(loop); }
    };

    const replay = () => {
      if (!imageReady) return;
      clock = 0;
      paused = false;
      last = 0;
      placeHomes(true);
      lastStage = "";
      if (reduceMotion) { finishStatic(); return; }
      setStage("scatter");
      ensureLoop();
    };

    const finishStatic = () => {
      clock = TOTAL_MS;
      drawSharp();
      pushProgress(1);
      setStage("complete");
    };

    // expose controls to React handlers
    engineRef.current = {
      replay,
      setPaused: (p) => {
        paused = p;
        if (!p) ensureLoop();
      },
    };

    const resizeObserver = new ResizeObserver(resize);
    const onVisibility = () => { if (!document.hidden && !paused && clock < TOTAL_MS) ensureLoop(); };

    image = new Image();
    image.decoding = "async";
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (disposed) return;
      imageReady = true;
      resize();
      buildParticles();
      resizeObserver.observe(stage);
      document.addEventListener("visibilitychange", onVisibility);
      if (reduceMotion) { finishStatic(); return; }
      setStage("scatter");
      ensureLoop();
    };
    image.onerror = () => {
      if (disposed) return;
      setStatus("error");
    };
    image.src = profile.photoOptimized || profile.photo;

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      engineRef.current = null;
    };
  }, [reduce]);

  const handleReplay = useCallback(() => {
    setPaused(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.replay();
  }, []);

  const handlePause = useCallback(() => {
    setPaused((p) => {
      const next = !p;
      engineRef.current?.setPaused(next);
      return next;
    });
  }, []);

  const isComplete = status === "complete";
  const isError = status === "error";

  return (
    <main className="particle-demo">
      <a className="pd-back" href="/">← Back to portfolio</a>

      <header className="pd-head">
        <p className="pd-eyebrow">INTERACTIVE DEMO</p>
        <h1 className="pd-title">Particle Portrait</h1>
        <p className="pd-sub">
          Thousands of particles scatter, assemble into the portrait, then resolve
          into the original high-resolution image.
        </p>
      </header>

      <div className="pd-stage-wrap">
        <div className="pd-stage" ref={stageRef}>
          <canvas ref={canvasRef} className="pd-canvas" aria-hidden="true" />
          {isError && (
            <div className="pd-error" role="alert">
              <img src={profile.photo} alt="Portrait of Nirmik Ukani" className="pd-error-img" />
              <span>{STATUS_TEXT.error}</span>
            </div>
          )}
        </div>
      </div>

      <div className="pd-controls" role="group" aria-label="Animation controls">
        <div className="pd-status-row">
          <span className={`pd-dot ${isComplete ? "is-complete" : ""}`} aria-hidden="true" />
          <span className="pd-status" aria-live="polite">{STATUS_TEXT[status] || ""}</span>
          <span className="pd-percent" ref={percentRef} aria-hidden="true">0%</span>
        </div>
        <div className="pd-progress" role="progressbar" aria-label="Animation progress">
          <span className="pd-progress-fill" ref={progressFillRef} />
        </div>
        <div className="pd-buttons">
          <button type="button" className="pd-btn pd-btn-primary" onClick={handleReplay} disabled={isError}>
            Replay
          </button>
          <button type="button" className="pd-btn" onClick={handlePause} disabled={isError || isComplete || reduce}>
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      </div>
    </main>
  );
}
