# Central store report integration

All seven existing report screens now request database records through the authenticated central store API. Browser demo mode still uses its existing sample data. The existing transaction and master APIs remain available; see [README.md](README.md) for their fields and routes.

## Run

1. Configure `backend/.env` from `backend/.env.example` with your MySQL `DATABASE_URL`.
2. From `backend`, run `pnpm install`, `pnpm db:generate`, `pnpm db:deploy`, and `pnpm build`. The existing central store migrations already contain the required tables; reports need no new schema migration.
3. For an empty development database only, `pnpm db:seed:central-store` adds the supplied sample records.
4. Provision a `central-store` account using `backend/scripts/provision-account.mjs` and its documented environment variables. Start the API with `pnpm dev`.
5. In `frontend/.env.local`, set `VITE_DATA_MODE=server` and `VITE_API_URL=http://127.0.0.1:4000/api`. Start the frontend with `pnpm dev`; restart Vite after changing environment variables. Use the normal central store sign-in, outside `/review` mode.
6. Set backend `CORS_ORIGINS` to the frontend URL printed by Vite. Open Store Reports and select Generate Report.

On Windows PowerShell, use `pnpm.cmd` or `npm.cmd` if script execution policy blocks the `.ps1` launcher. `npm.cmd run test:central-store` runs the report checks without a database. `npm.cmd run typecheck` checks the backend; `npm.cmd run build` in `frontend` checks and builds the frontend.

## API and filters

All endpoints are `GET /api/central-store/reports/{kind}`. Existing session authentication and the `central-store` role guard apply. Supply **every filter** listed below, including the specified empty strings or “All” values. Names match the frontend types exactly; arrays and unknown query keys are rejected. Dates use `YYYY-MM-DD`; optional expiry dates may be empty. Date periods are inclusive.

| Kind | Query fields |
| --- | --- |
| `stock` | `store`, `category`, `itemId`, `status`, `asOf`, `opening` |
| `grn` | `from`, `to`, `store`, `supplier`, `grnNo`, `poNo`, `itemId`, `status`, `approval` |
| `purchase` | `from`, `to`, `supplier`, `poNo`, `category`, `status` |
| `vendor` | `from`, `to`, `supplier`, `category`, `status` |
| `issue` | `from`, `to`, `store`, `department`, `itemId`, `issueNo`, `issueType`, `status` |
| `ageing` | `store`, `category`, `itemId`, `batch`, `range`, `expiryFrom`, `expiryTo`, `expiry`, `asOf` |
| `consumption` | `from`, `to`, `store`, `category`, `itemId`, `department` |

Example browser request (the frontend adds the existing session cookie):

```ts
const filters = new URLSearchParams({
  store: 'Central Store', category: 'All categories', itemId: 'All items',
  status: 'All', opening: '2026-10-01', asOf: '2026-10-29',
});
const response = await fetch(`/api/central-store/reports/stock?${filters}`, {
  credentials: 'include',
});
const report = await response.json();
```

The actual frontend uses the configured API base URL through `http`, rather than assuming the API shares Vite's origin.

Every success returns `{kind, filters, generatedAt, rows, snapshot}`. `generatedAt` is an ISO timestamp; dates and local document times retain the existing hospital conventions. `snapshot` contains **categories, items, batches, movements, vendors, locations, indents, prs, pos, grns, issues, returns, adjustments, today**, with the same nested fields used by the existing frontend. It is not a reduced list response: drill-downs keep source headers, lines, allocations and activity histories.

## Result and display field coverage

| Kind | Fields in each result row |
| --- | --- |
| `stock` | `itemId`, `name`, `category`, `unit`, `opening`, `received`, `returned`, `issued`, `adjustments`, `closing`, `available`, `status`, `sources` |
| `grn` | Complete GRN: `id`, `type`, `at`, `poId`, `vendor`, `store`, `location`, `challan`, `challanDate`, `invoiceNo`, `invoiceDate`, `receivedBy`, `createdAt`, `document`, `remarks`, `directReason`, `authRef`, `authDocs`, `status`, `verificationRemarks`, `qtyCheck`, `policyCheck`, `verifiedBy`, `verifiedAt`, `postedBy`, `postedAt`, `appliedToStock`, `lines`, `activity` |
| `purchase` | Complete PO: `id`, `date`, `vendor`, `linkedPr`, `expected`, `location`, `paymentTerms`, `notes`, `status`, `items`, `activity` |
| `vendor` | `vendor`, `pos` (complete POs), `ordered`, `received`, `pending`, `last` |
| `issue` | `key`, `issue` (complete issue), `itemId`, `batch`, `qty` |
| `ageing` | `key`, `itemId`, `name`, `batch`, `receipt`, `receiptRef`, `expiry`, `available`, `age`, `bucket`, `expiryStatus`, `mapped` |
| `consumption` | `itemId`, `name`, `unit`, `opening`, `received`, `issued`, `returned`, `net`, `closing`, `average`, `sources` |

