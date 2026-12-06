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
    return this.request.get(path, { headers: this.headers() });
  }
  post(path: string, data?: Body) {
    return this.request.post(path, { headers: this.headers(), data });
  }
  put(path: string, data?: Body) {
    return this.request.put(path, { headers: this.headers(), data });
  }

  // --- users ---
  async register(user: NewUser) {
    return parse(await this.post('/users/register', user), 201, UserResponse);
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
  async firstProductInStock(): Promise<string> {
    const res = await this.get('/products?page=1');
    expect(res.status()).toBe(200);
    const { data } = (await res.json()) as { data: { id: string; in_stock: boolean; is_rental: boolean }[] };
    const product = data.find((p) => p.in_stock && !p.is_rental);
    if (!product) throw new Error('No product in stock on the first page');
    return product.id;
  }
  async createCartWith(productId: string, quantity = 1): Promise<string> {
    const cart = await this.post('/carts');
    expect(cart.status()).toBe(201);
    const { id } = (await cart.json()) as { id: string };
    const add = await this.post(`/carts/${id}`, { product_id: productId, quantity });
    expect(add.status()).toBe(200);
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
