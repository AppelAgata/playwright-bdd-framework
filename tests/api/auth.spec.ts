import { buildUser } from '../../src/data/factories';
import { expect, test } from '../../src/fixtures';

test.describe('Auth API', () => {
  test('registers a new customer and returns their profile', async ({ api }) => {
    const user = buildUser();
    const created = await api.register(user);
    expect(created.email).toBe(user.email);
    expect(created).not.toHaveProperty('password');
  });

  test('rejects registration with an email that is already taken', async ({ api, customer }) => {
    const res = await api.post('/users/register', buildUser({ email: customer.user.email }));
    expect(res.status()).toBe(409);
  });

  test('returns a token for valid credentials and the token identifies the user', async ({ api, customer }) => {
    const me = await customer.api.me();
    expect(me.email).toBe(customer.user.email);
    // Logging in again yields a fresh, valid token.
    const { access_token } = await api.login(customer.user.email, customer.user.password);
    expect(access_token).not.toBe('');
  });

  test('rejects a wrong password with 401', async ({ api, customer }) => {
    const res = await api.post('/users/login', { email: customer.user.email, password: 'Wrong!Passw0rd' });
    expect(res.status()).toBe(401);
  });

  test('rejects /users/me without a token', async ({ api }) => {
    const res = await api.get('/users/me');
    expect(res.status()).toBe(401);
  });

  test('locks the account after 3 failed logins, even for the correct password', async ({ api, customer }) => {
    const { email, password } = customer.user;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const res = await api.post('/users/login', { email, password: `Wrong!Passw0rd${attempt}` });
      expect(res.status(), `failed attempt ${attempt}`).toBe(401);
    }
    const locked = await api.post('/users/login', { email, password });
    expect(locked.status()).toBe(423);
    expect(await locked.json()).toEqual({ error: expect.stringMatching(/Account locked/) });
  });

  test('a customer cannot list all users (admin only)', async ({ customer }) => {
    const res = await customer.api.get('/users');
    expect([401, 403]).toContain(res.status());
  });
});
