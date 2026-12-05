import { Reveal, SectionTitle } from "../components/UI.jsx";
import PortfolioTerminal from "../components/lab/PortfolioTerminal.jsx";
import NULogo3D from "../components/three/NULogo3D.jsx";
import "../styles/developer-lab.css";

export default function DeveloperLab({ onThemeChange }) {
  return <section id="developer-lab" className="section developer-lab" aria-labelledby="developer-lab-title">
    <div className="wrap">
      <SectionTitle number="LAB" label="DEVELOPER LAB" title={<><span id="developer-lab-title">A little curiosity.</span><br /><em>A lot of possibility.</em></>} description="Explore the work behind the website through a small, interactive portfolio terminal." />
      <Reveal className="lab-introduction" scale={0.98}>
        <div><p className="lab-kicker">BUILT TO BE EXPLORED</p><h3>Go on. Try something.</h3><p>Get to know my projects, skills and experience. Type help to get started.</p></div>
        <div className="lab-logo-preview"><NULogo3D /></div>
      </Reveal>
      <Reveal delay={0.1} scale={0.98}><PortfolioTerminal onThemeChange={onThemeChange} /></Reveal>
    </div>
  </section>;
}
