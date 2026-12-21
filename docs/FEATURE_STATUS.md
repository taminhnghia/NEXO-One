# NEXO ONE V1.0 — Feature Status Matrix

| Module | Status | Mode | Notes |
| --- | --- | --- | --- |
| Public Website & 12-Category Catalog (120 items) | Implemented | Live UI / Local Seed | Dynamic filtering, Vietnamese diacritic-insensitive search, compare |
| Service Type Engine & Dynamic Pricing | Implemented | Client Engine | Plans, add-ons, billing cycles, integer-safe VND math |
| AI Solution Advisor & Solution Builder | Implemented | Rule-based Demo | Honest Demo labeling; no external LLM key required |
| Domain Search | Implemented | Simulated Check | Clear notice that availability is mocked without Registrar API |
| Marketplace, Cart, Coupons & Checkout | Implemented | Demo Checkout | Simulated success/failed/pending/cancelled outcomes |
| Provisioning Engine (Sub, Project, Download, Commission) | Implemented | Local Repository | Triggered automatically on paid demo order |
| Customer Portal & Multi-Organization Switcher | Implemented | Local Repository | Includes Digital Assets, Renewals, Projects, Marketing, Tickets |
| Partner Portal & Idempotent Commissions | Implemented | Local Repository | Captures `?ref=` codes; supports payout request workflow |
| Employee Workspace (CRM, Tickets, Kanban, Marketing) | Implemented | Local Repository | Internal notes, SLA indicators, approval workflow |
| Admin Console & CMS Homepage Builder | Implemented | Local Repository | Draft/Publish syncs live to `/` |
| 20 Free Business Tools | Implemented | Client Calculators | Runs instantaneously in browser |
| A4 Printable Documents (PDF) | Implemented | Print View | Marked with explicit `DEMO` watermark |
| Multilingual (VI/EN/ZH/JA) & Multicurrency | Implemented | Client Preferences | VND, USD, JPY, CNY |
| Supabase / PostgreSQL / RLS | Blueprint Only | SQL Templates | Located in `database/migrations/` & `database/policies/` |
| PayOS / VNPay / VietQR / Domain Registrar / Ads APIs | Planned | Mock Adapter | Honestly displayed as Disconnected/Demo |
| Ecosystem Products (9 SaaS items) | Catalog Only | Planned / Beta / Coming Soon | No fake external URLs |
