import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import "../styles/particle-portrait.css";

/**
 * Particle-collage portrait built from the real photograph — tuned for clarity.
 *
 * Why the earlier version looked soft: the resting image was sampled at a fixed
 * low column count and then upscaled 2-4x to fill the canvas. The fix here is to
 * sample the RESTING mosaic at the canvas's real device-pixel resolution, so the
 * assembled portrait is as sharp as the source photo allows (no upscaling gap).
 * The resting image is a single drawImage, so high resolution costs almost
 * nothing; only the ANIMATED particles are capped for performance.
 *
 * - Rest: a device-resolution, colour-accurate bitmap of the photo. Crystal
 *   clear, true skin tones, proper contrast. Rebuilt on resize.
 * - Assembly: a dense-but-capped set of flow particles scatters in and
 *   assembles, then crossfades ("focus-in") to the sharp rest image.
 * - At rest the image is a pristine still (the loop sleeps); subtle life comes
 *   only from gentle pointer parallax, which never disturbs facial clarity.
 *
 * Desktop/tablet (fine pointer, motion OK) get the canvas; phones and
 * reduced-motion users get the plain optimized <img>.
 */
function flowColsForDevice() {
  if (typeof navigator === "undefined") return 92;
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 4;
  const tablet = typeof window !== "undefined" && window.matchMedia("(max-width: 1099px)").matches;
  if (tablet) return 76;
  if (cores <= 4 || mem <= 4) return 86;
  return 96;
}
// Upper bound on the resting mosaic resolution (columns). High enough to look
// photographic; capped so the one-time tone pass stays cheap on weak devices.
function fineCapForDevice() {
  if (typeof navigator === "undefined") return 720;
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 4;
  const tablet = typeof window !== "undefined" && window.matchMedia("(max-width: 1099px)").matches;
  if (tablet) return 560;
  if (cores <= 4 || mem <= 4) return 620;
  return 760;
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// Gentle contrast + saturation: a touch of pop and crisp edges while keeping
// natural skin tones. No shadow-lift, no colour cast.
function applyTone(data) {
  const contrast = 1.06;
  const sat = 1.04;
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

export default function ParticlePortrait({ src, fallbackSrc, alt, width, height, ready = true }) {
  const reduce = useReducedMotion();
  const [animated] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(
      "(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)"
    ).matches;
  });
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  // `ready` goes true once the entry loader clears and the hero becomes visible.
  // The mosaic + particles are still built as soon as the image decodes, but the
  // visible scatter->assemble timeline is held until `ready`, so the animation
  // plays in front of the user instead of behind the loading overlay.
  const readyRef = useRef(ready);
  const kickRef = useRef(() => {});
  useEffect(() => {
    readyRef.current = ready;
    if (ready) kickRef.current();
  }, [ready]);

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
    let started = false;      // guards the one-time startup after load + decode

    let flow = [];            // lightweight particles used only for the assembly
    let mosaic = null;        // offscreen device-resolution image of the photo
    let fineCols = 0, fineRows = 0;
    let flowCols = 0, flowRows = 0;
    let mosaicW = 0;          // canvas backing width the mosaic was built for

    const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    const pointer = { active: false };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const ASSEMBLE = 1150;    // per-particle flight duration
    const STAGGER = 320;      // spread of start delays
    const FADE = 320;         // crossfade from flow -> sharp mosaic
    const PAR = 7;            // max parallax shift (css px)

    const image = new Image();
    image.decoding = "async";

    // High-resolution resting bitmap, sampled to the canvas's device pixels so
    // there is no upscaling blur. Rebuilt whenever the canvas size changes.
    const buildMosaic = () => {
      const iw = image.naturalWidth || width;
      const ih = image.naturalHeight || height;
      const cap = fineCapForDevice();
      fineCols = Math.max(360, Math.min(cap, Math.round(canvas.width || W * dpr)));
      fineRows = Math.max(1, Math.round((fineCols * ih) / iw));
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
      mosaicW = canvas.width;
    };

    const buildFlow = () => {
      const iw = image.naturalWidth || width;
      const ih = image.naturalHeight || height;
      flowCols = flowColsForDevice();
      flowRows = Math.max(1, Math.round((flowCols * ih) / iw));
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
      // Re-sample the resting bitmap when the canvas resolution changes, so it
      // always matches the device pixels and never has to upscale (= stays sharp).
      if (image.complete && image.naturalWidth && canvas.width !== mosaicW) buildMosaic();
      if (flow.length && !hasAssembled) placeScatter();
      if (hasAssembled) renderRest();
    };

    const blitMosaic = () => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const m = 6; // overscan so parallax never reveals an edge
      ctx.drawImage(
        mosaic,
        0, 0, fineCols, fineRows,
        -m + parallax.x, -m + parallax.y, W + 2 * m, H + 2 * m
      );
    };

    const drawFlowHome = () => {
      const tileW = W / flowCols;
      const tileH = H / flowRows;
      const ex = tileW + 0.8;
      const ey = tileH + 0.8;
      for (const d of flow) {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.ix * tileW, d.iy * tileH, ex, ey);
      }
    };

    const renderRest = () => {
      if (!mosaic) return;
      ctx.clearRect(0, 0, W, H);
      blitMosaic();
    };

    const draw = (time) => {
      if (disposed) { frame = 0; return; }
      if (!readyRef.current || !inView || document.hidden || !W || !flow.length || !mosaic) {
        if (!hasAssembled) startTime = 0;
        frame = 0;
        return;
      }
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const assembleEnd = ASSEMBLE + STAGGER;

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
        drawFlowHome();
        ctx.globalAlpha = fadeT;
      }
      blitMosaic();
      ctx.globalAlpha = 1;

      const settled =
        !pointer.active && Math.abs(parallax.x) < 0.25 && Math.abs(parallax.y) < 0.25;
      if (fadeT >= 1 && settled) {
        parallax.x = 0;
        parallax.y = 0;
        renderRest();
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(draw);
    };

    const ensureLoop = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(draw);
    };
    // Let the `ready` effect restart the loop when the hero becomes visible.
    kickRef.current = ensureLoop;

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

    // One-time startup: build the mosaic + flow particles and begin the loop.
    // Runs only once the image is fully loaded AND decoded (see below).
    const start = () => {
      if (started || disposed) return;
      started = true;
      resize();
      buildMosaic();
      buildFlow();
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

    // Start only after the image has fully loaded AND decoded, so the first
    // frame never races a half-ready bitmap and there is no main-thread decode
    // hitch partway through the assembly. image.decode() resolves once decoding
    // is complete; onload is the fallback when decode() is unavailable or
    // rejects (the image is still usable in that case).
    image.onload = start;
    image.src = src;
    if (image.decode) {
      image.decode().then(start).catch(() => { /* onload / onerror handle it */ });
    }

    return () => {
      disposed = true;
      kickRef.current = () => {};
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
