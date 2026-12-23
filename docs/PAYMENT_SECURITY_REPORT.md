# PAYMENT SECURITY REPORT — V3.9.6

- **Zero hardcoded secrets**: Credentials read strictly from server `process.env`.
- **Recursive secret redaction**: Redacts `apiKey`, `checksumKey`, `token`, `signature`, `cardNumber`, `cvv`, and `idempotencyKey`.
- **SSRF Allowlist**: Outbound provider calls enforce HTTPS and strict official host allowlist (`ALLOWED_PROVIDER_HOSTS`) with 10s timeout.
- **Anti-spoofing & Auth**: Rejects client role/payment/credit/journal claims; enforces active user + organization-scoped RBAC.
- **Guest status verification**: `/payment/*` pages verify status via signed HMAC `paymentAccessToken` (`scope: 'payment_read'`, `timingSafeEqual`).
- **Ecosystem HMAC-SHA256**: Enforces registered app, timestamp skew window (default 300s), replay check via `idempotencyKeys`, and persisted `ecosystemConsents`.
- **Draft Firestore Rules**: Added server-only deny-by-default rules for `providerOrderCodes`, `billingObligations`, `bankStatementTransactions`, `refundEvidence`, `financeSummaries`, `ecosystemApps`, `ecosystemConsents` in `DRAFT_firestore.rules`. Live `firestore.rules` untouched.
