import { expect, test } from '@playwright/test';

const routesWithFieldHelpers = [
     '/create-credentials',
     '/send-xrp',
     '/account-configurator',
     '/trustlines',
];

test('field helper buttons consistently use the information-circle icon', async ({ page }) => {
     for (const route of routesWithFieldHelpers) {
          await page.goto(route);
          await page.locator('main.workspace-main').waitFor();

          const helperIcons = page.locator('button:has(ng-icon[name="heroInformationCircle"])');
          await expect(helperIcons.first()).toBeVisible();
          await expect(page.locator('ng-icon[name="heroQuestionMarkCircle"]')).toHaveCount(0);
     }
});
