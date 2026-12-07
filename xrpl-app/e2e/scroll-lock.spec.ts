import { test, expect } from '@playwright/test';

test.describe('overlay scroll lock and blur', () => {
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
          await page.getByRole('tab', { name: 'Details' }).click();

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

     test('desktop inspector opens as a bounded right drawer', async ({ page }) => {
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.goto('/account-configurator');

          const inspector = page.locator('.context-inspector');
          if (await inspector.count() === 0) {
               await page.locator('.desktop-inspector-toggle').click();
          }
          await inspector.waitFor();
          const backdrop = page.locator('.context-inspector-backdrop');
          await expect(backdrop).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);

          const box = await inspector.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(360);
          expect(box!.width).toBeLessThanOrEqual(420);
          expect(box!.height).toBeLessThan(900);

          const overflow = await inspector.locator('.context-inspector-content').evaluate(el => getComputedStyle(el).overflowY);
          expect(overflow).toBe('auto');

          await page.keyboard.press('Escape');
          await expect(inspector).toBeHidden();
          await expect(backdrop).toBeHidden();
          await expect(page.locator('body')).not.toHaveClass(/scroll-locked/);
     });

     test('mobile inspector opens and closes as a bounded drawer', async ({ page }) => {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.goto('/account-configurator');

          await page.locator('.open-context-inspector').click();
          const inspector = page.locator('.context-inspector');
          await expect(inspector).toBeVisible();
          await expect(page.locator('.context-inspector-backdrop')).toBeVisible();
          await expect(page.locator('body')).toHaveClass(/scroll-locked/);

          const box = await inspector.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeLessThanOrEqual(366);
          expect(box!.height).toBeGreaterThan(0);

          await page.keyboard.press('Escape');
          await expect(inspector).toBeHidden();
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
