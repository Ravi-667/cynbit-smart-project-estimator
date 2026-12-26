import { Calculator, ChevronDown, CircleHelp } from 'lucide-react';
import { Estimator } from '../components/estimator';
import { launchDemoEnabled } from '../server/pricing';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#configure">Skip to estimator</a>
      <header className="nav">
        <div className="frame nav-inner">
          <div className="brand"><span className="brand-icon"><Calculator size={20} aria-hidden="true" /></span>Cynbit Estimator</div>
          <a href="#pricing-notes" className="nav-link"><CircleHelp size={16} aria-hidden="true" /> Pricing notes</a>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="frame hero-inner">
            <p className="hero-label">Independent technical assessment</p>
            <h1>Website Cost Estimator</h1>
            <p className="hero-description">Choose a development package, add the work you need, and see your budget and payment milestones update as you go.</p>
            <a href="#configure" className="hero-link">Configure your estimate <ChevronDown size={16} aria-hidden="true" /></a>
          </div>
        </section>
        <Estimator launchAvailable={launchDemoEnabled()} />
        <section id="pricing-notes" className="frame pricing-notes" aria-labelledby="pricing-notes-title" tabIndex={-1}>
          <h2 id="pricing-notes-title">Pricing notes</h2>
          <p>The catalog is based on the published rates from 26 December 2026. The introductory offer was limited to the first 10 confirmed projects or 31 January 2027, whichever came first. This demo cannot verify availability or eligibility.</p>
          <p>Estimates exclude applicable GST, domain and hosting unless agreed, and third-party or transaction fees. The prototype applies the milestone percentages to the fixed package and fixed add-ons before tax.</p>
        </section>
      </main>
      <footer className="footer"><div className="frame">Independent assessment prototype · No data is sent to Cynbit.</div></footer>
    </>
  );
}
