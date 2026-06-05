import { test, expect } from '@playwright/test';

test.describe('Theme Toggle', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // TC-24: Dark mode toggle applies 'dark' class to <html>
  test('TC-24 clicking theme toggle applies dark class to html element', async ({ page }) => {
    const toggle = page.getByRole('button', { name: /dark|theme|toggle/i });
    await toggle.click();

    const htmlClass = await page.locator('html').getAttribute('class');
    expect(htmlClass).toContain('dark');
  });

  // TC-25: Second toggle click removes 'dark' class from <html>
  test('TC-25 clicking theme toggle twice restores light mode', async ({ page }) => {
    const toggle = page.getByRole('button', { name: /dark|theme|toggle/i });

    await toggle.click(); // switch to dark
    await toggle.click(); // switch back to light

    const htmlClass = await page.locator('html').getAttribute('class');
    expect(htmlClass ?? '').not.toContain('dark');
  });

});
