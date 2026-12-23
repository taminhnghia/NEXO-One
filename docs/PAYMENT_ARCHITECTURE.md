# PAYMENT ARCHITECTURE — NEXO ONE V3.9.5

- **Status**: `IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`
- **Routing**: Multiplexed inside existing `/api/ops.ts` (`server/handlers/opsApi.ts` → `server/handlers/paymentApi.ts`) to stay within Vercel Hobby's **12/12** serverless function limit.

## End-to-End Flow
1. **Intent Creation (`payment_intent_create`)**
   - Rejects client-supplied `amount`, `total`, or `discount`.
   - Reads canonical approved order amount & currency from Firestore.
   - Enforces `idempotencyKey` namespaced by provider inside a Firestore transaction.
   - Emits `PAYMENT_CREATED` to `automationEvents` outbox and logs to `financialAuditLogs`.
2. **Provider Execution (`server/services/paymentProviders.ts`)**
   - Uses strict `ALLOWED_PROVIDER_HOSTS` HTTPS SSRF guard before outbound calls.
   - Env var presence marks adapters `CONFIGURED`, never `LIVE_VERIFIED`.
3. **Webhook Verification (`payment_webhook`)**
   - Uses raw body signature verification (`computePayOsSignature` for payOS v2, `webhookSecurity.ts` for other adapters).
   - Strict trusted provider identity (no `external_webhook` fallback).
   - Validates environment (`sandbox` vs `live`), currency, integer minor-unit amount, and `PaymentStatus` state machine transitions.
   - Posts balanced debit=credit `financialJournalEntries` on verified payment.
4. **Reconciliation & Refunds**
   - CSV bank statement dry-run detects duplicates, missing refs, under/overpayments, currency mismatches, and ambiguous matches without auto-approving.
   - Refund approvals enforce maker-checker separation, refundable balance cap, and verified bank/provider evidence before `CONFIRMED`.
5. **Service Activation Guard**
   - `canActivateServiceFromPayment` requires `verifiedByServer === true`, `paymentStatus === 'PAID'`, `orderConfirmed === true`, and `fulfillmentApproved === true`. Browser redirects are never trusted.
6. **Pre-Commercial Isolation**
   - `getServerPaymentFeatureFlags()` forces `LIVE_PAYMENT_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, and `AUTO_SETTLEMENT_ENABLED` to `false` outside `commercial` mode.
