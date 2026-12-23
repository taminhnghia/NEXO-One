# PAYMENT TEST REPORT — V3.9.6 (MEGA 19)

**Version:** `V3.9.6`
**Status:** `IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING`

## Test Suites Executed (`npm run test:run`)
- `tests/v395-mega18.test.ts` (`T01`–`T40`): **32 passed** (UNIT / MOCK)
- `tests/v396-mega19.test.ts` (`P01`–`P40`, `J01`–`J10`): **20 passed** (UNIT / MOCK)
- All other regression suites (`v11`, `v12`, `v15`, `v20`, `v25`, `v30`, `v31`, `v35`, `v39`, `v391`, `v392`, `v393`, `v394`, `precommercial`, `v11-business-ops`): **passed**
- `tests/firestore.rules.test.ts`: **SKIPPED / BLOCKED** (Java runtime absent in build container; run `npm run test:rules` in a Java-enabled CI/local environment)

## Coverage Highlights
- payOS v2 live/sandbox isolation, signed `data.accountNumber`, signed `data.code === '00'`, verification probe (`orderCode === 123`, `VQRIO123`)
- Unique numeric `providerOrderCode` generation & mapping
- Scoped idempotency isolation & payload fingerprint mismatch detection
- Provider link creation recovery lease, query-before-retry, and max retry limit
- Canonical billing obligation resolver rejecting draft/cancelled/unapproved obligations
- Non-capped (>200) KPI aggregation excluding `mock`/`sandbox`/`pilot` and deduplicating `orderId`
- Unbounded (>500) bank statement CSV duplicate detection
- Safe DTO redaction, guest HMAC `paymentAccessToken`, ecosystem HMAC-SHA256 + timestamp skew + consent enforcement
- All pre-commercial & payment safety flags locked `false`, `/api/` == 12, `external_webhook` hits == 0
