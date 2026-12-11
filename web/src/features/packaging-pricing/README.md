Packages & Pricing uses the laboratory workspace's white and purple shell, typography, borders, tables and responsive navigation.

Open `/`, select **Pricing**, then **Open pricing demo**. The direct entry is `/login/pricing`. Existing workspace sessions can be signed out using their sidebar logout action before returning to the workspace picker.

This folder contains:

- `PricingWorkspace.tsx`: dashboard, navigation, global search and shared state.
- `PricingManagement.tsx`: category price lists, price details and add/edit forms.
- `HealthPackages.tsx`: package lists, service browser, create/edit forms, details and preview-before-save flow.
- `DiscountRules.tsx`: searchable discount rules and add/edit/detail dialogs.
- `PricingUI.tsx`: shared tables, sections and status labels.
- `pricingData.ts`: illustrative records, exact paise calculations, validation and persistence.
- `pricing-styles.css`: pricing-specific layouts using the laboratory theme.

The dashboard includes Consultation Pricing, Investigation Pricing, Surgery Pricing, Room Tariffs, Procedure Pricing and Medicine Pricing. Category counts come from the catalog. Packages reference catalog service IDs; individual service prices are read-only while composing a package. Totals and savings are calculated from those references. A package priced above its individual total is explicitly labeled as above the total rather than displaying negative savings.

Prices require an item name, code, category, amount and status. Consultation records additionally require a consultation type. Validity end dates cannot precede their start dates. Packages require a name, code, at least one priced service, an amount and validity dates; saving is available from Package Preview. Duplicate codes, duplicate service references, unknown services and invalid percentages are rejected.

The supplied values are demonstrations and do not represent hospital prices. Open pricing demo saves to `prems.packaging-pricing.v1` in browser localStorage. With `VITE_DATA_MODE=server`, the Pricing sign-in form opens the authenticated database catalog instead. This mode loads and saves prices, package services and discount rules through `/api/pricing`, validates previews on the server and handles revision conflicts. It never falls back to browser data. The demo remains available separately and does not affect hospital prices or bills.

`pricingApi.ts` contains the API adapters. Server-managed revisions are carried through the price, package and discount forms. Account setup, the complete backend field list and endpoint documentation are in `backend/src/Pricing/README.md`.

From the frontend directory:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run test:pricing
npm.cmd run build
```

Eight domain tests cover money precision, catalog references, duplicate codes, validity, package updates, discounts and persistence. `tests/pricing-browser.html` runs 21 interaction checks including the root Pricing button, Open pricing demo, price creation/editing, package composition/preview/save, discount editing and unsaved-change handling. Run it in a separate browser profile because the fixture resets the pricing demo storage key.

`tests/pricing-preview.html?screen=dashboard&width=1440` supplies reproducible previews. Supported screens are `root`, `login`, `dashboard`, `list`, `price-details`, `price-add`, `price-edit`, `packages`, `package-create`, `package-details`, `package-edit`, `package-preview`, `discounts` and `browse`. Use `width=390` for mobile. Preview fixtures reset only their demonstration storage and are not part of the production entry build.
