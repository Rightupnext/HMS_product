Central Store & Procurement is backed by authenticated Express routes and MySQL tables. The frontend uses these routes when `VITE_DATA_MODE=server` and the user signs in with a `central-store` account. Open central store demo remains a separate browser-only mode with the same records.

Store reports now have authenticated query endpoints for all seven report families. See [REPORTS.md](REPORTS.md) for every filter/result field, SQL queries, frontend integration, setup and verification.

The schema is in `backend/prisma/schema.prisma`; migration `20261029000000_central_store` creates 20 `cs_*` tables. Matching review copies are under `db/`.

| Entity / table | Persisted fields |
| --- | --- |
| Item master / `cs_items` | `code`, `name`, `category`, `itemType`, `manufacturer`, `description`, `unit`, `minimumStock`, `reorderLevel`, `maximumStock`, `location`, `batchTracked`, `expiryTracked`, `stockWithoutBatch`, `storageConditions`, `hsnCode`, `taxPct`, `purchaseUnit`, `preferredVendor`, `remarks`, `isActive`, `createdBy` / `updatedBy` names, timestamps (migration `20261029010000_central_store_master`) |
| Item categories / `cs_categories` | `code`, `name`, `description`, `isActive`, `createdBy`, `updatedBy`, timestamps |
| Batches / `cs_batches` | `itemId`, `batchNo`, `receivedQty`, `acceptedQty`, `availableQty`, `expiryDate`, `manufacturedDate`, `supplier`, `grnNo`, `grnPostedDate`, `location`, `blocked`, timestamps |
| Stock ledger / `cs_movements` | `refKey` (idempotency), `movementNo`, `itemId`, `movedAt`, `type`, `reference`, `qtyIn`, `qtyOut`, `balance`, `performedBy`, `source`, `remarks`, `batchNo`, `expiryDate`, `location`, `sourceRef` |
| Vendors / `cs_vendors` | `code`, `name`, `vendorType`, `description`, `contactPerson`, `phone`, `altPhone`, `email`, `website`, `addressLine1`, `addressLine2`, `city`, `state`, `postalCode`, `country`, `gstin`, `pan`, `paymentTerms`, `remarks`, `isActive`, `createdBy` / `updatedBy`, timestamps (migration `20261029020000_central_store_vendor_location`) |
| Store locations / `cs_locations` | `code`, `name`, `store`, `locationType`, `description`, `building`, `floor`, `room`, `notes`, `parentCode`, `storageConditions`, `restrictions`, `isActive`, `createdBy` / `updatedBy`, timestamps |
| Activity history / `cs_activity` | `entityType`, `entityNo`, `position`, `at`, `activity`, `staff`, `details`, `actorId` — shared by every document below |
| Department indents / `cs_indents`, `cs_indent_items` | number, date, department, requested by, priority, required by, status, purpose, linked issue; lines: item, requested, approved, issued, remarks |
| Purchase requests / `cs_purchase_requests`, `cs_purchase_request_items` | number, date, required by, requested by, priority, source, remarks, status, review, linked PO; lines: item, requested, approved, unit cost, remarks |
| Purchase orders / `cs_purchase_orders`, `cs_purchase_order_items` | number, date, vendor, linked PR, expected date, location, payment terms, notes, status; lines: item, ordered, unit price, discount, tax % |
| Goods receipts / `cs_grns`, `cs_grn_lines` | number, receipt type, received at, PO, vendor, store, location, challan no/date, invoice no/date, received by, recorded at, document, remarks, direct reason, authorization ref/docs, status, verification remarks, quantity/policy checks, verified by/at, posted by/at; batch allocations: item, batch, delivered, free, mfg, expiry, storage, remarks, rate, accepted, rejected, quarantined, inspection notes |
| Stock issues / `cs_stock_issues`, `cs_stock_issue_lines` | number, indent, department, requested by, date, time, issued by, status, remarks; lines: item, batch, qty, approved and previously-issued snapshots |
| Issue returns / `cs_issue_returns`, `cs_issue_return_lines`, `cs_issue_return_allocations` | number, issue, department, date, time, returned by, received by, status, remarks, verification notes, decision, verified by/at; lines: item, batch, qty; condition splits: condition, qty, reason, remarks |
| Stock adjustments / `cs_adjustments` | number, date, location, item, batch, system stock snapshot, physical count, reason, remarks, evidence, requested by (+ account id), status, posted, approved by/at, posted by/at, review remarks, rejection reason |

