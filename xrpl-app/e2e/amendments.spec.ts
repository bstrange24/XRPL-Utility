import { expect, test } from '@playwright/test';

test('shows amendments for the network selected in the status bar', async ({ page }) => {
     await page.goto('/amendments');

     await page.evaluate(() => {
          localStorage.setItem('selectedNetwork', 'testnet');
          localStorage.setItem('server', 'wss://s.altnet.rippletest.net:51233');
     });
     await page.reload();

     await expect(page.locator('.status-network')).toContainText('Testnet');
     await expect(page.locator('.amendments-network')).toContainText('Testnet');
     await expect(page.locator('.amendments-panel--enabled')).toBeVisible();
     await expect(page.locator('.amendments-panel--disabled')).toBeVisible();
     await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled({ timeout: 20_000 });
     await expect(page.locator('.amendment-row').first()).toBeVisible({ timeout: 20_000 });
     await expect(page.locator('.amendment-details-link').first()).toHaveAttribute('href', /xrpl\.org\/resources\/known-amendments#/);
     await expect(page.locator('.amendments-panel--enabled .amendment-row', { hasText: 'Checks' })).toBeVisible();

     await page.locator('.amendments-summary-card--enabled').click();
     await expect(page.locator('.amendments-panel--enabled')).toBeVisible();
     await expect(page.locator('.amendments-panel--disabled')).toHaveCount(0);

     await page.locator('.amendments-summary-card--disabled').click();
     await expect(page.locator('.amendments-panel--disabled')).toBeVisible();
     await expect(page.locator('.amendments-panel--enabled')).toHaveCount(0);

     await page.locator('.amendments-summary-card').first().click();
     await expect(page.locator('.amendments-panel--enabled')).toBeVisible();
     await expect(page.locator('.amendments-panel--disabled')).toBeVisible();

     await page.locator('.status-network').click();
     const dialog = page.getByRole('dialog', { name: 'Select Network' });
     await expect(dialog).toBeVisible();
     await expect(dialog).toHaveAttribute('aria-modal', 'true');
     await expect(page.locator('body')).toHaveClass(/network-modal-open/);
     await page.keyboard.press('Escape');
     await expect(dialog).toHaveCount(0);
});
