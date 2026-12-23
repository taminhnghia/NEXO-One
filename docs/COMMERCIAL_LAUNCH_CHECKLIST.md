# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE V3.9.5

Current state: **`PRE-COMMERCIAL — NOT APPROVED FOR LIVE PAYMENTS OR PAYOUTS`**

- [ ] `npm run test:rules` passes 100% locally against Java Firestore Emulator.
- [ ] Approved `DRAFT_firestore.rules` (including Section 21) and `database/firestore.indexes.json` deployed by owner to `lucky-etching-j3zd3`.
- [ ] Server-side Firebase Admin DB read & write verified live on `https://nexoone.asia/api/health?probe=db`.
- [ ] Official merchant agreements & KYB completed for selected P0 gateways (payOS / Bank Account).
- [ ] Signed sandbox webhook verification, duplicate suppression, under/overpay handling, and refund maker-checker tested end-to-end.
- [ ] E-invoice VAT provider integrated (remove internal non-tax-invoice warnings only after live certification).
- [ ] Official company legal details, hotline, support email, Terms, Privacy, and Refund Policy published.
- [ ] DNS, SSL, and OAuth Authorized Domains verified on `https://nexoone.asia`.
- [ ] Explicit owner sign-off to switch `BUSINESS_MODE`, `PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, and SEO indexing.
- [ ] Keep `REAL_PAYOUT_ENABLED=false` and `AUTO_SETTLEMENT_ENABLED=false` until formal treasury approval.
