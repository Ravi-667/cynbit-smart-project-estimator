'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardList } from 'lucide-react';
import { packages } from '../pricing/catalog.ts';
import type { Scenario, Selection } from '../pricing/estimate.ts';
import { formatPrice, inr, type Estimate } from './estimate-summary';

type ProposalDetails = { projectName: string; requirements: string; contactName?: string; contactEmail?: string };
type Review = { body: ProposalDetails & { scenario: Scenario; selection: Selection }; quote: Estimate; key: string };
type Receipt = { reference: string; createdAt: string };

const blank = { projectName: '', requirements: '', contactName: '', contactEmail: '' };
const exampleEmail = /^[^\s@]+@example\.(com|net|org)$/i;

function orderedSelection(selection: Selection) {
  return { ...selection, addonIds: [...selection.addonIds].sort() };
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data?.error === 'string' ? data.error : 'The server could not complete the request. Please try again.');
  }
  return await response.json() as T;
}

export function ProposalForm({ selection, scenario }: { selection: Selection; scenario: Scenario }) {
  const [fields, setFields] = useState(blank);
  const [review, setReview] = useState<Review>();
  const [receipt, setReceipt] = useState<Receipt>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const moveFocus = useRef(false);
  const lastSubmission = useRef<{ payload: string; key: string } | undefined>(undefined);
  const stage = receipt ? 'complete' : review ? 'review' : 'edit';
  const selectionChanged = Boolean(review && (review.body.scenario !== scenario ||
    JSON.stringify(review.body.selection) !== JSON.stringify(orderedSelection(selection))));

  useEffect(() => {
    if (moveFocus.current) {
      heading.current?.focus();
      moveFocus.current = false;
    }
  }, [stage]);

  async function prepareReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setEmailError('');
    const projectName = fields.projectName.trim();
    const requirements = fields.requirements.trim();
    const contactName = fields.contactName.trim();
    const contactEmail = fields.contactEmail.trim();
    if (!projectName || !requirements) {
      setError('Enter a project name and requirements before reviewing.');
      return;
    }
    if (contactEmail && !exampleEmail.test(contactEmail)) {
      setEmailError('Use a fictional address at example.com, example.net, or example.org.');
      emailField.current?.focus();
      return;
    }
    const body = {
      projectName, requirements, contactName: contactName || undefined, contactEmail: contactEmail || undefined,
      scenario, selection: orderedSelection(selection),
    };
    setBusy(true);
    try {
      const response = await fetch(`/api/estimate?scenario=${scenario}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body.selection),
        signal: AbortSignal.timeout(12_000),
      });
      const quote = await readResponse<Estimate>(response);
      if (quote?.catalogVersion !== body.selection.catalogVersion || quote.scenario !== scenario ||
          !quote.pricedWork || !Array.isArray(quote.lines) || !Array.isArray(quote.pending)) {
        throw new Error('The estimate could not be confirmed. Please try again.');
      }
      const payload = JSON.stringify(body);
      if (lastSubmission.current?.payload !== payload) lastSubmission.current = { payload, key: crypto.randomUUID() };
      moveFocus.current = true;
      setReview({ body, quote, key: lastSubmission.current.key });
    } catch (problem) {
      setError(problem instanceof Error && problem.name === 'Error' ? problem.message : 'The estimate could not be checked. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!review || selectionChanged || busy) return;
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/proposals', {
        method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': review.key },
        body: JSON.stringify(review.body), signal: AbortSignal.timeout(12_000),
      });
      const saved = await readResponse<Receipt>(response);
      if (typeof saved?.reference !== 'string' || !saved.reference || typeof saved.createdAt !== 'string') {
        throw new Error('The proposal could not be confirmed. Retry to check the same submission.');
      }
      moveFocus.current = true;
      setReceipt(saved);
    } catch (problem) {
      setError(problem instanceof Error && problem.name === 'Error' ? problem.message : 'The proposal could not be confirmed. Retry to check the same submission.');
    } finally {
      setBusy(false);
    }
  }

  function edit() {
    moveFocus.current = true;
    setReview(undefined);
    setError('');
  }

  function reset() {
    lastSubmission.current = undefined;
    setReceipt(undefined);
    setFields(blank);
    edit();
  }

  const title = receipt ? 'Demo proposal saved' : review ? 'Review your proposal' : 'Prepare a demo proposal';
  return (
    <section id="proposal" className="panel config-panel proposal-panel" aria-labelledby="proposal-title" tabIndex={-1}>
      <div className="section-heading">
        <div className="section-icon">{receipt ? <CheckCircle2 size={19} aria-hidden="true" /> : <ClipboardList size={19} aria-hidden="true" />}</div>
        <div><h2 id="proposal-title" ref={heading} tabIndex={-1}>{title}</h2><p>Use fictional details for this independent assessment prototype.</p></div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {busy && <p className="sr-only" role="status">{review ? 'Saving demo proposal' : 'Checking your estimate'}</p>}
      {receipt ? <div className="receipt">
        <p>Your proposal was saved to the prototype database.</p>
        <p className="receipt-reference">Reference <strong>{receipt.reference}</strong></p>
        <button className="secondary-button" type="button" onClick={reset}>Start another proposal</button>
      </div> : review ? <>
        <dl className="review-list">
          <div><dt>Project</dt><dd>{review.body.projectName}</dd></div>
          <div><dt>Requirements</dt><dd className="review-requirements">{review.body.requirements}</dd></div>
          {review.body.contactName && <div><dt>Fictional contact</dt><dd>{review.body.contactName}</dd></div>}
          {review.body.contactEmail && <div><dt>Fictional email</dt><dd>{review.body.contactEmail}</dd></div>}
          <div><dt>Package</dt><dd>{packages[review.body.selection.packageId].name}</dd></div>
          <div><dt>Pricing scenario</dt><dd>{review.body.scenario === 'offer' ? 'Conditional launch demonstration' : 'Regular pricing'}</dd></div>
          <div><dt>One-time estimate{review.quote.pending.length ? ' (priced items only)' : ''}</dt><dd>{formatPrice(review.quote.pricedWork.kind, review.quote.pricedWork.minPaise, review.quote.pricedWork.maxPaise)}</dd></div>
          <div><dt>Monthly care</dt><dd>{review.quote.monthlyPaise ? `${inr(review.quote.monthlyPaise)} / month` : 'None selected'}</dd></div>
          <div><dt>Selected work</dt><dd><ul>{review.quote.lines.map((line) => <li key={line.name}>{line.name}</li>)}</ul></dd></div>
        </dl>
        {selectionChanged && <p className="form-error" role="alert">Your estimate changed. Return to editing and review the updated total before submitting.</p>}
        <div className="proposal-actions">
          <button className="secondary-button" type="button" disabled={busy} onClick={edit}>Back to editing</button>
          <button className="primary-button" type="button" onClick={submit} disabled={busy || selectionChanged}>{busy ? 'Saving proposal…' : error ? 'Retry demo submission' : 'Submit demo proposal'}</button>
        </div>
      </> : <form className="proposal-form" onSubmit={prepareReview}>
        <label htmlFor="project-name">Project name <span>(required)</span></label>
        <input id="project-name" required readOnly={busy} maxLength={100} placeholder="Example Studio website" value={fields.projectName} onChange={(event) => setFields({ ...fields, projectName: event.target.value })} />
        <label htmlFor="requirements">Project requirements <span>(required)</span></label>
        <textarea id="requirements" required readOnly={busy} rows={4} maxLength={2000} placeholder="Describe the website you want to build." value={fields.requirements} onChange={(event) => setFields({ ...fields, requirements: event.target.value })} />
        <div className="contact-fields">
          <div><label htmlFor="contact-name">Fictional contact name <span>(optional)</span></label>
            <input id="contact-name" autoComplete="off" readOnly={busy} maxLength={80} value={fields.contactName} onChange={(event) => setFields({ ...fields, contactName: event.target.value })} /></div>
          <div><label htmlFor="contact-email">Fictional email <span>(optional)</span></label>
            <input id="contact-email" ref={emailField} type="email" autoComplete="off" readOnly={busy} maxLength={254} placeholder="studio@example.com" value={fields.contactEmail} aria-invalid={Boolean(emailError)} aria-describedby={emailError ? 'email-error' : undefined} onChange={(event) => { setFields({ ...fields, contactEmail: event.target.value }); setEmailError(''); }} />
            {emailError && <p id="email-error" className="form-error" role="alert">{emailError}</p>}</div>
        </div>
        <div className="proposal-actions"><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Checking estimate…' : 'Review demo proposal'}</button></div>
      </form>}
    </section>
  );
}
