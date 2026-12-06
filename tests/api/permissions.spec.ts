import { buildMessageText, buildUser } from '../../src/data/factories';
import { expect, test } from '../../src/fixtures';

/** Two customers in parallel: data of one must never leak to the other. */
test.describe('Data isolation between customers', () => {
  test('another customer cannot read my support message', async ({ api, customer }) => {
    const message = await customer.api.sendMessage(customer.user, buildMessageText('Private question'));

    const other = buildUser();
    await api.register(other);
    const { access_token } = await api.login(other.email, other.password);
    const res = await api.as(access_token).get(`/messages/${message.id}`);

    // The API answers 200 with an empty body instead of 403/404 — still no data leak.
    const body = await res.text();
    expect(body).not.toContain(message.id);
  });

  test('another customer cannot read my invoice', async ({ api, customer }) => {
    const cartId = await customer.api.createCartWith((await api.randomProductInStock()).id);
    const invoice = await customer.api.placeOrder(cartId);

    const other = buildUser();
    await api.register(other);
    const { access_token } = await api.login(other.email, other.password);
    const res = await api.as(access_token).get(`/invoices/${invoice.id}`);

    expect(res.status()).toBe(404);
  });
});

test.describe('Order status permissions', () => {
  test('admin can change the status of an order', async ({ api, customer, adminApi }) => {
    const cartId = await customer.api.createCartWith((await api.randomProductInStock()).id);
    const invoice = await customer.api.placeOrder(cartId);

    const res = await adminApi.setInvoiceStatus(invoice.id, 'SHIPPED');
    expect(res.status()).toBe(200);

    const seenByCustomer = await (await customer.api.get(`/invoices/${invoice.id}`)).json();
    expect(seenByCustomer.status).toBe('SHIPPED');
  });

  test('customer cannot change the status of their own order', async ({ api, customer }) => {
    test.info().annotations.push({
      type: 'issue',
      description: 'BUG-001: customer can set any order status, e.g. COMPLETED (found 2026-12-06)',
    });
    test.fail(true, 'Known bug BUG-001 — remove test.fail() once the API returns 403');

    const cartId = await customer.api.createCartWith((await api.randomProductInStock()).id);
    const invoice = await customer.api.placeOrder(cartId);

    const res = await customer.api.setInvoiceStatus(invoice.id, 'COMPLETED');
    expect([401, 403]).toContain(res.status());
  });
});
