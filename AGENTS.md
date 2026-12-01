# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and `body-parser` for JSON requests.
- Express serves plain HTML, CSS, and JavaScript from `public/`.
- The app stores products, orders, customers, settlements, and audit entries in `data/db.json`.

## Module map

- `routes/customers.js` lists khata accounts and recent settlements and records payments.
- `routes/orders.js` lists, retrieves, creates, and cancels orders.
- `routes/products.js` lists products and active coupons.
- `routes/reports.js` serves dashboard and GST reports, pricing previews, and admin export.
- `lib/coupons.js` normalizes coupon codes, validates eligibility, and calculates discounts.
- `lib/dates.js` formats local dates as `DD/MM/YYYY`, normalizes date inputs, and derives fiscal years.
- `lib/inventory.js` calculates sellable stock, checks and deducts stock, releases reservations, and summarizes inventory.
- `lib/invoice.js` calculates invoice figures and renders printable HTML.
- `lib/ledger.js` looks up customers, calculates balances, charges and reverses khata orders, and records settlements.
- `lib/orders.js` adds and retrieves orders, handles cancellation, and filters and sorts order history.
- `lib/pricing.js` calculates subtotals, discounts, GST, and checkout totals.
- `lib/reports.js` builds dashboard summaries and compares invoice figures with recorded order totals.
- `lib/store.js` reads and rewrites the JSON data file and maintains the audit log.
- `lib/tax.js` resolves GST rates and splits GST into CGST and SGST.

## Commands

- Start the app with `npm start` (runs `node server.js`, port 3000 by default).
- Run tests with `node --test`. The repo currently has no test files, and `npm test` is a placeholder.

## Rules

1. Write characterization tests before changing behavior.
2. Change only the production modules the ticket covers.
3. Tests use in-memory data and never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

Order history sorting and date filtering are broken because they compare day-first date strings. Khata settlements can corrupt customer balances because the ledger adds the raw payment amount, which the browser sends as text.

Allowed production files

- `lib/orders.js` (`list()` only)
- `lib/dates.js`
- `lib/ledger.js`
- `routes/customers.js`
