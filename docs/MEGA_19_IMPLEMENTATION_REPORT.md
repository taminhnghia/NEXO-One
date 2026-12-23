# MEGA 19 IMPLEMENTATION REPORT — NEXO ONE V3.9.6

**Overall Status:** `IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING`
**Version:** `V3.9.6` (from `V3.9.5` / Mega 18)
**Official Website:** `https://nexoone.asia`
**Vercel Fallback:** `https://nexo-one-drab.vercel.app`
**Firebase Project:** `lucky-etching-j3zd3`
**Named Firestore DB:** `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`

## Safety & Deployment Policy Locks (Preserved)
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `noindex, nofollow` preserved
- Serverless `/api/` budget preserved at **12/12** (all payment actions multiplexed inside `/api/ops.ts`)
- Live `firestore.rules` NOT automatically deployed (V3.9.6 collections added to `DRAFT_firestore.rules` only)

## Key P0/P1 Defects Fixed
1. **payOS v2 Live/Sandbox Isolation**: `PayOsAdapter` now blocks non-live calls to `api-merchant.payos.vn` (`MOCK_MODE_ONLY`); `getPaymentProviderAdapter('PAYOS', env)` routes `mock`/`sandbox` to deterministic `MockPayOsAdapter`.
2. **payOS Webhook Integrity**: Verifies signed `data.accountNumber` (merchant account, NOT payer `counterAccountNumber`), derives `paid` strictly from signed `data.code === '00'` (never unsigned top-level `payload.success`), and safely accepts registration verification probe (`orderCode === 123 && description === 'VQRIO123'`).
3. **Unique Numeric `providerOrderCode` Mapping**: Stored atomically in `providerOrderCodes/{providerId}_{env}_{orderCode}` inside Firestore transactions and used for webhook lookup.
4. **Scoped Idempotency & Duplicate Active Guard**: Key scoped by `environment + providerId + merchantAccountId + organizationId + customerId + operationType + idempotencyKey` with canonical request fingerprint (`409 IDEMPOTENCY_PAYLOAD_MISMATCH`), auth re-check, and duplicate active intent rejection (`409 DUPLICATE_ACTIVE_INTENT`).
5. **Provider Link Creation Recovery**: Lease-guarded state machine (`CREATED -> PROVIDER_REQUEST_PENDING -> PROVIDER_REQUEST_PROCESSING -> PENDING | PROVIDER_REQUEST_FAILED | RECONCILIATION_REQUIRED`) with bounded retries and query-before-retry when `uncertain: true`.
6. **Canonical Billing Obligation Resolver**: Rejects draft invoices, cancelled orders, unapproved pricing snapshots, unapproved partial payments, and excess deposits.
7. **Unbounded KPI Aggregation & CSV Dedupe**: Paginates past 200/500 caps, excludes `mock`, `sandbox`, and `pilot` records, deduplicates `orderId` for `grossOrderValue`, and separates `PAID` from `reconciled`.
8. **Maker-Checker Refunds & Server-Verified Evidence**: Requires persisted `refundEvidence` document matching `refundId/amount/currency` before confirming refund and writing append-only reversal journal entries.
9. **Real Ecosystem HMAC Authentication**: Enforces HMAC-SHA256 + timestamp replay window + server-side consent document (`ecosystemConsents`).
10. **Server-Verified Checkout & Result Screens**: Added `/payment/pending`, `/payment/success`, `/payment/failed`, `/payment/cancelled`, `/payment/expired` verifying state via Firebase ID token or scoped HMAC `paymentAccessToken`. Upgraded `PaymentMethodPanel` with real `qrcode` PNG rendering & download and honest clipboard state.

## Acceptance Gates (`G01`–`G15`)
| Gate | Area | Environment | Status |
|---|---|---|---|
| G01 | Safety locks & precommercial flags | UNIT / LOCAL_INTEGRATION | PASSED |
| G02 | `/api/` function budget (<= 12) | LOCAL_INTEGRATION | PASSED |
| G03 | payOS v2 signed webhook & probe | UNIT / MOCK | PASSED |
| G04 | Sandbox/live isolation (no live calls in mock) | UNIT / MOCK | PASSED |
| G05 | Numeric `providerOrderCode` unique mapping | UNIT / MOCK | PASSED |
| G06 | Scoped idempotency & payload mismatch | UNIT / MOCK | PASSED |
| G07 | Provider failure recovery lease & query-first | UNIT / MOCK | PASSED |
| G08 | Canonical billing obligation resolver | UNIT | PASSED |
| G09 | Unbounded KPI (>200) & mock/sandbox/pilot exclusion | UNIT | PASSED |
| G10 | Unbounded bank CSV duplicate detection (>500) | UNIT | PASSED |
| G11 | Maker-checker refund & evidence verification | UNIT | PASSED |
| G12 | Real ecosystem HMAC-SHA256 + skew + consent | UNIT | PASSED |
| G13 | Payment result pages & QR rendering | BUILD / UNIT | PASSED |
| G14 | Firestore Emulator security rules (`npm run test:rules`) | EMULATOR | BLOCKED (No Java in container) |
| G15 | Live provider sandbox / Vercel / real DB acceptance | PROVIDER_LIVE / VERCEL_LIVE | NOT_RUN (No live credentials) |
