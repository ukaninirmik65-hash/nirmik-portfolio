import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Sun,
  Moon,
  Menu,
  X,
  MapPin,
  Code2,
  MonitorSmartphone,
  PanelsTopLeft,
  UserRound,
  Figma,
  Sparkles,
  Bug,
  Github,
  Linkedin,
  Instagram,
  Mail,
  MessageCircle,
  Braces,
  Check,
  Plus,
  ChevronDown,
  Copy,
} from "lucide-react";
import {
  SiReact,
  SiHtml5,
  SiCss,
  SiJavascript,
  SiTypescript,
  SiNextdotjs,
  SiTailwindcss,
  SiBootstrap,
  SiGit,
  SiGithub,
  SiFreelancer,
} from "react-icons/si";
import { socialLinks } from "../data/portfolio.js";

const icons = {
  arrow: ArrowUpRight,
  right: ArrowRight,
  down: ArrowDown,
  sun: Sun,
  moon: Moon,
  menu: Menu,
  close: X,
  location: MapPin,
  code: Code2,
  devices: MonitorSmartphone,
  layout: PanelsTopLeft,
  person: UserRound,
  figma: Figma,
  sparkles: Sparkles,
  bug: Bug,
  github: Github,
  linkedin: Linkedin,
  instagram: Instagram,
  mail: Mail,
  message: MessageCircle,
  api: Braces,
  check: Check,
  plus: Plus,
  chevron: ChevronDown,
  copy: Copy,
  react: SiReact,
  html: SiHtml5,
  css: SiCss,
  javascript: SiJavascript,
  typescript: SiTypescript,
  next: SiNextdotjs,
  tailwind: SiTailwindcss,
  bootstrap: SiBootstrap,
  git: SiGit,
  githubBrand: SiGithub,
  freelancer: SiFreelancer,
};
export function Icon({ name, size = 20, ...props }) {
  const Component = icons[name] || Code2;
  return <Component aria-hidden="true" size={size} {...props} />;
}
export function Reveal({ children, className = "", delay = 0, distance = 28, scale = 1, stagger = false }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      variants={{ hidden: { opacity: 0, y: distance, scale }, visible: { opacity: 1, y: 0, scale: 1, transition: { staggerChildren: reduce || !stagger ? 0 : 0.1 } } }}
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
export function RevealText({ children, ...props }) {
  const reduce = useReducedMotion();
  return <motion.p {...props} variants={{ hidden: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 20 }, visible: { opacity: 1, y: 0 } }} transition={{ duration: reduce ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.p>;
}
export function KineticHeading({ lines, id }) {
  const reduce = useReducedMotion();
  return (
    <h2 id={id} className="kinetic-heading">
      {lines.map((line, index) => (
        <span className="kinetic-line" key={index}>
          <motion.span
            initial={reduce ? false : { y: "110%" }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{
              duration: reduce ? 0 : 0.7,
              delay: reduce ? 0 : index * 0.085,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </h2>
  );
}
export function SectionTitle({ number, label, title, description, lines }) {
  if (lines) {
    return (
      <div className="section-title">
        <Reveal>
          <p className="eyebrow">
            <span>{number} /</span>
            {label}
          </p>
        </Reveal>
        <div className="section-title-row">
          <KineticHeading lines={lines} />
          {description && (
            <Reveal delay={0.1}>
              <p>{description}</p>
            </Reveal>
          )}
        </div>
      </div>
    );
  }
  return (
    <Reveal className="section-title">
      <p className="eyebrow">
        <span>{number} /</span>
        {label}
      </p>
      <div className="section-title-row">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
    </Reveal>
  );
}
export function Button({
  href,
  children,
  secondary = false,
  external = false,
  className = "",
  ...props
}) {
  return (
    <a
      className={`button ${secondary ? "button-secondary" : ""} ${className}`}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {children}
      <Icon name="arrow" size={18} />
    </a>
  );
}
export function Socials({ compact = false }) {
  return (
    <div className={`socials ${compact ? "compact" : ""}`}>
      {socialLinks.map((link) => (
        <a
          key={link.name}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${link.name} (opens in a new tab)`}
        >
          <Icon name={link.icon} size={18} />
          {!compact && link.name}
        </a>
      ))}
    </div>
  );
}
