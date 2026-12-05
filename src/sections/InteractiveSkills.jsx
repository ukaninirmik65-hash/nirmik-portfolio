import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { skills } from "../data/portfolio.js";
import { Icon, SectionTitle } from "../components/UI.jsx";
import { CAROUSEL_DURATION, CAROUSEL_INTERVAL, carouselEase, carouselPose, relativePosition } from "../utils/carousel.js";
import "../styles/tech-stack.css";

const details = {
  html: "Page structure and semantic markup.",
  css: "Responsive layouts and detailed visual styling.",
  javascript: "Browser logic and interactive experiences.",
  react: "Reusable components and responsive user interfaces.",
  tailwind: "Utility-first styling for responsive interfaces.",
  bootstrap: "Responsive grids and interface components.",
  git: "Version control for tracking and managing code changes.",
  githubBrand: "Repository hosting and collaborative development workflows.",
  api: "Connecting frontend interfaces to REST API data and services.",
  typescript: "Learning typed JavaScript fundamentals.",
  next: "Learning the fundamentals of this React framework.",
};
const initial = skills.findIndex((skill) => skill.icon === "react");

export default function InteractiveSkills() {
  const stage = useRef(null);
  const cards = useRef([]);
  const engine = useRef(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);
  const phase = useMotionValue(initial);
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(initial);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    const host = stage.current;
    let spacing = 164, size = 1, timer, wheelTimer, animation, disposed = false;
    let inView = false, interacting = false, hovered = host.matches(":hover") && matchMedia("(pointer: fine)").matches, focused = host.contains(document.activeElement);
    const count = skills.length;
    const indexAt = () => ((Math.round(phase.get()) % count) + count) % count;
    const draw = () => {
      cards.current.forEach((card, index) => {
        const relative = relativePosition(index, phase.get(), count);
        const pose = carouselPose(relative, spacing, size);
        card.style.transform = `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateY(${pose.rotateY}deg) rotateZ(${pose.rotateZ}deg) scale(${pose.scale})`;
        card.style.opacity = pose.opacity;
        card.style.zIndex = String(100 - Math.round(Math.abs(relative) * 10));
        card.style.visibility = pose.opacity <= 0 ? "hidden" : "visible";
        card.style.pointerEvents = pose.opacity > .1 ? "auto" : "none";
        card.tabIndex = index === indexAt() ? 0 : -1;
        card.setAttribute("aria-pressed", String(index === indexAt()));
        card.classList.toggle("is-center", Math.abs(relative) < .5);
      });
    };
    const resize = () => {
      const desktop = window.matchMedia("(min-width: 1100px)").matches;
      const tablet = !desktop && window.matchMedia("(min-width: 768px)").matches;
      size = desktop ? 220 / 126 : tablet ? 176 / 126 : 1;
      spacing = desktop
        ? Math.min(280, host.clientWidth / 4.4)
        : tablet
          ? Math.min(224, host.clientWidth / 4.8)
          : Math.min(164, Math.max(128, host.clientWidth / 5.4));
      draw();
    };
    const clear = () => { clearTimeout(timer); animation?.stop(); };
    const allowed = () => !disposed && inView && !document.hidden && !reduce && !stopped && !interacting && !hovered && !focused;
    const schedule = (delay = CAROUSEL_INTERVAL) => {
      clearTimeout(timer);
      if (allowed()) timer = setTimeout(() => slide(Math.round(phase.get()) + 1, true), delay);
    };
    function slide(target, automatic = false, focus = false) {
      clear();
      animation = animate(phase, target, {
        duration: reduce ? 0 : CAROUSEL_DURATION / 1000,
        ease: carouselEase,
        onComplete: () => {
          if (disposed) return;
          // Normalize only at rest. All relative transforms are periodic, so this is visually identical.
          phase.set(((target % count) + count) % count);
          const index = indexAt();
          setSelected(index);
          if (focus) cards.current[index]?.focus({ preventScroll: true });
          schedule(automatic ? CAROUSEL_INTERVAL - CAROUSEL_DURATION : CAROUSEL_INTERVAL);
        },
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) schedule(); else clear();
    }, { threshold: .15 });
    const resizeObserver = new ResizeObserver(resize);
    const visibility = () => { if (document.hidden) clear(); else schedule(); };
    const enter = (event) => { if (event.pointerType === "mouse") { hovered = true; clear(); } };
    const leave = () => { hovered = false; if (!interacting) slide(Math.round(phase.get())); };
    const focusIn = () => { focused = true; clear(); };
    const focusOut = (event) => { if (!host.contains(event.relatedTarget)) { focused = false; slide(Math.round(phase.get())); } };
    const wheel = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 1) return;
      event.preventDefault();
      interacting = true;
      clear();
      phase.set(phase.get() + Math.max(-120, Math.min(120, event.deltaX * (event.deltaMode === 1 ? 16 : 1))) / spacing);
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => { interacting = false; slide(Math.round(phase.get())); }, 160);
    };
    engine.current = {
      begin() { interacting = true; clear(); return { phase: phase.get(), spacing }; },
      move(value) { phase.set(value); },
      end() { interacting = false; slide(Math.round(phase.get())); },
      select(index, focus = false) { slide(phase.get() + relativePosition(index, phase.get(), count), false, focus); },
      step(amount) { slide(Math.round(phase.get()) + amount, false, true); },
      advance(amount) { slide(Math.round(phase.get()) + amount); },
    };
    const unsubscribe = phase.on("change", draw);
    resize(); observer.observe(host); resizeObserver.observe(host);
    host.addEventListener("wheel", wheel, { passive: false });
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focusin", focusIn);
    host.addEventListener("focusout", focusOut);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true; clear(); clearTimeout(wheelTimer); unsubscribe();
      observer.disconnect(); resizeObserver.disconnect();
      host.removeEventListener("wheel", wheel);
      host.removeEventListener("pointerenter", enter); host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focusin", focusIn); host.removeEventListener("focusout", focusOut);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [phase, reduce, stopped]);

  const finishDrag = (event) => {
    if (!gesture.current) return;
    suppressClick.current = gesture.current.dragged;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    engine.current?.end();
  };
  return <section id="skills" className="section section-tinted tech-stack" aria-labelledby="tech-stack-title">
    <div className="wrap">
      <SectionTitle number="02" label="INTERACTIVE TECH STACK" title={<><span id="tech-stack-title">The tools behind</span><br /><em>the experience.</em></>} description="A focused frontend toolkit, with room to keep growing. Explore the technologies I work with." />
      <div ref={stage} className="skills-carousel" role="region" aria-roledescription="carousel" aria-label="Technology skills" aria-describedby="carousel-instructions" tabIndex={0} data-native-cursor
        onKeyDown={(event) => {
          if (event.key === " ") { event.preventDefault(); setStopped((value) => !value); }
          else if (["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); engine.current?.step(event.key === "ArrowRight" ? 1 : -1); }
          else if (event.key === "Home" || event.key === "End") { event.preventDefault(); engine.current?.select(event.key === "Home" ? 0 : skills.length - 1, true); }
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          suppressClick.current = false;
          gesture.current = { ...engine.current?.begin(), x: event.clientX, y: event.clientY, dragged: false };
        }}
        onPointerMove={(event) => {
          const drag = gesture.current;
          if (!drag) return;
          const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
          if (!drag.dragged && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
            drag.dragged = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (drag.dragged) engine.current?.move(drag.phase - dx / drag.spacing);
        }}
        onPointerUp={finishDrag} onPointerCancel={finishDrag}
        onClickCapture={(event) => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}>
        <p id="carousel-instructions" className="sr-only">Drag, swipe, or use horizontal trackpad gestures. Arrow keys explore skills. Focus pauses automatic motion; Space stops or restarts it.</p>
        {skills.map((skill, index) => <button key={skill.icon} ref={(node) => { cards.current[index] = node; }} type="button" className="carousel-card" tabIndex={index === initial ? 0 : -1} aria-label={skill.name} aria-pressed={selected === index} onClick={() => engine.current?.select(index)}>
          <span className="carousel-card-icon"><img src={`/technologies/${skill.icon}.svg`} alt="" width="58" height="58" draggable="false" /></span>
          <span className="carousel-card-name">{skill.name}</span>
          <span className={skill.category === "Beginner" ? "carousel-learning" : "carousel-category"}>{skill.category === "Beginner" ? "Currently learning" : skill.category}</span>
        </button>)}
        <span className="sr-only" role="status">{stopped ? "Automatic carousel motion stopped." : ""}</span>
      </div>
      <div className="skills-nav">
        <button type="button" className="skills-nav-btn prev" aria-label="Previous skill" onClick={() => engine.current?.advance(-1)}><Icon name="right" size={18} /></button>
        <div className="skills-dots" role="group" aria-label="Jump to a skill">
          {skills.map((skill, index) => <button key={skill.icon} type="button" className={`skills-dot${selected === index ? " is-active" : ""}`} aria-label={skill.name} aria-current={selected === index} onClick={() => engine.current?.select(index)} />)}
        </div>
        <button type="button" className="skills-nav-btn next" aria-label="Next skill" onClick={() => engine.current?.advance(1)}><Icon name="right" size={18} /></button>
      </div>
      <p className="carousel-detail"><span className="carousel-detail-name">{skills[selected].name}</span>{details[skills[selected].icon]}</p>
    </div>
  </section>;
}
