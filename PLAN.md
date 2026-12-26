# Implementation plan

Create the public GitHub repository first. Stage the files for each unit, run its checks, commit it separately, and push it before starting the next unit.

| Unit | Deliverable and checks |
| --- | --- |
| 1. Baseline | Record the starter and this plan. Run the demo and supplied pricing tests. |
| 2. App foundation | Set up Next.js App Router, React, TypeScript, Tailwind, Lucide and linting. Verify the app builds while the starter commands still run. |
| 3. Catalog and estimates | Add catalog and estimate routes. Reuse the starter calculation and strict selection validation. Test valid requests, malformed input, stale catalogs and the conditional launch examples. |
| 4. Proposal persistence | Add PostgreSQL, the Prisma schema and migration, and the proposal endpoint. Recalculate server-side and verify that retries, concurrent requests and conflicting uses of an idempotency key behave correctly. |
| 5. Estimator interface | Build the responsive package, add-on and care controls with an itemised estimate, overlap warnings and milestone amounts. Verify keyboard use and desktop, tablet and mobile layouts. |
| 6. Proposal workflow | Add the form, review and confirmation screens. Exercise validation, submission, retries and recovery in Playwright. |
| 7. Documentation and release checks | Add setup, schema and API documentation, screenshots, deployment steps and the technical report. Run lint, type checking, all tests and the production build. |

Default to regular pricing. Label the launch scenario as a historical offer demonstration whose eligibility and availability are unverified. Store fictional demo proposals in the prototype database and keep credentials out of Git.
