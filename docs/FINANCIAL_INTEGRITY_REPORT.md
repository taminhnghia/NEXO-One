# NEXO ONE V3.9.7 — Financial Integrity Report

- **FinancialScope Isolation**: Canonical `MOCK | SANDBOX | PILOT | LIVE` scopes enforced in `resolveOrderObligationsForActor`, `createServerPaymentIntent`, `processVerifiedPaymentWebhook`, `approveReconciliationBatch`, `createRefundRequest`, `approveRefundRequest`, and `getFinanceOverview`.
- **Minor-Unit Precision**: Replaced silent `Math.round` masking with strict `isStrictIntegerMinorUnitAmount` checks across billing obligations, order totals, invoice balances, webhook captures, reconciliation items, and refund requests.
- **Atomic Reservations**: Added `obligationReservations/{scope}_{obligationId}` locked transactionally before any writes; closes concurrent double-reservation races.
- **Read-Before-Write Atomic Posting**: Confirmed and fixed the V3.9.6 read-after-write transaction defect in `processVerifiedPaymentWebhook`. Verified via a strict transactional Firestore fake that throws immediately on any read-after-write.
- **Deterministic Ledger IDs**: `buildDeterministicPostingIds` derives SHA-256 stable document IDs (`ptx_`, `palloc_`, `jrn_`, `comm_`, `spay_`) from canonical scope + provider + merchant + intent + tx identity.
- **Status**: `IMPLEMENTED - ACCEPTANCE PENDING` (awaiting live Firestore Emulator + live DB verification).
