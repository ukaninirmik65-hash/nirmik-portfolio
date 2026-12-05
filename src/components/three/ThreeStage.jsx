import { useEffect, useId, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import "./three-stage.css";

export default function ThreeStage({ mode, children, nodes, label, onReset }) {
  const root = useRef(null);
  const host = useRef(null);
  const scene = useRef(null);
  const pointer = useRef(null);
  const description = useId();
  const entered = useInView(root, { once: true, margin: "100px" });
  const inView = useInView(root, { amount: 0.08 });
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState("loading");
  const [fallback, setFallback] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    const update = () => setFallback(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const running = useRef(false);
  const visible = useRef(false);
  visible.current = inView;
  running.current = inView && !reduce && !paused && !engaged && !focused;

  useEffect(() => {
    if (!entered || fallback || reduce) {
      setStatus(fallback || reduce ? "static" : "loading");
      return;
    }
    let cancelled = false;
    import("./createScene.js").then(({ createScene }) => {
      if (cancelled) return;
      scene.current = createScene(host.current, {
        mode,
        nodes: nodes?.current || [],
        onContextLost: () => {
          scene.current?.dispose();
          scene.current = null;
          if (!cancelled) setStatus("unavailable");
        },
      });
      scene.current.setVisible(visible.current);
      scene.current.setRunning(running.current);
      setStatus("ready");
    }).catch(() => {
      if (!cancelled) setStatus("unavailable");
    });
    const visibility = () => scene.current?.setRunning(running.current && !document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", visibility);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [entered, mode, nodes, fallback, reduce]);

  useEffect(() => {
    scene.current?.setVisible(inView);
    scene.current?.setRunning(running.current);
  }, [inView, reduce, paused, engaged, focused]);

  const reset = () => {
    scene.current?.reset();
    setPaused(false);
    onReset?.();
  };
  const release = (event) => {
    pointer.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return (
    <div ref={root} className={`three-stage three-stage--${mode}`} data-scene-status={status}>
      <div className="three-stage-topline" aria-hidden="true">
        <span>{mode === "logo" ? "NU / DIMENSION STUDY" : "FRONTEND / ORBIT 01"}</span>
        <span className="three-stage-indicator">{status === "ready" ? "INTERACTIVE" : "EXPLORER"}</span>
      </div>
      <div
        ref={host}
        className="three-stage-canvas"
        role="group"
        aria-label={label}
        aria-describedby={description}
        tabIndex={status === "ready" ? 0 : undefined}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setEngaged(true); }}
        onPointerLeave={() => setEngaged(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
        onPointerDown={(event) => {
          if (status !== "ready" || event.target.closest("button") || (event.pointerType === "mouse" && event.button !== 0)) return;
          pointer.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
          setPaused(true);
        }}
        onPointerMove={(event) => {
          if (!pointer.current) return;
          scene.current?.rotate(event.clientX - pointer.current.x, event.pointerType === "touch" ? 0 : event.clientY - pointer.current.y);
          pointer.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={() => { pointer.current = null; }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const directions = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
          if (directions[event.key]) {
            event.preventDefault();
            setPaused(true);
            scene.current?.rotate(...directions[event.key]);
          } else if (event.key === "Home") { event.preventDefault(); reset(); }
        }}
      >
        {children}
      </div>
      <div className="three-stage-toolbar">
        <p id={description}>
          {status === "unavailable" || status === "static" ? "Static view. All information remains available." : "Drag to rotate · arrows to explore"}
        </p>
        <div className="three-stage-actions">
          <button type="button" disabled={status !== "ready" || reduce} aria-pressed={paused || !!reduce} onClick={() => setPaused((value) => !value)}>
            {reduce ? "Motion off" : paused ? "Resume" : "Pause"}
          </button>
          <button type="button" onClick={reset}>Reset</button>
        </div>
      </div>
    </div>
  );
}
