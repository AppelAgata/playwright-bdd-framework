import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { z } from 'zod';
import { VALID_ADDRESS, type NewUser } from '../data/factories';
import {
  InvoiceList,
  InvoiceResponse,
  InvoiceWithStatus,
  LoginResponse,
  MessageResponse,
  Product,
  UserResponse,
} from './schemas';

type Body = Record<string, unknown>;

export type ProductInStock = { id: string; name: string; price: number; is_eco_friendly: boolean };

/** Products the shop allows only once per cart (tested separately in tests/api/orders.spec.ts). */
export const LIMITED_TO_ONE_PER_CART = ['Thor Hammer'];

const RETRYABLE_STATUSES = [429, 502, 503, 504];
const MAX_ATTEMPTS = 3;

/**
 * Thin client for the Toolshop REST API.
 * Raw methods return the APIResponse (for negative tests);
 * domain methods assert the status and validate the response schema.
 */
export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  as(token: string): ToolshopApi {
    return new ToolshopApi(this.request, token);
  }

  private headers() {
    return {
      Accept: 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
    };
  }

  get(path: string) {
    return this.send('get', path);
  }
  post(path: string, data?: Body) {
    return this.send('post', path, data);
  }
  put(path: string, data?: Body) {
    return this.send('put', path, data);
  }

  /**
   * The demo is a shared public service: connections sometimes drop and the server can be busy.
   * Network errors (ECONNRESET) are retried by Playwright itself (`maxRetries`);
   * "try again later" statuses are retried here with a short backoff.
   * Real answers (2xx, 4xx) are never retried, so negative tests still see them.
   */
  private async send(method: 'get' | 'post' | 'put', path: string, data?: Body): Promise<APIResponse> {
    for (let attempt = 1; ; attempt++) {
      const res = await this.request[method](path, { headers: this.headers(), data, maxRetries: 2 });
      if (!RETRYABLE_STATUSES.includes(res.status()) || attempt === MAX_ATTEMPTS) return res;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }

  // --- users ---
  async register(user: NewUser) {
    const res = await this.post('/users/register', user);
    if (res.status() === 409) {
      // Test users have unique emails, so 409 means a dropped connection was retried
      // after the account had already been created. Confirm it by signing in.
      const { access_token } = await this.login(user.email, user.password);
      return this.as(access_token).me();
    }
    return parse(res, 201, UserResponse);
  }
  async login(email: string, password: string) {
    return parse(await this.post('/users/login', { email, password }), 200, LoginResponse);
  }
  async me() {
    return parse(await this.get('/users/me'), 200, UserResponse);
  }

  // --- support messages ---
  async sendMessage(user: NewUser, text: string, subject = 'customer-service') {
    const name = `${user.first_name} ${user.last_name}`;
    return parse(await this.post('/messages', { name, email: user.email, subject, message: text }), 200, MessageResponse);
  }
  async replyToMessage(messageId: string, text: string) {
    const res = await this.post(`/messages/${messageId}/reply`, { message: text });
    expect(res.status(), await res.text()).toBe(201);
  }

  // --- orders ---
  /**
   * A random product that can be bought right now.
   * Stock on the shared demo changes as people (and these tests) place orders, so tests never
   * depend on one specific product; picking at random also spreads orders across the catalogue.
   */
  async randomProductInStock(filter: { ecoFriendly?: boolean } = {}): Promise<ProductInStock> {
    const inStock: ProductInStock[] = [];
    for (const page of [1, 2, 3, 4, 5, 6]) {
      const res = await this.get(`/products?page=${page}`);
      expect(res.status()).toBe(200);
      const { data } = (await res.json()) as { data: (ProductInStock & { in_stock: boolean; is_rental: boolean })[] };
      inStock.push(
        ...data
          .filter((p) => p.in_stock && !p.is_rental && !LIMITED_TO_ONE_PER_CART.includes(p.name))
          .filter((p) => filter.ecoFriendly === undefined || p.is_eco_friendly === filter.ecoFriendly)
          .map(({ id, name, price, is_eco_friendly }) => ({ id, name, price, is_eco_friendly })),
      );
    }
    if (inStock.length === 0) throw new Error(`No product in stock matching ${JSON.stringify(filter)}`);
    return inStock[Math.floor(Math.random() * inStock.length)];
  }
  async createCartWith(productId: string, quantity = 1): Promise<string> {
    const cart = await this.post('/carts');
    expect(cart.status()).toBe(201);
    const { id } = (await cart.json()) as { id: string };
    const add = await this.post(`/carts/${id}`, { product_id: productId, quantity });
    expect(add.status(), `add ${quantity} × ${productId} to cart: ${await add.text()}`).toBe(200);
    return id;
  }
  async placeOrder(cartId: string) {
    const res = await this.post('/invoices', {
      billing_street: VALID_ADDRESS.street,
      billing_house_number: VALID_ADDRESS.house_number,
      billing_city: VALID_ADDRESS.city,
      billing_state: VALID_ADDRESS.state,
      billing_country: VALID_ADDRESS.country,
      billing_postal_code: VALID_ADDRESS.postal_code,
      payment_method: 'cash-on-delivery',
      payment_details: {},
      cart_id: cartId,
    });
    return parse(res, 201, InvoiceResponse);
  }
  async getInvoice(invoiceId: string) {
    return parse(await this.get(`/invoices/${invoiceId}`), 200, InvoiceWithStatus);
  }
  /** Finds an invoice by its number in the signed-in customer's own invoices. */
  async findInvoice(invoiceNumber: string) {
    const { data } = await parse(await this.get('/invoices?page=1'), 200, InvoiceList);
    const invoice = data.find((i) => i.invoice_number === invoiceNumber);
    if (!invoice) throw new Error(`Invoice ${invoiceNumber} not found among the customer's invoices`);
    return invoice;
  }
  async getProduct(productId: string) {
    return parse(await this.get(`/products/${productId}`), 200, Product);
  }
  setInvoiceStatus(invoiceId: string, status: string, statusMessage = 'Updated by automated test') {
    return this.put(`/invoices/${invoiceId}/status`, { status, status_message: statusMessage });
  }
}

async function parse<T extends z.ZodType>(res: APIResponse, status: number, schema: T): Promise<z.infer<T>> {
  const body = await res.text();
  expect(res.status(), `${res.url()} -> ${body.slice(0, 300)}`).toBe(status);
  return schema.parse(JSON.parse(body));
}
