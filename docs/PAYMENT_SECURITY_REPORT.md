# NEXO ONE V3.9.8 — Payment Security Report

## Verified Safeguards
- **PayOS Merchant Identity Hardening (P0 Fixed)**: Live PayOS operations require explicit `PAYOS_MERCHANT_ACCOUNT_NUMBER`. Unsafe fallbacks (`payos_default`, `COMPANY_BANK_ACCOUNT`, `bank_default`, `mock_*`) are rejected with `MERCHANT_MISMATCH`.
- **Fail-Closed Webhook Verification**: Live PayOS webhooks require matching signed `data.accountNumber` (never payer's `counterAccountNumber`), signed `data.code === '00'`, exact `paymentLinkId` and `orderCode` match, valid currency, and namespaced idempotency deduplication.
- **Provider Readiness Binding**: Live eligibility binds strictly to `providerId`, `environment`, `merchantAccountId`, `configurationVersion`, valid `verifiedAt`, and non-empty `testReference`.
- **SSRF & Secret Redaction**: Outbound provider calls restricted to `ALLOWED_PROVIDER_HOSTS` over HTTPS; secrets redacted in audit/logs and never exposed to client bundles.
- **Server-Only Writes**: Financial collections in `DRAFT_firestore.rules` deny direct client writes, preventing client-side payment confirmation or journal manipulation.

## Remaining Security Blockers
- Firestore Emulator execution (`G15`) is **BLOCKED** (Java missing in container).
- Live `firestore.rules` has NOT been updated with `DRAFT_firestore.rules` pending owner Emulator sign-off.
