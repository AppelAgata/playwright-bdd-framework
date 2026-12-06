import { mergeTests } from '@playwright/test';
import { createBdd, test as bddTest } from 'playwright-bdd';
import { test as appTest } from '../../src/fixtures';

/** Data shared between the steps of one scenario. */
type ScenarioState = {
  messageId?: string;
  invoiceNumber?: string;
};

// Same fixtures as the API tests (src/fixtures.ts), plus BDD support and per-scenario state.
export const test = mergeTests(bddTest, appTest).extend<{ state: ScenarioState }>({
  state: async ({}, use) => {
    await use({});
  },
});

export const { Given, When, Then } = createBdd(test);
