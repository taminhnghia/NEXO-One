# NEXO ONE V1.5 — Commercial Launch Checklist

## P0 Blockers (Must complete before switching `BUSINESS_MODE=commercial`)
- [ ] Provision/grant IAM credentials for server-side Firebase Admin Firestore persistence (confirm real 201 writes).
- [ ] Test `/DRAFT_firestore.rules` in Firebase Emulator, then deploy to live Firestore.
- [ ] Set durable `SESSION_SECRET` (used for OAuth state and order `receiptToken` HMAC signing).
- [ ] Connect & verify payment gateway webhooks (VNPay / PayOS / Bank Transfer).
- [ ] Connect E-Invoice (VAT) provider and Domain Registrar API.
- [ ] Connect transactional email provider (SMTP/Resend with SPF/DKIM).
- [ ] Replace CMS contact placeholders (hotline & support email).
- [ ] Complete legal/tax review, custom domain DNS, and then enable SEO indexing (`index, follow`).

## Already Verified Ready (Pre-Commercial)
- [x] Vercel Hobby `/api/` function count: **11 / 12**.
- [x] Honest `503 SERVER_DB_NOT_CONFIGURED` responses (zero fake 201).
- [x] Signed guest `receiptToken` order verification (no URL query trust).
- [x] Renewal Center & Hosting/Cloud/Email non-provisioning honesty guardrails.
- [x] Live `/api/domain-check` RDAP/DoH lookup preserved.