Nested record fields are preserved as follows. Optional fields without a recorded value may be omitted from JSON; they are not invented or defaulted to zero.

| Record | Fields |
| --- | --- |
| Stock ledger source | `id`, `no`, `batch`, `expiry`, `location`, `sourceRef`, `itemId`, `at`, `type`, `reference`, `qtyIn`, `qtyOut`, `balance`, `by`, `source`, `remarks` |
| GRN line | `itemId`, `batch`, `delivered`, `free`, `mfg`, `expiry`, `storage`, `remarks`, `rate`, `accepted`, `rejected`, `quarantined`, `notes` |
| PO item | `itemId`, `ordered`, `unitPrice`, `discount`, `taxPct` |
| Issue | `id`, `indentId`, `department`, `requestedBy`, `date`, `time`, `issuedBy`, `status`, `remarks`, `appliedToStock`, `lines`, `activity` |
| Issue line | `itemId`, `batch`, `qty`, `approved`, `previous` |
| Return | `id`, `issueId`, `department`, `date`, `time`, `returnedBy`, `receivedBy`, `status`, `remarks`, `verificationNotes`, `decision`, `verifiedBy`, `verifiedAt`, `appliedToStock`, `lines`, `activity` |
| Return line | `itemId`, `batch`, `qty`, `allocations` |
| Return condition allocation | `condition`, `qty`, `reason`, `remarks` |
| Current batch | `id`, `itemId`, `received`, `accepted`, `available`, `expiry`, `manufactured`, `supplier`, `grn`, `grnPosted`, `location`, `blocked` |
| Activity | `at`, `activity`, `staff`, `details` |

The UI retains every existing column and output: Stock Statement and item/batch details; GRN summary, daily, monthly and receipt details; purchase summary, trend and order lines; vendor summary, comparison and item details; issue summary, department analysis and returns; ageing summary, distribution, expiry risk and batch details; consumption summary, monthly trend, department analysis and item movements. Grouping, search, sorting, pagination and PDF/CSV presentation continue to use the existing UI helpers over the returned records.

## Queries and rules

- Runtime database queries: `snapshot.ts`, including every parent/line relationship and the explicit mapping to frontend field names. Report filters and primary result calculations: `reports.ts`. Routes: `routes.ts`.
- MySQL review/execution copy: `backend/database/central-store-report-queries.sql`. It selects every persisted column from all central store tables, joining item codes, vendor names and document numbers. Separate line queries avoid multiplying totals through multi-line joins. These are source queries; application filters and report calculations are in `reports.ts`.
- Reports read a repeatable-read transaction and never change stock. The frontend refreshes related detail records from the same response. Responses have `Cache-Control: no-store`.
- Closing = opening + posted receipts + accepted stock returns + signed adjustments − confirmed issues. Source movements remain available for reconciliation.
- Purchase receipt values include paid accepted quantities from posted GRNs. Free quantities and unposted receipts do not add paid received value. PO commitments retain their recorded discounts and tax.
- Issue and consumption reports use confirmed issues and accepted returns; pending/draft returns are excluded. Recorded net usage is the existing net issue measure, normalized over inclusive days, rather than clinical consumption.
- Historical ageing omits future receipts and marks historical batch balances `null`, because the current schema does not store a complete historical batch-balance snapshot. Unknown receipt dates and unmapped batches remain visible. Stock statements still calculate historical item closing balances from the ledger. Where no ledger exists, the existing opening balance convention uses current recorded stock; verify imported opening balances before using those periods for reconciliation.
- New report requests clear old rows, display loading/errors, support Retry, and ignore late responses. Report output is disabled while a query is pending or failed. Server mode does not substitute demo records after an API error.
- Snapshot queries currently read all central store records before filtering. This preserves full detail coverage for the existing workspace; a large production ledger should use scoped database reads and server pagination.

## Validation

`tests/central-store-reports.test.ts` covers all seven reports, stock arithmetic, field preservation, scope filters, posted valuation, invalid date/query rejection, historical ageing and draft/pending exclusions. Live authenticated MySQL/browser verification requires a configured database and central store account; it is separate from these fixture-based checks.
