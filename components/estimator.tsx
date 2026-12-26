'use client';

import { useState, type ChangeEvent } from 'react';
import { Bolt, BriefcaseBusiness, Code2, HeartHandshake, LayoutTemplate, Minus, Plus, Puzzle, ShoppingBag } from 'lucide-react';
import { addons, carePlans, catalogVersion, extraPage, packages } from '../pricing/catalog.ts';
import { estimate, type Scenario, type Selection } from '../pricing/estimate.ts';
import { EstimateSummary, formatPrice, inr } from './estimate-summary';
import { ProposalForm } from './proposal-form';

const packageIds = Object.keys(packages) as Selection['packageId'][];
const addonIds = Object.keys(addons) as Selection['addonIds'];
const careIds = Object.keys(carePlans) as Selection['care'][];
const packageIcons = { launch: Bolt, business: BriefcaseBusiness, pro: LayoutTemplate, ecommerce: ShoppingBag, custom: Code2 };
const packageDescriptions = {
  launch: 'For a new business or a simple online presence.',
  business: 'For an established business with multiple services.',
  pro: 'For businesses that need standard content management.',
  ecommerce: 'For selling online with standard gateway setup.',
  custom: 'For workflows that need a tailored web application.',
};
const careNames = { none: 'No maintenance', basic: 'Basic Care', growth: 'Growth Care', priority: 'Priority Care' };
const overlaps = {
  pro: 'Standard CMS functionality is included. Additional CMS scope requires review.',
  ecommerce: 'Standard payment gateway functionality is included. Additional gateway scope requires review.',
};

export function Estimator({ launchAvailable }: { launchAvailable: boolean }) {
  const [selection, setSelection] = useState<Selection>({
    catalogVersion, packageId: 'business', addonIds: [], extraPages: 0, care: 'none',
  });
  const [scenario, setScenario] = useState<Scenario>('regular');
  const [pages, setPages] = useState('0');
  const quote = estimate(selection, scenario);
  const adjustPages = (count: number) => {
    setPages(String(count));
    setSelection((current) => ({ ...current, extraPages: count }));
  };

  function changePages(event: ChangeEvent<HTMLInputElement>) {
    const { value, valueAsNumber } = event.target;
    if (value === '') {
      adjustPages(0);
      setPages('');
    } else if (Number.isFinite(valueAsNumber)) {
      adjustPages(Math.min(50, Math.max(0, Math.trunc(valueAsNumber))));
    }
  }

  function toggleAddon(id: Selection['addonIds'][number]) {
    setSelection((current) => ({
      ...current,
      addonIds: current.addonIds.includes(id) ? current.addonIds.filter((item) => item !== id) : [...current.addonIds, id].sort(),
    }));
  }

  return (
    <div id="configure" className="frame estimator-grid" tabIndex={-1}>
      <div className="config-column">
        <section className="panel config-panel" aria-labelledby="packages-title">
          <div className="section-heading">
            <div className="section-icon"><LayoutTemplate size={19} aria-hidden="true" /></div>
            <div><h2 id="packages-title">Choose a package</h2><p>Pick the starting point for your website.</p></div>
          </div>
          {launchAvailable && <fieldset className="pricing-mode">
            <legend>Pricing scenario</legend>
            <div className="mode-options">
              <label><input type="radio" name="pricing" checked={scenario === 'regular'} onChange={() => setScenario('regular')} /><span>Regular pricing</span></label>
              <label><input type="radio" name="pricing" checked={scenario === 'offer'} onChange={() => setScenario('offer')} /><span>Conditional launch demo</span></label>
            </div>
            {scenario === 'offer' && <p className="offer-note">Historical offer illustration · First 10 confirmed projects or 31 January 2027, whichever came first. Eligibility and availability are unverified.</p>}
          </fieldset>}
          <fieldset className="package-grid">
            <legend className="sr-only">Website development package</legend>
            {packageIds.map((id) => {
              const item = packages[id];
              const Icon = packageIcons[id];
              return <label key={id} className="option-card package-card">
                <input type="radio" name="package" checked={selection.packageId === id} onChange={() => setSelection((current) => ({ ...current, packageId: id }))} />
                <span className="card-icon"><Icon size={17} aria-hidden="true" /></span>
                <span className="option-name">{item.name}</span>
                <span className="option-description">{packageDescriptions[id]}</span>
                <strong>{formatPrice(item.kind, item[scenario] * 100, null)}</strong>
              </label>;
            })}
          </fieldset>
        </section>
        <section className="panel config-panel" aria-labelledby="addons-title">
          <div className="section-heading">
            <div className="section-icon"><Puzzle size={19} aria-hidden="true" /></div>
            <div><h2 id="addons-title">Add to your scope</h2><p>Choose optional work and any additional pages.</p></div>
          </div>
          <div className="quantity-row">
            <div><label htmlFor="extra-pages" className="option-name">Additional pages</label><p id="page-price">{inr(extraPage.min * 100)} – {inr(extraPage.max * 100)} per page</p></div>
            <div className="stepper">
              <button type="button" disabled={selection.extraPages === 0} aria-label="Remove one additional page" onClick={() => adjustPages(selection.extraPages - 1)}><Minus size={16} aria-hidden="true" /></button>
              <input id="extra-pages" type="number" inputMode="numeric" min={0} max={50} step={1} value={pages} aria-describedby="page-price" onChange={changePages} onBlur={() => { if (!pages) setPages('0'); }} />
              <button type="button" disabled={selection.extraPages === 50} aria-label="Add one additional page" onClick={() => adjustPages(selection.extraPages + 1)}><Plus size={16} aria-hidden="true" /></button>
            </div>
          </div>
          <fieldset className="addon-grid">
            <legend className="sr-only">Optional add-ons</legend>
            {addonIds.map((id) => {
              const item = addons[id];
              const overlap = (selection.packageId === 'pro' && id === 'cms') || (selection.packageId === 'ecommerce' && id === 'gateway');
              return <label className="option-card addon-card" key={id}>
                <input type="checkbox" checked={selection.addonIds.includes(id)} onChange={() => toggleAddon(id)} />
                <span className="option-name">{item.name}</span>
                <span className="option-description">{overlap ? overlaps[selection.packageId as keyof typeof overlaps] : item.kind === 'quote' ? 'Custom quote' : formatPrice(item.kind, item.amount * 100, null)}</span>
              </label>;
            })}
          </fieldset>
        </section>
        <section className="panel config-panel" aria-labelledby="care-title">
          <div className="section-heading">
            <div className="section-icon"><HeartHandshake size={19} aria-hidden="true" /></div>
            <div><h2 id="care-title">Monthly maintenance</h2><p>Choose ongoing care if you need it.</p></div>
          </div>
          <fieldset className="care-grid">
            <legend className="sr-only">Maintenance plan</legend>
            {careIds.map((id) => <label className="option-card care-card" key={id}>
              <input type="radio" name="care" checked={selection.care === id} onChange={() => setSelection((current) => ({ ...current, care: id }))} />
              <span className="option-name">{careNames[id]}</span>
              <span className="option-description">{inr(carePlans[id] * 100)} / month</span>
            </label>)}
          </fieldset>
        </section>
        <ProposalForm selection={selection} scenario={scenario} />
      </div>
      <EstimateSummary quote={quote} />
      <div className="mobile-summary"><span><small>{quote.pending.length ? 'One-time · Priced items only' : 'One-time estimate'}</small><strong>{formatPrice(quote.pricedWork.kind, quote.pricedWork.minPaise, quote.pricedWork.maxPaise)}</strong></span><a href="#estimate">View estimate</a></div>
    </div>
  );
}
