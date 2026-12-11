The Laboratory workspace uses authenticated Express routes, Prisma and MySQL. It covers request registration, sample collection, result entry, previous-date records, report review, approval, final release, PDFs, print activity, assistant conversations and uploaded attachments. Open laboratory demo remains separate from the connected database.

The complete models are in `backend/prisma/schema.prisma`. Migration `20261028000000_laboratory` adds eight tables without changing existing clinical or pricing records. Matching schema and migration review copies are in `db/`.

| Table | Stored fields |
| --- | --- |
| `laboratory_requests` | `id`, `patientId`, `patientName`, `age`, `sex`, `mobile`, `encounterId`, `clinicalRequestId`, `careRequestId`, `testId`, `investigation`, `sample`, `doctor`, `source`, `documentDate`, `testDate`, `testTime`, `indication`, `notes`, `priority`, `status`, `requestedAt`, `collectedAt`, `collectedBy`, `revision`, `createdBy`, `updatedAt` |
| `laboratory_reports` | `id`, `requestId`, `date`, `remark`, `notes`, `resultChecked`, `status`, `version`, `revision`, `reviewChecks`, `reviewRemarks`, `approvalRemarks`, `verifiedBy`, `verifiedById`, `verifiedAt`, `approvedBy`, `approvedById`, `releasedAt`, `printedAt`, `createdBy`, `createdAt`, `updatedAt` |
| `laboratory_result_values` | `id`, `reportId`, `position`, `parameter`, `value`, `unit`, `reference` |
| `laboratory_previous_records` | `reportId`, `patientId`, `investigation`, `doctor`, `date`, `sample`, `reason` |
| `laboratory_audits` | `id`, `requestId`, `reportId`, `revision`, `action`, `actorId`, `actor`, `note`, before/after `snapshot`, `createdAt` |
| `laboratory_conversations` | `id`, `reportId`, `reference`, `engine`, `createdBy`, `createdAt`, `updatedAt` |
| `laboratory_messages` | `id`, `conversationId`, `position`, `role`, `text`, `kind`, report/comparison `context`, `createdAt` |
| `laboratory_attachments` | `id`, `reportId`, `name`, `mime`, `size`, binary `content`, `uploadedBy`, `createdAt` |

Patient demographics come from the registered Patient record and are captured on the request. They cannot be forged by the client. Supplied encounters must belong to that patient. Request and report IDs, actor identities, timestamps, statuses and revisions are server managed. Calendar dates use `YYYY-MM-DD`; test times use `HH:mm`.

