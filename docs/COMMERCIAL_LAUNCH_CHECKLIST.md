# NEXO ONE V3.9.8 — Commercial Launch Checklist (HOLD)

**Status: NO-GO (Do NOT activate commercial mode or live payments yet.)**

- [ ] `G15` Firestore Emulator tests (`npm run test:rules`) pass 100% with Java.
- [ ] `DRAFT_firestore.rules` reviewed, finalized, and deployed manually by owner to `lucky-etching-j3zd3` / `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
- [ ] `G16` Live named Firestore DB read/write acceptance verified.
- [ ] `G17` Live Vercel deployment verified on `https://nexoone.asia/` (SSL, Auth domains, health probe, mobile responsive checks at 360–1920px).
- [ ] `G18` PayOS merchant account KYC completed; all 4 `PAYOS_*` env vars configured (including `PAYOS_MERCHANT_ACCOUNT_NUMBER`); webhook verified with real signed probe + approved test payment.
- [ ] Legal, VAT e-invoice compliance (`EINVOICE_PROVIDER_API_KEY`), refund policy, and pricing rules formally approved by owner.
- [ ] Distributed rate limiting (`UPSTASH_REDIS_*`) and error monitoring (`SENTRY_DSN`) configured for production scale.
- [ ] Explicit owner sign-off before toggling `BUSINESS_MODE=commercial`, `PAYMENT_ENABLED=true`, or `LIVE_PAYMENT_ENABLED=true`.
