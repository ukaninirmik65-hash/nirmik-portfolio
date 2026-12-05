import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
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

export default function ProjectLaptopMockup({ project }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const reduce = useReducedMotion();
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 1000px)").matches);
  const [shortViewport, setShortViewport] = useState(() => window.matchMedia("(max-height: 600px)").matches);
  const [imageFailed, setImageFailed] = useState(false);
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
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 20%", "end 90%"],
  });
  const { scrollYProgress: compactProgress } = useScroll({ target: trackRef, offset: [shortViewport ? "start 30%" : "start 50%", "end 90%"] });
  const progress = useTransform(() => compact ? compactProgress.get() : scrollYProgress.get());
  const smoothProgress = useSpring(progress, { stiffness: 180, damping: 30, mass: 0.35 });
  const lidRotation = useTransform(smoothProgress, (value) => laptopPose(value).lidRotation);
  const screenOpacity = useTransform(smoothProgress, (value) => laptopPose(value).screenOpacity);
  const glowOpacity = useTransform(smoothProgress, (value) => laptopPose(value).glowOpacity);

  return (
    <article
      ref={sectionRef}
      className={`project-cinema${staticScene ? " is-static" : ""}`}
      aria-labelledby="featured-project-title"
    >
      <div className="project-cinema-sticky">
        <div className="project-cinema-copy">
          <p className="cinema-eyebrow"><span /> FEATURED PROJECT / 01</p>
          <h3 id="featured-project-title">An interface.<br /><em>An experience.</em></h3>
          <p className="cinema-project-name">{project.name}</p>
          <p className="cinema-description">{project.description}</p>
          <div className="tags">{project.technologies.map((tech) => <span key={tech}>{tech}</span>)}</div>
          <a className="cinema-live-link" href={project.live} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} live preview (new tab)`}>
            Explore live project <Icon name="arrow" size={18} />
          </a>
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
              <div className="laptop-lid-back"><span>NU<span>CRAFTED WITH CARE</span></span></div>
              <div className="laptop-lid-front">
                <i className="laptop-camera" />
                <motion.div className="laptop-display" style={{ opacity: staticScene ? 1 : screenOpacity }}>
                  {imageFailed ? <div className="laptop-image-fallback">{project.name}<span>View the live project below</span></div> : <img src={project.image} width="1280" height="720" loading="lazy" decoding="async" alt="" onError={() => setImageFailed(true)} />}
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
