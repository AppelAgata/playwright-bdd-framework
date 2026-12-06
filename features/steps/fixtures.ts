import { mergeTests, type Page } from '@playwright/test';
import { createBdd, test as bddTest } from 'playwright-bdd';
import { test as appTest } from '../../src/fixtures';

/** Data shared between the steps of one scenario. */
type ScenarioState = {
  messageId?: string;
  invoiceNumber?: string;
  /** Product picked for this scenario (random, in stock). */
  productName?: string;
  productIsEcoFriendly?: boolean;
  /** Browser session of whoever is shopping: a signed-in customer or an anonymous visitor. */
  shopperPage?: Page;
};

// Same fixtures as the API tests (src/fixtures.ts), plus BDD support and per-scenario state.
export const test = mergeTests(bddTest, appTest).extend<{ state: ScenarioState }>({
  state: async ({}, use) => {
    await use({});
  },
});

export const { Given, When, Then } = createBdd(test);
