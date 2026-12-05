import type { Locator, Page } from '@playwright/test';

export class AccountPage {
  readonly title: Locator;
  readonly userMenu: Locator;

  constructor(readonly page: Page) {
    this.title = page.getByTestId('page-title');
    this.userMenu = page.getByTestId('nav-menu');
  }

  async goto() {
    await this.page.goto('/account');
  }
}
