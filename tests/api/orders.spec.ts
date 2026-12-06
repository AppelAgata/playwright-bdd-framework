import { uniqueId, VALID_ADDRESS } from '../../src/data/factories';
import { expect, test } from '../../src/fixtures';

test.describe('Orders API', () => {
  test('a new order starts as AWAITING_FULFILLMENT and its total matches the cart', async ({ api, customer }) => {
    const productId = await api.firstProductInStock();
    const product = await api.getProduct(productId);
    const quantity = 2;

    const cartId = await customer.api.createCartWith(productId, quantity);
    const created = await customer.api.placeOrder(cartId);
    const invoice = await customer.api.getInvoice(created.id);

    expect(invoice.status).toBe('AWAITING_FULFILLMENT');
    expect(invoice.invoicelines).toEqual([
      expect.objectContaining({ product_id: productId, quantity, unit_price: product.price }),
    ]);
    expect(invoice.total).toBeCloseTo(product.price * quantity, 2);
  });

  test('rejects an order without a token (guests must use /invoices/guest)', async ({ api }) => {
    const cartId = await api.createCartWith(await api.firstProductInStock());
    const res = await api.post('/invoices', { cart_id: cartId });
    expect(res.status()).toBe(401);
  });

  test('a guest can place an order without an account', async ({ api }) => {
    const cartId = await api.createCartWith(await api.firstProductInStock());
    const res = await api.post('/invoices/guest', {
      billing_street: VALID_ADDRESS.street,
      billing_city: VALID_ADDRESS.city,
      billing_state: VALID_ADDRESS.state,
      billing_country: VALID_ADDRESS.country,
      billing_postal_code: VALID_ADDRESS.postal_code,
      payment_method: 'cash-on-delivery',
      payment_details: {},
      cart_id: cartId,
      guest_email: `qa.guest.${uniqueId()}@example.com`,
      guest_first_name: 'Guest',
      guest_last_name: 'Portfolio',
    });
    expect(res.status(), await res.text()).toBe(201);
    const invoice = await res.json();
    expect(invoice.user_id).toBeNull();
    expect(invoice.invoice_number).toMatch(/^INV-\d+$/);
  });

  test('rejects an order with an address that does not exist in the selected country', async ({ api, customer }) => {
    const cartId = await customer.api.createCartWith(await api.firstProductInStock());
    const res = await customer.api.post('/invoices', {
      billing_street: 'Main 1',
      billing_city: 'Paris',
      billing_state: 'Ile-de-France',
      billing_country: 'NL',
      billing_postal_code: '1012AB',
      payment_method: 'cash-on-delivery',
      payment_details: {},
      cart_id: cartId,
    });
    expect(res.status()).toBe(422);
    expect(await res.json()).toHaveProperty('billing_country');
  });
});
