# Technical assessment report

## Website analysis

I reviewed the public website development page on 27 December 2026 and compared its proposal summary with the workflow recorded in the assessment brief. The public page lists the five packages, individual add-on prices, care rates, and payment percentages. The Business Website summary showed the regular and introductory package prices and the 50%, 30%, and 20% milestones. In the workflow supplied with the assessment, selecting add-ons and care did not produce a combined one-time total or monetary payment instalments. The review used the public page without submitting an inquiry. [Cynbit website development page](https://cynbit.in/website-development)

The Business Pro package lists CMS integration, and the E-commerce Website package lists a payment gateway. Similar work is also listed among optional services. This creates a scope question when both are selected. The prototype explains the inclusion and keeps the optional line pending until the extra work can be clarified. [Cynbit package and add-on listings](https://cynbit.in/website-development)

## Implementation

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

## Verification results

Verification used Node.js 24.24.0 on Windows, Chromium through Playwright, and a disposable local PostgreSQL 19 beta instance. The browser and integration suites passed against the compiled production server.

| Check | Observed result |
| --- | --- |
| `node demo.mjs` | All four scenarios printed successfully. |
| `npm run lint` and `npm run typecheck` | Both exited successfully. |
| `npm test` | 17 passed, including all 12 original tests. The original configuration loop checked 10,240 combinations. |
| `npm run test:integration` | 1 passed. Six concurrent HTTP submissions returned one reference and produced one PostgreSQL row. Reusing the key with changed data returned `409`. |
| `npm run test:e2e` | 18 passed across desktop 1440 × 1000, tablet 768 × 1024, and mobile 390 × 844. Coverage includes keyboard navigation, quote-only and overlap states, form validation, re-review after edits, real persistence, and a lost-response retry. |
| `npm run build` | The Next.js production build completed and emitted all four API routes. The compiled app was started locally for browser tests and screenshots. |

Under the conditional launch scenario, Business Website plus a landing page produced ₹12,998.00 one-time and Growth Care produced ₹999.00 per month. Payment amounts were ₹6,499.00, ₹3,899.40, and ₹2,599.60. Two extra pages produced ₹14,498.00–₹15,998.00 in priced work. Advanced API work stayed pending, and E-commerce plus gateway setup surfaced the overlap warning.

## Limitations and future improvements

- The catalog is a dated snapshot. A production integration would need an approved catalog owner, a source of current rates and confirmed offer eligibility, and an agreed policy for taxes, add-on billing, and extra scope.
- The proposal form is for fictional projects. Its email check uses reserved example domains. Free-text fields depend on users following the fictional-data instruction. A customer-facing rollout would need authentication or abuse controls, retention rules, and handling for personal data.
- Browser tests used Chromium with viewport and touch emulation. The verification did not include physical devices, other browser engines, a formal accessibility audit, or a deployed Vercel instance.
- This assessment did not measure production performance, conversion, or proposal turnaround. A follow-up could measure completion rates and scope clarification requests with approved instrumentation.
