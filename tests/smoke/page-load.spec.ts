import { test, expect } from '@playwright/test';

test.describe('Smoke — Page Load & Layout', () => {

  // TC-01: Navigate to http://localhost:4200 — HTTP 200, no console errors
  test('TC-01 page loads with no console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');

    expect(consoleErrors).toHaveLength(0);
  });

  // TC-02: Header renders correctly
  test('TC-02 header shows title and subtitle', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Policy Overview Dashboard' })).toBeVisible();
    await expect(page.getByText('Insurance Claims Processing System')).toBeVisible();
  });

  // TC-03: All six dashboard sections render
  test('TC-03 all six dashboard sections are present', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Each section identified by its card/section heading
    await expect(page.getByText('Policy Overview')).toBeVisible();
    await expect(page.getByText('Category Analysis')).toBeVisible();
    await expect(page.getByText(/category.*pie|pie.*chart/i).or(page.locator('[data-testid="category-pie"]'))).toBeVisible();
    await expect(page.getByText('Budget vs Actual')).toBeVisible();
    await expect(page.getByText('Recent Transactions')).toBeVisible();
    await expect(page.getByText('Claim History')).toBeVisible();
  });

});
