import { expect, test, type Page } from '@playwright/test';

async function fillProposal(page: Page) {
  await page.goto('/#proposal');
  await page.getByLabel(/Project name/).fill('Fictional Studio website');
  await page.getByLabel(/Project requirements/).fill('A website with a services page and fictional contact details.');
}

test('reviews a server estimate, saves a proposal, and can start another', async ({ page }) => {
  await fillProposal(page);
  await page.getByLabel(/Fictional email/).fill('studio@example.com');
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await expect(page.getByRole('heading', { name: 'Review your proposal' })).toBeFocused();
  const review = page.getByRole('region', { name: 'Review your proposal' });
  await expect(review).toContainText('Fictional Studio website');
  await expect(review).toContainText('₹17,999.00');
  await page.getByRole('button', { name: 'Submit demo proposal' }).click();
  await expect(page.getByRole('heading', { name: 'Demo proposal saved' })).toBeFocused();
  await expect(page.locator('.receipt-reference strong')).toHaveText(/^[a-f0-9-]{36}$/);
  await page.getByRole('button', { name: 'Start another proposal' }).click();
  await expect(page.getByLabel(/Project name/)).toHaveValue('');
});

test('validates fictional contacts and blocks submission when the reviewed selection changes', async ({ page }) => {
  await fillProposal(page);
  await page.getByLabel(/Fictional email/).fill('studio@cynbit.in');
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await expect(page.locator('#proposal').getByRole('alert')).toContainText('Use a fictional address');
  await page.getByLabel(/Fictional email/).fill('studio@example.com');
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await expect(page.getByRole('heading', { name: 'Review your proposal' })).toBeVisible();
  await page.getByRole('checkbox', { name: /Landing page/ }).check();
  await expect(page.locator('#proposal').getByRole('alert')).toContainText('Your estimate changed');
  await expect(page.getByRole('button', { name: 'Submit demo proposal' })).toBeDisabled();
  await page.getByRole('button', { name: 'Back to editing' }).click();
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await expect(page.getByRole('region', { name: 'Review your proposal' })).toContainText('₹20,998.00');
});

test('retries with the same key when a successful save loses its response', async ({ page }) => {
  await fillProposal(page);
  const keys: string[] = [];
  let reference: string | undefined;
  await page.route('**/api/proposals', async (route) => {
    keys.push(route.request().headers()['idempotency-key']);
    const response = await route.fetch();
    const result = await response.json();
    if (keys.length === 1) {
      expect(response.status()).toBe(201);
      reference = result.reference;
      await route.fulfill({ status: 503, json: { error: 'Response interrupted. Please retry.' } });
      return;
    }
    expect(response.status()).toBe(200);
    expect(result.replayed).toBe(true);
    expect(result.reference).toBe(reference);
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await page.getByRole('button', { name: 'Submit demo proposal' }).click();
  await expect(page.locator('#proposal').getByRole('alert')).toContainText('Response interrupted');
  await page.getByRole('button', { name: 'Retry demo submission' }).click();
  await expect(page.getByRole('heading', { name: 'Demo proposal saved' })).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

test('locks form details while checking and uses the same item order in preview and review', async ({ page }) => {
  await fillProposal(page);
  await page.getByRole('checkbox', { name: /Landing page/ }).check();
  await page.getByRole('checkbox', { name: /Advanced API integration/ }).check();
  let release!: () => void;
  const waitForRelease = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/estimate?*', async (route) => { await waitForRelease; await route.continue(); });
  const preview = page.locator('.cost-lines li > span');
  try {
    await page.getByRole('button', { name: 'Review demo proposal' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Checking your estimate' })).toBeAttached();
    await expect(page.getByLabel(/Project requirements/)).not.toBeEditable();
    await expect(page.getByRole('button', { name: 'Checking estimate…' })).toBeDisabled();
  } finally {
    release();
  }
  const review = page.getByRole('region', { name: 'Review your proposal' });
  await expect(review.locator('dd li')).toHaveText(await preview.allTextContents());
  await expect(review).toContainText('One-time estimate (priced items only)');
});

test('shows a recoverable error if the server returns an incomplete estimate or receipt', async ({ page }) => {
  await fillProposal(page);
  await page.route('**/api/estimate?*', (route) => route.fulfill({ json: {} }), { times: 1 });
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await expect(page.locator('#proposal').getByRole('alert')).toContainText('The estimate could not be confirmed');
  await expect(page.getByLabel(/Project name/)).toHaveValue('Fictional Studio website');
  await page.getByRole('button', { name: 'Review demo proposal' }).click();
  await page.route('**/api/proposals', (route) => route.fulfill({ json: {} }), { times: 1 });
  await page.getByRole('button', { name: 'Submit demo proposal' }).click();
  await expect(page.locator('#proposal').getByRole('alert')).toContainText('The proposal could not be confirmed');
  await expect(page.getByRole('heading', { name: 'Demo proposal saved' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry demo submission' }).click();
  await expect(page.getByRole('heading', { name: 'Demo proposal saved' })).toBeVisible();
});
