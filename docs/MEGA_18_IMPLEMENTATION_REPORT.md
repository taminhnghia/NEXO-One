# MEGA 18 IMPLEMENTATION REPORT — NEXO ONE V3.9.5

- **Status**: `IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`
- **Baseline**: `50e25ee4f41c56a2ef947bc9d2822ffba694a35d` (`V3.9.4` → `V3.9.5`)
- **Firebase Project**: `lucky-etching-j3zd3`
- **Named Firestore Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Official Site**: `https://nexoone.asia` · **Vercel Fallback**: `https://nexo-one-drab.vercel.app`
- **API Function Budget**: `12 / 12` (all payment endpoints multiplexed through `/api/ops.ts` → `server/handlers/paymentApi.ts`)

## Policy & Safety Locks (Preserved)
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `noindex, nofollow` active in `index.html`
- Live `firestore.rules` untouched (all 15 new payment collections are in `DRAFT_firestore.rules`).

## Implemented Components
1. **Shared Contract (`src/data/paymentCore.ts`)**: 9 provider descriptors, capabilities, status model, minor-unit helpers, `PaymentStatus` state machine, EMVCo CRC16-CCITT VietQR builder, milestone validator, 11 automation events, ecosystem app registry, 10-step Vietnamese owner setup checklist, `vi`/`en`/`zh`/`ja` i18n, 17-item Admin Finance navigation.
2. **Backend Adapters & Engines**:
   - `server/services/paymentProviders.ts`: Unified adapter interface, SSRF host allowlist, secret redaction, official payOS v2 sorted-key HMAC-SHA256 adapter, VietQR, Bank Transfer, Corporate Credit, and P1/P2 scaffolded disabled adapters (`VNPAY`, `MOMO`, `ZALOPAY`, `STRIPE`, `PAYPAL`).
   - `server/services/financeEngine.ts`: Balanced journal builder, 1→1 / 1→N / partial / overpayment allocation engine, receivable aging buckets, corporate credit validation, bank CSV reconciliation dry-run, maker-checker refund rules, recurring billing schedules, proportional commission accrual/reversal (payout disabled), marketplace payable ledger (`INTERNAL_LEDGER_ONLY`), currency-separated KPI aggregation, service activation guard.
   - `server/services/paymentService.ts`: Firestore-transactional `PaymentIntent` creation, verified webhook processing using `webhookSecurity.ts` (strict fail-closed provider identity, balanced journal posting, `automationEvents` outbox, `financialAuditLogs`), reconciliation dry-run, refund maker-checker approval, finance overview, ecosystem validation.
   - `server/handlers/paymentApi.ts` routed via `server/handlers/opsApi.ts`.
3. **RBAC & Anti-Spoofing**: 11 finance permissions added in `server/lib/permissions.ts` and `server/lib/authorization.ts`, plus spoofed field rejection for payment/credit/journal/flag claims.
4. **Draft Rules & Indexes**: Section 21 of `DRAFT_firestore.rules` covers all 15 new collections (deny-by-default, server-only financial mutations); 7 composite indexes added to `database/firestore.indexes.json`.
5. **Frontend UI**:
   - `/admin/finance` and `/super-admin/finance` → `AdminFinanceCenterPage.tsx`
   - `/account/billing` → `CustomerBillingCenterPage.tsx`
   - Checkout integration → `PaymentMethodPanel.tsx` inside `CartCheckoutPages.tsx`
   - Readiness Center link & V3.9.5 sync → `AdminSystemReadinessPage.tsx`

## Remaining Blockers for Acceptance
- Live Firestore Admin credentials & DB read/write verification (`NOT_VERIFIED`).
- Java runtime absent in container → `npm run test:rules` is `BLOCKED` (must be run locally before deploying `DRAFT_firestore.rules`).
- Merchant onboarding & sandbox/live credentials for payOS / banks / P1 gateways (`OWNER_ACTION_REQUIRED`).
- No live payments, payouts, or tax e-invoices are activated or claimed.
