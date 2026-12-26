import { AlertTriangle, ArrowRight, ReceiptText } from 'lucide-react';
import type { estimate } from '../pricing/estimate.ts';

export type Estimate = ReturnType<typeof estimate>;
const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function inr(paise: number) {
  return formatter.format(paise / 100);
}

export function formatPrice(kind: string, minPaise: number, maxPaise: number | null) {
  if (kind === 'from') return `From ${inr(minPaise)}`;
  if (kind === 'range' && maxPaise !== null) return `${inr(minPaise)} – ${inr(maxPaise)}`;
  return inr(minPaise);
}

const milestones = [
  { id: 'confirmation', percent: '50%', name: 'Project confirmation' },
  { id: 'design', percent: '30%', name: 'Design approval' },
  { id: 'handover', percent: '20%', name: 'Before handover' },
] as const;

export function EstimateSummary({ quote }: { quote: Estimate }) {
  const { pricedWork, pending, lines, monthlyPaise, illustrativeMilestonesPaise } = quote;
  const total = formatPrice(pricedWork.kind, pricedWork.minPaise, pricedWork.maxPaise);
  return (
    <aside id="estimate" className="panel summary" aria-labelledby="estimate-title" tabIndex={-1}>
      <div className="summary-head">
        <div className="section-icon"><ReceiptText size={19} aria-hidden="true" /></div>
        <div><h2 id="estimate-title">Your estimate</h2><p>{quote.scenario === 'regular' ? 'Regular pricing' : 'Conditional launch demo'}</p></div>
      </div>
      <div className="summary-body">
        <div className="total-block" aria-live="polite" aria-atomic="true">
          <div><span>{pending.length ? 'One-time estimate (priced items only)' : 'One-time estimate'}</span><strong data-testid="estimate-total">{total}</strong></div>
          <div><span>Monthly care</span><strong data-testid="monthly-total">{monthlyPaise ? `${inr(monthlyPaise)} / mo` : 'None selected'}</strong></div>
        </div>
        <h3>Itemised costs</h3>
        <ul className="cost-lines">
          {lines.map((line) => (
            <li key={line.name}>
              <span>{line.kind === 'review' ? line.name.split(' may overlap')[0] : line.name}</span>
              <strong>{line.minPaise === null ? (line.kind === 'review' ? 'Scope review' : 'Custom quote') : formatPrice(line.kind, line.minPaise, line.maxPaise)}</strong>
            </li>
          ))}
        </ul>
        {pending.length > 0 && <div className="warning" role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <div><strong>Priced items only</strong><p>These items are excluded from the estimate while scope is reviewed.</p><ul>{pending.map((item) => <li key={item}>{item}</li>)}</ul></div>
        </div>}
        <h3>Payment milestones</h3>
        <ol className="milestones">
          {milestones.map(({ id, percent, name }) => (
            <li key={id}><span className="milestone-percent">{percent}</span><span>{name}</span>
              {illustrativeMilestonesPaise && <strong>{inr(illustrativeMilestonesPaise[id])}</strong>}
            </li>
          ))}
        </ol>
        {!illustrativeMilestonesPaise && <p className="summary-note">Amounts appear when all selected one-time items have a fixed price.</p>}
        <p className="summary-note">{quote.exclusions.join(' · ')}</p>
        <a className="primary-button proposal-link" href="#proposal">Prepare demo proposal <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
    </aside>
  );
}
