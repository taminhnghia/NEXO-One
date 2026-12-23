# PAYMENT TEST REPORT — NEXO ONE V3.9.5 (T01–T40)

- **Suite File**: `tests/v395-mega18.test.ts` (unit/contract/security tests) & `tests/firestore.rules.test.ts` (emulator rules tests)
- **Overall Status**: `IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`
- **Live Sandbox / Provider Gateway Acceptance**: `NOT_RUN` (merchant credentials absent & `PAYMENT_SANDBOX_ENABLED=false`)
- **Firestore Emulator Rules (`npm run test:rules`)**: `BLOCKED` (Java runtime unavailable in container)

| Test ID | Scenario | Status | Notes |
|---|---|---|---|
| T01 | Valid server-calculated PaymentIntent creation | PASSED | Verified in `tests/v395-mega18.test.ts` |
| T02 | Reject client-supplied payment amount | PASSED | Verified |
| T03 | Reject unapproved order pricing | PASSED | Verified |
| T04 | Duplicate idempotency key produces deterministic ID/ref | PASSED | Verified |
| T05 | Expiry TTL & late-verified `EXPIRED -> PAID` with `CANCELLED/REFUNDED -> PAID` blocked | PASSED | Verified |
| T06 | Invalid payOS v2 HMAC-SHA256 signature rejected | PASSED | Verified |
| T07 | Unknown / non-webhook provider rejected | PASSED | Verified |
| T08 | Merchant / counter account mismatch rejected | PASSED | Verified |
| T09 | Invalid webhook amount rejected | PASSED | Verified |
| T10 | Unsupported currency rejected (`USD` on `PAYOS`) | PASSED | Verified |
| T11 | Unknown CSV bank reference flagged `UNMATCHED` | PASSED | Verified |
| T12 | Duplicate bank tx detection (batch + ledger) | PASSED | Verified |
| T13 | Out-of-order `PaymentStatus` transitions blocked | PASSED | Verified |
| T14 | Browser redirect cannot activate service | PASSED | Verified |
| T15 | Valid sorted-key payOS v2 webhook verified | PASSED | Verified |
| T16 | Partial payment allocation | PASSED | Verified |
| T17 | Full payment allocation | PASSED | Verified |
| T18 | Multi-invoice (`1 -> N`) allocation + remainder | PASSED | Verified |
| T19 | Overpayment credit balance captured | PASSED | Verified |
| T20 | CSV schema validation rejects malformed header | PASSED | Verified |
| T21 | CSV classification (`MATCHED`, `UNDERPAID`, `OVERPAID`, `REVIEW_REQUIRED`) | PASSED | Verified |
| T22 | RBAC blocks unauthorized reconcile/refund/provider config | PASSED | Verified |
| T23 | Refund maker-checker forbids self-approval | PASSED | Verified |
| T24 | Refund capped at refundable balance | PASSED | Verified |
| T25 | Refund confirmation requires verified evidence | PASSED | Verified |
| T26 | Proportional commission accrual/reversal & marketplace payable (`INTERNAL_LEDGER_ONLY`) | PASSED | Verified |
| T27 | Anti-spoofing rejects forged payment/credit/journal/flag fields | PASSED | Verified |
| T28 | Balanced single-currency journal entry enforcement | PASSED | Verified |
| T29 | Recursive secret redaction & SSRF URL allowlist | PASSED | Verified |
| T30 | Feature flags force live/refund/payout/settlement `false` in precommercial | PASSED | Verified |
| T31 | Public runtime config exposes safe flags & `V3.9.5` | PASSED | Verified |
| T32 | Recurring billing schedule generation with grace period | PASSED | Verified |
| T33 | Corporate credit policy & limit enforcement | PASSED | Verified |
| T34 | Accounts receivable aging buckets | PASSED | Verified |
| T35 | Mixed currency separation & pilot exclusion in KPIs | PASSED | Verified |
| T36 | Env vars yield `CONFIGURED`, never `LIVE_VERIFIED` | PASSED | Verified |
| T37 | VietQR EMVCo CRC16-CCITT & milestone sum 100% | PASSED | Verified |
| T38 | Ecosystem consent/signature & `vi`/`en`/`zh`/`ja` i18n + 10 setup steps | PASSED | Verified |
| T39 | Minor-unit currency validation (VND/USD) | PASSED | Verified |
| T40 | `V3.9.5`, all 15 draft rules collections, `/api/ <= 12`, `noindex/nofollow` | PASSED | Verified |
| Rules-10 | V3.9.5 payment/journal/audit Firestore Emulator rules | BLOCKED | Run `npm run test:rules` locally with Java |
| Live-1 | Live/Sandbox payOS end-to-end signed webhook | NOT_RUN | Requires owner merchant credentials |
