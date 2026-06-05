import { test, expect } from '@playwright/test';

test.describe('KPI Cards — Policy Overview', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // TC-04: All 6 KPI card labels present
  test('TC-04 all six KPI card labels are visible', async ({ page }) => {
    await expect(page.getByText('Total Policies')).toBeVisible();
    await expect(page.getByText('Total Premium')).toBeVisible();
    await expect(page.getByText('Total Claims')).toBeVisible();
    await expect(page.getByText('Open Claims')).toBeVisible();
    await expect(page.getByText('Paid Out')).toBeVisible();
    await expect(page.getByText('Claims Ratio')).toBeVisible();
  });

  // TC-05: Total Policies card shows a positive integer value
  test('TC-05 Total Policies card shows a numeric value', async ({ page }) => {
    const totalPoliciesCard = page.locator(':has-text("Total Policies")').first();
    const valueText = await totalPoliciesCard.locator('[class*="text-"], [class*="value"], h2, h3, p').first().textContent();
    const value = parseInt(valueText?.replace(/\D/g, '') ?? '0', 10);
    expect(value).toBeGreaterThan(0);
  });

  // TC-06: Total Premium card value is currency-formatted ($X,XXX)
  test('TC-06 Total Premium value matches currency format', async ({ page }) => {
    const premiumCard = page.locator(':has-text("Total Premium")').first();
    const valueLocator = premiumCard.locator('[class*="text-"], h2, h3, p').first();
    const valueText = await valueLocator.textContent();
    expect(valueText).toMatch(/^\$[\d,]+/);
  });

  // TC-07: Claims Ratio card is colour-coded (green ≤ 100%, rose/red > 100%)
  test('TC-07 Claims Ratio card is colour-coded based on ratio', async ({ page }) => {
    const ratioCard = page.locator(':has-text("Claims Ratio")').first();
    const valueEl = ratioCard.locator('[class*="text-"], h2, h3, p').first();
    const valueText = await valueEl.textContent();
    const ratio = parseFloat(valueText?.replace(/[^0-9.]/g, '') ?? '0');
    const className = await valueEl.getAttribute('class') ?? '';

    if (ratio <= 100) {
      expect(className).toMatch(/green/);
    } else {
      expect(className).toMatch(/rose|red/);
    }
  });

  // TC-08: Hint text under Total Policies contains "active"
  test('TC-08 Total Policies card has hint text containing "active"', async ({ page }) => {
    const totalPoliciesCard = page.locator(':has-text("Total Policies")').first();
    const hintText = await totalPoliciesCard.textContent();
    expect(hintText?.toLowerCase()).toContain('active');
  });

  // TC-09: KPI cards do not show loading spinner after data loads
  test('TC-09 no loading spinner visible after data loads', async ({ page }) => {
    const spinner = page.locator('[role="status"], [class*="spinner"], [class*="animate-spin"]');
    await expect(spinner).toHaveCount(0);
  });

});
