# CHANGELOG — NEXO ONE

## V1.2.1 — Commercial Frontend & Business Integration (2026-12-21)

### P0 Business Logic Fixes
- **Domain Pricing Master**: Eliminated hardcoded `renewalPrice: price + 30000`, `EXT_PRICES`, and `PRD-001` fallback. Added shared `buildDomainCartItem()` reading exclusively from `db.v12.domainExtensions`. Unmapped extensions convert to `requiresQuote: true`. Old order snapshots remain immutable after Admin price edits.
- **Unified Commission Engine**: Connected `unifiedCommissionService.ts` across `useNexoStore.ts`, `useV11Store.ts`, and `CustomerRenewalCenterPage.tsx`. Eliminated hardcoded `8%` renewal commission and browser `activePartnerReferralCode` renewal override. Added idempotency protection and `buildLedgerReconciliationReport()`.
- **Work Order Permissions**: Removed `partnerProfiles[0]` fallback in `PartnerNetworkPortalPages.tsx`. Enforced `getAccessiblePartnerProfile()`, `getAccessibleWorkOrders()`, and `canMutateWorkOrder()` on views and actions.
- **Work Order State Machine**: Enforced `validateWorkOrderTransition()` for all transitions, dual acceptance (internal + customer) before `Payment Eligible`, and dispute blocking.
- **Unified Renewal Center**: Disabled direct expiry mutation in legacy `renewSubscription()`. All renew buttons now route to `/account/renewals?subscriptionId=...`.
- **Order Editor Financial Integrity**: Enforced `adjustmentMode` + mandatory `reviewNote` to adjust totals on `paid`/`completed`/`refunded` orders (appending to `order.adjustments`). Enforced `paymentReference` when flipping either `orderStatus` or `paymentStatus` to `paid` without an existing `paymentRecords` entry.

### New V1.2.1 Storefronts & Portals
- **Domain Center**: `/domains`, `/domains/pricing`, `/domains/transfer`, `/domains/renewal`, `/domains/bulk-search`, `/domains/extensions`, `/domains/extensions/:extension` (preserving `/domain-search` live RDAP/DoH lookup).
- **Cloud, Hosting & Email**: `/hosting`, `/hosting/compare`, `/hosting/:slug`, `/cloud`, `/cloud/vps`, `/cloud/server`, `/cloud/storage`, `/cloud/backup`, `/cloud/configurator`, `/cloud/plans/:slug`, `/email/*`.
- **Website Store & 12-Step Configurator**: `/websites`, `/websites/templates`, `/websites/templates/:slug`, `/websites/preview/:slug` (6 distinct interactive layouts), `/websites/builder`, `/websites/custom-design`, `/websites/maintenance`.
- **Solutions Stores**: `/software`, `/software/:slug`, `/software/erp/configurator`, `/marketing/packages`, `/marketing/packages/:slug`, `/marketing/configurator` (Ads budget separated), `/creative`, `/creative/services/:slug`, `/creative/brief`, `/ai`, `/ai/services/:slug`, `/ai/configurator`.
- **Multi-Vendor Marketplace & Partner Mini Website**: `/marketplace/services`, `/marketplace/services/:slug`, `/marketplace/sellers`, `/marketplace/sellers/:slug`, `/partner/listings`, `/partner/listings/new`, `/partner/listings/:id/edit`, `/partner/seller-orders`, `/partner/seller-orders/:id`, `/partner/website` (6 themes).
- **Admin Marketplace & Master Data**: `/admin/marketplace/listings`, `/admin/marketplace/approvals`, `/admin/marketplace/orders`, `/admin/marketplace/fees`, `/admin/master-data` (Domain pricing CRUD, CSV export/import, Ledger Reconciliation Report, Customer Ownership Transfer).
- **Navigation & Homepage**: Upgraded Mega Menu in `PublicLayout.tsx` and added V1.2.1 Hero (`Công nghệ cho mọi bước phát triển.`), Universal Search tabs, and live Master Data sections in `HomePage.tsx`.

### Verification
- `tsc --noEmit` (lint_applet): Passed (0 errors).
- `vite build` (compile_applet): Passed.
- Automated Tests: `36/36 passed` (`tests/v11.test.ts` 11/11 + `tests/v12-integration.test.ts` 25/25).
