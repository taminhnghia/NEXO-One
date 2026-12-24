# NEXO ONE — COMMERCIAL LAUNCH CHECKLIST (V3.9.9 · Final Prompt 23)

**Current Status:** **DO NOT LAUNCH COMMERCIALLY** (`IMPLEMENTED - BLOCKED_OWNER_ACTION`, all 6 payment flags locked `false`).

## Completed Engineering Gates

- [x] **`G12` — GitHub Actions CI (`PASSED`):** Run `51568846413` · Job `159382227500` · Bun `1.4.5`, Node `22`, Java `21`, build, clean assets, API `<= 12`.
- [x] **`G15` — Firestore Emulator Rules (`PASSED`):** `13/13` passed, exit code `0` *(Emulator only — live rules NOT yet deployed)*.
- [x] **Vercel Deploy Commit Status:** `SUCCESS` *(deploy only — functional UAT pending)*.

## Mandatory Remaining Gates Before Commercial Launch

- [ ] **`G16` — Live Named DB Acceptance (`BLOCKED_OWNER_ACTION`):** Set Firebase Admin IAM creds + `FIREBASE_DATABASE_ID` on Vercel, confirm `/api/health?probe=db` returns `READ_VERIFIED`, execute approved isolated diagnostic write, review & deploy `DRAFT_firestore.rules` + `database/firestore.indexes.json`.
- [ ] **`G17` — Live Vercel & Domain Acceptance (`NOT_VERIFIED`):** Verify HTTPS/SSL, redirects, deep links, refresh, `noindex`, Auth Authorized Domains, `SESSION_SECRET`/`ORDER_RECEIPT_SECRET`, and live UAT `J01`–`J15` & `A01`–`A15` on `nexo-one-drab.vercel.app` and `nexoone.asia`.
- [ ] **Pilot Sign-Off (`PRECOMMERCIAL_PILOT_READY`):** Written owner approval after `G16` & `G17` pass.
- [ ] **`G18` — PayOS Merchant & Payment Acceptance (`BLOCKED_OWNER_ACTION`):** KYC, all 4 `PAYOS_*` vars (no fallback), webhook registration, signed live acceptance, refund/reconciliation proof, company bank account setup.
- [ ] **Observability, Legal & Tax:** Sentry, Upstash Redis, email provider (SPF/DKIM), automated backups, Terms/Privacy/Refund policies, e-invoice/VAT (`EINVOICE_PROVIDER_API_KEY`).
- [ ] **Final Mode Flip (LAST STEP ONLY):** Written owner approval before switching `BUSINESS_MODE=commercial`, enabling any payment flag, and removing `noindex, nofollow`.
