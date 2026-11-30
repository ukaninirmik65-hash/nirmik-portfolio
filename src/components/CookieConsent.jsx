import { useEffect, useState } from "react";

export default function CookieConsent({ consent, onChoose, openRequest }) {
  const [mode, setMode] = useState(consent ? "closed" : "notice");
  useEffect(() => { if (openRequest > 0) setMode("settings"); }, [openRequest]);
  const choose = (choice) => { onChoose(choice); setMode("closed"); };
  if (mode === "closed") return null;
  const settings = mode === "settings";
  return (
    <aside className="cookie-consent" aria-labelledby="cookie-consent-title" aria-describedby="cookie-consent-description" role="dialog">
      <div className="cookie-consent__copy">
        <p className="eyebrow"><span>PRIVACY /</span> COOKIE PREFERENCES</p>
        <h2 id="cookie-consent-title">{settings ? "Cookie settings" : "Your privacy, your choice."}</h2>
        <p id="cookie-consent-description">{settings ? "Essential preferences keep the site working. Analytics and performance insights help improve this portfolio." : "This portfolio uses essential local preferences and, with your approval, analytics to understand visits and improve performance."}</p>
      </div>
      {settings && <div className="cookie-consent__setting"><div><strong>Essential preferences</strong><span>Theme and accessibility choices. Always active.</span></div><span className="cookie-consent__always">Always on</span></div>}
      <div className="cookie-consent__actions">
        <button type="button" className="button" onClick={() => choose("accepted")}>Accept all</button>
        <button type="button" className="button button-secondary" onClick={() => choose("rejected")}>Reject non-essential</button>
        {!settings && <button type="button" className="cookie-consent__text-button" onClick={() => setMode("settings")}>Cookie settings</button>}
      </div>
    </aside>
  );
}
