Packages & Pricing is backed by authenticated Express routes and MySQL tables. The frontend uses these routes when `VITE_DATA_MODE=server` and the user signs in to Pricing. Open pricing demo remains a separate browser-only mode.

The complete schema is in `backend/prisma/schema.prisma`; migration `20261027040000_packaging_pricing` creates five tables. Matching review copies are under `db/`.

| Entity / table | Persisted fields |
| --- | --- |
| Prices / `pricing_prices` | `id`, `code`, `name`, `category`, `serviceType`, `department`, `specialty`, `unit`, `amountPaise`, `effectiveFrom`, `effectiveTo`, `status`, `revision`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt` |
| Packages / `pricing_packages` | `id`, `code`, `name`, `pricePaise`, `validFrom`, `validTo`, `status`, `revision`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt` |
| Included services / `pricing_package_services` | `packageId`, `priceId`, `position`; exposed as ordered `serviceIds` and read-only `services` |
| Discount rules / `pricing_discounts` | `id`, `code`, `name`, `category`, `percentage`, `validFrom`, `validTo`, `status`, `revision`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt` |
| Audit / `pricing_audits` | `id`, `entityType`, `entityId`, `action`, `actorId`, `snapshot` containing before/after values, `createdAt` |

INR amounts are integer paise, stored as unsigned BIGINT and returned as safe JSON numbers. The maximum supported amount is 99,999,999,900 paise. Discount percentages have two decimal places and must be greater than zero and at most 100. Dates use `YYYY-MM-DD`; price effective dates are optional, while package and discount validity dates are required. Dates, consultation type, categories, statuses, code uniqueness and service references are validated on the server.

Package service counts, total individual prices and savings are calculated from referenced catalog records. They are not trusted from submitted totals and are not stored as a second copy of service prices. Package writes update the header, ordered service links and audit record in one transaction. PUT requests require the current `revision`; stale or concurrent updates return 409. Server-generated IDs, actor IDs, timestamps and audit fields cannot be supplied by the client. Record codes remain immutable after creation. Mark a record Inactive instead of deleting it; referenced prices are protected by foreign keys.

All routes below are under `/api/pricing` and require an HMS session:

| Method | Path | Result |
| --- | --- | --- |
| GET | `/catalog` | Consistent `{version:1, prices, packages, discounts}` snapshot |
| GET / POST | `/prices` | List / create prices |
| GET / PUT | `/prices/:id` | Read / update a price |
| GET / POST | `/packages` | List / create packages |
| GET / PUT | `/packages/:id` | Read / update a package |
| POST | `/packages/preview` | Validate the draft and calculate current service prices without saving |
| GET / POST | `/discounts` | List / create discount rules |
| GET / PUT | `/discounts/:id` | Read / update a rule |
| GET | `/audit/:type/:id` | Last 100 audit records; type is `price`, `package` or `discount` |

Lists accept `search` and `status`; price and discount lists also accept `category`. Categories are `consultation`, `investigation`, `surgery`, `room`, `procedure` and `medicine`. Statuses are `Active`, `Inactive` and `Not specified`.

Pricing and front-office accounts may read and modify the catalog. Billing accounts have read-only access. Other roles cannot use this API; dedicated pricing accounts cannot access patient or clinical routes. Existing cookie sessions, password hashing, origin checks and login rate limits apply. There is no unauthenticated pricing write endpoint.

From `backend/`, configure `DATABASE_URL` and `CORS_ORIGINS` in `.env`, then run:

```powershell
npm.cmd run db:generate
npm.cmd run db:deploy
npm.cmd run build
npm.cmd start
```

Create a dedicated pricing account with a password you choose. The command does not overwrite existing accounts or passwords:

```powershell
$pricingCredential = Get-Credential -Message 'Choose the pricing account email and password'
$env:PRICING_ACCOUNT_EMAIL = $pricingCredential.UserName
$env:PRICING_ACCOUNT_NAME = 'Pricing Staff'
$env:PRICING_ACCOUNT_PASSWORD = $pricingCredential.GetNetworkCredential().Password
npm.cmd run pricing:account
Remove-Item Env:PRICING_ACCOUNT_PASSWORD
```

Passwords must have at least 12 characters. The existing `scripts/provision-account.mjs` also supports `HMS_ACCOUNT_ROLE=pricing`.

In `frontend/.env.local`, enable the API and restart Vite:

```dotenv
VITE_API_URL=/api
VITE_DATA_MODE=server
```

Allow the actual frontend origin in backend `CORS_ORIGINS` (for example `http://127.0.0.1:5173`). Sign out of any existing demo, select Pricing and sign in with the pricing account. Server mode loads database records, confirms saves through the API, preserves drafts on save failures and reports catalog outages. It never substitutes or uploads browser demo records. The connected database starts empty; no illustrative prices, packages, patient records or default credentials are seeded by this module.

`npm.cmd run test:pricing` in the backend creates a uniquely named temporary MySQL database, applies all migrations, runs 18 HTTP/database integration tests, and drops only that test database. The database user must be able to create and drop test databases. Frontend `npm.cmd run test:pricing` covers eight domain checks. `tests/pricing-server-browser.html` covers 11 server-mode UI behaviors with a controlled API fixture, including failed saves, revisions, canonical IDs and outage handling; `tests/pricing-browser.html` covers the 21 demo interactions.
