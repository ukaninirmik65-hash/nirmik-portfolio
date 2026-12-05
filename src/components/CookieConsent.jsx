import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShieldCheck, X } from "lucide-react";
import { consentChoices } from "../utils/consent.js";
import "../styles/entry-privacy.css";

export default function CookieConsent({
  consent,
  onChoose,
  openRequest,
  privacyRequest,
}) {
  const [mode, setMode] = useState(consent ? "closed" : "notice");
  const [draft, setDraft] = useState(consent || { ...consentChoices.rejected });
  const title = useRef(null);
  const returnFocus = useRef(null);
  const reduce = useReducedMotion();
  const open = (next) => {
    returnFocus.current = document.activeElement;
    setDraft(consent || { ...consentChoices.rejected });
    setMode(next);
  };
  useEffect(() => {
    if (openRequest > 0) open("settings");
  }, [openRequest]);
  useEffect(() => {
    if (privacyRequest > 0) open("policy");
  }, [privacyRequest]);
  useEffect(() => {
    if (mode === "settings" || mode === "policy") title.current?.focus();
  }, [mode]);
  const close = () => {
    setMode(consent ? "closed" : "notice");
    returnFocus.current?.focus?.({ preventScroll: true });
  };
  const choose = (choice) => {
    onChoose(choice);
    setMode("closed");
    returnFocus.current?.focus?.({ preventScroll: true });
  };
  const settings = mode === "settings",
    policy = mode === "policy";
  return (
    <AnimatePresence>
      {mode !== "closed" && (
        <motion.aside
          className="privacy-banner"
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-consent-title"
          aria-describedby="cookie-consent-description"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : 8 }}
          transition={{ duration: reduce ? 0 : 0.2 }}
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <div className="privacy-heading">
            <ShieldCheck size={25} aria-hidden="true" />
            <h2 ref={title} tabIndex={-1} id="cookie-consent-title">
              {policy
                ? "Privacy policy"
                : settings
                  ? "Privacy preferences"
                  : "Your privacy matters."}
            </h2>
            {(settings || policy || consent) && (
              <button
                type="button"
                className="privacy-close"
                aria-label="Close privacy panel"
                onClick={close}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <p id="cookie-consent-description">
            {policy
              ? "How this portfolio handles your information."
              : "Essential storage remembers your privacy choice. Choose whether to save your preferences and help improve this portfolio with anonymous usage insights."}
          </p>
          {policy ? (
            <div className="privacy-policy-copy">
              <p>
                <strong>Essential storage.</strong> Your privacy decision is
                saved locally so you are not asked on every visit. Contact
                drafts stay in memory while this page is open.
              </p>
              <p>
                <strong>Optional preferences.</strong> When enabled, your theme
                and developer-cursor choice are saved on this device. Otherwise
                they work only for the current page session.
              </p>
              <p>
                <strong>Optional analytics.</strong> With permission, Vercel
                Analytics and Speed Insights measure visits and performance.
                Google Analytics runs only when configured. These services may
                process device and visit information. No marketing category is
                used.
              </p>
              <p>
                <strong>Contact requests.</strong> Submitting the inquiry form
                sends the details you enter to Web3Forms to deliver your
                message. Email and WhatsApp links open their respective services
                only when selected.
              </p>
              <p>
                Change or withdraw optional consent anytime in Cookie Settings.
                Withdrawal stops future analytics events and removes saved
                preferences and accessible Google Analytics cookies. It does not
                erase information already sent to a provider.
              </p>
              <p>
                For questions, contact{" "}
                <a href="mailto:ukaninirmik65@gmail.com">
                  ukaninirmik65@gmail.com
                </a>
                .
              </p>
              <button
                type="button"
                className="privacy-link"
                onClick={() => open("settings")}
              >
                Cookie Settings
              </button>
            </div>
          ) : (
            <>
              {settings && (
                <div className="privacy-options">
                  <div className="privacy-option">
                    <div>
                      <strong>Essential</strong>
                      <span>Remembering your privacy decision.</span>
                    </div>
                    <span className="privacy-always">Always active</span>
                  </div>
                  <label className="privacy-option">
                    <div>
                      <strong>Preferences</strong>
                      <span>Save theme and cursor choices on this device.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.preferences}
                      onChange={(event) =>
                        setDraft((value) => ({
                          ...value,
                          preferences: event.target.checked,
                        }))
                      }
                    />
                  </label>
                  <label className="privacy-option">
                    <div>
                      <strong>Analytics</strong>
                      <span>Understand visits and website performance.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.analytics}
                      onChange={(event) =>
                        setDraft((value) => ({
                          ...value,
                          analytics: event.target.checked,
                        }))
                      }
                    />
                  </label>
                </div>
              )}
              <div className="privacy-actions">
                <button
                  type="button"
                  onClick={() => choose(consentChoices.accepted)}
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={() => choose(consentChoices.rejected)}
                >
                  Reject Optional
                </button>
              </div>
              {settings ? (
                <button
                  type="button"
                  className="privacy-save"
                  onClick={() => choose(draft)}
                >
                  Save Preferences
                </button>
              ) : (
                <button
                  type="button"
                  className="privacy-link"
                  onClick={() => open("settings")}
                >
                  Customize Preferences
                </button>
              )}
              <button
                type="button"
                className="privacy-link privacy-policy-link"
                onClick={() => open("policy")}
              >
                Privacy Policy
              </button>
            </>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
