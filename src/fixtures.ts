import { test as base, type APIRequestContext, type Browser, type Page } from '@playwright/test';
import { ToolshopApi } from './api/ToolshopApi';
import { env } from './config/env';
import { buildUser, type NewUser } from './data/factories';

export type Actor = {
  user: NewUser;
  token: string;
  api: ToolshopApi;
};

type Fixtures = {
  apiContext: APIRequestContext;
  /** Anonymous API client. */
  api: ToolshopApi;
  /** A brand-new customer registered via API for this test only. */
  customer: Actor;
  /** Admin API client (shared public demo account). */
  adminApi: ToolshopApi;
  /** Browser session of `customer`, in its own context. */
  customerPage: Page;
  /** Browser session of the admin, in a separate context. */
  adminPage: Page;
};

export const test = base.extend<Fixtures>({
  apiContext: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({ baseURL: env.apiUrl });
    await use(ctx);
    await ctx.dispose();
  },

  api: async ({ apiContext }, use) => {
    await use(new ToolshopApi(apiContext));
  },

  customer: async ({ api }, use) => {
    const user = buildUser();
    await api.register(user);
    const { access_token } = await api.login(user.email, user.password);
    await use({ user, token: access_token, api: api.as(access_token) });
  },

  adminApi: async ({ api }, use) => {
    const { access_token } = await api.login(env.adminEmail, env.adminPassword);
    await use(api.as(access_token));
  },

  customerPage: async ({ browser, customer }, use) => {
    await withSession(browser, customer.token, use);
  },

  adminPage: async ({ browser, api }, use) => {
    const { access_token } = await api.login(env.adminEmail, env.adminPassword);
    await withSession(browser, access_token, use);
  },
});

/**
 * Opens a separate browser context that is already signed in:
 * the app keeps its JWT in localStorage under "auth-token",
 * so we inject a token obtained via API instead of clicking through the login form.
 */
async function withSession(browser: Browser, token: string, use: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ baseURL: env.baseUrl });
  await context.addInitScript((t) => window.localStorage.setItem('auth-token', t), token);
  const page = await context.newPage();
  await use(page);
  await context.close();
}

export { expect } from '@playwright/test';
