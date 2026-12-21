# NEXO ONE V1.1 — Commission Engine

Implemented in `src/services/commissionService.ts` and managed in `/admin/partners/commissions` with an interactive simulator.

## Calculation Modes

1. **`net_revenue`**: Commission calculated on net order revenue after discounts (excluding VAT/pass-through ad budget).
2. **`gross_profit`**: Commission calculated on `netRevenue - directCost` to protect margin.
3. **`fixed`**: Fixed VND payout per qualified conversion.

## Safeguards

- **Margin Guard**: Prevents commission payouts from exceeding configured gross profit ceilings.
- **Split Commission Validation**: `validateSplitCommission` ensures combined partner splits never exceed 100%.
- **Partial Refund Reversal**: `calculatePartialRefundReversal` computes proportional clawbacks when orders are partially or fully refunded.
- **Idempotency Keys**: `buildCommissionIdempotencyKey` prevents duplicate ledger entries for the same order, partner, rule, and event.

## Seeded Data

- 12 demo commission rules covering core NEXO ONE product categories.
- All rates and simulator calculations are Demo estimates and do not represent live commercial contracts.
