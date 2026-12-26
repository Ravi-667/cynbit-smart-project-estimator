import { expect, test } from '@playwright/test';

const packages = [
  [/^Launch Website/, '₹9,999.00', '₹4,999.00'],
  [/^Business Website/, '₹17,999.00', '₹9,999.00'],
  [/^Business Pro/, '₹29,999.00', '₹19,999.00'],
  [/^E-commerce Website/, '₹39,999.00', '₹24,999.00'],
  [/^Custom Web Application/, 'From ₹59,999.00', 'From ₹35,000.00'],
] as const;

test('every package displays its advertised regular and launch prices', async ({ page }) => {
  await page.goto('/');
  const price = page.getByTestId('estimate-total');
  const summary = page.getByRole('complementary', { name: 'Your estimate' });
  for (const [name, regular] of packages) {
    await page.getByRole('radio', { name }).check();
    await expect(price).toHaveText(regular);
  }
  await expect(summary.getByText('Amounts appear when all selected one-time items have a fixed price.')).toBeVisible();
  await page.getByText('Conditional launch demo', { exact: true }).click();
  for (const [name, , offer] of packages) {
    await page.getByRole('radio', { name }).check();
    await expect(price).toHaveText(offer);
  }
});

test('every add-on changes the estimate appropriately and can be removed', async ({ page }) => {
  await page.goto('/');
  const price = page.getByTestId('estimate-total');
  const summary = page.getByRole('complementary', { name: 'Your estimate' });
  const addons = [
    [/Landing page/, '₹20,998.00'],
    [/Website redesign/, 'From ₹22,998.00'],
    [/Blog or CMS integration/, 'From ₹20,998.00'],
    [/Payment gateway setup/, 'From ₹20,498.00'],
    [/WhatsApp automation/, 'From ₹20,998.00'],
    [/Advanced API integration/, '₹17,999.00'],
    [/Website migration/, 'From ₹19,998.00'],
  ] as const;
  for (const [name, total] of addons) {
    const checkbox = page.getByRole('checkbox', { name });
    await checkbox.check();
    await expect(price).toHaveText(total);
    await expect(summary.getByRole('listitem').filter({ hasText: name }).first()).toBeVisible();
    await checkbox.uncheck();
    await expect(price).toHaveText('₹17,999.00');
  }
  const pages = page.getByRole('spinbutton', { name: 'Additional pages' });
  const decrease = page.getByRole('button', { name: 'Remove one additional page' });
  const increase = page.getByRole('button', { name: 'Add one additional page' });
  await expect(decrease).toBeDisabled();
  await pages.fill('50');
  await expect(increase).toBeDisabled();
  await expect(price).toHaveText('₹55,499.00 – ₹92,999.00');
  await decrease.click();
  await expect(pages).toHaveValue('49');
  await pages.clear();
  await pages.press('Tab');
  await expect(pages).toHaveValue('0');
  await expect(price).toHaveText('₹17,999.00');
});

test('all care tiers bill independently from the one-time total and milestones', async ({ page }) => {
  await page.goto('/');
  const care = page.getByTestId('monthly-total');
  for (const [name, amount] of [
    [/Basic Care/, '₹499.00 / mo'], [/Growth Care/, '₹999.00 / mo'],
    [/Priority Care/, '₹1,999.00 / mo'], [/No maintenance/, 'None selected'],
  ] as const) {
    await page.getByRole('radio', { name }).check();
    await expect(care).toHaveText(amount);
    await expect(page.getByTestId('estimate-total')).toHaveText('₹17,999.00');
    for (const milestone of ['₹8,999.50', '₹5,399.70', '₹3,599.80']) {
      await expect(page.getByText(milestone, { exact: true })).toBeVisible();
    }
  }
});

test('scope warnings follow the selected package and mark partial amounts where displayed', async ({ page }) => {
  await page.goto('/');
  const summary = page.getByRole('complementary', { name: 'Your estimate' });
  const warning = summary.getByRole('status');
  await page.getByRole('checkbox', { name: /Blog or CMS integration/ }).check();
  await expect(warning).toHaveCount(0);
  await page.getByRole('radio', { name: /^Business Pro/ }).check();
  await expect(warning).toContainText('Blog or CMS integration may overlap');
  await expect(summary.getByText('One-time estimate (priced items only)')).toBeVisible();
  if (await page.getByRole('link', { name: 'View estimate' }).isVisible()) {
    await expect(page.getByText('One-time · Priced items only')).toBeVisible();
  }
  await page.getByRole('radio', { name: /^E-commerce Website/ }).check();
  await expect(warning).toHaveCount(0);
  await page.getByRole('checkbox', { name: /Payment gateway setup/ }).check();
  await expect(warning).toContainText('Payment gateway setup may overlap');
  await page.getByRole('radio', { name: /^Business Website/ }).check();
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('estimate-total')).toHaveText('From ₹23,497.00');
});

test('keeps the focused proposal controls above the mobile summary and supports narrow layouts', async ({ page }) => {
  const viewport = page.viewportSize()!;
  if (viewport.width < 500) await page.setViewportSize({ width: 320, height: 600 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#configure')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Regular pricing' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: /^Business Website/ })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Business Pro/ })).toBeChecked();
  await page.keyboard.press('Tab');
  const pages = page.getByRole('spinbutton', { name: 'Additional pages' });
  await expect(pages).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(pages).toHaveValue('1');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Add one additional page' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(pages).toHaveValue('2');
  await page.keyboard.press('Tab');
  const landing = page.getByRole('checkbox', { name: /Landing page/ });
  await expect(landing).toBeFocused();
  await page.keyboard.press('Space');
  await expect(landing).toBeChecked();
  const jump = page.getByRole('link', { name: 'View estimate' });
  if (await jump.isVisible()) {
    await jump.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('complementary', { name: 'Your estimate' })).toBeFocused();
  }
  await page.getByRole('link', { name: 'Prepare demo proposal' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#proposal')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel(/Project name/)).toBeFocused();
  await page.keyboard.press('Tab');
  const requirements = page.getByLabel(/Project requirements/);
  await expect(requirements).toBeFocused();
  await expect.poll(() => requirements.evaluate((field) => {
    const bar = document.querySelector('.mobile-summary');
    const visibleBottom = bar?.getBoundingClientRect().height ? bar.getBoundingClientRect().top : innerHeight;
    return field.getBoundingClientRect().bottom <= visibleBottom;
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
