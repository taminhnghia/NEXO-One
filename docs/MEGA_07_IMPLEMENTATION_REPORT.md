# NEXO ONE V1.5 — Mega Implementation Package 07 Report

- **Target Version**: `V1.5`
- **Baseline**: `8feea08`
- **Environment**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`
- **Live URL**: `https://nexo-one-drab.vercel.app/`

## Workstreams Completed in Codebase
- **A. Database / Rules / Vercel Consolidation**:
  - Consolidated `/api/auth/facebook/{status,url,logout}` into `/api/auth/facebook.ts` with `vercel.json` rewrites — total `/api/` functions reduced from **13 → 11 / 12** (Vercel Hobby safe).
  - Added `projectMismatchWarning` in `server/lib/firebaseAdmin.ts` (never silently switches DB).
  - Expanded `DRAFT_firestore.rules` with `suppliers`, `supplierProducts`, `bundles`, `solutionConfigs`, and `renewalRequests` (live `/firestore.rules` untouched pending emulator verification).
- **B. Order Success Verification & My Nexo Customer Portal V2**:
  - Created HMAC-SHA256 `server/lib/orderReceiptToken.ts` (24h TTL, `timingSafeEqual`).
  - `OrderSuccessPage` verifies strictly from backend (`loading`, `verified`, `pending_review`, `awaiting_payment`, `processing`, `cancelled`, `unauthorized`, `not_found`, `db_unavailable`).
  - `CustomerPortalPages` (`CustomerDashboardPage`, `CustomerOrdersPage`) fetch real Firestore records scoped by `ownerUid` when `!CLIENT_ENV.isDemo`, preventing ROAR Coffee demo leakage.
- **C. Admin Control Center V2, Customer 360 & Executive V2**:
  - Added `/admin/customers/:customerId` (`AdminCustomer360Page`) with RBAC-gated cost/margin/internal notes.
  - Upgraded `AdminExecutiveDashboard` with time filters, separated Pipeline / Booking / Cash Collected / Receivables / MRR / ARR, and honest `N/A` fallbacks.
- **D–E. Product Master Data V2, Pricing Engine V2 & Solution Builder V2**:
  - Added `src/data/productSchemas.ts` (38 groups, 9 attribute schemas, 5 draft zero-price bundle templates, 23 TLDs).
  - Added `server/services/pricingV2.ts` (precedence `contract > promotional > enterprise > partner > reseller > business > retail` + gross margin warnings).
  - Upgraded `SolutionBuilderPage` with 5 business presets + 12m/36m TCO projections + domain dependency warning.
- **F–G. Non-Provisioning & Renewal Honesty**:
  - Added pre-commercial non-provisioning notices across Hosting, Cloud, and Email storefronts.
  - Disabled fake `simOutcome` payment radio and auto-expiry extension in `CustomerRenewalCenterPage` outside Demo Mode.
- **H. Readiness Center V3 & Tests**:
  - Rebuilt `AdminSystemReadinessPage` into 6 groups (`A–F`) with Status, Evidence, Action, Priority, Owner, Environment, Last Checked.
  - Added `tests/v15-mega07.test.ts`.
