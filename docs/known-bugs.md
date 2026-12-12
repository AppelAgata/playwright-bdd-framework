# Known bugs found while building the suite

Found in the public demo at https://practicesoftwaretesting.com (Angular UI v2.5, Toolshop API 5.0.0) on 2026-12-06.

## BUG-001 — Customer can change the status of their own order

| | |
|---|---|
| Severity | High (broken access control) |
| Area | API — `PUT /invoices/{id}/status` |
| Covered by | `tests/api/permissions.spec.ts` › "customer cannot change the status of their own order" (marked `test.fail`) |

**Steps**
1. Register a customer and sign in (`POST /users/login`).
2. Place an order (`POST /carts`, `POST /carts/{id}`, `POST /invoices`).
3. With the customer's token call `PUT /invoices/{id}/status` with `{"status": "COMPLETED", "status_message": "customer try"}`.

**Expected:** `403 Forbidden`, as only an admin may change an order status.
**Actual:** `200 {"success": true}`, and the status is changed.

## BUG-002 — Sending a reply before the message has loaded crashes the reply form

| | |
|---|---|
| Severity | Medium (user action silently lost) |
| Area | UI — message thread (`/account/messages/{id}`, `/admin/messages/{id}`) |
| Covered by | Worked around in `src/pages/MessageThreadPage.ts` (waits for the message to render) |

**Steps**
1. Open a message thread.
2. Type a reply and click **Reply** immediately, before the message details appear.

**Expected:** the reply is sent, or the form stays disabled until the message is loaded.
**Actual:** nothing is sent, the text stays in the field and the console shows
`TypeError: Cannot read properties of undefined (reading 'id') at addReply`.
The reply form is interactive before the component has the message object.

## BUG-003 — Cart total includes an eco discount that is never shown

| | |
|---|---|
| Severity | Low (pricing transparency; the amount itself is correct) |
| Area | UI — cart (`/checkout`, step 1) |
| Covered by | `features/cart.feature` (checks the discounted total), `tests/api/orders.spec.ts` (eco discount rule) |

**Steps**
1. Put only eco-friendly products (with the "ECO" badge) in the cart, e.g. one Wood Saw at $12.18.
2. Open the cart.

**Expected:** a separate "Eco discount −5%" line, so the total matches what the customer sees.
**Actual:** the only line says $12.18 but **Total** says $11.57. Nothing explains the difference.
The API invoice does report it (`eco_discount_percentage: 5`, `eco_discount_amount`).

## BUG-004 — Product list error leaves an empty page with no message

| | |
|---|---|
| Severity | Medium (user is left without feedback or a way to retry) |
| Area | UI — catalogue (`/`) |
| Covered by | `tests/e2e/network-mocking.spec.ts` › "tells the user when the product list cannot be loaded" (marked `test.fail`) |

**Steps**
1. Make the product list request fail with `500` (reproduced by mocking the response in Playwright).
2. Open the home page.

**Expected:** an error message, ideally with a "Try again" action.
**Actual:** the filters render, the product area stays empty, no message is shown. A visitor can't tell
an outage from an empty shop.

## BUG-005 — Invoice total is a cent off subtotal minus eco discount

| | |
|---|---|
| Severity | Low (one cent, but the invoice does not add up) |
| Area | API — orders (`POST /invoices`) |
| Covered by | `tests/api/orders.spec.ts` (totals accepted within one cent, see `ONE_CENT` in `src/utils/money.ts`) |

Found in CI as a flaky test: it failed only for some random products.

**Steps**
1. As a customer, put 2 × Super-thin Protection Gloves ($38.45, eco-friendly) in a cart.
2. Place the order and read the invoice.

**Expected:** `total` = `subtotal` − `eco_discount_amount` = 76.90 − 3.85 = **73.05**.
**Actual:** `total` is **73.06**. The discount (3.845) and the total (73.055) are each rounded on their own,
so whenever 5% of the subtotal ends in half a cent the invoice lines disagree by one cent.

## Observation — empty cart shows no message

Opening `/checkout` with an empty cart shows only the step indicator (Cart → Sign in → Billing Address → Payment),
with no "Your cart is empty" text and no link back to the shop.

## Observation — API returns 200 instead of 403/404 for someone else's message

`GET /messages/{id}` with another customer's token returns `200` and an empty body.
No data leaks, but the status code is misleading for API clients.
