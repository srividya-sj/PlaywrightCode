import { test, expect } from '@playwright/test';

test.describe('Recent Transactions Table', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('table tbody tr', { state: 'visible' });
  });

  // TC-10: Table renders with correct column headers
  test('TC-10 table has correct column headers', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: /claim/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /holder/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /category/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /filed/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /amount/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /status/i })).toBeVisible();
  });

  // TC-11: Table contains exactly 10 rows
  test('TC-11 table contains exactly 10 rows', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(10);
  });

  // TC-12: Each row has a non-empty Claim Number matching POL-XXXXX
  test('TC-12 each row has a claim number matching POL-XXXXX pattern', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const claimCell = rows.nth(i).locator('td').first();
      const claimText = await claimCell.textContent();
      expect(claimText?.trim()).toMatch(/POL-\d+/);
    }
  });

  // TC-13: Status badges are colour-coded per status value
  test('TC-13 status badges have correct colour classes', async ({ page }) => {
    const statusBadges = page.locator('table tbody tr td').filter({ hasText: /^(OPEN|IN_REVIEW|APPROVED|PAID|DENIED)$/ });
    const count = await statusBadges.count();

    for (let i = 0; i < count; i++) {
      const badge = statusBadges.nth(i);
      const text = (await badge.textContent())?.trim();
      const className = await badge.locator('span, div').first().getAttribute('class') ?? await badge.getAttribute('class') ?? '';

      if (text === 'OPEN')      expect(className).toMatch(/blue/);
      if (text === 'IN_REVIEW') expect(className).toMatch(/amber|yellow/);
      if (text === 'APPROVED')  expect(className).toMatch(/indigo|violet/);
      if (text === 'PAID')      expect(className).toMatch(/green/);
      if (text === 'DENIED')    expect(className).toMatch(/red|rose/);
    }
  });

  // TC-14: Amount values are currency-formatted ($X,XXX.XX)
  test('TC-14 all amount cells are currency-formatted', async ({ page }) => {
    const amountHeader = page.getByRole('columnheader', { name: /amount/i });
    const amountIndex = await amountHeader.evaluate((th) => {
      const headers = Array.from(th.closest('tr')!.querySelectorAll('th'));
      return headers.indexOf(th as HTMLTableCellElement);
    });

    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const cell = rows.nth(i).locator('td').nth(amountIndex);
      const text = await cell.textContent();
      expect(text?.trim()).toMatch(/^\$[\d,]+\.\d{2}$/);
    }
  });

});
