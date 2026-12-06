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

  toast(text: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: text }).first();
  }

  async addToCartAndConfirm() {
    await this.addToCart.click();
    await expect(this.toast('Product added to shopping cart.')).toBeVisible();
  }

  async addToFavoritesAndConfirm() {
    await this.addToFavorites.click();
    await expect(this.toast('Product added to your favorites list.')).toBeVisible();
  }
}
