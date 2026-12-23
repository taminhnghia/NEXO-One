# PAYMENT RECONCILIATION GUIDE — V3.9.6

## CSV Statement Format
Required header columns: `txId,txDate,amount,currency,reference`

## Workflow
1. Upload/paste statement CSV into **Admin Finance Center → Reconciliation** (`POST /api/ops?action=payment_reconcile_csv`).
2. Server performs **unbounded duplicate detection** against `bankStatementTransactions` using SHA-256 hashed `bankTxId` lookups (no 500-row scan cap).
3. Rows are classified as `MATCHED`, `UNDERPAID`, `OVERPAID`, `DUPLICATE`, `UNMATCHED`, or `REVIEW_REQUIRED`.
4. Ambiguous, underpaid, overpaid, and duplicate rows are never auto-approved.
5. Approval (`POST /api/ops?action=payment_reconcile_approve`) enforces **maker-checker** (`approverUid !== createdByUid`), persists matched `bankStatementTransactions`, and marks `paymentIntents.reconciled = true` separately from `paymentStatus === 'PAID'`.
