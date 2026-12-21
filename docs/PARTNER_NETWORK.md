# NEXO ONE V1.1 — Partner Network Architecture

NEXO ONE V1.1 extends the V1.0 Digital Business Operating System into a dual-sided **Business Operations & Partner Network** platform running safely in Demo Mode (local state + versioned persistence with automatic V1→V2 backup).

## Core Modules

- **Public Partner Center** (`/partners/*`): Overview, onboarding wizard (9 steps), partner income calculator, and public directory for Experts (`/experts`), Agencies (`/agencies`), and Service Providers (`/service-providers`).
- **Partner Mini Store** (`/p/:partnerSlug`): Branded demo storefront with referral link tracking and real scannable QR code generation (`qrcode` library with PNG/SVG export).
- **Sales Partner Network**: Lead registration with privacy-safe duplicate detection (email, phone, tax ID, company, domain), dispute logging, referral attribution, and multi-tier commission rules.
- **Partner Portal** (`/partner/*`): Dual-mode overview (Sales & Service), lead tracking, 6-bucket wallet & atomic payout requests, immutable ledger with CSV export, service job board, work orders, mini store editor, agency team management, academy quizzes, and sales kit.
- **Admin Governance** (`/admin/partners/*`): Partner dashboard (Recharts), onboarding approvals, commission rule editor & simulator, service matching engine, dual acceptance work orders, suppliers, purchase orders, and project profitability.

## Demo Mode Boundaries

- All payments, payouts, QR referrals, certificates, and emails are simulated client-side with zero external API keys or real money transfers.
- `DATABASE/migrations/002_v11_partner_network.sql` provides the PostgreSQL blueprint for future production deployment.
