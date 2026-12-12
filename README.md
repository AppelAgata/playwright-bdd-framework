# Playwright BDD framework — Toolshop

[![tests](https://github.com/AppelAgata/playwright-bdd-framework/actions/workflows/tests.yml/badge.svg)](https://github.com/AppelAgata/playwright-bdd-framework/actions/workflows/tests.yml)

End-to-end and API test framework in **Playwright + TypeScript** with **BDD (Gherkin)** and the **Page Object Model**, built against the public [Practice Software Testing](https://practicesoftwaretesting.com) demo shop.

📊 **Latest test report:** https://appelagata.github.io/playwright-bdd-framework/ (published from `main` by CI)

What it shows:

- **Multi-session tests:** a customer and an admin act at the same time in separate browser contexts (support messages, shipping an order).
- **API tests** with response **schema validation** (zod), **permission and data-isolation checks** and **business rules** (eco discount, quantity limits).
- **Network mocking:** server errors, empty data, slow responses and exact data under the test's control.
- **Accessibility:** WCAG 2.1 AA checks with axe-core that fail only on *new* violations; findings in [docs/accessibility.md](docs/accessibility.md).
- **Visual regression** on stable parts of the UI, with baselines rendered in CI.
- **Cross-browser and mobile:** smoke scenarios on Chromium, Firefox, WebKit and a Pixel 7 viewport.
- **Real bugs found and tracked:** [docs/known-bugs.md](docs/known-bugs.md). A known bug is pinned with `test.fail()`, so the suite tells us when it gets fixed.
- **Stable on a shared public demo:** own data per test, retries for dropped connections only, a health check before the run, a flaky-test summary after it.

## Test coverage

| Area | UI (BDD) | API |
|---|---|---|
| Sign in | valid login, wrong password | token, wrong password, no token, **account lock after 3 failed attempts** |
| Registration | | new customer, duplicate email (409) |
| Search | Scenario Outline for several terms, no results | |
| Sorting & filters | Scenario Outline: name A–Z / Z–A, price low–high / high–low; category filter | |
| Cart | change quantity (line total, cart total with eco discount, badge), remove product | one Thor Hammer per cart |
| Favorites | add a product, see it in the account | |
| Ordering | **cart → checkout → invoice; admin ships the order in a second session** | total = subtotal − discounts, **5% eco discount**, initial status, address validation, no token |
| Guest checkout | order without an account, address filled by postcode lookup | guest order (`user_id` is null) |
| Support messages | **customer ↔ admin replies in two sessions** | |
| Permissions | | customers can't read each other's messages or invoices, admin-only user list, order status (BUG-001) |

Browser-level checks (`tests/e2e`):

| Check | What |
|---|---|
| Network mocking | catalogue renders exactly the mocked data; empty catalogue message; loading placeholders while a response is held; error message on HTTP 500 (BUG-004) |
| Accessibility | catalogue, sign in, registration, contact, empty cart; password toggle name (A11Y-001) |
| Visual | sign in form, contact form, product card with mocked data |

## Test projects

| Project | Runs | Browser |
|---|---|---|
| `setup` | health check: demo API up, shared admin account not locked (all others depend on it) | — |
| `api` | `tests/api` | — |
| `ui` | all BDD scenarios | Chromium |
| `ui-firefox`, `ui-webkit`, `ui-mobile` | scenarios tagged `@smoke` | Firefox, WebKit, Pixel 7 |
| `e2e` | `tests/e2e`: mocking, accessibility, visual | Chromium |

## Stack

Playwright Test · TypeScript · playwright-bdd · zod · axe-core · GitHub Actions · GitHub Pages

## Project structure

```
features/                 Gherkin scenarios (UI)
  steps/                  step definitions + BDD fixtures
tests/
  setup/                  health check before the run
  api/                    API tests
  e2e/                    network mocking, accessibility, visual regression
src/
  api/                    ToolshopApi client (with retries) + response schemas
  pages/                  Page Objects
  a11y/                   accepted (known) accessibility violations
  data/                   test data builders
  config/env.ts           URLs and credentials (overridable via .env)
  fixtures.ts             shared fixtures: api, customer, adminApi, customerPage, adminPage
scripts/test-summary.mjs  flaky/failed test summary for the CI job page
scripts/start-toolshop.sh starts and seeds the Toolshop in CI
ci/                       Docker Compose file and nginx config for that Toolshop
docs/                     bugs and accessibility findings
```

## Run locally

Requires Node.js 22+.

```bash
npm ci
npx playwright install chromium firefox webkit
npm test                                # everything
npm run test:api                        # API only
npm run test:ui                         # BDD scenarios in Chromium
npx playwright test --project=e2e       # mocking, accessibility, visual
npx playwright test --grep @smoke       # smoke scenarios in every browser
npm run report                          # open the last HTML report
```

Defaults point at the public demo. To use another environment, copy `.env.example` to `.env` and change the values.

## CI

The public demo answers requests from GitHub-hosted runners with **403** (bot protection), so CI does not use it. Each job starts its own copy of the Toolshop from the images its authors publish ([ci/toolshop.compose.yml](ci/toolshop.compose.yml), [scripts/start-toolshop.sh](scripts/start-toolshop.sh)), seeds a fresh database and runs the tests against `localhost`. Locally the tests run against the public demo by default.

- **`tests`** runs on every push and PR and nightly: 2 shards, merged HTML + JSON report, a job summary listing flaky and failed tests, and on `main` the report is published to GitHub Pages (enable *Settings → Pages → Source: GitHub Actions*).
- **`Update visual baselines`** is started by hand after an intended UI change. It renders the screenshots on Linux and commits them. Until baselines exist, visual tests are skipped instead of failing; locally on Windows/macOS they are skipped too, as fonts render differently there.

## Design decisions

- **BDD for user-facing behaviour, plain tests for the API and technical checks.** Gherkin pays off where scenarios are read by non-developers; API, mocking and accessibility checks are clearer as code.
- **Own data per test.** The demo is shared with other people (the documented demo customer account was locked by someone else's failed logins), so tests never rely on pre-existing users or orders.
- **No fixed products.** Stock on the demo runs out, so carts get a random in-stock product. This also surfaced two business rules (eco discount, one Thor Hammer per cart) and BUG-003.
- **Wait for state, not for time.** No `waitForTimeout`; Page Objects wait for the API response or UI state that matters. Two real races were found this way (BUG-002, and an admin search that was overwritten by a late initial list).
- **Retry the network, not the test.** The API client retries dropped connections and 429/5xx; CI allows one test retry, and every retried test is listed as flaky in the job summary.
- **Own environment in CI.** A fresh database per job means no locked accounts, no sold-out products and no other people's data; the same suite still runs against the shared demo locally.
- **Polite load.** Few workers; cross-browser runs only the smoke scenarios.
