import { uniqueId, VALID_ADDRESS } from '../../src/data/factories';
import { expect, test } from '../../src/fixtures';
import { ONE_CENT } from '../../src/utils/money';

test.describe('Orders API', () => {
  test('a new order starts as AWAITING_FULFILLMENT and its total = subtotal − discounts', async ({ api, customer }) => {
    const product = await api.randomProductInStock();
    const quantity = 2;

    const cartId = await customer.api.createCartWith(product.id, quantity);
    const created = await customer.api.placeOrder(cartId);
    const invoice = await customer.api.getInvoice(created.id);

    expect(invoice.status).toBe('AWAITING_FULFILLMENT');
    expect(invoice.invoicelines).toEqual([
      expect.objectContaining({ product_id: product.id, quantity, unit_price: product.price }),
    ]);
    expect(invoice.subtotal).toBeCloseTo(product.price * quantity, 2);
    // Within a cent: the shop rounds the discount and the total separately (BUG-005).
    const expectedTotal = invoice.subtotal - invoice.eco_discount_amount - invoice.additional_discount_amount;
    expect(Math.abs(invoice.total - expectedTotal)).toBeLessThanOrEqual(ONE_CENT);
  });

  // Business rule found while testing with random products: a cart of eco-friendly products only gets 5% off.
  test('a cart with only eco-friendly products gets a 5% eco discount', async ({ api, customer }) => {
    const product = await api.randomProductInStock({ ecoFriendly: true });
    const cartId = await customer.api.createCartWith(product.id, 2);
    const invoice = await customer.api.getInvoice((await customer.api.placeOrder(cartId)).id);

    const subtotal = product.price * 2;
    expect(invoice.eco_discount_percentage).toBe(5);
    // The amount is rounded to cents, so allow up to half a cent (e.g. 5% of 179.10 = 8.955).
    expect(Math.abs(invoice.eco_discount_amount - subtotal * 0.05)).toBeLessThanOrEqual(0.005 + 1e-9);
    expect(Math.abs(invoice.total - (subtotal - invoice.eco_discount_amount))).toBeLessThanOrEqual(ONE_CENT);
  });

  test('a cart without eco-friendly products gets no eco discount', async ({ api, customer }) => {
    const product = await api.randomProductInStock({ ecoFriendly: false });
    const cartId = await customer.api.createCartWith(product.id, 2);
    const invoice = await customer.api.getInvoice((await customer.api.placeOrder(cartId)).id);

    expect(invoice.eco_discount_amount).toBe(0);
    expect(invoice.total).toBeCloseTo(product.price * 2, 2);
  });

  test('allows only one Thor Hammer per cart', async ({ api }) => {
    const { data } = (await (await api.get('/products/search?q=Thor%20Hammer')).json()) as {
      data: { id: string; name: string }[];
    };
    const thorHammer = data.find((p) => p.name === 'Thor Hammer');
    expect(thorHammer, 'Thor Hammer is in the catalogue').toBeDefined();

    const cart = (await (await api.post('/carts')).json()) as { id: string };
    const one = await api.post(`/carts/${cart.id}`, { product_id: thorHammer!.id, quantity: 1 });
    expect(one.status()).toBe(200);

    const two = await api.post(`/carts/${cart.id}`, { product_id: thorHammer!.id, quantity: 2 });
    expect(two.status()).toBe(400);
    expect(await two.json()).toEqual({ message: 'You can only have one Thor Hammer in the cart.' });
  });

  test('rejects an order without a token (guests must use /invoices/guest)', async ({ api }) => {
    const cartId = await api.createCartWith((await api.randomProductInStock()).id);
    const res = await api.post('/invoices', { cart_id: cartId });
    expect(res.status()).toBe(401);
  });

  test('a guest can place an order without an account', async ({ api }) => {
    const cartId = await api.createCartWith((await api.randomProductInStock()).id);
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
    const cartId = await customer.api.createCartWith((await api.randomProductInStock()).id);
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
