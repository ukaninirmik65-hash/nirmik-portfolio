import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import "../styles/particle-portrait.css";

/**
 * Particle-collage portrait built from the real photograph — tuned for clarity.
 *
 * Identity and sharpness come first. The resting portrait is a high-density,
 * color-accurate mosaic (up to ~200 columns) drawn as a nearest-neighbour
 * upscale, so at normal distance it reads as the photo and up close you see
 * crisp square particles — no blur, no haze, no overlap. Animation density is
 * decoupled from rest density: the scatter -> assemble runs on a lighter
 * particle set for smoothness, then crossfades ("focus-in") to the fine mosaic.
 *
 * At rest the image is a pristine still (the loop sleeps); subtle life comes
 * only from a gentle pointer parallax, which never disturbs facial clarity.
 *
 * Desktop/tablet (fine pointer, motion OK) get the canvas; phones and
 * reduced-motion users get the plain optimized <img>, which carries the alt
 * text. The canvas is decorative (aria-hidden); the wrapper is the labelled
 * image for assistive tech.
 */
function tiersForDevice() {
  if (typeof navigator === "undefined") return { fine: 170, flow: 90 };
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 4;
  const tablet = typeof window !== "undefined" && window.matchMedia("(max-width: 1099px)").matches;
  if (tablet) return { fine: 130, flow: 74 };
  if (cores <= 4 || mem <= 4) return { fine: 160, flow: 84 };
  return { fine: 200, flow: 94 };
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// Mild contrast + saturation so the mosaic has crisp edges and proper depth
// while skin tones stay natural. No shadow-lift, no colour cast.
function applyTone(data) {
  const contrast = 1.1;
  const sat = 1.06;
  for (let p = 0; p < data.length; p += 4) {
    let r = (data[p] - 128) * contrast + 128;
    let g = (data[p + 1] - 128) * contrast + 128;
    let b = (data[p + 2] - 128) * contrast + 128;
    const avg = (r + g + b) / 3;
    r = avg + (r - avg) * sat;
    g = avg + (g - avg) * sat;
    b = avg + (b - avg) * sat;
    data[p] = clamp255(r);
    data[p + 1] = clamp255(g);
    data[p + 2] = clamp255(b);
  }
}

export default function ParticlePortrait({ src, fallbackSrc, alt, width, height }) {
  const reduce = useReducedMotion();
  const [animated] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(
      "(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)"
    ).matches;
  });
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!animated || reduce) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!wrap || !canvas || !ctx) return;

    let disposed = false;
    let frame = 0;
    let W = 0, H = 0;
    let inView = true;
    let startTime = 0;
    let hasAssembled = false;

    let flow = [];            // lightweight particles used only for the assembly
    let mosaic = null;        // offscreen fineCols x fineRows colour-accurate image
    let fineCols = 0, fineRows = 0;
    let flowCols = 0, flowRows = 0;

    const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    const pointer = { active: false };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const ASSEMBLE = 1150;    // per-particle flight duration
    const STAGGER = 320;      // spread of start delays
    const FADE = 300;         // crossfade from flow -> fine mosaic
    const PAR = 7;            // max parallax shift (css px)

    const image = new Image();
    image.decoding = "async";

    const build = () => {
      const iw = image.naturalWidth || width;
      const ih = image.naturalHeight || height;
      const tiers = tiersForDevice();
      fineCols = tiers.fine;
      fineRows = Math.max(1, Math.round((fineCols * ih) / iw));
      flowCols = tiers.flow;
      flowRows = Math.max(1, Math.round((flowCols * ih) / iw));

      // Fine mosaic — high-quality downscale, toned, kept as an offscreen bitmap.
      const fc = document.createElement("canvas");
      fc.width = fineCols;
      fc.height = fineRows;
      const fctx = fc.getContext("2d", { willReadFrequently: true });
      if (!fctx) return;
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = "high";
      fctx.drawImage(image, 0, 0, fineCols, fineRows);
      const fid = fctx.getImageData(0, 0, fineCols, fineRows);
      applyTone(fid.data);
      fctx.putImageData(fid, 0, 0);
      mosaic = fc;

      // Flow particles — coarser sampling of the same toned image.
      const sc = document.createElement("canvas");
      sc.width = flowCols;
      sc.height = flowRows;
      const sctx = sc.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(image, 0, 0, flowCols, flowRows);
      const sid = sctx.getImageData(0, 0, flowCols, flowRows).data;
      applyTone(sid);
      const next = [];
      for (let j = 0; j < flowRows; j++) {
        for (let i = 0; i < flowCols; i++) {
          const p = (j * flowCols + i) * 4;
          next.push({
            ix: i,
            iy: j,
            color: `rgb(${sid[p]},${sid[p + 1]},${sid[p + 2]})`,
            delay: Math.random() * STAGGER,
            sx: 0,
            sy: 0,
          });
        }
      }
      flow = next;
      placeScatter();
    };

    const placeScatter = () => {
      const cx = W / 2;
      const cy = H / 2;
      const spread = Math.max(W, H);
      for (const d of flow) {
        const angle = Math.random() * Math.PI * 2;
        const radius = (0.35 + Math.random() * 0.75) * spread;
        d.sx = cx + Math.cos(angle) * radius;
        d.sy = cy + Math.sin(angle) * radius;
      }
    };

    const resize = () => {
      const box = wrap.getBoundingClientRect();
      W = Math.max(1, box.width);
      H = Math.max(1, box.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flow.length && !hasAssembled) placeScatter();
      if (hasAssembled) renderRest(true); // keep the sharp frame after a resize
    };

    const drawFlowHome = (tileW, tileH) => {
      const ex = tileW + 0.8;
      const ey = tileH + 0.8;
      for (const d of flow) {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.ix * tileW, d.iy * tileH, ex, ey);
      }
    };

    const renderRest = (sharpOnly) => {
      ctx.clearRect(0, 0, W, H);
      if (!sharpOnly) {
        const tileW = W / flowCols;
        const tileH = H / flowRows;
        drawFlowHome(tileW, tileH);
      }
      ctx.imageSmoothingEnabled = false;
      const m = 6;
      ctx.drawImage(
        mosaic,
        0, 0, fineCols, fineRows,
        -m + parallax.x, -m + parallax.y, W + 2 * m, H + 2 * m
      );
    };

    const draw = (time) => {
      if (disposed) { frame = 0; return; }
      if (!inView || document.hidden || !W || !flow.length || !mosaic) {
        if (!hasAssembled) startTime = 0; // let the assembly play from the start when visible
        frame = 0;
        return;
      }
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const assembleEnd = ASSEMBLE + STAGGER;

      // Ease parallax toward its target every frame.
      parallax.tx = pointer.active ? parallax.tx : 0;
      parallax.ty = pointer.active ? parallax.ty : 0;
      parallax.x += (parallax.tx - parallax.x) * 0.1;
      parallax.y += (parallax.ty - parallax.y) * 0.1;

      if (elapsed < assembleEnd) {
        const tileW = W / flowCols;
        const tileH = H / flowRows;
        const ex = tileW + 0.8;
        const ey = tileH + 0.8;
        ctx.clearRect(0, 0, W, H);
        for (const d of flow) {
          const e = easeInOutCubic(Math.max(0, Math.min(1, (elapsed - d.delay) / ASSEMBLE)));
          const hx = d.ix * tileW;
          const hy = d.iy * tileH;
          const x = d.sx + (hx - d.sx) * e;
          const y = d.sy + (hy - d.sy) * e;
          ctx.fillStyle = d.color;
          ctx.fillRect(x, y, ex, ey);
        }
        frame = requestAnimationFrame(draw);
        return;
      }

      hasAssembled = true;
      const fadeT = Math.max(0, Math.min(1, (elapsed - assembleEnd) / FADE));
      ctx.clearRect(0, 0, W, H);
      if (fadeT < 1) {
        const tileW = W / flowCols;
        const tileH = H / flowRows;
        drawFlowHome(tileW, tileH);
        ctx.globalAlpha = fadeT;
      }
      ctx.imageSmoothingEnabled = false;
      const m = 6;
      ctx.drawImage(
        mosaic,
        0, 0, fineCols, fineRows,
        -m + parallax.x, -m + parallax.y, W + 2 * m, H + 2 * m
      );
      ctx.globalAlpha = 1;

      const settled =
        !pointer.active && Math.abs(parallax.x) < 0.25 && Math.abs(parallax.y) < 0.25;
      if (fadeT >= 1 && settled) {
        parallax.x = 0;
        parallax.y = 0;
        renderRest(true); // final pristine frame, then sleep
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(draw);
    };

    const ensureLoop = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(draw);
    };

    const onMove = (event) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      const rx = (event.clientX - box.left) / box.width - 0.5;
      const ry = (event.clientY - box.top) / box.height - 0.5;
      parallax.tx = -rx * PAR;
      parallax.ty = -ry * PAR;
      pointer.active = true;
      ensureLoop();
    };
    const onLeave = () => {
      pointer.active = false;
      ensureLoop();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) ensureLoop();
      },
      { threshold: 0.05 }
    );
    const onVisibility = () => { if (!document.hidden) ensureLoop(); };

    image.onload = () => {
      if (disposed) return;
      resize();
      build();
      resizeObserver.observe(wrap);
      intersectionObserver.observe(wrap);
      wrap.addEventListener("pointermove", onMove, { passive: true });
      wrap.addEventListener("pointerleave", onLeave, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      ensureLoop();
    };
    image.onerror = () => {
      if (disposed) return;
      canvas.style.display = "none";
      const fallback = wrap.querySelector(".particle-portrait-fallback");
      if (fallback) fallback.style.display = "block";
    };
    image.src = src;

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [animated, reduce, src, width, height]);

  if (!animated || reduce) {
    return (
      <picture className="profile-picture">
        <source srcSet={src} type="image/webp" />
        <img
          className="profile-photo"
          src={fallbackSrc}
          alt={alt}
          width={width}
          height={height}
          fetchPriority="high"
        />
      </picture>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="particle-portrait"
      role="img"
      aria-label={alt}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <img className="particle-portrait-fallback" src={fallbackSrc} alt="" aria-hidden="true" />
    </div>
  );
}
