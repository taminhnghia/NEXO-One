# NEXO ONE V1.1 — Production Readiness Checklist

1. **Backend Authentication & Database Isolation** — Replace `LocalDemoRepository` with Supabase Auth + PostgreSQL applying `001_initial_schema.sql`, `002_v11_partner_network.sql`, and `rls_policies.sql`.
2. **Accounting & Payment Reconciliation** — Replace Demo Payment with webhook-verified gateways (PayOS/VNPay/VietQR) and recalculate all prices, taxes, coupons, and installments server-side.
3. **Partner Contracts, Tax & Invoice Review** — Formalize e-contracts, withholding tax/PIT rules, VAT invoices, and bank account KYC verification before real partner payouts.
4. **Commission Policy Approval & Fraud Controls** — Move attribution cookies/clicks server-side, enforce self-referral checks, and require admin dual-approval for high-value payouts.
5. **Privacy, Consent & Partner Data Protection** — Enforce explicit customer consent logs for Lead Registration and GDPR/PDPA data retention.
6. **Supplier Agreements & APIs** — Connect Domain Registrar, Cloud, and License APIs strictly behind server-side proxy routes.
7. **Operations & Security** — Remove Demo Role Switcher and Demo transactions before production launch; configure backups, recovery drills, monitoring, and rate limiting.
