import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { env } from './src/config/env';

const bddTestDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: 'features/steps/*.ts',
});

export default defineConfig({
  // A shared public demo: keep the load polite.
  workers: process.env.CI ? 2 : 3,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' },
  },
  reporter: process.env.CI
    ? [['blob'], ['github'], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: env.baseUrl,
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: 'tests/setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'api',
      testDir: 'tests/api',
      dependencies: ['setup'],
    },
    {
      name: 'ui',
      testDir: bddTestDir,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    // Smoke scenarios on other engines and a phone viewport.
    {
      name: 'ui-firefox',
      testDir: bddTestDir,
      grep: /@smoke/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'ui-webkit',
      testDir: bddTestDir,
      grep: /@smoke/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'ui-mobile',
      testDir: bddTestDir,
      grep: /@smoke/,
      dependencies: ['setup'],
      use: { ...devices['Pixel 7'] },
    },
    // Non-BDD browser checks: network mocking, accessibility, visual regression.
    {
      name: 'e2e',
      testDir: 'tests/e2e',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
