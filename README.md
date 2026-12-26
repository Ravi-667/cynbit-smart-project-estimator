# Website proposal estimate | Calculation starter

An independent assessment exercise for the [Cynbit website development page](https://cynbit.in/website-development). This starter contains a price catalog, a TypeScript calculation module, a local demonstration and automated tests. The website UI, database, HTTP endpoints and deployment remain to be built. No data goes to Cynbit.

## Run locally

Extract the ZIP, open the folder containing this README and run the following with Node.js 24. No package installation, database or API key is needed.

```sh
node demo.mjs
node --test tests/estimate.test.mjs
```

On Windows, open that folder in VS Code, then choose Terminal > New Terminal. Run each command separately. The first example should show ₹12,998 in one-time work plus ₹999 per month. The second command runs 12 tests. Node 24.24.0 was used for the runtime checks. Run your app's type checker when integrating the TypeScript files.

## Integration

1. Copy the pricing folder into your app. Its explicit .ts import is for direct execution under Node. If your app uses extensionless TypeScript imports, change './catalog.ts' in estimate.ts to './catalog' in the app copy.
2. Use one selection object, including catalogVersion, for the browser preview and the API request. Keep extraPages separate from the seven other add-ons. Use care = 'none' for a project with no care plan.
3. Import estimate and call it with the selection. The default scenario is regular. To demonstrate the published launch scenario, call estimate(selection, 'offer') under a clearly marked demo setting. Only trusted server configuration should select an offer for a saved request. Calculate again on the server when saving.
4. Catch RequestError and return its status. Use 409 to refresh changed prices and 422 to ask the user to fix their selections. Treat malformed JSON separately. Do not persist failed requests. Keep a review step if the server result or offer eligibility differs.
5. For a demo database write, save a synthetic proposal with a generated reference, scenario, selection, full computed result, catalog version and timestamp. Store no real contact data. Confirm the app can handle a retry without duplicate rows.

Example request body for a proposed POST /api/estimate endpoint

```json
{
  "catalogVersion": "2026-12-26.1",
  "packageId": "business",
  "addonIds": ["landing"],
  "extraPages": 0,
  "care": "growth"
}
```

## Display contract

- All monetary output is integer paise. Divide by 100 only for display. Use Intl.NumberFormat with en-IN and INR.
- pricedWork describes the work with a published numeric rate. For fixed, show one amount. For range, show both endpoints. For from, show a lower bound only.
- If pending contains anything, label the number "Priced items only" and print every unresolved line beside it. A null amount means the price is unknown. It must never appear as free.
- monthlyPaise is separate. A plan has no effect on milestones. Show the 50/30/20 illustration only when illustrativeMilestonesPaise is present. Otherwise show percentages with a short explanation.
- The catalog is a snapshot from 26 December 2026. The advertised introductory rate depends on eligibility, the first 10 confirmed projects and a 31 January 2027 cutoff. The demo has no remaining-slot feed. Confirm availability, rates, time zone, tax treatment and the billing basis with Cynbit before any production use.

## Prototype assumptions

The sample split applies to fixed one-time work including fixed extras, before tax. Business Pro plus CMS and E-commerce plus gateway are flagged for review because scope might overlap. They are excluded from priced work pending clarification. Do not describe the existing site as charging twice. Domain registration, hosting and external service fees require separate confirmation where applicable. The 50-page input cap is a sample validation limit only. The module does not reserve slots, send inquiries, or process payments.

Use the test cases to verify your own design. In a final assessment report, distinguish test results on this module from any later interface, API or usability results.
