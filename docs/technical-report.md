# Technical Role Assessment · Full Stack Developer Intern

Cynbit's Phase 2 challenge asks for one meaningful improvement to its website and a working prototype. This report documents an improvement to the website development proposal form. [Live prototype](https://cynbit-smart-project-estimator.vercel.app/) · [Source repository](https://github.com/Ravi-667/cynbit-smart-project-estimator)

## Problem statement and website analysis

**User perspective.** I selected Business Website, Landing page, and Growth Care on the public website development page. The summary showed the package at ₹17,999 regular or ₹9,999 with the introductory offer, listed Landing page, showed Growth Care at ₹999/month, and displayed the 50/30/20 payment percentages. The visitor still had to calculate the combined one-time amount and what each instalment would cost. The review ended at the on-page preview and did not submit an inquiry. [Cynbit website development page](https://cynbit.in/website-development)

**Developer perspective.** The visible selections have different pricing rules. Extra pages have a quantity-based range, some integrations have a minimum price, and advanced API integration requires a custom quote. Business Pro lists CMS integration, and E-commerce lists payment gateway integration. Those services also appear as optional add-ons, so a package change can affect whether the add-on should be included in the estimate. The analysis covers the public form and published scope. Cynbit's internal billing and implementation were outside the review. [Cynbit package and add-on listings](https://cynbit.in/website-development)

**Proposed improvement.** Add one itemised estimate to the proposal workflow. Update it as the visitor changes selections, show monthly care separately, calculate instalments for fixed work, and flag any item that needs a scope decision. A short review screen lets the visitor confirm the estimate before saving a fictional demo proposal.

## Technical stack choices

| Choice | Reason |
| --- | --- |
| Next.js App Router, React, and TypeScript | React handles selections and immediate price updates. Next.js Route Handlers support server-side review and submission in the same project. TypeScript keeps the catalog, amounts, and request shapes consistent. |
| Tailwind CSS, native form controls, and Lucide | The interface adapts to narrow viewports with native radio, checkbox, and keyboard behavior. Lucide provides the interface icons. |
| Strict selection parser and Zod | The server validates the catalog and selected items before calculating any amount. Zod validates proposal details and optional fictional contact information. |
| PostgreSQL on Neon with Prisma | A relational database preserves the accepted estimate and enforces uniqueness for submission retries. Prisma manages the schema, migration, and writes. |
| Vercel, Node.js tests, and Playwright | Vercel hosts the full app and API. Node tests check pricing and route behavior, HTTP integration tests check database effects, and Playwright checks the user flow across viewports. |

## Implementation

The browser previews an estimate with the shared pricing engine. The estimate route validates and recalculates it for the review screen. On submission, the proposal route validates and recalculates again, stores the pricing snapshot in Neon, and returns a reference. [Pricing engine](../pricing/estimate.ts) · [Estimate route](../app/api/estimate/route.ts) · [Proposal route](../app/api/proposals/route.ts) · [Database schema](../prisma/schema.prisma)

| Decision | Implementation |
| --- | --- |
| Shared pricing logic | The existing deterministic TypeScript estimator runs in the browser for immediate feedback and on the server for review and persistence. The supplied tests and demo still run directly under Node. |
| Price representation | The catalog stores published rupee rates. Calculated values use integer paise. Fixed amounts, ranges, lower bounds, and price-on-review lines retain their distinct meanings. Unknown amounts remain `null`. |
| Milestones | Confirmation and design amounts are rounded to paise. Handover receives the remainder so the three instalments add up to the subtotal. Including fixed add-ons in that split is a prototype assumption. |
| Pricing scenario | Regular pricing is the default. The launch toggle is a conditional illustration from a dated catalog. The server can disable that scenario and rejects outdated catalog versions. |
| Request validation | Request bodies are limited to 16 KiB. The selection parser rejects unknown or duplicate selections, client totals, invalid quantities, and obsolete versions. Zod validates the proposal envelope and fictional contact email. |
| Proposal review | The browser checks the current selection through the estimate endpoint before displaying the review. Changing the selection after review disables submission until the estimate is reviewed again. |
| Persistence | Prisma writes the verified selection and full pricing snapshot to PostgreSQL. A unique idempotency key with `INSERT … ON CONFLICT DO NOTHING` prevents duplicate rows. A hash of the validated request detects an attempt to reuse the key for different content. |
| Presentation | The estimator has native keyboard-operable controls, focus transitions in the proposal flow, a sticky desktop panel, and a mobile link to the complete estimate. The interface is styled independently with a teal-and-white palette. |

## Final quality assurance · 27 December 2026

Verification used Node.js 24.24.0 on Windows, Chromium through Playwright, and a fresh disposable PostgreSQL 19 beta database. I applied the checked-in migration and ran the browser and HTTP integration suites against the compiled production server. A second production instance exercised an unreachable database and disabled launch pricing.

| Issue reproduced during QA | Fix and verification |
| --- | --- |
| A NUL character in proposal requirements reached PostgreSQL and returned `500`. An unreachable database also returned a generic `500`. | Invalid text returns `422` before any database write. Valid Unicode and multiline requirements still pass. A database connection failure returns a safe, retryable `503`. |
| Editing proposal details while the estimate request was in progress could send the earlier text to review. The live preview and server review also reordered some add-ons. | Fields are read-only while the request is in progress. The browser now keeps the same add-on order in preview and review, and test responses missing estimate or receipt fields produce a recoverable error. |
| The skip link left keyboard focus on the document body, a fixed mobile toolbar could obscure the focused requirements field, and a partial total could appear without context in the mobile toolbar. | In-page links move focus to their destinations. Mobile focus scrolls above the toolbar, and partial totals are labelled at each estimate display. |

| Check | Observed result |
| --- | --- |
| `node demo.mjs` | All four scenarios printed successfully. |
| `npm ci` and database migration | A clean install generated the Prisma client. The migration applied to a fresh PostgreSQL database. |
| `npm run lint` and `npm run typecheck` | Both exited successfully. |
| `npm test` | 19 passed, including all 12 original tests. The original configuration loop checked 10,240 combinations. |
| `npm run test:integration` | 3 passed. Six concurrent HTTP submissions returned one reference and produced one PostgreSQL row. Reordering the same add-ons replayed that receipt. Changed data returned `409`. Invalid requests left no row. Disabled offer pricing and the storage-outage response were verified. |
| `npm run test:e2e` | 39 passed across desktop 1440 × 1000, tablet 768 × 1024, and mobile 390 × 844. The 320 × 600 keyboard case verified anchor focus, package radios, quantity and add-on controls, and focus visibility above the fixed toolbar. Tests exercised all five package choices and scenarios, all seven add-ons and the page quantity control, all four care plans, both overlaps, validation, review, successful saves, and retries. |
| `npm run build` | The Next.js production build completed and emitted all four API routes. The compiled app was started locally for browser tests and screenshots. |
| Source and dependencies | Scanned reachable Git history and tracked files for credential-bearing paths, private keys, token patterns, and credential-bearing URLs. The only expected connection credential is the placeholder in `.env.example`. Confirmed `.env` and `.env.local` are ignored. `npm audit` reported zero vulnerabilities at the time of the check. |

Under the conditional launch scenario, Business Website plus a landing page produced ₹12,998.00 one-time and Growth Care produced ₹999.00 per month. Payment amounts were ₹6,499.00, ₹3,899.40, and ₹2,599.60. Two extra pages produced ₹14,498.00–₹15,998.00 in priced work. Advanced API work stayed pending, and E-commerce plus gateway setup surfaced the overlap warning.

Production screenshots show the [desktop estimator](screenshots/estimator-desktop.png), [mobile estimate](screenshots/estimate-mobile.png), [mobile scope warning](screenshots/pending-scope-mobile.png), and [proposal review](screenshots/proposal-review.png).

## Hosted deployment verification

The Next.js app is deployed to Vercel and uses a pooled connection to Neon PostgreSQL. The Prisma migration was applied through a direct Neon connection, and `prisma migrate status` confirmed the schema was current. [Public assessment demo](https://cynbit-smart-project-estimator.vercel.app/)

The public homepage, package catalog, and add-on catalog returned HTTP `200` without a signed-in session. The hosted estimate endpoint and browser both showed ₹20,998.00 for regular pricing and ₹12,998.00 for the conditional launch scenario, with ₹999.00 per month in both cases, for Business Website plus Landing page and Growth Care. The browser also showed the three monetary instalments. Submitting the reviewed fictional proposal returned `201` and a visible receipt. Repeating the same request with the same idempotency key returned `200` and the same reference. During the assessment owner's hosted smoke test, the returned reference also matched the row in Neon's `Proposal` table.

## Limitations and future improvements

- The catalog is a dated snapshot. A production integration would need an approved catalog owner, a source of current rates and confirmed offer eligibility, and an agreed policy for taxes, add-on billing, and extra scope.
- The proposal form is for fictional projects. Its email check uses reserved example domains. Free-text fields depend on users following the fictional-data instruction. A customer-facing rollout would need authentication or abuse controls, retention rules, and handling for personal data.
- The full automated suite ran locally using Chromium with viewport and touch emulation. Hosted Vercel verification covered the public app, pricing APIs, and a saved demo proposal. Physical devices, other browser engines, and a formal accessibility audit remain outside the verified scope.
- A clean install warns that ESLint 9 is deprecated. The current Next.js lint stack still includes plugins that declare support through ESLint 9. Linting passed with the locked versions.
- This assessment did not measure production performance, conversion, or proposal turnaround. A follow-up could measure completion rates and scope clarification requests with approved instrumentation.
