import BrandLogo from "./components/BrandLogo.jsx";
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  MotionConfig,
  AnimatePresence,
  motion,
  useScroll,
  useReducedMotion,
  useSpring,
  useInView,
} from "motion/react";
import Header from "./components/Header.jsx";
import { Icon } from "./components/UI.jsx";
import { navigation } from "./data/portfolio.js";
import {
  Hero,
  About,
  Skills,
  Experience,
} from "./sections/Introduction.jsx";
import Projects from "./sections/Projects.jsx";
import { Services, Process, FAQ } from "./sections/Services.jsx";
import Contact from "./sections/Contact.jsx";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import GoogleAnalytics, { revokeGoogleAnalytics } from "./components/GoogleAnalytics.jsx";
import CookieConsent from "./components/CookieConsent.jsx";
import useCookieConsent from "./hooks/useCookieConsent.js";
import { filterAnalyticsEvent } from "./utils/consent.js";
import LoadingScreen from "./components/LoadingScreen.jsx";
import { setThemePreference } from "./hooks/useTheme.js";

const DeveloperLab = lazy(() => import("./sections/DeveloperLab.jsx"));

class LabBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="section wrap"><h2>Developer Lab</h2><p>The workspace could not load. Your portfolio and contact links are still available.</p><button className="button" type="button" onClick={() => window.location.reload()}>Reload workspace</button></div> : this.props.children;
  }
}

function DeferredLab() {
  const root = useRef(null);
  const entered = useInView(root, { once: true, margin: "300px" });
  const [requested, setRequested] = useState(false);
  const placeholder = <div className="section wrap"><h2>Developer Lab</h2><p>Explore the portfolio terminal.</p><button className="button" type="button" onClick={() => setRequested(true)}>Open Developer Lab</button></div>;
  return <div id="lab" ref={root} style={{ minHeight: 650 }}><LabBoundary>{entered || requested ? <Suspense fallback={placeholder}><DeveloperLab onThemeChange={setThemePreference} /></Suspense> : placeholder}</LabBoundary></div>;
}

function Progress() {
  const { scrollYProgress } = useScroll();
  const spring = useSpring(scrollYProgress, { stiffness: 150, damping: 30 });
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="scroll-progress"
      aria-hidden="true"
      style={{ scaleX: reduce ? scrollYProgress : spring }}
    />
  );
}
export default function App() {
  const [loading, setLoading] = useState(true);
  const finishLoading = useCallback(() => setLoading(false), []);
  const [service, setService] = useState("");
  const [contactRequest, setContactRequest] = useState(0);
  const [consent, chooseConsent] = useCookieConsent();
  const [cookieSettingsRequest, setCookieSettingsRequest] = useState(0);
  const [privacyRequest, setPrivacyRequest] = useState(0);
  const analyticsAllowed = consent?.analytics === true;
  useEffect(() => {
    if (!analyticsAllowed) revokeGoogleAnalytics();
  }, [analyticsAllowed]);
  const discussService = (value) => {
    setService(value);
    setContactRequest((request) => request + 1);
  };
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{loading && <LoadingScreen onComplete={finishLoading} />}</AnimatePresence>
      {analyticsAllowed && <Analytics beforeSend={filterAnalyticsEvent} />}
      {analyticsAllowed && <SpeedInsights beforeSend={filterAnalyticsEvent} />}
      {analyticsAllowed && <GoogleAnalytics />}
      <div inert={loading ? true : undefined}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Progress />
      <Header />
      <main id="main">
        <Hero ready={!loading} />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <DeferredLab />
        <Services onSelect={discussService} />
        <Process />
        <FAQ />
        <Contact
          service={service}
          onServiceChange={setService}
          request={contactRequest}
        />
      </main>
      <footer className="footer wrap">
        <div className="footer-top">
          <a className="wordmark" href="#home" aria-label="Nirmik Ukani home">
            <BrandLogo />
          </a>
          <p>
            Thoughtful interfaces.
            <br />
            Built with intention.
          </p>
          <a href="#home" className="text-link">
            Back to top <Icon name="arrow" size={17} />
          </a>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          {navigation.map((link) => (
            <a href={`#${link.id}`} key={link.id}>
              {link.name}
            </a>
          ))}
        </nav>
        <div className="footer-bottom">
          <button type="button" className="footer-cookie-settings" onClick={() => setPrivacyRequest((value) => value + 1)}>Privacy Policy</button>
          <button
            type="button"
            className="footer-cookie-settings"
            onClick={() => setCookieSettingsRequest((value) => value + 1)}
          >
            Cookie settings
          </button>
          <span>© {new Date().getFullYear()} Nirmik Ukani</span>
          <span>Gujarat, India · Built with React</span>
        </div>
      </footer>
      </div>
      {!loading &&
      <CookieConsent
        consent={consent}
        onChoose={chooseConsent}
        openRequest={cookieSettingsRequest}
        privacyRequest={privacyRequest}
      />
      }
    </MotionConfig>
  );
}
