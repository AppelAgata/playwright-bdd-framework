import { expect, type Page } from '@playwright/test';
import { uniqueId } from '../../src/data/factories';
import { money, ONE_CENT } from '../../src/utils/money';
import { AdminOrdersPage } from '../../src/pages/AdminOrdersPage';
import { CheckoutPage } from '../../src/pages/CheckoutPage';
import { FavoritesPage } from '../../src/pages/FavoritesPage';
import { HomePage } from '../../src/pages/HomePage';
import { InvoicesPage } from '../../src/pages/InvoicesPage';
import { ProductPage } from '../../src/pages/ProductPage';
import type { ToolshopApi } from '../../src/api/ToolshopApi';
import { Given, test, Then, When } from './fixtures';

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
  const home = new HomePage(page);
  await expect(async () => {
    const names = await home.productNames.allInnerTexts();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name.toLowerCase(), `"${name}" should match "${term}"`).toContain(term.toLowerCase());
    }
  }).toPass({ timeout: 10_000 });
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

/** Puts a random in-stock product into the cart of the given browser session. */
async function addProductInStockToCart(
  page: Page,
  api: ToolshopApi,
  state: { productName?: string; productIsEcoFriendly?: boolean },
) {
  const picked = await api.randomProductInStock();
  test.info().annotations.push({ type: 'product', description: `${picked.name} (${picked.id})` });
  const product = new ProductPage(page);
  await product.goto(picked.id);
  // Eco-friendly products show an "ECO" badge inside the name element.
  await expect(product.name).toContainText(picked.name);
  await product.addToCartAndConfirm();
  await expect(product.cartQuantity).toHaveText('1');
  state.productName = picked.name;
  state.productIsEcoFriendly = picked.is_eco_friendly;
}

Given('I have a product that is in stock in my cart', async ({ customerPage, api, state }) => {
  await addProductInStockToCart(customerPage, api, state);
  state.shopperPage = customerPage;
});

Given('a visitor has a product that is in stock in the cart', async ({ page, api, state }) => {
  await addProductInStockToCart(page, api, state);
  state.shopperPage = page;
});

When('I check out paying with {string}', async ({ customerPage }, payment: string) => {
  const checkout = new CheckoutPage(customerPage);
  await checkout.goto();
  await checkout.completeAsSignedInCustomer(payment);
});

When('I check out as a guest paying with {string}', async ({ page }, payment: string) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.completeAsGuest(
    { email: `qa.guest.${uniqueId()}@example.com`, firstName: 'Guest', lastName: 'Portfolio' },
    payment,
  );
});

Then('I see the order confirmation with an invoice number', async ({ state }) => {
  state.invoiceNumber = await new CheckoutPage(shopper(state.shopperPage)).invoiceNumber();
  expect(state.invoiceNumber).toMatch(/^INV-\d+$/);
});

// --- cart ---

When('I change the quantity of that product to {int}', async ({ page, state }, quantity: number) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.setQuantity(pickedProduct(state.productName), quantity);
});

Then('the line total of that product is {int} times its unit price', async ({ page, state }, times: number) => {
  const line = new CheckoutPage(page).line(pickedProduct(state.productName));
  const unit = money(await line.unitPrice.innerText());
  await expect(line.linePrice).toHaveText(`$${(unit * times).toFixed(2)}`);
});

Then('the cart total equals the sum of the line totals minus the eco discount', async ({ page, state }) => {
  const checkout = new CheckoutPage(page);
  const lineTotals = (await checkout.lines.getByTestId('line-price').allInnerTexts()).map(money);
  const sum = lineTotals.reduce((a, b) => a + b, 0);
  // Business rule: a cart with only eco-friendly products gets 5% off (not shown as a separate line, see BUG-003).
  const expected = state.productIsEcoFriendly ? sum * 0.95 : sum;
  // Within a cent, because the shop's rounding of the discount is not ours (BUG-005).
  await expect(async () => {
    expect(Math.abs(money(await checkout.cartTotal.innerText()) - expected)).toBeLessThanOrEqual(ONE_CENT);
  }).toPass();
});

Then('the cart badge shows {int} items', async ({ page }, count: number) => {
  await expect(new ProductPage(page).cartQuantity).toHaveText(String(count));
});

When('I remove that product from the cart', async ({ page, state }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.remove(pickedProduct(state.productName));
});

Then('the cart is empty', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await expect(checkout.lines).toHaveCount(0);
  await expect(new ProductPage(page).cartQuantity).toBeHidden();
});

// --- sorting & filters ---

When('I sort the products by {string}', async ({ page }, label: string) => {
  await new HomePage(page).sortBy(label);
});

Then('the products are ordered by {word} {word}', async ({ page }, field: string, direction: string) => {
  const home = new HomePage(page);
  const compare = (a: string | number, b: string | number) =>
    typeof a === 'number' ? a - (b as number) : a.trim().localeCompare((b as string).trim(), 'en', { sensitivity: 'base' });
  // The list re-renders a moment after the API answers, so re-read it until it settles.
  await expect(async () => {
    const values: (string | number)[] = field === 'price' ? await home.prices() : await home.productNames.allInnerTexts();
    expect(values.length).toBeGreaterThan(1);
    const expected = [...values].sort(compare);
    if (direction === 'descending') expected.reverse();
    expect(values).toEqual(expected);
  }).toPass({ timeout: 10_000 });
});

When('I filter the products by the category {string}', async ({ page }, category: string) => {
  await new HomePage(page).filterByCategory(category);
});

function pickedProduct(name: string | undefined): string {
  if (!name) throw new Error('No product was put in the cart in this scenario');
  return name;
}

function shopper(page: Page | undefined): Page {
  if (!page) throw new Error('Nobody has put anything in a cart in this scenario');
  return page;
}

Then('the order is listed in my invoices', async ({ customerPage, state }) => {
  const invoices = new InvoicesPage(customerPage);
  await invoices.goto();
  await expect(invoices.row(requireInvoice(state.invoiceNumber))).toHaveCount(1);
});

When('the admin changes the status of my order to {string}', async ({ adminPage, state }, status: string) => {
  const orders = new AdminOrdersPage(adminPage);
  await orders.goto();
  const invoiceNumber = requireInvoice(state.invoiceNumber);
  await orders.search(invoiceNumber);
  await orders.open(invoiceNumber);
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
