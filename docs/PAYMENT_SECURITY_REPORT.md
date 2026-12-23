# PAYMENT SECURITY REPORT — NEXO ONE V3.9.5

- **Status**: `IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`
- **Live Rules Deployed**: **NO** (all changes are in `DRAFT_firestore.rules` Section 21).

## Security Controls Implemented
1. **Zero Secret Leakage**: Secrets stay server-side in `process.env`; `redactPaymentSecrets()` scrubs keys matching `secret`, `apiKey`, `checksum`, `privateKey`, `password`, `token`, `signature`, `hash`, `key1`, `key2`, `pan`, `cvv`, `cardNumber`.
2. **Fail-Closed Webhook Identity**: Zero `external_webhook` fallbacks across `server/lib/webhookSecurity.ts` and `server/services/paymentService.ts`. Raw-body HMAC-SHA256 verification uses `crypto.timingSafeEqual`.
3. **Canonical Pricing & Anti-Spoofing**: `createServerPaymentIntent` rejects client-submitted `amount`, `total`, `discount`; `rejectSpoofedRoleClaim` blocks spoofed `paymentStatus`, `verifiedAmount`, `amountPaid`, `creditLimit`, `availableCredit`, `journalEntry`, `reconciliationStatus`, `approvedBy`, `providerVerified`, `autoRefundEnabled`, `livePaymentEnabled`.
4. **SSRF Protection**: Outbound provider requests must pass `assertAllowedProviderUrl()` (HTTPS only + `ALLOWED_PROVIDER_HOSTS` allowlist).
5. **Maker-Checker Refunds**: `validateRefundDecision` forbids requester self-approval, blocks excess refunds above refundable balance, and requires verified bank/provider evidence before `CONFIRMED`.
6. **Immutable Financial Ledger**: Clients (including `super_admin`) cannot write/update/delete `paymentIntents`, `paymentTransactions`, `financialJournalEntries`, or `financialAuditLogs` under `DRAFT_firestore.rules`.
7. **Feature Flag Overrides**: Outside `commercial` mode, `LIVE_PAYMENT_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, and `AUTO_SETTLEMENT_ENABLED` are forced `false`.

## Pending Security Verification
- Run `npm run test:rules` locally with Java installed to execute `tests/firestore.rules.test.ts` (currently `BLOCKED` in container due to missing Java).
- Perform signed live/sandbox webhook acceptance tests against payOS before enabling `PAYMENT_SANDBOX_ENABLED` or `PAYMENT_ENABLED`.
