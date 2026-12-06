import { expect, type Locator, type Page } from '@playwright/test';

/** Customer's list of invoices (/account/invoices). */
export class InvoicesPage {
  readonly title: Locator;
  readonly rows: Locator;

  constructor(readonly page: Page) {
    this.title = page.getByTestId('page-title');
    this.rows = page.locator('table tbody tr');
  }

  async goto() {
    await this.page.goto('/account/invoices');
    await expect(this.title).toHaveText('Invoices');
  }

  row(invoiceNumber: string): Locator {
    return this.rows.filter({ hasText: invoiceNumber });
  }
}
