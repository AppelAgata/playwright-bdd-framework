import { expect, type Locator, type Page } from '@playwright/test';

/** Admin: order list with search, and the order edit view. */
export class AdminOrdersPage {
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly rows: Locator;
  readonly status: Locator;
  readonly updateStatus: Locator;
  readonly invoiceNumber: Locator;

  constructor(readonly page: Page) {
    this.searchInput = page.getByTestId('order-search-query');
    this.searchSubmit = page.getByTestId('order-search-submit');
    this.rows = page.locator('table tbody tr');
    this.status = page.getByTestId('order-status');
    this.updateStatus = page.getByTestId('update-status-submit');
    this.invoiceNumber = page.getByTestId('invoice-number');
  }

  async goto() {
    await this.page.goto('/admin/orders');
    await expect(this.searchInput).toBeVisible();
  }

  async search(invoiceNumber: string) {
    const done = this.page.waitForResponse((r) => r.url().includes('/invoices/search'));
    await this.searchInput.fill(invoiceNumber);
    await this.searchSubmit.click();
    await done;
    await expect(this.rows).toHaveCount(1);
  }

  async openFirstResult() {
    await this.rows.first().locator('[data-test^="order-edit-"]').click();
    await expect(this.status).toBeVisible();
  }

  async changeStatus(status: string) {
    await this.status.selectOption(status);
    const saved = this.page.waitForResponse(
      (r) => /\/invoices\/[^/]+\/status$/.test(r.url()) && r.request().method() === 'PUT',
    );
    await this.updateStatus.click();
    expect((await saved).status()).toBe(200);
  }
}
