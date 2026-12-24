# NEXO ONE — COMMERCIAL LAUNCH CHECKLIST (V3.9.9)

**Current Status:** **DO NOT LAUNCH COMMERCIALLY** (`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`, all payment flags locked `false`).

## Mandatory Pre-Commercial Sign-Offs

- [ ] **Infrastructure (`G15`–`G17`):** Firestore Emulator `13/13` PASS, live named DB verified, `DRAFT_firestore.rules` reviewed & deployed, indexes deployed, Vercel live & SSL verified.
- [ ] **Observability & Scale:** `SENTRY_DSN`, `UPSTASH_REDIS_REST_URL` / `TOKEN`, transactional email (`EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`), automated Firestore backups configured.
- [ ] **Security:** Strong random `SESSION_SECRET` and `ORDER_RECEIPT_SECRET`, Firebase Auth authorized domains locked, least-privilege IAM reviewed, secret rotation policy established.
- [ ] **Payment Merchant (`G18`):** KYB completed, all 4 payOS env vars configured (no defaults), `WEBHOOK_SIGNING_SECRET` set, webhook URL registered, live test reference & `verifiedAt` recorded, refund/reconciliation acceptance passed.
- [ ] **Legal / Tax / Compliance:** Terms of Service, Privacy Policy, Refund Policy, e-invoice integration (`EINVOICE_PROVIDER_API_KEY`), accounting SOPs verified.
- [ ] **SEO & Mode Flip (LAST STEP):** Written owner approval before setting `BUSINESS_MODE=commercial`, enabling any payment flag, and removing `noindex, nofollow`.
