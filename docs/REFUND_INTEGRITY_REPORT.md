# NEXO ONE V3.9.7 — Refund Integrity Report

- **Fresh Transactional Balance**: `createRefundRequest` and `approveRefundRequest` recalculate refundable balance inside `db.runTransaction` as `verifiedOriginalPaidAmount - confirmedRefundedAmount - pendingApprovedReservations`.
- **Evidence State Machine**: `SUBMITTED -> UNDER_REVIEW -> VERIFIED -> CONSUMED` (or `REJECTED`). Evidence must link to a real `bankStatementTransactions` or `paymentTransactions` record; raw user strings are rejected.
- **Independent Maker-Checker**: Requester cannot approve own refund; evidence submitter cannot be the sole confirmer of a `CONFIRMED` refund.
- **Unique Evidence Consumption**: On `CONFIRMED`, evidence transitions atomically to `CONSUMED` with `consumedByRefundId`.
- **Full Append-Only Reversal**: Posts deterministic `refundTransactions`, negative `paymentAllocations`, balanced reversal journal entry, order/invoice/receivable updates, commission reversal, and supplier payable adjustment without deleting original records.
