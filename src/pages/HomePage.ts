import { expect, type Locator, type Page } from '@playwright/test';

/** Product catalogue with search (home page). */
export class HomePage {
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly productNames: Locator;
  readonly noResults: Locator;

  constructor(readonly page: Page) {
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.productNames = page.getByTestId('product-name');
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

  async openProduct(name: string) {
    await this.productNames.filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first().click();
  }
}
