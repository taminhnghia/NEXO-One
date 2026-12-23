# PAYMENT E2E ACCEPTANCE & GO/NO-GO — V3.9.6

**Overall Verdict:** `NO-GO FOR LIVE PAYMENTS` (`IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING`)

## Verification Summary
- **UNIT / MOCK**: `tests/v395-mega18.test.ts` (`T01`–`T40`) and `tests/v396-mega19.test.ts` (`P01`–`P40`, `J01`–`J10`) — verified in local test runner.
- **BUILD / TYPECHECK**: Executed via `compile_applet` (`npm run build`) and `lint_applet` (`tsc --noEmit`).
- **EMULATOR (`npm run test:rules`)**: `BLOCKED` — Java runtime is not installed in the build container.
- **PROVIDER_SANDBOX / PROVIDER_LIVE / VERCEL_LIVE**: `NOT_RUN` — requires owner-configured live merchant credentials and manual acceptance approval.

## Mandatory Owner Checklist Before Commercial Go-Live
1. Run `npm run test:rules` in a Java-enabled CI/local environment against `DRAFT_firestore.rules`.
2. Deploy reviewed Firestore rules & indexes to `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
3. Configure merchant env vars (`PAYOS_*`, `VIETQR_*`, `COMPANY_BANK_ACCOUNT`, `SESSION_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON`).
4. Complete live smoke test with minimal amount and verify bank statement reconciliation + maker-checker refund reversal.
5. Verify tax/VAT e-invoicing compliance and legal terms before disabling `BUSINESS_MODE=precommercial`.
