import { test, expect } from '@playwright/test';

const CLAIMS_API = '**/api/policies/POL001/claims**';

test.describe('Claim History Panel', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // TC-19: Claim History card renders for POL001
  test('TC-19 Claim History card subtitle contains POL001', async ({ page }) => {
    const card = page.locator(':has-text("Claim History")').first();
    await expect(card).toBeVisible();
    const cardText = await card.textContent();
    expect(cardText).toContain('POL001');
  });

  // TC-20: Claim History table has correct headers
  test('TC-20 Claim History table headers are correct', async ({ page }) => {
    const claimHistorySection = page.locator(':has-text("Claim History")').first();
    await expect(claimHistorySection.getByRole('columnheader', { name: /date/i })).toBeVisible();
    await expect(claimHistorySection.getByRole('columnheader', { name: /amount/i })).toBeVisible();
    await expect(claimHistorySection.getByRole('columnheader', { name: /category/i })).toBeVisible();
    await expect(claimHistorySection.getByRole('columnheader', { name: /status/i })).toBeVisible();
  });

  // TC-21: Claim History shows at least one data row
  test('TC-21 Claim History table has at least one row', async ({ page }) => {
    const claimHistorySection = page.locator(':has-text("Claim History")').first();
    const rows = claimHistorySection.locator('table tbody tr');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThanOrEqual(1);
  });

  // TC-22: Status badges show only APPROVED / PENDING / REJECTED
  test('TC-22 Claim History status badges only contain expected values', async ({ page }) => {
    const claimHistorySection = page.locator(':has-text("Claim History")').first();
    const statusCells = claimHistorySection.locator('table tbody tr td').filter({
      hasText: /APPROVED|PENDING|REJECTED/,
    });
    const count = await statusCells.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const text = (await statusCells.nth(i).textContent())?.trim();
      expect(['APPROVED', 'PENDING', 'REJECTED']).toContain(text);
    }
  });

  // TC-23: Empty state message shown when no claims (API mocked to return empty)
  test('TC-23 empty state message shown when policy has no claims', async ({ page }) => {
    await page.route(CLAIMS_API, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ claims: [], totalCount: 0, page: 1, pageSize: 10 }),
      })
    );

    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('No claims found for this policy.')).toBeVisible();
  });

});
