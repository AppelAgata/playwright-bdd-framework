import { expect, test } from '@playwright/test';
import { env } from '../../src/config/env';

/**
 * Runs before all other tests (project dependency in playwright.config.ts).
 * The target is a shared public demo, so when it is down or the shared admin account
 * is locked, fail once with a clear reason instead of with dozens of unrelated errors.
 */
test('demo API is reachable and the shared admin account can sign in', async ({ playwright }) => {
  const api = await playwright.request.newContext({ baseURL: env.apiUrl });

  const products = await api.get('/products', { maxRetries: 2 });
  expect(products.status(), `Demo API ${env.apiUrl} is not responding correctly`).toBe(200);

  const login = await api.post('/users/login', {
    data: { email: env.adminEmail, password: env.adminPassword },
    maxRetries: 2,
  });
  if (login.status() === 423) {
    throw new Error(
      `The shared demo admin account (${env.adminEmail}) is locked by someone's failed logins. ` +
        'Try again later, after the demo resets its data.',
    );
  }
  expect(login.status(), 'Admin sign-in failed').toBe(200);

  await api.dispose();
});
