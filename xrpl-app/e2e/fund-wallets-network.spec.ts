import { expect, test } from '@playwright/test';

test('defaults the fund network to the selected XRPL network', async ({ page }) => {
     await page.goto('/fund-wallets');
     await page.evaluate(() => {
          localStorage.setItem('selectedNetwork', 'testnet');
          localStorage.setItem('server', 'wss://s.altnet.rippletest.net:51233');
     });
     await page.reload();

     await expect(page.locator('.status-network')).toContainText('Testnet');
     await expect(page.locator('#fund-network')).toHaveValue('testnet');
});
