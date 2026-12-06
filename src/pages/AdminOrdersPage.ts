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

  /**
   * Waits for the initial order list. Searching before it arrives is a race:
   * the late initial list would overwrite the search results (seen in a stress run).
   */
  async goto() {
    const initialList = this.page.waitForResponse(
      (r) => /\/invoices\?page=/.test(r.url()) && r.request().method() === 'GET',
    );
    await this.page.goto('/admin/orders');
    expect((await initialList).status()).toBe(200);
    await expect(this.rows.first()).toBeVisible();
  }

  async search(invoiceNumber: string) {
    const done = this.page.waitForResponse((r) => r.url().includes('/invoices/search'));
    await this.searchInput.fill(invoiceNumber);
    await this.searchSubmit.click();
    expect((await done).status()).toBe(200);
    await expect(this.rows).toHaveCount(1);
    await expect(this.rows).toContainText(invoiceNumber);
  }

  /** Opens the order by its number, never by position in the list. */
  async open(invoiceNumber: string) {
    await this.rows.filter({ hasText: invoiceNumber }).locator('[data-test^="order-edit-"]').click();
    await expect(this.invoiceNumber).toHaveValue(invoiceNumber);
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
