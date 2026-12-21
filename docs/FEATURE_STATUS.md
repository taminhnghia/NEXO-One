# NEXO ONE V1.1 — Feature Status Matrix

| Module | Status | Mode |
| --- | --- | --- |
| Organization Isolation & `permissionService` | Implemented & Tested | Client Demo Simulation (needs backend RLS in prod) |
| Month-end & Leap-year Date Service | Implemented & Tested | Pure Client Engine |
| Quotation Conversion Guard (`pending_payment`) | Implemented – Not Yet Tested E2E UI | Local Repository |
| Installment Payment Schedules (40/30/20/10) | Implemented & Tested (logic) | Demo Payment |
| Renewal Center & Multi-year Cycles | Implemented & Tested (logic) | Demo Payment |
| Real Scannable QR Generator (`qrcode` PNG/SVG) | Implemented | Browser Native |
| 30 Free Business Tools (`T001`–`T030`) | Implemented | Browser Calculators (API tools labeled clearly) |
| Partner Master Data (60 multi-role profiles, PT01–PT15) | Implemented & Tested (seed counts) | Demo Seed |
| Public Partner Center & 9-Step Onboarding | Implemented | Demo Mode |
| Partner Mini Store (`/p/:partnerSlug`) | Implemented | Demo Mode |
| Lead Registration & Privacy-safe Duplicate Check | Implemented & Tested (logic) | Local Repository |
| Commission Engine (Net Revenue / Gross Profit / Reversal) | Implemented & Tested | Local Repository |
| Partner Wallet Ledger & Payout Reservation | Implemented & Tested (10M/8M/2M verified) | Internal Demo Ledger |
| Service Job Board, Matching Engine & Work Orders | Implemented & Tested (matching logic) | Local Repository |
| Dual Acceptance (Internal + Customer) | Implemented | Local Repository |
| Suppliers, Purchase Orders & Project Profitability | Implemented & Tested (30M/19M/11M verified) | Local Repository |
| Partner Academy Quizzes & Internal Demo Certs | Implemented | Demo Internal Certificate |
| Real Payment Gateways / Bank Payout / Supabase RLS | Requires External Integration | Blueprint SQL in `database/migrations/` |