Header tables also keep `createdBy` / `updatedBy` account ids and `createdAt` / `updatedAt`. Quantities are whole units of each item unit; money is `DECIMAL(12,2)` rupees.

Rules run on the server inside one serializable transaction per action (`rules.ts` mirrors the frontend checks): PO outstanding quantities, batch/expiry and duplicate-batch checks, accept + reject + hold = delivered, indent remaining quantities and saleable batch stock, returnable balances, adjustment snapshot matching the ledger, and separation of duties (the requester cannot approve, reject or post an adjustment). Only posting a GRN, confirming an issue, accepting a return or posting an adjustment changes stock; each writes a `cs_movements` row keyed by `refKey`, so a posting cannot be applied twice. Document numbers (`IND-2026-0146`, `MOV-2026-0314` …) come from `number_sequences`.

All routes are under `/api/central-store`, require a `central-store` session, and answer `{id, blockers?, snapshot}`:

| Method | Path | Action |
| --- | --- | --- |
| POST / PUT | `/items`, `/items/:code` | Add or edit an item master record (units and tracking locked once the item is used) |
| POST | `/items/:code/status` (`{active}`) | Deactivate (blocked by stock or open documents) or reactivate |
| POST / PUT | `/categories`, `/categories/:code` | Add or edit a category; a rename is applied to linked items |
| POST | `/categories/:code/status` (`{active}`) | Deactivate (blocked by active linked items) or reactivate |
| POST / PUT | `/vendors`, `/vendors/:code` | Add or edit a vendor (name locked once POs or GRNs use it) |
| POST | `/vendors/:code/status` (`{active}`) | Deactivate (blocked by open POs or unposted GRNs) or reactivate |
| POST / PUT | `/locations`, `/locations/:code` | Add or edit a store location (name locked once stock or documents reference it) |
| POST | `/locations/:code/status` (`{active}`) | Deactivate (blocked by remaining stock or unresolved receipts / adjustments) or reactivate |
| GET | `/snapshot` | Full state: categories, items, batches, movements, vendors, locations, indents, prs, pos, grns, issues, returns, adjustments |
| POST / PUT | `/indents`, `/indents/:no` | Save draft or submit (`{data, submit}`) |
| POST / DELETE | `/indents/:no/submit`, `/indents/:no` | Submit or delete a draft |
| POST / PUT | `/purchase-requests`, `/purchase-requests/:no` | Save draft or submit |
| POST / DELETE | `/purchase-requests/:no/submit`, `/:no/review` (`{approve}`), `/purchase-requests/:no` | Submit, approve/reject, delete draft |
| POST / PUT | `/purchase-orders`, `/purchase-orders/:no` | Save draft or submit; a linked approved PR becomes Converted to PO |
| POST | `/purchase-orders/:no/status` (`{to}`) | Pending Approval → Approved → Sent to Vendor |
| POST / PUT | `/grns`, `/grns/:no` | Record receipt (draft or submitted) |
| POST | `/grns/:no/verification`, `/grns/:no/submit-approval`, `/grns/:no/post` | Save inspection, verify (returns blockers), post accepted stock |
| POST / PUT | `/issues`, `/issues/:no` | Save draft or confirm (`{data, confirm}`) |
| POST | `/issues/:no/confirm`, `/issues/:no/cancel` | Confirm a draft (posts stock, updates indent) or cancel it |
| POST / PUT | `/returns`, `/returns/:no` | Save draft or submit for verification |
| POST | `/returns/:no/verify` (`{decision, notes}`) | Accept / Partially Accept / Reject; good quantity returns to stock |
| POST / PUT | `/adjustments`, `/adjustments/:no` | Save draft or submit; system stock is read from the ledger |
| POST | `/adjustments/:no/submit` · `/cancel` · `/approve` · `/reject` · `/post` | Approval workflow and one-time ledger posting |

Setup: `pnpm db:deploy` applies the migration; `pnpm db:seed:central-store` loads the master data and the illustrative records from `prisma/central-store-seed.json` (exported from the frontend demo records; skipped when items already exist). `pnpm db:setup` runs both. Create a sign-in with `HMS_ACCOUNT_ROLE=central-store node scripts/provision-account.mjs` (after `pnpm build`).
