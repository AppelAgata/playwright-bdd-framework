import { expect } from '@playwright/test';
import { AccountPage } from '../../src/pages/AccountPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { Given, Then, When } from './fixtures';

Given('I am a registered customer', async ({ customer }) => {
  // The `customer` fixture registers a fresh account via API.
  expect(customer.token).toBeTruthy();
});

When('I sign in with my email and password', async ({ page, customer }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(customer.user.email, customer.user.password);
});

When('I sign in with a wrong password', async ({ page, customer }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(customer.user.email, 'Wrong!Passw0rd');
});

Then('I am on my account page', async ({ page }) => {
  const account = new AccountPage(page);
  await expect(page).toHaveURL(/\/account$/);
  await expect(account.title).toHaveText('My account');
});

Then('I see the login error {string}', async ({ page }, message: string) => {
  await expect(new LoginPage(page).error).toContainText(message);
});

Then('I am still on the sign in page', async ({ page }) => {
  await expect(page).toHaveURL(/\/auth\/login$/);
});
