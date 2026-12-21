# NEXO ONE V1.0 — Business Rules

## Pricing Engine (`src/utils/pricing.ts`)
- All monetary calculations use integer-safe VND rounding (`Math.round`) to eliminate floating-point drift.
- Unit price = Base/Plan price + selected Add-on prices, multiplied by configured attributes/duration.
- Coupons support `percent` (with optional `maxDiscount`) and `fixed`, strictly checked against `active` status, `validUntil`, `usageLimit`, and `minOrderValue`.
- Tax (VAT) is configurable in Admin System settings and applied after discounts.

## Order State Machine (`src/utils/validators.ts`)
- `ALLOWED_ORDER_TRANSITIONS` prevents arbitrary status jumps (e.g., `cancelled` cannot jump to `completed`).
- Transitioning an order to `paid` or `completed` provisions:
  - Subscriptions for recurring services
  - Projects & kickoff tasks for project-based services
  - Download entitlements for digital products/templates
  - Partner commission record (when `partnerReferralCode` is present)

## Commission Idempotency
- Every commission stores a unique `ruleKey` (`${orderId}:${partnerId}:${commissionType}`).
- Re-processing or re-saving an order never creates duplicate commissions.
- Refunding/cancelling an order updates commission status to `Reversed` or `Cancelled` cleanly.

## Subscriptions & Auto-Renewal
- Auto-renewal consent is explicit opt-in per subscription (`autoRenewalConsent`).
- Plan changes compute integer-safe proration (`calculateProration`) based on remaining days in the billing cycle.

## Demo Mode Integrity
- No real payment charges, domain registrations, email dispatches, or third-party API calls are executed.
- All printable documents (Quotations, Orders, Receipts, Invoices) include a clear `DEMO` watermark.
