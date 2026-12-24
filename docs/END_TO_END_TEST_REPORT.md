# NEXO ONE V3.9.8 — End-to-End Test Report

## Test Environments
- `UNIT` / `MOCK` / `LOCAL`: Executed via `npm run test:run` (Vitest)
- `EMULATOR`: **BLOCKED** (`java: not found`)
- `VERCEL_LIVE`: **NOT_RUN** (`NOT_VERIFIED` — no Vercel access)
- `PROVIDER_SANDBOX`: **NOT_RUN** (no merchant sandbox keys)

## Mega 21 Matrix (`T81`–`T100`)

| ID | Scope | Environment | Status |
| --- | --- | --- | --- |
| T81 | Missing `PAYOS_MERCHANT_ACCOUNT_NUMBER` rejected | `UNIT` | `PASSED` |
| T82 | PayOS live merchant mismatch rejected | `UNIT` | `PASSED` |
| T83 | Unsafe `payos_default` & `COMPANY_BANK_ACCOUNT` fallback blocked | `UNIT` / `MOCK` | `PASSED` |
| T84 | Provider verification invalidation (merchant/version/time/evidence) | `UNIT` | `PASSED` |
| T85 | Cross-scope payment isolation (`MOCK/SANDBOX/PILOT/LIVE`) | `UNIT` / `MOCK` | `PASSED` |
| T86 | Concurrent payment reservation across distinct idempotency keys | `MOCK` | `PASSED` |
| T87 | Webhook retry & duplicate posting prevention | `MOCK` | `PASSED` |
| T88 | Concurrent refund reservation balance guard | `UNIT` | `PASSED` |
| T89 | Refund evidence reuse blocked (`EVIDENCE_ALREADY_CONSUMED`) | `UNIT` | `PASSED` |
| T90 | Cross-organization finance access denied | `MOCK` | `PASSED` |
| T91 | Reconciliation duplicate bank transaction blocked | `MOCK` | `PASSED` |
| T92 | Pilot/sandbox revenue & commission exclusion | `UNIT` | `PASSED` |
| T93 | Guest HMAC `paymentAccessToken` verification & tamper check | `UNIT` | `PASSED` |
| T94 | Customer billing data isolation contract (`AbortController`, cache clear) | `LOCAL` | `PASSED` |
| T95 | Payment-disabled checkout eligibility & 8-provider catalog | `UNIT` | `PASSED` |
| T96 | `firebase.json` named DB & `DRAFT_firestore.rules` financial collections | `LOCAL` | `PASSED` |
| T97 | Health endpoint `V3.9.8` & clean runtime defaults | `LOCAL` | `PASSED` |
| T98 | Vercel live runtime health (`nexoone.asia` / fallback) | `VERCEL_LIVE` | `NOT_RUN` |
| T99 | Checkout QR warning & asset hygiene contract | `LOCAL` | `PASSED` |
| T100 | Commercial safety locks, `noindex, nofollow`, `API <= 12` | `LOCAL` | `PASSED` |

> Automated `UNIT`/`MOCK` results are NOT reported as live database, Vercel, or merchant verification.
