# NEXO ONE V1.2.1 — Feature Status

| Module | Status | Notes |
| --- | --- | --- |
| Live Domain Lookup (`/domain-search`, `/api/domain-check`) | Live Integration (RDAP + DoH) | Preserved for Vercel & Express. Registrar confirmation still required for final registration. |
| Domain Center & Pricing Master (`/domains/*`) | Complete (Demo Data) | Uses `buildDomainCartItem()` & `db.v12.domainExtensions`. |
| Hosting, Cloud & Email Stores (`/hosting`, `/cloud`, `/email`) | Complete (Demo Data) | Configurator calculates specs & adds to cart. No live provisioning API. |
| Website Store & 12-Step Configurator (`/websites/*`) | Complete (Demo Data) | 30+ templates, 6 interactive Live Previews, save/duplicate config. |
| Software, Marketing, Creative & AI Stores | Complete (Demo Data) | Connected to live `ecosystemProducts` (including active `.asia` sites & `iMix Browser`). Ads budget separated. |
| Multi-Vendor Service Marketplace (`/marketplace/services`) | Complete (Demo Data) | Admin approval mandatory before public listing. GMV / Fee / Seller Payable / Affiliate separated. |
| Partner Seller Center & Mini Website Builder | Complete (Demo Data) | `/partner/listings`, `/partner/seller-orders`, `/partner/website` (6 themes). |
| Admin Marketplace & Master Data Console | Complete (Demo Data) | `/admin/marketplace/*`, `/admin/master-data` (CRUD, CSV export/import, Ledger Reconciliation, Ownership Transfer). |
| Unified Commission Engine & Renewal Center | Complete (Demo Mode) | Idempotent ledger events, partial refund reversals, immutable original partner ownership. |
| Firebase Auth & Firestore | Live Integration (Configured) | Google Sign-In & Firestore rules deployed; Super Admins `taminhnghia.com@gmail.com`, `unicoffee.vn@gmail.com`. |
| Real Payment Gateway / Domain Registrar / Cloud Provisioning | External Integration Required | Currently simulated in Demo Mode only. |
