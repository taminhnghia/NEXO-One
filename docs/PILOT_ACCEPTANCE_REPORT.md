# NEXO ONE V3.9.8 — Pilot Acceptance Report

- **Status**: **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**
- **Pilot Safety**: `BUSINESS_MODE=precommercial`, all payment/refund/payout/settlement flags `false`, `noindex, nofollow` enabled.
- **Pilot Revenue Exclusion**: Verified in `T92` (`UNIT`) — `PILOT`, `MOCK`, and `SANDBOX` orders, cash transactions, commissions, and payables are excluded from commercial KPIs.
- **Pending Owner Pilot Gates**:
  1. Run `npm run test:rules` locally with Java (`G15`).
  2. Configure Firebase Admin on Vercel and confirm `GET /api/health?probe=db` (`G16`).
  3. Complete live Vercel smoke tests on `nexoone.asia` and `nexo-one-drab.vercel.app` (`G17`).
  4. Execute approved internal pilot lifecycle UAT (`Visitor -> Lead -> Quote -> Order -> Pending Payment -> Work Order -> Delivery -> Acceptance -> Ticket`) against the real database.
