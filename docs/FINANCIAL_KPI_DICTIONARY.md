# NEXO ONE V3.9.7 — Financial KPI Dictionary

All KPIs strictly separate currencies and exclude `MOCK`, `SANDBOX`, and `PILOT` records. When a canonical source collection cannot be read, the metric returns `null` (`UNAVAILABLE`), never a fabricated `0`.

| Metric | Canonical Source | Exclusion Rule |
| --- | --- | --- |
| `grossOrderValue` | `orders` (deduped by `orderId`) | Excludes `MOCK`/`SANDBOX`/`PILOT` |
| `totalBilled` | `billingDocuments` (NEVER `paymentIntents`) | Excludes `DRAFT`/`VOID`/`CANCELLED` and non-commercial scopes |
| `verifiedCashCollected` | `paymentTransactions` (`VERIFIED_WEBHOOK` / `RECONCILED`) | Excludes exceptions, reversals, non-commercial scopes |
| `confirmedRefundTotal` | `refundRequests` (`status === 'CONFIRMED'`) | Excludes non-commercial scopes |
| `netCollectedCash` | `verifiedCashCollected - confirmedRefundTotal` | Returns `null` if either input is `null` |
| `outstandingReceivables` | `receivables` | Currency-isolated; excludes non-commercial scopes |
| `reconciliationCompletionRate` | Reconciled capture txs / total capture txs | Returns `null` when denominator is 0 |
| `netCommissionAccrual` | `commissions` (accruals minus reversals) | Payout strictly locked `DISABLED_PRECOMMERCIAL` |
| `supplierPayablesTotal` | `supplierPayables` | `INTERNAL_LEDGER_ONLY`; auto-settlement locked |
