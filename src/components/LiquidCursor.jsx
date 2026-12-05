import { useEffect, useRef } from "react";

/**
 * Liquid cursor — a spring chain of soft emerald metaballs rendered with
 * additive blending on a GPU-composited canvas. The head chases the pointer and
 * each node lags the one before it, so fast movement stretches the fluid into a
 * curved tendril, direction changes make it swirl, and when the pointer stops
 * the chain pools at the cursor and fades out. Deep emerald body with a lime
 * highlight at the head; controlled glow, no hard orbs.
 *
 * Canvas is fixed, full-viewport and pointer-events:none, so it never blocks
 * interaction. Stable by construction (no feedback simulation, so it cannot
 * blow up), the loop sleeps when the trail has faded and pauses on a hidden
 * tab. Callers gate this on pointer:fine / no touch / no reduced-motion, and
 * the stylesheet hides it on those displays as a second guard.
 */

const NODES = 22;
const HEAD_RADIUS = 17;
const TAIL_RADIUS = 2.5;
const SPRING = 0.34;
const IDLE_HOLD = 180; // ms at full strength after the last movement
const IDLE_FADE = 650; // ms to fade out once idle

export default function LiquidCursor() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0;
    let frame = 0;
    let disposed = false;
    let lastMove = -9999;
    let active = false;
    const mouse = { x: 0, y: 0 };
    const nodes = Array.from({ length: NODES }, () => ({ x: -9999, y: -9999 }));
    let seeded = false;

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Cache a radial-gradient sprite so per-frame cost is just drawImage.
    const sprite = document.createElement("canvas");
    const SPRITE = 64;
    sprite.width = SPRITE;
    sprite.height = SPRITE;
    const sctx = sprite.getContext("2d");
    const paintSprite = (core) => {
      sctx.clearRect(0, 0, SPRITE, SPRITE);
      const g = sctx.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
      g.addColorStop(0, core);
      g.addColorStop(0.45, "rgba(46, 150, 74, 0.55)");
      g.addColorStop(1, "rgba(18, 70, 34, 0)");
      sctx.fillStyle = g;
      sctx.beginPath();
      sctx.arc(SPRITE / 2, SPRITE / 2, SPRITE / 2, 0, Math.PI * 2);
      sctx.fill();
    };
    paintSprite("rgba(200, 255, 150, 0.95)");

    const onMove = (event) => {
      if (event.pointerType === "touch") return;
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      lastMove = performance.now();
      if (!seeded) {
        for (const n of nodes) { n.x = mouse.x; n.y = mouse.y; }
        seeded = true;
      }
      if (!active) { active = true; ensureLoop(); }
    };

    const draw = (now) => {
      if (disposed) { frame = 0; return; }
      if (document.hidden) { frame = 0; return; }

      const idle = now - lastMove;
      const intensity = idle < IDLE_HOLD ? 1 : Math.max(0, 1 - (idle - IDLE_HOLD) / IDLE_FADE);

      // Advance the spring chain: head to pointer, each node to the previous.
      nodes[0].x += (mouse.x - nodes[0].x) * SPRING;
      nodes[0].y += (mouse.y - nodes[0].y) * SPRING;
      for (let i = 1; i < NODES; i++) {
        nodes[i].x += (nodes[i - 1].x - nodes[i].x) * SPRING;
        nodes[i].y += (nodes[i - 1].y - nodes[i].y) * SPRING;
      }

      ctx.clearRect(0, 0, W, H);

      if (intensity > 0 && seeded) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < NODES; i++) {
          const t = i / (NODES - 1);
          const radius = (HEAD_RADIUS * (1 - t) + TAIL_RADIUS) * (0.55 + 0.45 * intensity);
          const alpha = (1 - t * 0.85) * intensity * 0.42;
          if (alpha <= 0.002) continue;
          ctx.globalAlpha = alpha;
          const d = radius * 2;
          ctx.drawImage(sprite, nodes[i].x - radius, nodes[i].y - radius, d, d);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      // Keep running while visibly active; otherwise sleep until the next move.
      const settled = Math.abs(nodes[NODES - 1].x - mouse.x) + Math.abs(nodes[NODES - 1].y - mouse.y) < 0.5;
      if (intensity <= 0 && settled) {
        active = false;
        frame = 0;
        ctx.clearRect(0, 0, W, H);
        return;
      }
      frame = requestAnimationFrame(draw);
    };

    const ensureLoop = () => {
      if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const onResize = () => resize();
    const onVisibility = () => { if (!document.hidden && active) ensureLoop(); };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="liquid-cursor" aria-hidden="true" />;
}
