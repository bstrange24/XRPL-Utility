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

test('field helper icons are vertically aligned with secondary text', async ({ page }) => {
     for (const route of routesWithFieldHelpers) {
          await page.goto(route);
          await page.locator('main.workspace-main').waitFor();

          const alignmentDeltas = await page.evaluate(() =>
               Array.from(
                    document.querySelectorAll<HTMLButtonElement>(
                         'button:has(> ng-icon[name="heroInformationCircle"])',
                    ),
               ).flatMap((button) => {
                    const row = button.parentElement;
                    const text = row?.querySelector<HTMLElement>(':scope > p.text-secondary');
                    const icon = button.querySelector<HTMLElement>('ng-icon[name="heroInformationCircle"]');
                    if (!text || !icon) {
                         return [];
                    }

                    const textRect = text.getBoundingClientRect();
                    const iconElement = icon.querySelector<HTMLElement>('svg') ?? icon;
                    const iconRect = iconElement.getBoundingClientRect();
                    return [Math.abs((textRect.top + textRect.height / 2) - (iconRect.top + iconRect.height / 2))];
               }),
          );

          expect(alignmentDeltas.length).toBeGreaterThan(0);
          for (const delta of alignmentDeltas) {
               expect(delta).toBeLessThanOrEqual(1);
          }
     }
});
