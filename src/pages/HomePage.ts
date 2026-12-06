import { expect, type Locator, type Page } from '@playwright/test';
import { money } from '../utils/money';

/** Product catalogue with search, sorting and filters (home page). */
export class HomePage {
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly sort: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly noResults: Locator;

  constructor(readonly page: Page) {
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.sort = page.getByTestId('sort');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.noResults = page.getByTestId('no-results');
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.productNames.first()).toBeVisible();
  }

  async search(term: string) {
    const done = this.page.waitForResponse((r) => r.url().includes('/products/search'));
    await this.searchInput.fill(term);
    await this.searchSubmit.click();
    await done;
  }

  /** The product list is requested with the HTTP QUERY method; parameters travel in the body. */
  private productsLoaded(bodyContains: string) {
    return this.page.waitForResponse(
      (r) => r.url().endsWith('/products') && (r.request().postData() ?? '').includes(bodyContains),
    );
  }

  async sortBy(label: string) {
    const option = await this.sort.locator('option', { hasText: label }).getAttribute('value');
    const done = this.productsLoaded(`"sort":"${option}"`);
    await this.sort.selectOption({ label });
    await done;
  }

  async filterByCategory(name: string) {
    const done = this.productsLoaded('by_category');
    await this.page.getByRole('checkbox', { name, exact: true }).check();
    await done;
  }

  async prices(): Promise<number[]> {
    return (await this.productPrices.allInnerTexts()).map(money);
  }

  async openProduct(name: string) {
    await this.productNames.filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first().click();
  }
}
