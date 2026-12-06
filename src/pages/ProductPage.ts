import { expect, type Locator, type Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly addToCart: Locator;
  readonly addToFavorites: Locator;
  readonly cartQuantity: Locator;

  constructor(readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.price = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addToCart = page.getByTestId('add-to-cart');
    this.addToFavorites = page.getByTestId('add-to-favorites');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async goto(productId: string) {
    await this.page.goto(`/product/${productId}`);
    await expect(this.name).toBeVisible();
  }

  /**
   * The confirmation toast disappears after a few seconds, so it is not a reliable signal.
   * Wait for the API to confirm instead, then for the cart badge to update.
   */
  async addToCartAndConfirm() {
    const saved = this.page.waitForResponse(
      (r) => /\/carts\/[^/]+$/.test(r.url()) && r.request().method() === 'POST',
    );
    await expect(this.addToCart, 'product went out of stock on the shared demo').toBeEnabled();
    await this.addToCart.click();
    expect((await saved).status()).toBe(200);
    await expect(this.cartQuantity).not.toHaveText('');
  }

  async addToFavoritesAndConfirm() {
    const saved = this.page.waitForResponse(
      (r) => r.url().endsWith('/favorites') && r.request().method() === 'POST',
    );
    await this.addToFavorites.click();
    expect((await saved).status()).toBe(201);
  }
}
