import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
  apiUrl: process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@practicesoftwaretesting.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'welcome01',
};
