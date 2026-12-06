import type { Page, Route } from '@playwright/test';
import { expect, test } from '../../src/fixtures';
import { HomePage } from '../../src/pages/HomePage';

/**
 * The UI under conditions that are hard to get from a real backend:
 * server errors, empty data, slow responses, exact data under our control.
 * Only the product list request is intercepted; everything else hits the live demo.
 */

const isProductList = (route: Route) => {
  const url = route.request().url();
  return url.endsWith('/products') || url.includes('/products?');
};

async function mockProductList(page: Page, handler: (route: Route) => Promise<void>) {
  await page.route('**/products**', async (route) => (isProductList(route) ? handler(route) : route.continue()));
}

const productList = (products: object[]) => ({
  current_page: 1,
  data: products,
  from: products.length ? 1 : null,
  last_page: 1,
  per_page: 9,
  to: products.length || null,
  total: products.length,
});

const fakeProduct = (name: string, price: number) => ({
  id: `MOCK${name.replace(/\W/g, '').toUpperCase()}`,
  name,
  description: 'Product injected by a mocked API response',
  price,
  is_location_offer: false,
  is_rental: false,
  co2_rating: 'A',
  in_stock: true,
  is_eco_friendly: false,
  product_image: { file_name: 'pliers01.avif', title: name },
  category: { id: '1', name: 'Hand Tools' },
  brand: { id: '1', name: 'ForgeFlex Tools' },
});

test.describe('Catalogue with a mocked product API', () => {
  test('renders exactly the products the API returns', async ({ page }) => {
    await mockProductList(page, (route) =>
      route.fulfill({ json: productList([fakeProduct('Mocked Hammer 3000', 99.99), fakeProduct('Mocked Saw', 5)]) }),
    );
    const home = new HomePage(page);
    await home.goto();

    await expect(home.productNames).toHaveText(['Mocked Hammer 3000', 'Mocked Saw']);
    await expect(home.productPrices).toHaveText(['$99.99', '$5.00']);
  });

  test('shows a "no products" message for an empty catalogue', async ({ page }) => {
    await mockProductList(page, (route) => route.fulfill({ json: productList([]) }));
    await page.goto('/');

    await expect(page.getByTestId('no-results')).toHaveText('There are no products found.');
    await expect(page.getByTestId('product-name')).toHaveCount(0);
  });

  test('shows loading placeholders until a slow response arrives', async ({ page }) => {
    // Hold the response until the test has checked the loading state: deterministic, no sleeps.
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    await mockProductList(page, async (route) => {
      await released;
      await route.continue();
    });

    await page.goto('/');
    const placeholders = page.locator('.card.skeleton');
    await expect(placeholders.first()).toBeVisible();
    await expect(page.getByTestId('product-name')).toHaveCount(0);

    release();
    await expect(page.getByTestId('product-name').first()).toBeVisible();
    await expect(placeholders).toHaveCount(0);
  });

  test('tells the user when the product list cannot be loaded (BUG-004)', async ({ page }) => {
    test.info().annotations.push({ type: 'issue', description: 'BUG-004: a 500 from the API leaves an empty page with no message' });
    test.fail(true, 'Known bug BUG-004');

    await mockProductList(page, (route) => route.fulfill({ status: 500, json: { message: 'Server Error' } }));
    await page.goto('/');

    await expect(page.getByRole('alert').or(page.getByText(/something went wrong|try again|could not load/i))).toBeVisible({
      timeout: 5_000,
    });
  });
});
