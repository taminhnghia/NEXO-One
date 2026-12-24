# NEXO ONE V3.9.8 — Mega Prompt 21 Implementation Report

- **Version**: `V3.9.8` (`package.json`: `3.9.8`)
- **Stage**: `PRECOMMERCIAL RELEASE CANDIDATE`
- **Overall Designation**: **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**
- **Official Domain**: `https://nexoone.asia/`
- **Vercel Fallback**: `https://nexo-one-drab.vercel.app/`
- **Firebase Project**: `lucky-etching-j3zd3`
- **Named Firestore Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **API Serverless Function Count**: `12 / 12` (`api/` files total)

> This report deliberately does NOT designate `PRECOMMERCIAL_PILOT_READY` or commercial readiness because Firestore Emulator tests require Java (`BLOCKED`), live named Firestore DB write verification requires owner Firebase Admin credentials (`NOT_RUN`), and live Vercel/merchant checks are unavailable in this container (`NOT_VERIFIED`).

## Safety Locks Preserved
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `noindex, nofollow` preserved in `index.html`
- Temporary `public/assets/aistudio/` files removed from workspace and build output

## P0 Defects Fixed in V3.9.8
1. **PayOS Merchant Identity Hardening**:
   - Required `PAYOS_MERCHANT_ACCOUNT_NUMBER` alongside `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, and `PAYOS_CHECKSUM_KEY` in `server/envConfig.ts`, `src/data/paymentCore.ts`, `server/services/paymentProviders.ts`, and `.env.example`.
   - Removed unsafe `'payos_default'` and `COMPANY_BANK_ACCOUNT` fallbacks from `resolveDefaultMerchantAccountId` and `processVerifiedPaymentWebhook` in `server/services/paymentService.ts`.
   - Enforced fail-closed `MERCHANT_MISMATCH` in `PayOsAdapter.createPayment` and `PayOsAdapter.verifyWebhook` (live mode) whenever expected or signed merchant identity is missing, unsafe (`payos_default`, `mock_*`, `*_default`), or mismatched.
   - Tightened `validateProviderReadinessPolicy` to reject unsafe merchant IDs and require valid `verifiedAt` timestamp and non-empty `testReference` evidence bound to `providerId`, `environment`, `merchantAccountId`, and `configurationVersion`.
2. **Honest Provider Status Taxonomy**:
   - Env-only provider configuration now reports `CONFIGURED_NOT_VERIFIED` (never `LIVE_VERIFIED` or `SANDBOX_VERIFIED`).
   - Added `CONFIGURED_NOT_VERIFIED` support to `ProviderStatus` and `AdminFinanceCenterPage`.
3. **Canonical KPI Audit Counter Consistency**:
   - Fixed `aggregateCanonicalFinanceKpis` so excluded non-commercial `commissions` and `supplierPayables` also increment `excludedNonCommercialCount`.
4. **Placeholder Environment Schema Hygiene**:
   - Added `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `PAYMENT_CONFIG_VERSION`, and `WEBHOOK_SIGNING_SECRET` placeholders (empty/default, zero secrets) to `.env.example`.
5. **Temporary Asset Cleanup**:
   - Removed `public/assets/aistudio/` so no temporary prompt attachments ship in public assets or `dist/`.

## Mega 20 Audit Classification (Code & Contract Audit)

| Capability | Classification | Evidence / Note |
| --- | --- | --- |
| Payment API & Service | `IMPLEMENTED_NOT_VERIFIED` | Logic implemented & unit/mock tested; live DB write not executed |
| PayOS Merchant Security | `REAL_VERIFIED` | Hardened in V3.9.8; T81–T84 verify fail-closed behavior |
| Payment Providers (PayOS / VietQR / Bank / Disabled 5) | `IMPLEMENTED_NOT_VERIFIED` | Honest `CONFIGURED_NOT_VERIFIED` / `DISABLED` statuses; no live keys |
| Finance Engine & Minor Units | `REAL_VERIFIED` | Strict integer minor units, deterministic SHA-256 posting IDs |
| FinancialScope Isolation | `REAL_VERIFIED` | `MOCK | SANDBOX | PILOT | LIVE` isolated in logic & KPIs |
| Billing Obligations & Snapshots | `IMPLEMENTED_NOT_VERIFIED` | Snapshot & invoice ownership enforced in mock tests |
| Payment Reservations | `IMPLEMENTED_NOT_VERIFIED` | Atomic transactional reservation tested with `Promise.allSettled` |
| Webhook Processing | `IMPLEMENTED_NOT_VERIFIED` | Read-before-write tx + namespaced dedupe tested in mock |
| Refund Lifecycle & Evidence | `IMPLEMENTED_NOT_VERIFIED` | Maker-checker + linked evidence + reversal posting tested in mock |
| Reconciliation | `IMPLEMENTED_NOT_VERIFIED` | Duplicate bank tx & maker-checker tested in mock |
| Financial Journals & KPIs | `IMPLEMENTED_NOT_VERIFIED` | Balanced journal builders & canonical KPI exclusion (`null` if missing) |
| Firestore Rules (`DRAFT_firestore.rules`) | `BLOCKED` | Rules authored & inspected; Emulator blocked by missing Java |
| Live Named Firestore DB | `NOT_CONFIGURED` | No Admin SDK credentials in container |
| Vercel Live Deployment | `IMPLEMENTED_NOT_VERIFIED` | No live Vercel runtime access from container |
| Customer Billing Center | `IMPLEMENTED_NOT_VERIFIED` | Scoped fetch, `AbortController`, cache clear, honest `UNAVAILABLE` |

## Release Gates (`G01`–`G18`)
- `G01`–`G14`: **PASSED** (`UNIT` / `MOCK` / `LOCAL` verified — see `tests/v398-mega21.test.ts` and full suite)
- `G15` (Firestore Emulator `npm run test:rules`): **BLOCKED** (Java runtime absent in container)
- `G16` (Live Named Firestore DB Read/Write): **NOT_RUN** (No live Firebase Admin credentials)
- `G17` (Live Vercel Runtime): **NOT_RUN** (`NOT_VERIFIED` — no Vercel access)
- `G18` (Real Provider Sandbox / Live Merchant E2E): **NOT_RUN** (Merchant credentials intentionally absent)

## Key Changed Files
- `package.json`
- `.env.example`
- `src/config/env.ts`
- `src/data/paymentCore.ts`
- `server/envConfig.ts`
- `server/services/paymentProviders.ts`
- `server/services/financeEngine.ts`
- `server/services/paymentService.ts`
- `src/pages/admin/AdminFinanceCenterPage.tsx`
- `src/pages/admin/AdminSystemReadinessPage.tsx`
- `src/pages/customer/CustomerBillingCenterPage.tsx`
- `src/components/checkout/PaymentMethodPanel.tsx`
- `tests/v398-mega21.test.ts` and version updates in `v31`–`v397` test suites
