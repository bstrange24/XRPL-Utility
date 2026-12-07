import { test, expect } from '@playwright/test';

test.describe('overlay scroll lock and blur', () => {
     test('account dropdown and manage accounts lock scroll and blur page', async ({ page }) => {
          await page.goto('/');
          const toggle = page.locator('.desktop-accounts-toggle');
          await toggle.waitFor();

          await toggle.click();
          await expect(page.locator('.account-selector-menu')).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);
          const backdrop = page.locator('.mobile-account-backdrop');
          await expect(backdrop).toBeVisible();
          expect(await backdrop.evaluate(el => getComputedStyle(el).backdropFilter)).toContain('blur');
          expect(await page.locator('.workspace-main .overflow-auto').first().evaluate(el => getComputedStyle(el).overflowY)).toBe('hidden');

          await page.locator('.account-selector-manage').click();
          await expect(page.locator('.wallet-management-backdrop')).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);

          await page.locator('.close-wallet-drawer').click();
          await expect(page.locator('body')).not.toHaveClass(/scroll-locked/);
     });
});
