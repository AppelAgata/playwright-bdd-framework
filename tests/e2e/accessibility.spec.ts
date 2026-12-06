import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { unexpectedViolations } from '../../src/a11y/knownViolations';
import { expect, test } from '../../src/fixtures';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Each page with an element that tells us it has finished rendering. */
const pages: { name: string; path: string; ready: (page: Page) => Locator }[] = [
  { name: 'catalogue', path: '/', ready: (page) => page.getByTestId('product-name').first() },
  { name: 'sign in', path: '/auth/login', ready: (page) => page.getByTestId('login-form') },
  { name: 'registration', path: '/auth/register', ready: (page) => page.getByTestId('register-submit') },
  { name: 'contact', path: '/contact', ready: (page) => page.getByTestId('contact-submit') },
  { name: 'empty cart', path: '/checkout', ready: (page) => page.getByText('Billing Address') },
];

test.describe('Accessibility (WCAG 2.1 AA, axe-core)', () => {
  for (const { name, path, ready } of pages) {
    test(`${name} page has no new WCAG 2.1 AA violations`, async ({ page }, testInfo) => {
      await page.goto(path);
      await expect(ready(page)).toBeVisible();

      const results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
      // Full results go into the report, including the known (accepted) violations.
      await testInfo.attach('axe-results.json', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });

      expect(unexpectedViolations(results), 'new accessibility violations (see docs/accessibility.md)').toEqual([]);
    });
  }

  test('password visibility toggle has an accessible name (A11Y-001)', async ({ page }) => {
    test.info().annotations.push({ type: 'issue', description: 'A11Y-001: the button is announced only as "button"' });
    test.fail(true, 'Known issue A11Y-001');

    await page.goto('/auth/login');
    const toggle = page.getByTestId('login-form').locator('button.btn-outline-secondary');
    await expect(toggle).toHaveAccessibleName(/show|hide|password/i);
  });
});
