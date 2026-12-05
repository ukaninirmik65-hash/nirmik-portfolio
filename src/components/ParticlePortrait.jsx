import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import "../styles/particle-portrait.css";

/**
 * Particle-collage portrait built from the real photograph.
 *
 * The source image is downscaled into a cols x rows grid; every grid pixel
 * becomes one particle that keeps the photo's actual color, so at a normal
 * viewing distance the composition reads as the portrait and up close the
 * individual tiles are visible. Particles burst in from a scatter, assemble
 * into the face, then drift gently and react to the pointer before springing
 * back home. Accurate colors + grid geometry keep the facial identity intact.
 *
 * Desktop/tablet (fine pointer, motion OK) get the canvas; phones and
 * reduced-motion users get the plain optimized <img>, which carries the alt
 * text. The canvas is decorative (aria-hidden); the wrapper is the labelled
 * image for assistive tech.
 */
function gridForDevice() {
  if (typeof navigator === "undefined") return 80;
  const cores = navigator.hardwareConcurrency || 8;
  const tablet = window.matchMedia("(max-width: 1099px)").matches;
  if (tablet) return 52;
  return cores <= 4 ? 62 : 80;
}

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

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
    let cols = 0;
    let particles = [];
    let inView = true;
    let startTime = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const ASSEMBLE_MS = 1500;

    const image = new Image();
    image.decoding = "async";

    const buildParticles = () => {
      cols = gridForDevice();
      const rows = Math.max(1, Math.round((cols * image.naturalHeight) / image.naturalWidth));
      const sample = document.createElement("canvas");
      sample.width = cols;
      sample.height = rows;
      const sctx = sample.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;
      sctx.drawImage(image, 0, 0, cols, rows);
      const data = sctx.getImageData(0, 0, cols, rows).data;
      // Lift shadows so the dark suit and hair stay visible on the dark card,
      // with a faint emerald bias in the shadows for the brand lighting. Tonal
      // relationships are preserved, so the face stays recognizable.
      const lift = (v) => 26 + v * 0.86;
      const next = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const p = (j * cols + i) * 4;
          const a = data[p + 3];
          if (a < 24) continue; // skip fully transparent source pixels
          const r = Math.round(lift(data[p]) * 0.95);
          const g = Math.round(lift(data[p + 1]) + 6);
          const b = Math.round(lift(data[p + 2]) * 0.9);
          next.push({
            fx: (i + 0.5) / cols,
            fy: (j + 0.5) / rows,
            color: `rgb(${r},${Math.min(255, g)},${b})`,
            z: Math.random() * 2 - 1,
            seed: Math.random() * Math.PI * 2,
            delay: Math.random() * 360,
            // runtime position
            cx: 0, cy: 0, sx: 0, sy: 0, ox: 0, oy: 0,
          });
        }
      }
      particles = next;
      placeHomes(true);
    };

    const placeHomes = (resetScatter) => {
      for (const d of particles) {
        d.hx = d.fx * W;
        d.hy = d.fy * H;
        if (resetScatter) {
          const angle = Math.random() * Math.PI * 2;
          const radius = (0.35 + Math.random() * 0.8) * Math.max(W, H);
          d.sx = W / 2 + Math.cos(angle) * radius;
          d.sy = H / 2 + Math.sin(angle) * radius;
          d.cx = d.sx;
          d.cy = d.sy;
        }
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
      // Only (re)scatter before the animation has begun; afterwards just remap
      // home positions so a resize never interrupts the assembled portrait.
      if (particles.length) placeHomes(!startTime);
    };

    const spacing = () => Math.max(1.4, W / (cols || gridForDevice()));

    const draw = (time) => {
      // The loop always reschedules; it only skips the render work when the
      // portrait is off-screen or the tab is hidden, so it can never get stuck.
      frame = requestAnimationFrame(draw);
      if (disposed) return;
      if (!inView || document.hidden || !W || !particles.length) {
        startTime = 0; // restart the assembly timeline next time it is visible
        return;
      }
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const gap = spacing();
      // Tiles overlap slightly so the mosaic fully covers the canvas: the dark
      // suit/hair then read by contrast with neighbours instead of vanishing.
      const size = gap * 1.16;
      const half = size / 2;
      const R = Math.min(W, H) * 0.26;
      const parX = pointer.active ? pointer.x / W - 0.5 : 0;
      const parY = pointer.active ? pointer.y / H - 0.5 : 0;

      ctx.clearRect(0, 0, W, H);

      for (const d of particles) {
        // Single-phase assembly: lerp from the scatter point to the floating
        // home, eased, with a small per-tile delay for a natural coalescing.
        const e = easeOutCubic(Math.max(0, Math.min(1, (elapsed - d.delay) / ASSEMBLE_MS)));
        const homeX = d.hx + Math.sin(elapsed * 0.0006 + d.seed) * (gap * 0.16) + parX * d.z * gap * 0.5;
        const homeY = d.hy + Math.cos(elapsed * 0.0005 + d.seed) * (gap * 0.16) + parY * d.z * gap * 0.5;
        const baseX = d.sx + (homeX - d.sx) * e;
        const baseY = d.sy + (homeY - d.sy) * e;

        // Pointer repulsion, eased in and out so tiles return home smoothly.
        let pushX = 0, pushY = 0;
        if (pointer.active && e > 0.6) {
          const dx = baseX - pointer.x;
          const dy = baseY - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < R && dist > 0.01) {
            const force = (1 - dist / R) * gap * 2.4;
            pushX = (dx / dist) * force;
            pushY = (dy / dist) * force;
          }
        }
        d.ox += (pushX - d.ox) * 0.16;
        d.oy += (pushY - d.oy) * 0.16;
        d.cx = baseX + d.ox;
        d.cy = baseY + d.oy;

        ctx.fillStyle = d.color;
        ctx.fillRect(d.cx - half, d.cy - half, size, size);
      }

      // Subtle emerald key-light + edge vignette for depth. Kept light so the
      // photo's real colors stay intact and the face reads clearly.
      ctx.globalCompositeOperation = "soft-light";
      const glow = ctx.createRadialGradient(W * 0.44, H * 0.3, 0, W * 0.5, H * 0.52, Math.max(W, H) * 0.72);
      glow.addColorStop(0, "rgba(180, 230, 150, 0.12)");
      glow.addColorStop(0.62, "rgba(120, 200, 110, 0.04)");
      glow.addColorStop(1, "rgba(8, 22, 8, 0.18)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    };

    const ensureLoop = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(draw);
    };

    const onMove = (event) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.active = true;
    };
    const onLeave = () => { pointer.active = false; };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    }, { threshold: 0.05 });
    const onVisibility = () => { if (!document.hidden) ensureLoop(); };

    image.onload = () => {
      if (disposed) return;
      resize();
      buildParticles();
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
  }, [animated, reduce, src]);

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
