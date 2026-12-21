# Changelog — NEXO ONE

## V1.1 — Business Operations & Partner Network
### P0 Fixes
- Removed cross-organization leak in `CustomerQuotationsPage` (`customerEmail.includes('customer@example.com')`) and hardcoded `'ORG-ROAR'` fallbacks in `useNexoStore`.
- Fixed `convertQuotationToOrder` to require `approved` non-expired quotes with valid Product IDs, guard duplicate conversion, and create `pending_payment` orders (no auto-payment).
- Fixed `addMonthsIso` month-end & leap-year overflow (`Jan 31 + 1 month` clamped accurately to `Feb 28/29`).
- Replaced direct renewal extension with full **Renewal Center** (Renewal Order + Demo Payment + failed-payment safety + 90/60/30/15/7/3/1 day alerts).
- Fixed commission reversal on order refund to update partner balances (`pending`/`available`/`reversed`/`adjustment`) and append immutable ledger entries.
- Fixed payout balance reservation (`available -> reserved -> paid/released`) preventing double-spending.
- Replaced mock square SVG QR code generator with real scannable ISO QR library (`qrcode`) supporting URL/Text/Phone/Email/WiFi/vCard/Referral URL + PNG/SVG export.

### Added (P1–P4)
- Dual Partner Network: Sales Partner Network & Service Delivery Network supporting multi-role partners (`PT01`–`PT15`).
- Public Partner Center (`/partners/*`), 9-step Onboarding Wizard (`/partners/register`), Partner Income Calculator, Partner Mini Store (`/p/:partnerSlug`), Service Directory (`/experts`, `/agencies`, `/service-providers`).
- Upgraded Partner Portal (`/partner/*`): Role mode switcher, Lead Registration with privacy-safe duplicate detection, real QR referral links, Service Job Board, Work Orders & Deliverables, Immutable Wallet Ledger & CSV export, Agency Team Management, Reseller Pricing, Partner Academy with quiz & internal Demo certification, Sales Kit, and Mobile Bottom Nav.
- Admin Business Operations: Partner Executive Dashboard, Applications Review, Commission Rules & Simulator, Matching Engine & Proposals/Work Orders, Suppliers & Purchase Orders, Installment Payment Schedules (40/30/20/10), Project Profitability & Margin Alerts.
- Free Tools expanded from 20 to 30 (`T021`–`T030`).
- Safe V1.0 → V1.1 migration (`SCHEMA_VERSION = 2`) with automatic JSON backup to `nexo_one_db_v1_backup_before_v2`.
- Automated Vitest test suite (`tests/v11.test.ts`).
