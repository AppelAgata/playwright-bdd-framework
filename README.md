# Playwright BDD framework — Toolshop

[![tests](https://github.com/AppelAgata/playwright-bdd-framework/actions/workflows/tests.yml/badge.svg)](https://github.com/AppelAgata/playwright-bdd-framework/actions/workflows/tests.yml)

End-to-end and API test framework in **Playwright + TypeScript** with **BDD (Gherkin)** and the **Page Object Model**, built against the public [Practice Software Testing](https://practicesoftwaretesting.com) demo shop.

What it shows:

- **Multi-session tests:** a customer and an admin act at the same time in separate browser contexts (support messages and replies).
- **API tests** with response **schema validation** (zod), including **permission and data-isolation checks** between customers.
- **Fast, independent setup:** every test registers its own customer via the API and injects the session token into the browser, so there is no shared state and no clicking through the login form when a test isn't about logging in.
- **Real bugs found and tracked:** see [docs/known-bugs.md](docs/known-bugs.md). A known bug is pinned with `test.fail()`, so the suite tells us when it gets fixed.
- **CI:** GitHub Actions on every push and PR, plus a nightly run against the live demo, sharded, with a merged HTML report.

## Test coverage

| Area | UI (BDD) | API |
|---|---|---|
| Sign in | valid login, wrong password | token, wrong password, no token, **account lock after 3 failed attempts** |
| Registration | | new customer, duplicate email (409) |
| Search | Scenario Outline for several terms, no results | |
| Sorting & filters | Scenario Outline: name A–Z / Z–A, price low–high / high–low; category filter | |
| Cart | change quantity (line total, cart total, badge), remove product | |
| Favorites | add a product, see it in the account | |
| Ordering | **cart → checkout → invoice; admin ships the order in a second session** | total = price × quantity, initial status, address validation, no token |
| Guest checkout | order without an account, address filled by postcode lookup | guest order (`user_id` is null) |
| Support messages | **customer ↔ admin replies in two sessions** | |
| Permissions | | customers can't read each other's messages or invoices, admin-only user list, order status (BUG-001) |

## Stack

Playwright Test · TypeScript · playwright-bdd · zod · GitHub Actions

## Project structure

```
features/                 Gherkin scenarios (UI)
  steps/                  step definitions + BDD fixtures
tests/api/                API tests (plain Playwright tests)
src/
  api/                    ToolshopApi client + response schemas
  pages/                  Page Objects
  data/                   test data builders
  config/env.ts           URLs and credentials (overridable via .env)
  fixtures.ts             shared fixtures: api, customer, adminApi, customerPage, adminPage
docs/known-bugs.md        bugs found while building the suite
```

## Run locally

Requires Node.js 22+.

```bash
npm ci
npx playwright install chromium
npm test            # everything
npm run test:api    # API only
npm run test:ui     # UI (BDD) only
npm run report      # open the last HTML report
```

Defaults point at the public demo. To use another environment, copy `.env.example` to `.env` and change the values.

## Design decisions

- **BDD for user-facing behaviour, plain tests for the API.** Gherkin pays off where scenarios are read by non-developers; API checks are clearer as code.
- **Own data per test.** The demo is shared with other people (the documented demo customer account was locked by someone else's failed logins), so tests never rely on pre-existing users or orders.
- **Wait for state, not for time.** No `waitForTimeout`; Page Objects wait for the UI state that matters (see BUG-002 for why waiting for the network response alone was not enough).
- **Polite load.** Few workers and one retry in CI, as the target is a public service.
