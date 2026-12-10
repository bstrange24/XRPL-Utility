import { test, expect } from '@playwright/test';

test.describe('overlay scroll lock and blur', () => {
     test('account selector copy controls copy without changing the selected wallet', async ({ page, context }) => {
          await context.grantPermissions(['clipboard-read', 'clipboard-write']);
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([
                    { address: 'rFirstWalletAddress', classicAddress: 'rFirstWalletAddress', name: 'Wallet 1', balance: '100' },
                    { address: 'rSecondWalletAddress', classicAddress: 'rSecondWalletAddress', name: 'Wallet 2', balance: '99' },
               ])));
               localStorage.setItem('selectedIndex_devnet', '1');
          });
          await page.reload();
          const toggle = page.locator('.desktop-accounts-toggle');
          await toggle.waitFor();
          await toggle.click();
          const menu = page.locator('.account-selector-menu');
          await expect(menu).toBeVisible();

          const copyButton = menu.locator('.account-selector-option').first().locator('.account-selector-copy-button');
          await copyButton.click();

          const clipboard = await page.evaluate(() => navigator.clipboard.readText());
          expect(clipboard).toBe('rFirstWalletAddress');
          await expect(menu).toBeVisible();
          await expect(menu.locator('.account-selector-option.active')).toContainText('Wallet 2');
     });

     test('wallet address, balance, and status share one footer line', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([{
                    address: 'rTestWalletAddress',
                    classicAddress: 'rTestWalletAddress',
                    name: 'Test Wallet',
                    balance: '100',
               }])));
          });
          await page.reload();

          await page.locator('.desktop-accounts-toggle').click();
          await page.locator('.account-selector-manage').click();

          const footer = page.locator('.wallet-drawer .wallet-card-footer').first();
          const address = footer.locator('.wallet-address');
          const balance = footer.locator('.wallet-balance-action > span.font-semibold');
          const status = footer.locator('.active-badge');
          await footer.waitFor();

          const footerBox = await footer.boundingBox();
          const addressBox = await address.boundingBox();
          const balanceBox = await balance.boundingBox();
          const statusBox = await status.boundingBox();

          expect(footerBox).not.toBeNull();
          expect(addressBox).not.toBeNull();
          expect(balanceBox).not.toBeNull();
          expect(statusBox).not.toBeNull();

          const footerCenter = footerBox!.y + footerBox!.height / 2;
          expect(Math.abs(addressBox!.y + addressBox!.height / 2 - footerCenter)).toBeLessThanOrEqual(2);
          expect(Math.abs(balanceBox!.y + balanceBox!.height / 2 - footerCenter)).toBeLessThanOrEqual(2);
          expect(Math.abs(statusBox!.y + statusBox!.height / 2 - footerCenter)).toBeLessThanOrEqual(2);
          expect(balanceBox!.x).toBeGreaterThan(addressBox!.x);
          expect(statusBox!.x).toBeGreaterThan(balanceBox!.x);
     });

     test('wallet actions appear beside the wallet name and Selected label', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([{
                    address: 'rTestWalletAddress',
                    classicAddress: 'rTestWalletAddress',
                    name: 'Test Wallet',
                    balance: '100',
               }])));
          });
          await page.reload();

          await page.locator('.desktop-accounts-toggle').click();
          await page.locator('.account-selector-manage').click();

          const name = page.locator('.wallet-drawer .cdk-drag').first().locator('.font-medium.truncate');
          const actions = page.locator('.wallet-drawer .cdk-drag').first().locator('.wallet-actions-row');
          await name.waitFor();
          await actions.waitFor();

          const nameBox = await name.boundingBox();
          const actionsBox = await actions.boundingBox();
          expect(nameBox).not.toBeNull();
          expect(actionsBox).not.toBeNull();
          expect(actionsBox!.x).toBeGreaterThan(nameBox!.x);
          expect(Math.abs(actionsBox!.y - nameBox!.y)).toBeLessThanOrEqual(16);

          await expect(actions.getByLabel('Manage wallet group')).toBeVisible();
          await expect(actions.getByLabel('Manage wallet IOUs')).toBeVisible();
          await expect(actions.getByLabel('Copy address')).toBeVisible();
          await expect(actions.getByLabel('Edit name')).toBeVisible();
          await expect(actions.getByLabel('Refresh Wallet')).toBeVisible();
     });

     test('wallet panel Generate New Wallet keeps drawer open', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', '[]');
          });
          await page.reload();

          await page.locator('.desktop-accounts-toggle').click();
          await page.locator('.account-selector-manage').click();

          const drawer = page.locator('.wallet-drawer');
          await expect(drawer).toBeVisible();
          await drawer.getByRole('button', { name: 'Generate New Wallet', exact: true }).click();

          await expect(drawer).toBeVisible();
          await expect(drawer.getByRole('button', { name: 'Generate New Wallet', exact: true })).toHaveAttribute('aria-busy', 'true');
     });

     test('wallet management stays open and newly shown wallet can be edited', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([{
                    address: 'rTestWalletAddress',
                    classicAddress: 'rTestWalletAddress',
                    name: 'Test Wallet',
                    balance: '100',
               }])));
          });
          await page.reload();

          await page.locator('.desktop-accounts-toggle').click();
          await page.locator('.account-selector-manage').click();

          const walletDrawer = page.locator('.wallet-drawer');
          await expect(walletDrawer).toBeVisible();

          const walletCard = walletDrawer.locator('.cdk-drag').first();
          await walletCard.locator('.relative.cursor-pointer, .p-4.pl-10').first().click();
          await expect(walletDrawer.getByTitle('Edit name')).toBeVisible();
          await expect(walletDrawer.getByTitle('Manage wallet group')).toBeVisible();

          await walletDrawer.locator('.close-wallet-drawer').click();
          await expect(walletDrawer).toBeHidden();
     });

     test('wallet close control is centered inside wallet management header', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => {
               localStorage.setItem('selectedNetwork', 'devnet');
               localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([{
                    address: 'rTestWalletAddress',
                    classicAddress: 'rTestWalletAddress',
                    name: 'Test Wallet',
                    balance: '100',
               }])));
          });
          await page.reload();

          await page.locator('.desktop-accounts-toggle').click();
          await page.locator('.account-selector-manage').click();

          const header = page.locator('.wallet-management-header');
          const close = page.locator('.wallet-drawer .close-wallet-drawer');
          await header.waitFor();
          await close.waitFor();

          const headerBox = await header.boundingBox();
          const closeBox = await close.boundingBox();
          expect(headerBox).not.toBeNull();
          expect(closeBox).not.toBeNull();
          expect(Math.abs((closeBox!.y + closeBox!.height / 2) - (headerBox!.y + headerBox!.height / 2))).toBeLessThanOrEqual(2);
          expect(Math.abs((closeBox!.x + closeBox!.width / 2) - (headerBox!.x + headerBox!.width - 12 - closeBox!.width / 2))).toBeLessThanOrEqual(2);
     });

     test('first-wallet button appears only when no wallets exist', async ({ page }) => {
          test.setTimeout(90000);
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => localStorage.setItem('selectedNetwork', 'devnet'));
          await page.evaluate(() => localStorage.setItem('wallets_devnet', '[]'));
          await page.reload();

          const generate = page.locator('.desktop-generate-wallet');
          await expect(generate).toBeVisible();

          await generate.click();
          await expect(page).toHaveURL(/\/account-configurator$/);
          await expect(page.locator('.wallet-drawer')).toBeVisible();
          await expect(page.locator('.wallet-drawer').getByRole('button', { name: 'Generate New Wallet', exact: true })).toHaveAttribute('aria-busy', 'true');
          await page.evaluate(() => localStorage.setItem('wallets_devnet', JSON.stringify(JSON.stringify([{
               address: 'rTestWalletAddress',
               classicAddress: 'rTestWalletAddress',
               name: 'Test Wallet',
               balance: '100',
          }]))));
          await page.reload();
          await expect(page.locator('.desktop-generate-wallet')).toBeHidden();
     });

     test('status bar separates Node from Network Optimal', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          const statusBar = page.locator('.mobile-status-inner');
          const node = statusBar.locator('[title="Connected node version"]');
          const networkState = statusBar.getByText('Network Optimal');
          await node.waitFor();
          await networkState.waitFor();

          const nodeBox = await node.boundingBox();
          const stateBox = await networkState.boundingBox();
          expect(nodeBox).not.toBeNull();
          expect(stateBox).not.toBeNull();

          const spaceBetween = statusBar.locator('.bg-slate-700').evaluateAll((separators, [nodeRight, stateLeft]) => separators.some(separator => {
               const box = separator.getBoundingClientRect();
               return box.left >= nodeRight - 2 && box.right <= stateLeft + 2;
          }), [nodeBox!.x + nodeBox!.width, stateBox!.x]);
          expect(await spaceBetween).toBe(true);
     });

     test('status bar hides healthy Server, Peers, and Load metrics', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          const statusBar = page.locator('.mobile-status-inner');
          await statusBar.waitFor();

          await expect(statusBar.locator('[title="Server state"]')).toBeHidden();
          await expect(statusBar.locator('[title="Connected peers"]')).toBeHidden();
          await expect(statusBar.locator('[title="Network congestion level"]')).toBeHidden();
     });

     test('dark page heading has a matching dark border', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.evaluate(() => document.documentElement.classList.add('dark'));

          const heading = page.locator('.page-heading');
          await heading.waitFor();
          const styles = await heading.evaluate(el => ({
               bottom: getComputedStyle(el).borderBottomWidth,
               color: getComputedStyle(el).borderBottomColor,
          }));

          expect(styles.bottom).toBe('1px');
          expect(styles.color).toBe('rgb(51, 65, 85)');
     });

     test('desktop main content is centered with a 1600px limit', async ({ page }) => {
          await page.setViewportSize({ width: 1920, height: 1080 });
          await page.goto('/account-configurator');

          const workspace = page.locator('.workspace-main');
          await workspace.waitFor();
          const box = await workspace.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeLessThanOrEqual(1600);

          const layoutBox = await page.locator('.app-layout').boundingBox();
          expect(layoutBox).not.toBeNull();
          const availableStart = (layoutBox?.x ?? 0) + (layoutBox?.width ?? 1920) - (1920 - 252);
          const availableWidth = 1920 - 252;
          const workspaceAreaCenter = availableStart + availableWidth / 2;
          const workspaceCenter = box!.x + box!.width / 2;
          expect(Math.abs(workspaceCenter - workspaceAreaCenter)).toBeLessThanOrEqual(40);
     });

     test('inspector closes when navigating to another page', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          await page.locator('.desktop-inspector-toggle').click();
          await expect(page.locator('.context-inspector')).toBeVisible();

          await page.getByRole('button', { name: 'Assets & Trustlines' }).click();
          await page.getByRole('link', { name: 'Trustlines' }).click();
          await expect(page).toHaveURL(/\/trustlines$/);
          await expect(page.locator('.context-inspector')).toBeHidden();
          await expect(page.locator('.context-inspector-backdrop')).toBeHidden();
          await expect(page.locator('body')).not.toHaveClass(/scroll-locked/);
     });

     test('details drawer displays information without redundant headers', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/trustlines');

          await page.locator('.desktop-inspector-toggle').click();
          const detailsTab = page.locator('.context-inspector-tabs button').filter({ hasText: 'Details' });
          await detailsTab.waitFor();
          await detailsTab.click();

          await expect(page.locator('.context-inspector-panel .requirement-main')).toBeHidden();
          await expect(page.locator('.context-inspector-panel')).toContainText('Trustline');
     });

     test('tab switches do not move or lift main content', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          const tabs = page.locator('app-tab-menu-with-info .menu-btn');
          await tabs.first().waitFor();
          const mainContent = page.locator('.workspace-main');
          const before = await mainContent.boundingBox();

          if (await tabs.count() > 1) {
               await tabs.nth(1).click();
               await page.waitForTimeout(550);
          }

          const after = await mainContent.boundingBox();
          expect(before).not.toBeNull();
          expect(after).not.toBeNull();
          expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
     });

     test('inspector is closed after reload', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');
          await page.reload();

          await expect(page.locator('.context-inspector')).toBeHidden();
          await expect(page.locator('.context-inspector-backdrop')).toBeHidden();
          await expect(page.locator('.desktop-inspector-toggle')).toBeVisible();
          await expect(page.locator('body')).not.toHaveClass(/scroll-locked/);
     });

     test('desktop sidebar remains below the status bar while page scrolls', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          await page.locator('.sidebar-desktop').waitFor();
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await page.waitForTimeout(100);

          const statusBarBox = await page.locator('.status-bar-shell').boundingBox();
          const sidebarBox = await page.locator('.sidebar-desktop').boundingBox();

          expect(statusBarBox).not.toBeNull();
          expect(sidebarBox).not.toBeNull();
          expect(Math.abs((sidebarBox?.y ?? -100) - (statusBarBox?.height ?? 0))).toBeLessThanOrEqual(1);
     });

     test('desktop account and wallet overlays stay anchored when sidebar collapses', async ({ page }) => {
          await page.setViewportSize({ width: 1920, height: 1080 });
          await page.goto('/account-configurator');

          await page.locator('.desktop-accounts-toggle').click();
          const accountMenu = page.locator('.account-selector-menu');
          await accountMenu.waitFor();
          const expandedMenu = await accountMenu.boundingBox();
          const expandedToggle = await page.locator('.desktop-accounts-toggle').boundingBox();

          await page.keyboard.press('Escape');
          await page.locator('.sidebar-collapse-button').click();
          await page.waitForTimeout(250);
          await page.locator('.desktop-accounts-toggle').click();
          await accountMenu.waitFor();
          const collapsedMenu = await accountMenu.boundingBox();
          const collapsedToggle = await page.locator('.desktop-accounts-toggle').boundingBox();

          expect(expandedMenu).not.toBeNull();
          expect(collapsedMenu).not.toBeNull();
          expect(expandedToggle).not.toBeNull();
          expect(collapsedToggle).not.toBeNull();
          expect(Math.abs((expandedMenu?.x ?? 0) - (expandedToggle?.x ?? 0))).toBeLessThanOrEqual(4);
          expect(Math.abs((collapsedMenu?.x ?? 0) - (collapsedToggle?.x ?? 0))).toBeLessThanOrEqual(4);

          await page.getByRole('button', { name: 'Manage Accounts' }).click();
          const walletDrawer = page.locator('.wallet-drawer');
          await walletDrawer.waitFor();
          const collapsedWallet = await walletDrawer.boundingBox();
          const collapsedWalletToggle = await page.locator('.desktop-accounts-toggle').boundingBox();

          await page.locator('.close-wallet-drawer').click();
          await page.locator('.sidebar-collapse-button').click();
          await page.waitForTimeout(250);
          await page.locator('.desktop-accounts-toggle').click();
          await page.getByRole('button', { name: 'Manage Accounts' }).click();
          await walletDrawer.waitFor();
          const expandedWallet = await walletDrawer.boundingBox();
          const expandedWalletToggle = await page.locator('.desktop-accounts-toggle').boundingBox();

          expect(collapsedWallet).not.toBeNull();
          expect(expandedWallet).not.toBeNull();
          expect(collapsedWalletToggle).not.toBeNull();
          expect(expandedWalletToggle).not.toBeNull();
          expect(Math.abs((collapsedWallet?.x ?? 0) - (collapsedWalletToggle?.x ?? 0))).toBeLessThanOrEqual(4);
          expect(Math.abs((expandedWallet?.x ?? 0) - (expandedWalletToggle?.x ?? 0))).toBeLessThanOrEqual(4);
     });

     test('desktop inspector opens as a bounded right drawer', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          const inspector = page.locator('.context-inspector');
          const mainContent = page.locator('.workspace-main');
          const before = await mainContent.boundingBox();
          if (await inspector.count() === 0) {
               await page.locator('.desktop-inspector-toggle').click();
          }
          await inspector.waitFor();
          await page.waitForTimeout(250);
          const open = await mainContent.boundingBox();
          const backdrop = page.locator('.context-inspector-backdrop');
          await expect(backdrop).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);
          const backdropBox = await backdrop.boundingBox();
          expect(backdropBox).not.toBeNull();
          expect(backdropBox!.x).toBe(0);
          expect(backdropBox!.y).toBeGreaterThanOrEqual(36);
          expect(await backdrop.evaluate(el => getComputedStyle(el).backdropFilter)).toContain('blur');

          const box = await inspector.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(360);
          expect(box!.width).toBeLessThanOrEqual(420);
          expect(box!.height).toBeLessThan(900);
          expect(before).not.toBeNull();
          expect(open).not.toBeNull();
          expect(Math.abs((open?.x ?? 0) - (before?.x ?? 0))).toBeLessThanOrEqual(1);
          expect(Math.abs((open?.width ?? 0) - (before?.width ?? 0))).toBeLessThanOrEqual(1);

          const overflow = await inspector.locator('.context-inspector-content').evaluate(el => getComputedStyle(el).overflowY);
          expect(overflow).toBe('auto');

          await page.keyboard.press('Escape');
          await expect(inspector).toBeHidden();
          await expect(backdrop).toBeHidden();
          await expect(page.locator('body')).not.toHaveClass(/scroll-locked/);
          await page.waitForTimeout(250);
          const closed = await mainContent.boundingBox();
          expect(closed).not.toBeNull();
          expect(Math.abs((closed?.x ?? 0) - (before?.x ?? 0))).toBeLessThanOrEqual(1);
          expect(Math.abs((closed?.width ?? 0) - (before?.width ?? 0))).toBeLessThanOrEqual(1);
     });

     test('mobile inspector opens and closes as a bounded drawer', async ({ page }) => {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.goto('/account-configurator');

          await page.locator('.open-context-inspector').click();
          const inspector = page.locator('.context-inspector');
          await expect(inspector).toBeVisible();
          const backdrop = page.locator('.context-inspector-backdrop');
          await expect(backdrop).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);

          const backdropBox = await backdrop.boundingBox();
          expect(backdropBox).not.toBeNull();
          expect(backdropBox!.x).toBe(0);
          expect(backdropBox!.y).toBe(0);
          expect(backdropBox!.width).toBeGreaterThanOrEqual(380);
          expect(backdropBox!.width).toBeLessThanOrEqual(390);
          expect(backdropBox!.height).toBe(844);
          expect(await backdrop.evaluate(el => getComputedStyle(el).backdropFilter)).toContain('blur');

          const box = await inspector.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeLessThanOrEqual(366);
          expect(box!.height).toBeGreaterThan(0);
          const statusBar = await page.locator('.status-bar-shell').boundingBox();
          expect(statusBar).not.toBeNull();
          expect(box!.y).toBeGreaterThanOrEqual(statusBar!.y + statusBar!.height - 1);
          expect(box!.y).toBeLessThanOrEqual(statusBar!.y + statusBar!.height + 1);
          expect((await page.evaluate(() => window.innerHeight)) - (box!.y + box!.height)).toBeGreaterThanOrEqual(11);
          expect((await page.evaluate(() => window.innerHeight)) - (box!.y + box!.height)).toBeLessThanOrEqual(13);

          await page.keyboard.press('Escape');
          await expect(inspector).toBeHidden();
     });

     test('mobile account selector starts below status bar and keeps bottom inset', async ({ page }) => {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.goto('/account-delegate');

          await page.locator('.mobile-drawer-actions button[aria-label="Open account selector"]').click();
          const menu = page.locator('.account-selector-menu');
          await expect(menu).toBeVisible();

          const statusBar = await page.locator('.status-bar-shell').boundingBox();
          const menuBox = await menu.boundingBox();
          expect(statusBar).not.toBeNull();
          expect(menuBox).not.toBeNull();
          expect(menuBox!.y).toBeGreaterThanOrEqual(statusBar!.y + statusBar!.height - 1);
          expect(menuBox!.y).toBeLessThanOrEqual(statusBar!.y + statusBar!.height + 1);
          expect((await page.evaluate(() => window.innerHeight)) - (menuBox!.y + menuBox!.height)).toBeGreaterThanOrEqual(11);
          expect((await page.evaluate(() => window.innerHeight)) - (menuBox!.y + menuBox!.height)).toBeLessThanOrEqual(13);

          await page.keyboard.press('Escape');
          await expect(menu).toBeHidden();
      });

      test('mobile wallet drawer starts below status bar and keeps bottom inset', async ({ page }) => {
           await page.setViewportSize({ width: 390, height: 844 });
           await page.goto('/account-delegate');

           await page.locator('.mobile-drawer-actions button[aria-label="Open account selector"]').click();
           await page.locator('.account-selector-manage').click();
           const drawer = page.locator('.wallet-drawer');
           await expect(drawer).toBeVisible();

           const statusBar = await page.locator('.status-bar-shell').boundingBox();
           const drawerBox = await drawer.boundingBox();
           expect(statusBar).not.toBeNull();
           expect(drawerBox).not.toBeNull();
           expect(drawerBox!.y).toBeGreaterThanOrEqual(statusBar!.y + statusBar!.height - 1);
           expect(drawerBox!.y).toBeLessThanOrEqual(statusBar!.y + statusBar!.height + 1);
           expect((await page.evaluate(() => window.innerHeight)) - (drawerBox!.y + drawerBox!.height)).toBeGreaterThanOrEqual(11);
           expect((await page.evaluate(() => window.innerHeight)) - (drawerBox!.y + drawerBox!.height)).toBeLessThanOrEqual(13);

           await page.locator('.close-wallet-drawer').click();
           await expect(drawer).toBeHidden();
       });

     test('dark theme preserves disabled blue and red button colors', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/wallet-configurator');

          await expect(page.locator('html')).toHaveClass(/dark/);
          await page.getByRole('button', { name: 'Derive from Seed' }).click();
          const blueButton = page.locator('.btn-blue.opacity-50');
          await expect(blueButton).toBeVisible();
          const blueStyles = await blueButton.evaluate(el => {
               const styles = getComputedStyle(el);
               return { background: styles.backgroundColor, border: styles.borderColor, color: styles.color };
          });
          expect(blueStyles.background).toBe('rgb(23, 37, 84)');
          expect(blueStyles.border).toBe('rgb(96, 165, 250)');
          expect(blueStyles.color).toBe('rgb(191, 219, 254)');

          await blueButton.evaluate(el => {
               el.classList.remove('opacity-50');
               el.setAttribute('aria-disabled', 'false');
          });
          const enabledBlueStyles = await blueButton.evaluate(el => {
               const styles = getComputedStyle(el);
               return { background: styles.backgroundColor, border: styles.borderColor, color: styles.color };
          });
          expect(enabledBlueStyles.background).toBe('rgb(23, 37, 84)');
          expect(enabledBlueStyles.border).toBe('rgb(96, 165, 250)');
          expect(enabledBlueStyles.color).toBe('rgb(191, 219, 254)');

          await page.getByRole('button', { name: 'Remove Custom Wallets' }).click();
          const redButton = page.locator('.btn-red.opacity-50');
          await expect(redButton).toBeVisible();
          const redStyles = await redButton.evaluate(el => {
               const styles = getComputedStyle(el);
               return { background: styles.backgroundColor, border: styles.borderColor, color: styles.color };
          });
          expect(redStyles.background).toBe('rgb(69, 10, 10)');
          expect(redStyles.border).toBe('rgb(248, 113, 113)');
          expect(redStyles.color).toBe('rgb(252, 165, 165)');

          await redButton.evaluate(el => {
               el.classList.remove('opacity-50');
               el.setAttribute('aria-disabled', 'false');
          });
          const enabledRedStyles = await redButton.evaluate(el => {
               const styles = getComputedStyle(el);
               return { background: styles.backgroundColor, border: styles.borderColor, color: styles.color };
          });
          expect(enabledRedStyles.background).toBe('rgb(69, 10, 10)');
          expect(enabledRedStyles.border).toBe('rgb(248, 113, 113)');
          expect(enabledRedStyles.color).toBe('rgb(252, 165, 165)');
     });

     test('account selector header close button closes the menu', async ({ page }) => {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.goto('/account-delegate');

          await page.locator('.mobile-drawer-actions button[aria-label="Open account selector"]').click();
          const menu = page.locator('.account-selector-menu');
          await expect(menu).toBeVisible();

          const copyButton = menu.locator('.account-selector-copy-button').first();
          const closeButton = menu.locator('.account-selector-close-button');
          const copyBox = await copyButton.boundingBox();
          const closeBox = await closeButton.boundingBox();
          const balanceBox = await menu.locator('.account-selector-menu-selected-actions > span').boundingBox();
          expect(copyBox).not.toBeNull();
          expect(closeBox).not.toBeNull();
          expect(balanceBox).not.toBeNull();
          expect(Math.abs((copyBox?.y ?? 0) - (closeBox?.y ?? 0))).toBeLessThanOrEqual(1);
          expect((closeBox?.x ?? 0)).toBeGreaterThan((copyBox?.x ?? 0));
          expect((balanceBox?.x ?? 0)).toBeGreaterThan((closeBox?.x ?? 0));

          await page.locator('.account-selector-close-button').click();
          await expect(menu).toBeHidden();
          await expect(page.locator('body')).not.toHaveClass(/mobile-overlay-open/);
     });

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
