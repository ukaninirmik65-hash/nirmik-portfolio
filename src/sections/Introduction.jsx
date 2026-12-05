import BrandLogo from "../components/BrandLogo.jsx";
import ParticleBackground from "../components/ParticleBackground.jsx";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { profile, experience } from "../data/portfolio.js";
import InteractiveSkills from "./InteractiveSkills.jsx";
import {
  Icon,
  Reveal,
  RevealText,
  Button,
  Socials,
  SectionTitle,
} from "../components/UI.jsx";

function Role() {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const roles = [
    "React.js Developer",
    "Frontend Developer",
    "Freelance Web Developer",
  ];
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % 3), 4500);
    return () => clearInterval(timer);
  }, [reduce]);
  return (
    <span
      className="rotating-role"
      role="group"
      aria-label="Frontend Developer, React.js Developer, Freelance Web Developer"
    >
      <AnimatePresence mode="wait">
        <motion.span
          aria-hidden="true"
          key={index}
          initial={reduce ? false : { y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -8, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {roles[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Hero({ ready = true }) {
  const reduce = useReducedMotion();
  const heroRef = useRef(null);
  useEffect(() => {
    if (reduce) return;
    const el = heroRef.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0, mx = 50, my = 38;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--mx", `${mx}%`);
      el.style.setProperty("--my", `${my}%`);
    };
    const move = (event) => {
      const rect = el.getBoundingClientRect();
      mx = ((event.clientX - rect.left) / rect.width) * 100;
      my = ((event.clientY - rect.top) / rect.height) * 100;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    el.addEventListener("pointermove", move, { passive: true });
    return () => {
      el.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, [reduce]);
  return (
    <motion.section ref={heroRef} id="home" className="hero wrap" aria-labelledby="hero-title" initial={false} animate={{ opacity: ready ? 1 : 0, y: ready || reduce ? 0 : 16 }} transition={{ duration: reduce ? 0 : 1, ease: [.22, .8, .22, 1] }}>
      <ParticleBackground />
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-grid">
        <Reveal className="hero-copy">
          <p className="status-pill">
            <span className="status-dot" /> FRONTEND DEVELOPMENT · FREELANCE /
            REMOTE
          </p>
          <p className="hero-intro">
            HELLO, I’M NIRMIK UKANI <Icon name="arrow" size={15} />
          </p>
          <h1 id="hero-title">
            <span className="sr-only">Thoughtful code. Meaningful experiences.</span>
            <span className="hero-title-lines" aria-hidden="true">
              {['Thoughtful code.','Meaningful','experiences.'].map((line,index) => <span className="text-reveal-line" key={line}><motion.span initial={reduce?false:{y:'105%'}} animate={{y:0}} transition={{duration:reduce?0:.7,delay:reduce?0:.08+index*.09,ease:[.22,1,.36,1]}}>{line}</motion.span></span>)}
            </span>
          </h1>
          <p className="hero-description">
            I build responsive websites and React interfaces that bring ideas to
            life. Clean code, considered details, and a focus on the people
            using them.
          </p>
          <div className="hero-buttons">
            <Button href="#projects">Explore my work</Button>
            <Button href="#contact" secondary>
              Let’s build something
            </Button>
            {profile.resume && <Button href={profile.resume} download secondary>Download Resume</Button>}
          </div>
          <div className="hero-meta">
            <span>
              <i />
              <Role />
            </span>
            <span>
              <Icon name="location" size={14} />
              Gujarat, India
            </span>
          </div>
        </Reveal>
        <Reveal className="portrait-card" delay={0.12}>
          <div className="portrait-top">
            <span>THE PERSON BEHIND THE PIXELS</span>
            <Icon name="arrow" size={18} />
          </div>
          <picture className="profile-picture">
          <source srcSet={profile.photoOptimized} type="image/webp" />
          <img
            className="profile-photo"
            src={profile.photo}
            alt="Professional portrait of Nirmik Ukani wearing a suit and glasses"
            width={profile.photoWidth}
            height={profile.photoHeight}
            fetchPriority="high"
          />
          </picture>
          <div className="portrait-caption">
            <div>
              <strong>Nirmik Ukani</strong>
              <span>Frontend developer · Gujarat, IN</span>
            </div>
            <span className="signature"><BrandLogo iconOnly /></span>
          </div>
        </Reveal>
      </div>
      <div className="hero-bottom">
        <span>CRAFTED WITH CARE. BUILT WITH REACT.</span>
        <a href="#about">
          A little more about me <Icon name="down" size={16} />
        </a>
      </div>
    </motion.section>
  );
}

export function About() {
  const reduce = useReducedMotion();
  const monoRef = useRef(null);
  useEffect(() => {
    if (reduce) return;
    const el = monoRef.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0, rx = 0, ry = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--rx", `${rx}deg`);
      el.style.setProperty("--ry", `${ry}deg`);
    };
    const move = (event) => {
      const rect = el.getBoundingClientRect();
      ry = ((event.clientX - rect.left) / rect.width - 0.5) * 16;
      rx = -((event.clientY - rect.top) / rect.height - 0.5) * 16;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const reset = () => {
      rx = 0;
      ry = 0;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", reset, { passive: true });
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      cancelAnimationFrame(frame);
    };
  }, [reduce]);
  return (
    <section id="about" className="section wrap">
      <SectionTitle
        number="01"
        label="A LITTLE ABOUT ME"
        lines={["Good interfaces start", <>with <em>thoughtful details.</em></>]}
      />
      <div className="about-grid">
        <Reveal className="about-aside">
          <div className="monogram" ref={monoRef} aria-hidden="true">
            <BrandLogo iconOnly />
          </div>
          <p>
            Frontend developer.
            <br />
            Constantly curious.
          </p>
          <Socials compact />
        </Reveal>
        <Reveal className="about-copy" stagger>
          <RevealText className="lead-copy">{profile.about}</RevealText>
          <RevealText>{profile.approach}</RevealText>
          <div className="values">
            <span>
              <Icon name="code" size={18} />
              Clean, maintainable code
            </span>
            <span>
              <Icon name="devices" size={18} />
              Responsive by design
            </span>
            <span>
              <Icon name="sparkles" size={18} />
              Details that make a difference
            </span>
          </div>
          <a className="text-link" href="#experience">
            Explore my experience <Icon name="right" size={17} />
          </a>
          {profile.resume && (
            <Button href={profile.resume} external>
              Download resume
            </Button>
          )}
        </Reveal>
      </div>
    </section>
  );
}

export function Skills() {
  return <InteractiveSkills />;
}

export function Experience() {
  const timeline = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: timeline, offset: ["start 80%", "end 65%"] });
  const lineProgress = useSpring(scrollYProgress, { stiffness: 160, damping: 30 });
  return (
    <section id="experience" className="section wrap">
      <SectionTitle
        number="03"
        label="PROFESSIONAL JOURNEY"
        title={
          <>
            Learning by doing.
            <br />
            <em>Growing with teams.</em>
          </>
        }
      />
      <div className="experience-grid">
        <Reveal className="experience-aside">
          <Icon name="code" size={36} />
          <h3>
            Self-taught curiosity.
            <br />
            Professional experience.
          </h3>
          <p>
            From my first internship to building React interfaces with a remote
            team.
          </p>
          <span className="eyebrow">GUJARAT, INDIA ↗</span>
        </Reveal>
        <div className="timeline" ref={timeline}>
          <motion.span className="timeline-progress" aria-hidden="true" style={{ scaleY: reduce ? 1 : lineProgress }} />
          {experience.map((job, index) => (
            <Reveal
              key={job.role + job.company}
              delay={index * 0.1}
              className={`job ${job.current ? "current" : ""}`}
            >
              <span className="timeline-dot" />
              <div className="job-top">
                <span>{job.date}</span>
                {job.current && <span className="badge">CURRENT</span>}
              </div>
              <h3>{job.role}</h3>
              <p className="company">{job.company}</p>
              <p className="job-meta">{job.meta}</p>
              {job.details.length > 0 && (
                <ul>
                  {job.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
