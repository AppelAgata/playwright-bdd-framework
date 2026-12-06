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

## Observation — API returns 200 instead of 403/404 for someone else's message

`GET /messages/{id}` with another customer's token returns `200` and an empty body.
No data leaks, but the status code is misleading for API clients.
