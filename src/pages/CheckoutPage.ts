import { expect, type Locator, type Page } from '@playwright/test';
import { VALID_ADDRESS } from '../data/factories';

export type Guest = { email: string; firstName: string; lastName: string };

/** Four-step checkout: cart → sign in → billing address → payment. */
export class CheckoutPage {
  readonly lines: Locator;
  readonly cartTotal: Locator;
  readonly proceedFromCart: Locator;
  readonly proceedFromSignIn: Locator;
  readonly guestEmail: Locator;
  readonly guestFirstName: Locator;
  readonly guestLastName: Locator;
  readonly guestSubmit: Locator;
  readonly proceedAsGuest: Locator;
  readonly country: Locator;
  readonly postalCode: Locator;
  readonly houseNumber: Locator;
  readonly street: Locator;
  readonly city: Locator;
  readonly proceedFromAddress: Locator;
  readonly paymentMethod: Locator;
  readonly finish: Locator;
  readonly paymentSuccess: Locator;
  readonly confirmation: Locator;

  constructor(readonly page: Page) {
    this.lines = page.locator('table tbody tr').filter({ has: page.getByTestId('product-title') });
    this.cartTotal = page.getByTestId('cart-total');
    this.proceedFromCart = page.getByTestId('proceed-1');
    this.proceedFromSignIn = page.getByTestId('proceed-2');
    this.guestEmail = page.getByTestId('guest-email');
    this.guestFirstName = page.getByTestId('guest-first-name');
    this.guestLastName = page.getByTestId('guest-last-name');
    this.guestSubmit = page.getByTestId('guest-submit');
    this.proceedAsGuest = page.getByTestId('proceed-2-guest');
    this.country = page.getByTestId('country');
    this.postalCode = page.getByTestId('postal_code');
    this.houseNumber = page.getByTestId('house_number');
    this.street = page.getByTestId('street');
    this.city = page.getByTestId('city');
    this.proceedFromAddress = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finish = page.getByTestId('finish');
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.confirmation = page.getByText(/Thanks for your order!/);
  }

  async goto() {
    await this.page.goto('/checkout');
  }

  // --- step 1: cart ---

  line(productName: string) {
    const row = this.lines.filter({ has: this.page.getByTestId('product-title').filter({ hasText: productName }) });
    return {
      quantity: row.getByTestId('product-quantity'),
      unitPrice: row.getByTestId('product-price'),
      linePrice: row.getByTestId('line-price'),
      // The remove button has no test id or accessible name; it is the only danger button in the row.
      remove: row.locator('.btn-danger'),
    };
  }

  async setQuantity(productName: string, quantity: number) {
    const saved = this.page.waitForResponse(
      (r) => r.url().endsWith('/product/quantity') && r.request().method() === 'PUT',
    );
    const input = this.line(productName).quantity;
    await input.fill(String(quantity));
    await input.press('Tab');
    expect((await saved).status()).toBe(200);
  }

  async remove(productName: string) {
    const removed = this.page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/carts/'));
    await this.line(productName).remove.click();
    expect((await removed).ok()).toBe(true);
  }

  // --- steps 2–4 ---

  /** Signed-in customer: the billing address is pre-filled from their profile. */
  async completeAsSignedInCustomer(paymentLabel: string) {
    await this.proceedFromCart.click();
    await this.proceedFromSignIn.click();
    await expect(this.country).not.toHaveValue('');
    await this.proceedFromAddress.click();
    await this.pay(paymentLabel);
  }

  /** Guest: no account, the address is filled via the postcode lookup. */
  async completeAsGuest(guest: Guest, paymentLabel: string) {
    await this.proceedFromCart.click();
    await this.page.getByRole('tab', { name: 'Continue as Guest' }).click();
    await this.guestEmail.fill(guest.email);
    await this.guestFirstName.fill(guest.firstName);
    await this.guestLastName.fill(guest.lastName);
    await this.guestSubmit.click();
    await this.proceedAsGuest.click();

    await this.country.selectOption(VALID_ADDRESS.country);
    await this.postalCode.fill(VALID_ADDRESS.postal_code);
    await this.houseNumber.fill(VALID_ADDRESS.house_number);
    await this.houseNumber.press('Tab');
    await expect(this.street).toHaveValue(VALID_ADDRESS.street);
    await expect(this.city).toHaveValue(VALID_ADDRESS.city);
    await this.proceedFromAddress.click();
    await this.pay(paymentLabel);
  }

  private async pay(paymentLabel: string) {
    await this.paymentMethod.selectOption({ label: paymentLabel });
    await this.finish.click();
    await expect(this.paymentSuccess).toHaveText('Payment was successful');
    await this.finish.click();
    await expect(this.confirmation).toBeVisible();
  }

  async invoiceNumber(): Promise<string> {
    const text = await this.confirmation.innerText();
    const match = text.match(/INV-\d+/);
    if (!match) throw new Error(`No invoice number in: ${text}`);
    return match[0];
  }
}
