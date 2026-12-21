# NEXO ONE V1.1 — Automated Test Scenarios

Run the automated Vitest suite with:

```bash
npm run test:run
```

## Covered Suites (`tests/v11.test.ts` — 9 tests passing)

1. **Organization Isolation**: Verifies strict org scoping with no cross-org bypasses.
2. **Leap-Year & Month-End Dates**: Confirms `addMonthsIso` clamps Jan 31, Feb 29, and multi-year cycles safely.
3. **Renewal Center Math**: Validates reminder milestones and multi-month pricing/expiry.
4. **Atomic Payout Reservation**: Verifies `10M available -> reserve 8M -> 2M available -> reject second 8M -> cancel -> restore 10M available`.
5. **Commission Engine**: Validates `net_revenue`, `gross_profit`, margin guard, split cap, partial refund reversal, and clawbacks.
6. **Immutable Ledger Idempotency**: Prevents duplicate posting for identical idempotency keys.
7. **Installment Schedules & Profitability**: Validates 40/30/20/10 milestones and `30M - 19M = 11M (36.67%)` contribution margin.
8. **Duplicate Lead Detection & Matching Engine**: Validates privacy-safe collision detection and weighted scoring.
9. **V1.1 Seed Integrity**: Confirms minimum counts across partner profiles (60), tools (30), jobs, proposals, work orders, courses, and sales materials.

## Manual E2E Flows Recommended Before Production
- End-to-end UI checkout, quotation conversion modal, Demo QR scanning on mobile, and Partner Academy quiz completion.
