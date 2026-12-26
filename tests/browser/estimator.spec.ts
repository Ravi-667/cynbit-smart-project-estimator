import { expect, test } from '@playwright/test';

test('updates launch prices, care, milestones, and the additional page range', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Website Cost Estimator' })).toBeVisible();
  const total = page.getByTestId('estimate-total');
  await expect(total).toHaveText('₹17,999.00');
  await page.getByText('Conditional launch demo', { exact: true }).click();
  await page.getByRole('checkbox', { name: /Landing page/ }).check();
  await page.getByRole('radio', { name: /Growth Care/ }).check();
  await expect(total).toHaveText('₹12,998.00');
  await expect(page.getByTestId('monthly-total')).toHaveText('₹999.00 / mo');
  const summary = page.getByRole('complementary', { name: 'Your estimate' });
  for (const amount of ['₹6,499.00', '₹3,899.40', '₹2,599.60']) {
    await expect(summary.getByText(amount, { exact: true })).toBeVisible();
  }
  const addPage = page.getByRole('button', { name: 'Add one additional page' });
  await addPage.click();
  await addPage.click();
  await expect(total).toHaveText('₹14,498.00 – ₹15,998.00');
  await expect(summary.getByText('₹6,499.00', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const jump = page.getByRole('link', { name: 'View estimate' });
  if (info.project.name === 'desktop') {
    await expect(summary).toHaveCSS('position', 'sticky');
    await expect(jump).toBeHidden();
  } else {
    await expect(jump).toBeVisible();
    await jump.click();
    await expect(page).toHaveURL(/#estimate$/);
    await expect(summary.getByRole('heading', { name: 'Your estimate' })).toBeInViewport();
  }
});

test('keeps quote-only and overlapping add-ons pending', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox', { name: /Advanced API integration/ }).check();
  await expect(page.getByRole('status').filter({ hasText: 'Priced items only' })).toContainText('Advanced API integration');
  await page.getByRole('radio', { name: /E-commerce Website/ }).check();
  await page.getByRole('checkbox', { name: /Payment gateway setup/ }).check();
  await expect(page.getByRole('status').filter({ hasText: 'Priced items only' })).toContainText('Payment gateway setup may overlap');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹39,999.00');
});

test('offers keyboard access to the estimator and pricing controls', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to estimator' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#configure$/);
  await page.getByRole('radio', { name: 'Regular pricing' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Conditional launch demo' })).toBeChecked();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹9,999.00');
});
