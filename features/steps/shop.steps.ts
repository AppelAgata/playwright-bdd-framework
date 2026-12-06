import { expect, type Page } from '@playwright/test';
import { AdminOrdersPage } from '../../src/pages/AdminOrdersPage';
import { CheckoutPage } from '../../src/pages/CheckoutPage';
import { FavoritesPage } from '../../src/pages/FavoritesPage';
import { HomePage } from '../../src/pages/HomePage';
import { InvoicesPage } from '../../src/pages/InvoicesPage';
import { ProductPage } from '../../src/pages/ProductPage';
import { Given, Then, When } from './fixtures';

async function openProduct(page: Page, name: string): Promise<ProductPage> {
  const home = new HomePage(page);
  await home.goto();
  await home.search(name);
  await home.openProduct(name);
  const product = new ProductPage(page);
  await expect(product.name).toHaveText(name);
  return product;
}

// --- search (anonymous visitor) ---

Given('I am on the shop home page', async ({ page }) => {
  await new HomePage(page).goto();
});

When('I search for {string}', async ({ page }, term: string) => {
  await new HomePage(page).search(term);
});

Then('I see at least one product', async ({ page }) => {
  await expect(new HomePage(page).productNames.first()).toBeVisible();
});

Then('every product shown contains {string} in its name', async ({ page }, term: string) => {
  const names = await new HomePage(page).productNames.allInnerTexts();
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) {
    expect(name.toLowerCase(), `"${name}" should match "${term}"`).toContain(term.toLowerCase());
  }
});

Then('I see no products', async ({ page }) => {
  const home = new HomePage(page);
  await expect(home.productNames).toHaveCount(0);
  await expect(home.noResults).toHaveText('There are no products found.');
});

// --- favorites ---

When('I add {string} to my favorites', async ({ customerPage }, name: string) => {
  const product = await openProduct(customerPage, name);
  await product.addToFavoritesAndConfirm();
});

Then('{string} is listed in my favorites', async ({ customerPage }, name: string) => {
  const favorites = new FavoritesPage(customerPage);
  await favorites.goto();
  await expect(favorites.product(name)).toBeVisible();
});

// --- ordering ---

Given('I have {string} in my cart', async ({ customerPage }, name: string) => {
  const product = await openProduct(customerPage, name);
  await product.addToCartAndConfirm();
  await expect(product.cartQuantity).toHaveText('1');
});

When('I check out paying with {string}', async ({ customerPage }, payment: string) => {
  const checkout = new CheckoutPage(customerPage);
  await checkout.goto();
  await checkout.completeAsSignedInCustomer(payment);
});

Then('I see the order confirmation with an invoice number', async ({ customerPage, state }) => {
  state.invoiceNumber = await new CheckoutPage(customerPage).invoiceNumber();
  expect(state.invoiceNumber).toMatch(/^INV-\d+$/);
});

Then('the order is listed in my invoices', async ({ customerPage, state }) => {
  const invoices = new InvoicesPage(customerPage);
  await invoices.goto();
  await expect(invoices.row(requireInvoice(state.invoiceNumber))).toHaveCount(1);
});

When('the admin changes the status of my order to {string}', async ({ adminPage, state }, status: string) => {
  const orders = new AdminOrdersPage(adminPage);
  await orders.goto();
  await orders.search(requireInvoice(state.invoiceNumber));
  await orders.openFirstResult();
  await expect(orders.invoiceNumber).toHaveValue(requireInvoice(state.invoiceNumber));
  await orders.changeStatus(status);
});

Then('my order has the status {string}', async ({ customer, state }, status: string) => {
  // The customer UI does not show the order status, so it is checked through the customer's own API session.
  const invoice = await customer.api.findInvoice(requireInvoice(state.invoiceNumber));
  expect(invoice.status).toBe(status);
});

function requireInvoice(invoiceNumber: string | undefined): string {
  if (!invoiceNumber) throw new Error('No order was placed in this scenario');
  return invoiceNumber;
}
