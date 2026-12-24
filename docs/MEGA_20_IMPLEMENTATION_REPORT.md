# NEXO ONE V3.9.7 — Mega Prompt 20 Implementation Report

- **Version**: `V3.9.7` (`package.json`: `3.9.7`)
- **Stage**: `PRECOMMERCIAL PILOT ACCEPTANCE`
- **Overall Designation**: **`IMPLEMENTED - ACCEPTANCE PENDING`**
- **Official Site**: `https://nexoone.asia`
- **Vercel Fallback**: `https://nexo-one-drab.vercel.app`
- **Firebase Project**: `lucky-etching-j3zd3`
- **Named Firestore Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`

> This report deliberately does NOT claim `PILOT READY` or commercial readiness until the owner executes Firestore Emulator tests (with Java), live DB/Vercel verification, and controlled pilot acceptance gates.

## Safety & Policy Locks Preserved
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `noindex, nofollow` preserved
- Serverless `/api/` function budget: **12 / 12** (payment actions multiplexed via `/api/ops.ts`)
- Temporary `/public/assets/aistudio/` attachments removed before final build

## P0 Financial Integrity Fixes Completed
1. **FinancialScope Isolation (`MOCK | SANDBOX | PILOT | LIVE`)** across obligation resolution, intent creation, webhook posting, orders, invoices, receivables, refunds, journals, reconciliation, commissions, supplier payables, and KPI aggregations. Client-supplied `isPilot` / `financialScope` are rejected.
2. **Billing Obligation Hardening**: Strict safe-integer minor-unit checks (zero silent `Math.round`), immutable pricing snapshot requirement (`pricingSnapshotApproved === true` or `pricingSnapshotId && priceApproved === true` — `commercialStatus === 'APPROVED'` alone is rejected), unknown `obligationType` rejected, and strict invoice ownership validation (`orderId`, `organizationId`, `currency`, `financialScope`, status, positive integer balance).
3. **Atomic Obligation Reservations**: Persistent `obligationReservations/{scope}_{obligationId}` read and created inside `db.runTransaction(...)` BEFORE all writes, preventing concurrent double-reservation across different idempotency keys, customers, providers, or sessions. Released only on verified cancellation/failure/settlement (never released on uncertain provider state).
4. **Webhook Final Hardening**: Exact `providerId`, `environment`, `merchantAccountId`, `providerOrderCode`, `paymentLinkId` checks; missing currency rejected; webhook deduplication namespaced by `provider + merchantAccountId + environment + providerTransactionId`; probes create zero financial records.
5. **Strict Firestore Read-Before-Write Atomic Posting + Deterministic IDs**: Fixed confirmed read-after-write transaction bug in `processVerifiedPaymentWebhook`. All reads (`intent`, `order`, `invoice`, `receivable`, `obligation`, `reservation`, deterministic posting docs) execute strictly before all writes. Deterministic SHA-256 posting IDs (`ptx_`, `palloc_`, `jrn_`, `comm_`, `spay_`) prevent duplicate ledger postings on retry/crash recovery. Webhook state is marked `SUCCEEDED` strictly after transaction commit.
6. **Refund Concurrency, Evidence Integrity & Full Reversal**: Fresh transactional refundable balance recalculation (original verified paid − confirmed refunds − pending approved/processing reservations), strict minor-unit checks, `SUBMITTED -> UNDER_REVIEW -> VERIFIED -> CONSUMED` (or `REJECTED`) evidence lifecycle linked to a real `bankStatementTransactions` or provider refund tx record, independent maker-checker (submitter ≠ sole confirmer), and strict read-before-write atomic reversal posting (`refundTransactions`, reversed allocation, intent, order, invoice, receivable, commission reversal, supplier payable adjustment, balanced reversal journal, evidence `CONSUMED`, audit log).
7. **Reconciliation Integrity**: `approveReconciliationBatch` executes strict read-before-write across batch + bank statement txs + intents + existing `reconciliationRecords`; rejects org/merchant/currency/amount/scope mismatches, overwrites of previously approved bank tx IDs, self-approval, and oversized batches (`> 100` items). Keeps reconciliation flag strictly separate from order/fulfillment status.
8. **Canonical KPIs & Provider Verification Policy**: `getFinanceOverview` reads canonical sources (`orders`, `billingDocuments`, `paymentTransactions`, `receivables`, `refundRequests`, `commissions`, `supplierPayables`) instead of deriving `totalBilled` from `paymentIntents`; returns `null` when unavailable; separates currencies; excludes `MOCK`/`SANDBOX`/`PILOT`. Persisted `providerVerifications` records bound to `configurationVersion` enforce identical readiness checks across checkout eligibility and `createServerPaymentIntent`.

## Release Gates (`G01`–`G18`)

| Gate | Requirement | Status | Evidence / Blocker |
| --- | --- | --- | --- |
| G01 | Safety & precommercial flags locked false | `PASSED` | Verified in `server/envConfig.ts` & `tests/v397-mega20.test.ts` |
| G02 | `API_COUNT <= 12` & `noindex, nofollow` | `PASSED` | `12 / 12` API files; `index.html` retains `noindex, nofollow` |
| G03 | `FinancialScope` (`MOCK/SANDBOX/PILOT/LIVE`) isolation | `PASSED` | Tested in `F01–F04` (`tests/v397-mega20.test.ts`) |
| G04 | Strict integer minor units & immutable snapshot | `PASSED` | Tested in `F05–F09` |
| G05 | Invoice ownership & cross-org rejection | `PASSED` | Tested in `F05–F09` |
| G06 | Concurrent atomic obligation reservation | `PASSED` | Tested with `Promise.allSettled` in `F10–F13` |
| G07 | Webhook signature, binding & namespaced dedupe | `PASSED` | Tested in `F14–F19` & `v396-mega19.test.ts` |
| G08 | Strict Firestore read-before-write & deterministic IDs | `PASSED` | Enforced by strict mock transaction fake in `F14–F19` |
| G09 | Refund concurrency, evidence lifecycle & reversal | `PASSED` | Tested in `F20–F25` |
| G10 | Reconciliation integrity & maker-checker | `PASSED` | Tested in `F26–F28` |
| G11 | Canonical KPI accuracy (`null` when unavailable) | `PASSED` | Tested in `F29–F31` |
| G12 | Provider verification policy & config invalidation | `PASSED` | Tested in `F29–F31` |
| G13 | TypeScript typecheck & production Vite build | `PASSED` | Co-verified in final step |
| G14 | Automated Vitest unit/behavioral regression suite | `PASSED` | Verified in final step |
| G15 | Firestore Emulator security rules (`npm run test:rules`) | `BLOCKED` | Container lacks Java runtime; owner must run locally |
| G16 | Live named Firestore DB read/write acceptance | `NOT_RUN` | No live Firebase Admin service account in container |
| G17 | Live Vercel runtime acceptance | `NOT_RUN` | No Vercel deployment credentials in container |
| G18 | Real provider sandbox / live merchant E2E | `NOT_RUN` | Commercial/sandbox merchant keys intentionally absent |
