import { expect, type Locator, type Page } from '@playwright/test';

export class FavoritesPage {
  readonly title: Locator;

  constructor(readonly page: Page) {
    this.title = page.getByTestId('page-title');
  }

  async goto() {
    await this.page.goto('/account/favorites');
    await expect(this.title).toHaveText('Favorites');
  }

  product(name: string): Locator {
    return this.page.getByText(name, { exact: true });
  }
}
