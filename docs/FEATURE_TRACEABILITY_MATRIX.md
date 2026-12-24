# NEXO ONE — FEATURE TRACEABILITY MATRIX (V3.9.9)

Honest audit classification: `REAL_VERIFIED` (verified end-to-end in live/real runtime), `IMPLEMENTED_NOT_VERIFIED` (code & unit tests exist, live infra unverified), `PARTIAL` (subset implemented or optional fallback), `NOT_CONFIGURED` (awaiting owner env/contract), `BLOCKED` (tooling/environment blocker).

| Feature / Capability | Status | Evidence / Notes |
| --- | --- | --- |
| Marketing, catalog & pricing UI | `IMPLEMENTED_NOT_VERIFIED` | Built cleanly; live domain `nexoone.asia` check (`G17`) pending |
| Domain lookup (RDAP/DoH) | `IMPLEMENTED_NOT_VERIFIED` | Live lookup handler exists; live Vercel smoke check pending |
| Domain registrar live purchase | `NOT_CONFIGURED` | Needs `DOMAIN_REGISTRAR_API_KEY` & `DOMAIN_REGISTRAR_ENDPOINT` |
| Auth (Firebase Client + Server ID token verify) | `IMPLEMENTED_NOT_VERIFIED` | Auth domains & live Vercel token verification pending (`G16`/`G17`) |
| Facebook OAuth 2.0 | `NOT_CONFIGURED` | Optional (`FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` unset) |
| AI Advisor (Gemini proxy + rule fallback) | `PARTIAL` | Rule-based fallback works; Gemini live key optional/unset |
| Orders, quotes & contracts backend | `IMPLEMENTED_NOT_VERIFIED` | Honest 503 when Admin DB unset; live DB read/write pending (`G16`) |
| Customer Portal & Billing Center | `IMPLEMENTED_NOT_VERIFIED` | UI & APIs at V3.9.9; live DB & payment disabled |
| Partner Portal & Commission Engine | `IMPLEMENTED_NOT_VERIFIED` | Tested in unit suites; `REAL_PAYOUT_ENABLED=false` |
| Payment Center (payOS adapter) | `IMPLEMENTED_NOT_VERIFIED` | Fail-closed merchant identity & webhook checks tested; keys unset |
| VietQR / Manual Bank Transfer | `NOT_CONFIGURED` | Needs `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` |
| VNPay / MoMo / ZaloPay / Stripe / PayPal | `NOT_CONFIGURED` | Env placeholders / partial scaffolds; commercial deferred |
| E-Invoice integration | `NOT_CONFIGURED` | Needs `EINVOICE_PROVIDER_API_KEY` |
| Transactional Email | `NOT_CONFIGURED` | Needs `EMAIL_PROVIDER_API_KEY` & `EMAIL_FROM` |
| Error monitoring (Sentry) & Redis rate limit | `NOT_CONFIGURED` | Optional now; in-memory rate limit fallback active |
| Admin Health & DB Mismatch Diagnostics | `REAL_VERIFIED` (unit) / `IMPLEMENTED_NOT_VERIFIED` (live) | `DATABASE_MISMATCH`, invalid JSON/PEM tested in `v399-mega22.test.ts` |
| Owner Setup Wizard (18 steps) | `IMPLEMENTED_NOT_VERIFIED` | Updated in `AdminSystemReadinessPage.tsx`; awaits live owner use |
| Free-tier GitHub Actions CI (`.github/workflows/ci.yml`) | `PARTIAL` (`CONFIGURED_NOT_VERIFIED`) | File present & validated; not yet run on GitHub Actions |
| Firestore Emulator Security Tests (`G15`) | **`BLOCKED`** | `JAVA=ABSENT` in build container (13 tests skipped) |
| Live Firebase Named DB (`G16`) | **`NOT_CONFIGURED`** | No service account credentials in build container |