All routes below require a session with role `laboratory` and are under `/api/laboratory`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/catalog` | Requests, reports and account verification/approval capabilities |
| POST | `/requests/sync` | Explicit idempotent import of pending doctor investigations and forwarded nursing investigations |
| GET / POST | `/requests` | Filter / register requests for existing patients |
| GET / PUT | `/requests/:id` | View / edit a native uncollected request |
| POST | `/requests/:id/collect` | Record sample collection once; body `{revision}` |
| POST | `/requests/:id/results` | Save first result; body includes `requestRevision` and result fields |
| GET | `/reports` or `/reports/:id` | List / read reports |
| PUT | `/reports/:id/results` | Edit a draft or requested correction; includes report `revision` |
| POST | `/reports/:id/transition` | `{revision, action, remarks, checks}`; action is `submit`, `verify`, `approve` or `correct` |
| GET | `/reports/:id/history` | Earlier released reports for the same patient and investigation |
| GET | `/reports/:id/pdf` | Stored released report as a multi-page PDF |
| POST | `/reports/:id/print` | Record a print request for a released report |
| GET | `/backdate-alerts` | Reports with a previous-date record |
| GET | `/requests/:id/audit` | Last 100 request/report audit events |
| GET / POST | `/assistant/conversations` | List a staff member's report threads / create a thread |
| GET | `/assistant/conversations/:id` | Read the owner's conversation and messages |
| POST | `/assistant/conversations/:id/messages` | Save `{action, text}` and a record-based response |
| GET / POST | `/attachments` | List metadata by `reportId` / upload binary content |
| GET | `/attachments/:id` | Download an authenticated report attachment |

Request creation accepts `patientId`, `encounterId`, `testId`, `investigation`, `sample`, `doctor`, `source` (`DOCTOR` or `NURSE`), `documentDate`, `testDate`, `testTime`, `indication`, `notes` and `priority` (`Routine` or `Urgent`). Updating an uncollected native request requires these fields plus its revision; its patient and encounter cannot change. Imported source requests are edited in their originating workflow.

Result bodies contain `date`, ordered `values:[{parameter,value,unit,reference}]`, `remark`, `notes`, `resultChecked` and optional `previous:{patientId,investigation,doctor,date,sample,reason}`. New backdated entries and changes to an earlier report date require the previous-date record and reason. Editing an existing draft with its original date does not invent a new backdate reason after the day changes; an existing backdate record cannot be silently removed. Its patient and investigation must match the request; the previous date cannot follow the report date. Future report dates, empty results, duplicate parameters and forged workflow metadata are rejected. Marking a result as checked does not verify or release its report.

Report flow is Draft → Pending verification → Pending approval → Released. All five review checks are required before verification. Returning for correction requires remarks; editing that correction increments the document version, clears verification and returns it to Draft. Revisions reject stale/concurrent writes with HTTP 409. Released values cannot be overwritten. Report/header/value/previous-record changes and audit records are committed transactionally. Final PDF and print actions are blocked until release. The built-in PDF writer normalizes unsupported non-ASCII glyphs for Helvetica; full Unicode values remain in the database, JSON and browser print view.

Doctor requests are imported once per requested test with their indication, notes, priority, dates, times and encounter context. Nursing forwarding of the same doctor order does not duplicate it. Independently forwarded care investigations are linked using `careRequestId`. Existing external reports are not imported as unreviewed drafts. When every test in an imported doctor request has a released report, the existing doctor dataset receives a `Result ready` report with `sample:false`. Multi-test reports are grouped and labeled. Native release never replaces an existing external report; a collision rolls back the release. The pre-existing token-authenticated `/api/integrations/laboratory/results` endpoint remains unchanged for external providers.

The assistant saves conversation references, prompts, response text and the source report/comparison snapshot. It organizes stored values and numerical changes; no live LLM or automatic diagnostic interpretation is configured. Conversations are private to the authenticated staff member. PDF/TXT/CSV attachments up to 10 MB are stored against the selected report, checked for declared content type and served only to authenticated laboratory users. Files are not executed or automatically interpreted. Supporting attachments do not alter a released report's result values.

Account setup from `backend/`:

```powershell
npm.cmd run db:generate
npm.cmd run db:deploy
$labCredential = Get-Credential -Message 'Choose a laboratory account email and password'
$env:LAB_ACCOUNT_EMAIL = $labCredential.UserName
$env:LAB_ACCOUNT_NAME = 'Laboratory Staff'
$env:LAB_ACCOUNT_PASSWORD = $labCredential.GetNetworkCredential().Password
$env:LAB_ACCOUNT_CAN_VERIFY = 'false'
$env:LAB_ACCOUNT_CAN_APPROVE = 'false'
npm.cmd run laboratory:account
Remove-Item Env:LAB_ACCOUNT_PASSWORD
npm.cmd start
```

Passwords require 12 or more characters. Creation never overwrites an existing account. Entry accounts default to no verification or approval permission. Provision an authorised verifier with `LAB_ACCOUNT_CAN_VERIFY=true`; provision an approver with `LAB_ACCOUNT_CAN_APPROVE=true`. A user may receive both permissions when explicitly configured. These flags are stored in account settings and cannot be changed through the profile/preferences API. The general account provisioning script also accepts `laboratory` as an entry-only role.

Set frontend `.env.local` to `VITE_DATA_MODE=server` and `VITE_API_URL=/api`, allow the actual frontend origin in backend `CORS_ORIGINS`, and restart Vite. Sign out of any demo, choose Laboratory and sign in with the laboratory account. Open laboratory demo still uses browser sample data independently. Server mode does not seed or upload demonstration records and never falls back to localStorage after a failed request. A connected worklist is empty until registered source orders are imported or native requests are created.

Validation commands:

```powershell
npm.cmd run test:laboratory
npm.cmd run build
```

The test runner uses an isolated, uniquely named MySQL database and drops only that database after testing. The 33 API/database checks cover fields, permissions, source integration, collisions, audit history, PDFs, conversations, attachments and concurrent updates. Frontend `test:diagnostics` covers eight domain checks; `tests/diagnostics-server-browser.html` covers 14 connected-mode interactions, while `tests/diagnostics-browser.html` covers the 17 demo interactions.
