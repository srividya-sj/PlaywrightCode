import { test, expect } from '@playwright/test';

test('recent transactions table shows exactly 10 policies', async ({ page }) => {
  await page.goto('/');

  // Wait for the transactions table to finish loading
  await page.waitForSelector('table tbody tr', { state: 'visible' });

  const rows = page.locator('table tbody tr');
  await expect(rows).toHaveCount(10);
});
