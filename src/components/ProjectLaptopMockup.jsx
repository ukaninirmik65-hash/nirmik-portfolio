import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Icon } from "./UI.jsx";
import { laptopPose } from "../utils/scrollProgress.js";
import "../styles/cinematic.css";

const keyRows = [
  ["esc", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "−", "+", "⌫"],
  ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"],
  ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "enter"],
  ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"],
  ["fn", "ctrl", "alt", "cmd", "space", "cmd", "alt", "←", "↑", "→"],
];

export default function ProjectLaptopMockup({ projects = [] }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const reduce = useReducedMotion();
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 1000px)").matches);
  const [shortViewport, setShortViewport] = useState(() => window.matchMedia("(max-height: 600px)").matches);
  const [imageFailed, setImageFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const project = projects[index];
  const multiple = projects.length > 1;
  // Reset the image-error state whenever the featured project changes, so a
  // fallback shown for one project never sticks for the next.
  useEffect(() => { setImageFailed(false); }, [index]);
  const go = (direction) => setIndex((current) => (current + direction + projects.length) % projects.length);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 1000px)");
    const heightQuery = window.matchMedia("(max-height: 600px)");
    const update = () => { setCompact(query.matches); setShortViewport(heightQuery.matches); };
    update();
    query.addEventListener("change", update);
    heightQuery.addEventListener("change", update);
    return () => { query.removeEventListener("change", update); heightQuery.removeEventListener("change", update); };
  }, []);
  const staticScene = reduce;
  const progress = useMotionValue(0);
  useEffect(() => {
    if (reduce) return;
    let frame;
    const measure = () => {
      const target = compact ? trackRef.current : sectionRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const start = compact ? 0 : innerHeight * 0.2;
      const distance = rect.height - innerHeight * (compact ? 1 : 0.7);
      progress.set(Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, distance))));
    };
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [compact, reduce, progress]);
  const smoothProgress = useSpring(progress, { stiffness: 180, damping: 30, mass: 0.35 });
  const lidRotation = useTransform(smoothProgress, (value) => laptopPose(value).lidRotation);
  const screenOpacity = useTransform(smoothProgress, (value) => laptopPose(value).screenOpacity);
  const glowOpacity = useTransform(smoothProgress, (value) => laptopPose(value).glowOpacity);

  if (!project) return null;
  const fade = staticScene ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } };

  return (
    <article
      ref={sectionRef}
      className={`project-cinema${staticScene ? " is-static" : ""}`}
      aria-labelledby="featured-project-title"
      aria-roledescription={multiple ? "carousel" : undefined}
    >
      <div className="project-cinema-sticky">
        <div className="project-cinema-copy">
          <p className="cinema-eyebrow"><span /> FEATURED PROJECT / {String(index + 1).padStart(2, "0")}</p>
          <h3 id="featured-project-title">An interface.<br /><em>An experience.</em></h3>
          <div className="cinema-project-detail" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={project.id} {...fade}>
                <p className="cinema-project-name">{project.name}</p>
                <p className="cinema-description">{project.description}</p>
                <div className="tags">{project.technologies.map((tech) => <span key={tech}>{tech}</span>)}</div>
                <a className="cinema-live-link" href={project.live} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} live preview (new tab)`}>
                  Explore live project <Icon name="arrow" size={18} />
                </a>
              </motion.div>
            </AnimatePresence>
          </div>
          {multiple && (
            <div className="cinema-controls" role="group" aria-label="Featured projects">
              <button type="button" className="cinema-nav cinema-nav-prev" onClick={() => go(-1)} aria-label="Previous project">
                <Icon name="right" size={16} />
              </button>
              <div className="cinema-dots">
                {projects.map((item, dot) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`cinema-dot${dot === index ? " is-active" : ""}`}
                    aria-label={`Show ${item.name}`}
                    aria-current={dot === index}
                    onClick={() => setIndex(dot)}
                  />
                ))}
              </div>
              <button type="button" className="cinema-nav cinema-nav-next" onClick={() => go(1)} aria-label="Next project">
                <Icon name="right" size={16} />
              </button>
            </div>
          )}
          <p className="cinema-scroll-hint" aria-hidden="true"><span /> SCROLL TO OPEN</p>
        </div>
        <div ref={trackRef} className="laptop-scroll-track">
        <div className="laptop-stage" role="img" aria-label={`A metallic laptop displaying an actual screenshot of ${project.name}.${staticScene ? "" : " Scroll to open the lid."}`}>
          <div className="laptop-stage-grid" />
          <motion.div className="laptop-screen-glow" style={{ opacity: staticScene ? 0.32 : glowOpacity }} />
          <div className="laptop-shadow" />
          <div className="laptop-assembly" aria-hidden="true">
            <div className="laptop-base">
              <div className="laptop-speaker speaker-left" />
              <div className="laptop-keyboard">
                {keyRows.map((keys, row) => <div className="laptop-key-row" key={row}>{keys.map((key, index) => <span className={`laptop-key${key === "space" ? " key-space" : key.length > 1 ? " key-wide" : ""}`} key={`${row}-${index}`}>{key === "space" ? "" : key}</span>)}</div>)}
              </div>
              <div className="laptop-speaker speaker-right" />
              <div className="laptop-trackpad" />
              <div className="laptop-base-edge"><span /></div>
            </div>
            <div className="laptop-hinge" />
            <motion.div className="laptop-lid" style={{ rotateX: staticScene ? -9 : lidRotation }}>
              <div className="laptop-lid-back"><svg className="laptop-apple-logo" viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M17.05 12.54c.03 3.23 2.83 4.3 2.86 4.32-.02.08-.45 1.54-1.48 3.05-.89 1.3-1.81 2.6-3.27 2.63-1.43.03-1.89-.85-3.52-.85-1.63 0-2.14.82-3.49.88-1.41.05-2.48-1.41-3.38-2.71-1.84-2.66-3.25-7.51-1.36-10.79.94-1.63 2.62-2.66 4.44-2.69 1.39-.03 2.7.94 3.54.94.85 0 2.44-1.16 4.11-.99.7.03 2.67.28 3.94 2.14-.1.06-2.35 1.37-2.32 4.07zM14.36 4.57c.75-.91 1.25-2.17 1.11-3.43-1.08.04-2.4.72-3.18 1.63-.7.8-1.32 2.1-1.15 3.34 1.21.09 2.45-.62 3.22-1.54z" /></svg></div>
              <div className="laptop-lid-front">
                <i className="laptop-camera" />
                <motion.div className="laptop-display" style={{ opacity: staticScene ? 1 : screenOpacity }}>
                  {imageFailed ? (
                    <div className="laptop-image-fallback">{project.name}<span>View the live project below</span></div>
                  ) : (
                    <motion.img
                      key={project.id}
                      src={project.image}
                      width="1280"
                      height="720"
                      loading="lazy"
                      decoding="async"
                      alt=""
                      onError={() => setImageFailed(true)}
                      initial={staticScene ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4 }}
                    />
                  )}
                </motion.div>
                <div className="laptop-screen-reflection" />
                <span className="laptop-bezel-label">DESIGNED TO COME ALIVE</span>
              </div>
            </motion.div>
          </div>
          <p className="laptop-caption"><span /> ACTUAL PROJECT SCREENSHOT</p>
        </div>
        </div>
      </div>
    </article>
  );
}
