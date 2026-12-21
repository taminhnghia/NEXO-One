# NEXO ONE V1.1 — Core Business Workflows

## 1. Quotation → Order → Installments
- Quotation must be `approved`, non-expired, not previously `converted`, not `rejected`/`cancelled`, and every line item must reference a valid `productId`.
- Conversion creates an order in `pending_payment` (never auto-paid).
- Milestone payment schedules default to **40% / 30% / 20% / 10%**. Order `paymentStatus` derives strictly from received amounts (`pending` → `partial` → `paid`).

## 2. Subscription Renewal
- Supports cycles from 1 to 60 months with leap-year/month-end safe UTC date math (`addMonthsIso`).
- Reminder milestones trigger at **90, 60, 30, 15, 7, 3, and 1 day** before expiry.
- Subscriptions only extend after a **paid** renewal order; failed demo payments leave expiry unchanged.

## 3. Refund & Commission Clawback
- Refunding a paid order reverses associated partner commissions proportionally, updates partner `reversedBalance` / `available` balances, and appends immutable ledger entries.

## 4. Partner Lead Registration
- Privacy-safe duplicate check evaluates email, phone, tax ID, company name, and website domain without exposing another partner's contact details.
- Disputes can be logged for manual admin resolution.
