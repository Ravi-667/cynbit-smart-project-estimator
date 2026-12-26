# Cynbit Smart Website Cost Estimator & Proposal System

An independent full-stack technical assessment prototype for estimating website development costs and saving fictional proposals. Choose a package, configure add-ons and care, and review a server-validated estimate before submitting a demo proposal.

## The problem

The reference workflow displays package prices, selected add-ons, a care plan, and payment percentages. In the workflow described by the assessment, it leaves the combined one-time estimate and payment amounts for the visitor to calculate. Some optional integration work can also overlap with standard package scope. [Cynbit website development page](https://cynbit.in/website-development)

The prototype calculates fixed totals, ranges, and starting amounts, keeps quote-only and overlapping work visible for review, and reports monthly care separately. It shows the 50/30/20 payment amounts when all one-time work is fixed and priced. Estimates exclude applicable GST, domain and hosting unless agreed, and external fees. The milestone illustration applies to fixed add-ons as well as the fixed package.

## Screenshots

![Desktop estimator showing Business Website, landing page and Growth Care under the conditional launch demonstration](docs/screenshots/estimator-desktop.png)

| Mobile estimate | Mobile scope warning | Proposal review |
| --- | --- | --- |
| ![Mobile itemised estimate and payment milestones](docs/screenshots/estimate-mobile.png) | ![Mobile estimate marked as priced items only, with CMS overlap and API work pending](docs/screenshots/pending-scope-mobile.png) | ![Proposal review with fictional project details and a server-validated total](docs/screenshots/proposal-review.png) |

## Run locally

Use Node.js 24 and a PostgreSQL database. For a local instance, create a database named `cynbit_estimator` using `createdb -U postgres cynbit_estimator` or your PostgreSQL administration tool. Set the actual development connection in `.env`. Use a dedicated test database because browser and integration tests write fictional proposals.

```sh
npm ci
cp .env.example .env
# Edit DATABASE_URL in .env for your PostgreSQL instance.
npm run db:migrate
npm run dev
```

In Windows PowerShell, use `Copy-Item .env.example .env`. If PowerShell blocks `npm.ps1`, use `npm.cmd` in place of `npm`. Open `http://localhost:3000`. For a local production run, use `npm run build` followed by `npm start` with the same environment and migrated database. Stop the dev server first or give the production server a different port with `npm start -- --port 3001`.

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Server-only PostgreSQL connection string. Required for migrations and proposal submissions. |
| `ENABLE_LAUNCH_DEMO` | Set to `false` to hide and reject the conditional launch demonstration. The initial estimator selection always uses regular prices. |

The launch catalog comes from a 26 December 2026 snapshot. The published introductory offer was limited to the first 10 confirmed projects or 31 January 2027, whichever came first. The prototype has no eligibility or slot availability feed. It saves proposals to its own database and sends no data to Cynbit.

## Architecture and data

Next.js App Router and React render the interface, with TypeScript, Tailwind CSS, and Lucide icons. The browser uses the same pure TypeScript estimator as the server for an immediate preview. Route handlers validate inputs and independently calculate the estimate again for review or submission. PostgreSQL and Prisma store the proposal. Zod validates proposal details, while the original strict selection parser validates the pricing input.

The `Proposal` table stores a UUID reference, a unique UUID idempotency key, a hash of the validated request, project requirements, optional fictional contact fields, package and add-on selections, extra-page quantity, care plan, pricing scenario, price snapshot, pending items, catalog version, and creation timestamp. The migration is checked in. Successful responses return only the receipt fields.

## API

| Method and route | Contract |
| --- | --- |
| `GET /api/packages` | Returns catalog version, currency, packages, maintenance rates, and launch-demo availability. Catalog rates are in INR. |
| `GET /api/addons` | Returns catalog version, add-on types and rates, and the additional-page unit range in INR. |
| `POST /api/estimate` | Takes the selection object below as JSON. Omit the `scenario` query parameter for regular pricing or use `?scenario=offer` for the conditional demonstration. Returns the one-time estimate, monthly amount, line items, pending items, milestone amounts when eligible, and exclusions. Calculated amounts are integer paise. |
| `POST /api/proposals` | Takes `selection`, `projectName`, `requirements`, and optional `scenario`, `contactName`, and `contactEmail` as JSON. Requires a UUID `Idempotency-Key` header. Returns `201` with a reference on creation and `200` with the same reference for a matching retry. |

Example estimate request body

```json
{
  "catalogVersion": "2026-12-26.1",
  "packageId": "business",
  "addonIds": ["landing"],
  "extraPages": 0,
  "care": "growth"
}
```

For a proposal, put that object under `selection`. `contactEmail` accepts fictional addresses at `example.com`, `example.net`, and `example.org`. Reuse the same key when retrying the same payload. A different payload under an existing key or a stale catalog version returns `409`. Malformed JSON returns `400`, oversized bodies `413`, unsupported content types `415`, invalid input `422`, and missing or unreachable proposal storage `503`.

## Verification

```sh
node demo.mjs
node --test tests/estimate.test.mjs
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run build
# In a separate terminal, run npm start against the migrated test database.
npm run test:integration
npm run test:e2e
```

Point `DATABASE_URL` at the same migrated test database for the app and integration suite. Both the integration suite and Playwright accept `TEST_BASE_URL` for an app on a different port. Playwright starts the dev server if no external URL is set and the default port is free. To run the outage case, set `TEST_UNAVAILABLE_BASE_URL` to a second instance of the app with `ENABLE_LAUNCH_DEMO=false` and an intentionally unreachable local `DATABASE_URL`, such as `postgresql://postgres@127.0.0.1:1/postgres`. Without that second instance, the outage case is skipped.

Final local QA passed the production build, lint, TypeScript, 19 Node tests, 3 HTTP/PostgreSQL integration tests, and 39 Chromium browser tests. The browser matrix covered desktop, tablet, and mobile, including a 320 px keyboard check. The [technical report](docs/technical-report.md) records the fixes, test scope, and limitations.

## Deploy on Vercel

1. Import the GitHub repository as a Next.js project. Use Node.js 24 and the default Next.js output settings.
2. Set `DATABASE_URL` in the selected Vercel environments using a dedicated PostgreSQL database. Use a provider-managed pooled URL for the application when available. Set `ENABLE_LAUNCH_DEMO=false` if only regular prices should be shown.
3. Apply the migration with `npm run db:migrate` from a trusted environment that can reach the selected database. Use the provider’s direct migration URL for that command if required.
4. Build with `npm run build`. Installation generates the Prisma client. After deployment, use a fictional proposal to verify the connection and retry behavior.

[Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Prisma guide for Next.js](https://www.prisma.io/docs/guides/frameworks/nextjs)
