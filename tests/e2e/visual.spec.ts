import { existsSync } from 'node:fs';
import { expect, test } from '../../src/fixtures';

/**
 * Visual regression on parts of the UI that do not change with live data.
 * Baselines are rendered on Linux in CI (fonts render differently on Windows/macOS) and committed
 * by the "Update visual baselines" workflow. Without a baseline the test is skipped, not failed.
 */
test.describe('Visual regression', () => {
  test.beforeEach(({}, testInfo) => {
    const updating = testInfo.config.updateSnapshots === 'all' || testInfo.config.updateSnapshots === 'changed';
    const baseline = testInfo.snapshotPath(snapshotName(testInfo.title), { kind: 'screenshot' });
    test.skip(!updating && !existsSync(baseline), 'No baseline yet: run the "Update visual baselines" workflow');
  });

  test('sign in form', async ({ page }, testInfo) => {
    await page.goto('/auth/login');
    await expect(page.getByTestId('login-form')).toHaveScreenshot(snapshotName(testInfo.title));
  });

  test('contact form', async ({ page }, testInfo) => {
    await page.goto('/contact');
    const form = page.locator('form').filter({ has: page.getByTestId('contact-submit') });
    await expect(form).toHaveScreenshot(snapshotName(testInfo.title));
  });

  test('product card', async ({ page }, testInfo) => {
    // Fixed data from a mocked API, so the card never changes because of live stock or prices.
    await page.route('**/products**', async (route) => {
      const url = route.request().url();
      if (!(url.endsWith('/products') || url.includes('/products?'))) return route.continue();
      await route.fulfill({
        json: {
          current_page: 1,
          last_page: 1,
          per_page: 9,
          total: 1,
          data: [
            {
              id: 'MOCKVISUAL',
              name: 'Visual Test Pliers',
              description: '',
              price: 12.5,
              is_location_offer: false,
              is_rental: false,
              co2_rating: 'B',
              in_stock: true,
              is_eco_friendly: true,
              product_image: { file_name: 'pliers01.avif', title: 'Pliers' },
              category: { id: '1', name: 'Hand Tools' },
              brand: { id: '1', name: 'ForgeFlex Tools' },
            },
          ],
        },
      });
    });
    await page.goto('/');
    const card = page.locator('a.card').filter({ hasText: 'Visual Test Pliers' });
    // `complete` is also true for a broken image, so wait until it has really been decoded.
    await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(card).toHaveScreenshot(snapshotName(testInfo.title));
  });
});

const snapshotName = (title: string) => `${title.replace(/\W+/g, '-')}.png`;
