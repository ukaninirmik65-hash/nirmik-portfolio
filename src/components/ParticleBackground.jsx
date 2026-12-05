import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import "../styles/cinematic.css";

/** Decorative canvas, kept out of the hit-test and accessibility trees. */
export default function ParticleBackground() {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !host || !context) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let width = 0, height = 0, points = [], frame = 0, lastFrame = 0, elapsed = 0;
    let inView = false;
    let color = getComputedStyle(canvas).color;
    const pointer = { x: -1000, y: -1000 };

    function resize() {
      const box = host.getBoundingClientRect();
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(coarse ? 18 : 42, Math.max(8, Math.floor(width * height / 18000)));
      points = Array.from({ length: count }, () => {
        const x = Math.random() * width, y = Math.random() * height;
        return { x, y, homeX: x, homeY: y, phase: Math.random() * Math.PI * 2, radius: Math.random() * 1.2 + 0.7 };
      });
    }

    function draw(time) {
      frame = requestAnimationFrame(draw);
      if (lastFrame && time - lastFrame < 1000 / 30) return;
      const dt = lastFrame ? Math.min(time - lastFrame, 66) : 33;
      lastFrame = time;
      elapsed += dt;
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      context.strokeStyle = color;
      for (const point of points) {
        const targetX = point.homeX + Math.sin(elapsed * 0.0002 + point.phase) * 15;
        const targetY = point.homeY + Math.cos(elapsed * 0.00015 + point.phase) * 13;
        point.x += (targetX - point.x) * 0.025 * dt / 33;
        point.y += (targetY - point.y) * 0.025 * dt / 33;
        const dx = point.x - pointer.x, dy = point.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < 115) {
          const force = (1 - distance / 115) * 2.5 * dt / 33;
          point.x += dx / distance * force;
          point.y += dy / distance * force;
        }
        context.globalAlpha = 0.42;
        context.beginPath();
        context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        context.fill();
      }
      const links = new Uint8Array(points.length);
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length && links[i] < 2; j++) {
          if (links[j] >= 2) continue;
          const distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          if (distance > 135) continue;
          context.globalAlpha = (1 - distance / 135) * 0.16;
          context.lineWidth = 0.7;
          context.beginPath();
          context.moveTo(points[i].x, points[i].y);
          context.lineTo(points[j].x, points[j].y);
          context.stroke();
          links[i]++;
          links[j]++;
        }
      }
    }

    function syncPlayback() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      if (inView && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function move(event) {
      if (coarse || event.pointerType === "touch") return;
      const box = host.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    }
    function leave() { pointer.x = pointer.y = -1000; }
    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    const themeObserver = new MutationObserver(() => { color = getComputedStyle(canvas).color; });
    resize();
    resizeObserver.observe(host);
    intersectionObserver.observe(host);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", syncPlayback);
      context.clearRect(0, 0, width, height);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} className="hero-particles" aria-hidden="true" />;
}
