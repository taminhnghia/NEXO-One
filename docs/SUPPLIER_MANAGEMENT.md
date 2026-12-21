# NEXO ONE V1.1 — Supplier Management & Project Profitability

Managed in `/admin/partners/suppliers` via `src/pages/admin/AdminSuppliersProfitabilityPage` (exported from `AdminPartnerNetworkPages.tsx`).

## Suppliers & Purchase Orders

- **Suppliers**: 5 seeded external infrastructure/production suppliers (`PT14`–`PT15`).
- **Purchase Orders**: 10 seeded POs tracking vendor commitments, status, and linked projects.

## Project Cost & Profitability

Calculated by `calculateProjectProfitability` in `src/services/paymentService.ts`:

```
Contribution Profit = Net Revenue - (Direct Vendor Costs + Partner Work Orders + Sales Commissions + Other Project Costs)
Gross Margin (%)    = (Contribution Profit / Net Revenue) * 100
```

Demo example verified in `tests/v11.test.ts`:
- Revenue: **30,000,000 ₫**
- Total Cost: **19,000,000 ₫**
- Profit: **11,000,000 ₫**
- Margin: **36.67%**
