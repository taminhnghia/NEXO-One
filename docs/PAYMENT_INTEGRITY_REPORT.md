# PAYMENT INTEGRITY REPORT — V3.9.6

**Status:** `IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING`

## Verified Safeguards
- **Strict integer minor-unit arithmetic** (VND = integer VND, USD/EUR = cents).
- **Zero client price trust**: `amount`, `total`, `discount`, `tax`, and `currency` rejected on `payment_intent_create`.
- **Unique numeric `providerOrderCode`**: Persisted in `providerOrderCodes` inside the creation transaction for payOS v2 correlation.
- **Idempotency isolation**: Scoped across `environment`, `providerId`, `merchantAccountId`, `organizationId`, `customerId`, `operationType`, and `idempotencyKey` with SHA-256 request fingerprint check.
- **Atomic webhook posting**: Writes `paymentTransactions`, `paymentAllocations`, balanced `financialJournalEntries`, order summary, invoice/receivable updates, internal commission accrual (`DISABLED_PRECOMMERCIAL`), marketplace supplier payable (`INTERNAL_LEDGER_ONLY`), outbox event, and immutable `financialAuditLogs`.
- **Exception handling**: Overpayments route to `RECONCILIATION_REQUIRED` with `OVERPAYMENT_EXCEPTION` transaction; late payments (`EXPIRED -> PAID`) flagged for audit review.
- **KPI integrity**: Paginated read (no 200-doc cap), `orderId` deduplication for `grossOrderValue`, `mock`/`sandbox`/`pilot` exclusion, `PAID` separated from `reconciled`.
