# NEXO ONE V3.9.8 — Financial Integrity Report

## Enforced Controls
- **Integer Minor Units**: Strict safe-integer minor-unit validation with zero silent `Math.round` rounding.
- **FinancialScope Isolation**: `MOCK`, `SANDBOX`, `PILOT`, and `LIVE` isolated across obligations, intents, transactions, allocations, receivables, refunds, journals, reconciliation, commissions, supplier payables, and KPI dashboards.
- **Strict Read-Before-Write Transactions**: Verified via strict mock Firestore transactional test harness for webhooks, reservations, refunds, and reconciliation.
- **Atomic Obligation Reservations**: Persistent `obligationReservations/{scope}_{obligationId}` prevents concurrent double-reservation across distinct idempotency keys.
- **Deterministic Posting IDs**: SHA-256 deterministic IDs (`ptx_`, `palloc_`, `jrn_`, `comm_`, `spay_`) prevent duplicate ledger postings on retries/crash recovery.
- **Refund & Reconciliation Controls**: Fresh refundable balance calculation, linked evidence state machine (`SUBMITTED -> VERIFIED -> CONSUMED`), independent maker-checker approval, duplicate bank tx blocking, and balanced reversal journals.
- **Canonical KPI Audit Counter**: Excluded non-commercial orders, transactions, refunds, receivables, commissions, and supplier payables all increment `excludedNonCommercialCount`; returns `null` when canonical sources are unavailable.
