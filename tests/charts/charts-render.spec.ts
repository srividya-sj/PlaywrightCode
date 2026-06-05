import { test, expect } from '@playwright/test';

test.describe('Charts — Render Verification', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // TC-15: Category Analysis bar chart renders (SVG present inside the card)
  test('TC-15 Category Analysis bar chart renders an SVG', async ({ page }) => {
    const card = page.locator(':has-text("Category Analysis")').first();
    const svg = card.locator('svg');
    await expect(svg).toBeVisible();
  });

  // TC-16: Category Pie chart renders (SVG with pie/sector elements)
  test('TC-16 Category Pie chart renders with sector elements', async ({ page }) => {
    // The pie card may be labelled differently; try common heading variants
    const card = page.locator(':has-text("Category")').filter({ has: page.locator('svg') }).first();
    const svg = card.locator('svg');
    await expect(svg).toBeVisible();

    // Recharts / D3 pie sectors are rendered as <path> elements inside the SVG
    const sectors = svg.locator('path');
    await expect(sectors.first()).toBeVisible();
  });

  // TC-17: Budget vs Actual chart renders with "Budget" and "Actual" in the legend
  test('TC-17 Budget vs Actual chart legend shows Budget and Actual series', async ({ page }) => {
    const card = page.locator(':has-text("Budget vs Actual")').first();
    await expect(card.locator('svg')).toBeVisible();
    await expect(card.getByText('Budget')).toBeVisible();
    await expect(card.getByText('Actual')).toBeVisible();
  });

  // TC-18: Chart card headings are visible
  test('TC-18 chart card titles are visible', async ({ page }) => {
    await expect(page.getByText('Budget vs Actual')).toBeVisible();
    await expect(page.getByText('Category Analysis')).toBeVisible();
  });

});
