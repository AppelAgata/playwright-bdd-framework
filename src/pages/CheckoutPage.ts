import { expect, type Locator, type Page } from '@playwright/test';

/** Four-step checkout: cart → sign in → billing address → payment. */
export class CheckoutPage {
  readonly productTitles: Locator;
  readonly cartTotal: Locator;
  readonly proceedFromCart: Locator;
  readonly proceedFromSignIn: Locator;
  readonly country: Locator;
  readonly proceedFromAddress: Locator;
  readonly paymentMethod: Locator;
  readonly finish: Locator;
  readonly paymentSuccess: Locator;
  readonly confirmation: Locator;

  constructor(readonly page: Page) {
    this.productTitles = page.getByTestId('product-title');
    this.cartTotal = page.getByTestId('cart-total');
    this.proceedFromCart = page.getByTestId('proceed-1');
    this.proceedFromSignIn = page.getByTestId('proceed-2');
    this.country = page.getByTestId('country');
    this.proceedFromAddress = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finish = page.getByTestId('finish');
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.confirmation = page.getByText(/Thanks for your order!/);
  }

  async goto() {
    await this.page.goto('/checkout');
    await expect(this.proceedFromCart).toBeVisible();
  }

  /** Signed-in customer: the billing address is pre-filled from their profile. */
  async completeAsSignedInCustomer(paymentLabel: string) {
    await this.proceedFromCart.click();
    await this.proceedFromSignIn.click();
    await expect(this.country).not.toHaveValue('');
    await this.proceedFromAddress.click();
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
