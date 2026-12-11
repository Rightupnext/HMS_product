The laboratory workspace implements the supplied screens with the billing workspace's white and purple theme. Open `/login/laboratory`, choose the Laboratory demo, and use the sidebar to navigate.

Run the frontend from this directory:

```powershell
npm.cmd install
npm.cmd run dev
```

The development server prints its local address. The default is `http://127.0.0.1:5173`.

The available screens include result entry, backdate alerts, reports, patient report details, the assistant form and conversation, report drafts, review, approval, and released reports. Search, date/status filters, pagination, sample collection, result saving, previous-date validation, correction handling, printing, and PDF download are connected.

For a complete example, open AI Lab Assistant with `LAB-1001`, `PAT-1001`, or `RPT-1001`. Choose Compare Previous Results or Generate Report Draft. Send the draft for review, complete all five checklist items, forward it for approval, then approve and release it. Returning a report for correction requires remarks; saving the correction increments the report version. Only released reports support final print and PDF actions.

Open laboratory demo keeps sample records under `prems.diagnostics-workstation.v1` in localStorage. With `VITE_DATA_MODE=server`, the Laboratory sign-in opens the authenticated database workspace instead. Its result forms, sample collection, corrections, verification, approval, report release, PDFs, assistant conversations and attachments use `/api/laboratory`. Connected mode never falls back to browser data after a failure. Account permissions control verification and approval, and final PDFs come from stored released reports.

The assistant performs record-based comparisons; a live AI service is not connected. Demo attachments stay in the browser session. Connected attachments are saved to the laboratory report but are not automatically interpreted. Demo reports are marked as demonstrations; connected reports use the stored clinical data. Database fields, endpoints, source integration and account setup are documented in `backend/src/Laboratory/README.md`.

The implementation is in `src/features/laboratory/`:

- `DiagnosticsWorkstation.tsx`: navigation, dashboard, request/result/backdate lists, and shared state.
- `DiagnosticsResultModal.tsx`: result entry, form validation, and previous-date records.
- `DiagnosticsReports.tsx`: report list, patient details, printable report view, and lifecycle screens.
- `DiagnosticsAssistant.tsx`: record lookup, conversations, comparisons, and draft actions.
- `diagnosticsData.ts`: sample records, persistence, lifecycle guards, and print/PDF helpers.
- `laboratoryApi.ts`: connected requests, results, workflow transitions, final PDFs, conversations and uploads.
- `DiagnosticsUI.tsx`: shared metrics, status labels, and detail sections.
- `diagnostics-styles.css`: responsive billing-matched styles.

Validate with:

```powershell
npm.cmd run test:diagnostics
npm.cmd run build
```

`tests/diagnostics-browser.html` runs 17 interaction checks against the development server. Open this fixture in a separate browser profile: it resets the demonstration storage key for a repeatable test. The result is available in `document.body.dataset.testResults`.

`tests/diagnostics-preview.html?screen=reports&width=1440` provides reproducible screen previews in a separate browser profile. Supported screens are `result`, `backdate`, `reports`, `details`, `assistant`, `conversation`, `draft`, `review`, `approval`, and `released`. Use `width=390` for mobile. These fixtures are excluded from the production Vite entry build.
