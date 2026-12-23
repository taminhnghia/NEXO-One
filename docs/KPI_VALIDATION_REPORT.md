# NEXO ONE V3.0 — KPI Validation & Organization Isolation Report

## Fixes Applied to Executive KPI Engine (`server/services/opsService.ts`)
1. **Cross-org leak fixed:** `globalTotalOrders` is ONLY queried and returned for global System Admins (`analytics:read_global`). For org-scoped requests, it returns `null` with `metrics.globalTotalOrders.status = 'NOT_AVAILABLE'`.
2. **Date range & timezone:** Supports `startDate`, `endDate`, and `timezone` (default `Asia/Ho_Chi_Minh`).
3. **Currency isolation:** Financial sums are segregated inside `byCurrency[currency]` — VND and USD are never added together.
4. **Accurate revenue & partial payments:**
   - `confirmedOrderValue`: valid orders (`confirmed`, `processing`, `in_progress`, `completed`), excludes `cancelled`/`canceled`.
   - `collectedRevenue`: respects explicit `collectedAmount` (partial payments) and deducts `refundedAmount`.
   - `canceledOrderValue` and `refundedAmount` are tracked separately.
   - `outstandingReceivables = max(0, confirmedOrderValue - collectedRevenue - refundedAmount)`.
5. **MRR normalization:** Normalizes active subscriptions (`monthly`, `quarterly / 3`, `annually / 12`) excluding one-time setup fees. Returns `null` + `NOT_AVAILABLE` if active subscriptions lack pricing fields (never hides missing data with `0`).
6. **Customer count:** Derived from `customerProfiles` `.count()` on server (or distinct customer IDs/emails in fixtures).

## Behavioral Test Matrix (`tests/v30-mega10.test.ts` & `tests/v25-mega09.test.ts`)
- Record scales tested: `0, 1, 99, 100, 101, 1000` — **PASSED** (`UNIT`).
- Multi-org isolation & global KPI hiding — **PASSED** (`UNIT`).
- Multi-currency separation (`VND` vs `USD`) — **PASSED** (`UNIT`).
- Partial payment + refund + canceled order separation — **PASSED** (`UNIT`).
- Missing MRR fields return `NOT_AVAILABLE` (`null`) — **PASSED** (`UNIT`).
- Live Firestore aggregation check — **NOT_CONFIGURED** (requires Vercel Admin SDK env vars).
