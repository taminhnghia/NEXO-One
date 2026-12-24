# NEXO ONE — FINANCIAL INTEGRITY REPORT (V3.9.9)

- **Version:** `V3.9.9`
- **Automated Verification:** **PASS** (`v395`, `v396`, `v397`, `v398`, `v399` suites)
- **Live Ledger Verification (`G16` / `G18`):** **`NOT_RUN`** (pending live named DB and merchant acceptance)

## Verified Controls

1. **FinancialScope Isolation:** Non-commercial/sandbox/test records are excluded from canonical commercial KPIs. `aggregateCanonicalFinanceKpis` increments `excludedNonCommercialCount` for excluded commissions and supplier payables.
2. **Strict Minor-Unit Math:** Monetary calculations operate on strict minor units without floating-point drift.
3. **Atomic Reservations & Read-Before-Write:** `obligationReservations`, webhooks, refunds, and reconciliation paths execute read-before-write transaction guards.
4. **Deterministic Posting IDs:** Journal/ledger postings use deterministic SHA-256 identifiers to prevent duplicate postings.
5. **Maker-Checker Controls:** Manual transfers, refunds, and settlements require evidence and distinct approver roles.
6. **Merchant Identity Hardening:** `PAYOS_MERCHANT_ACCOUNT_NUMBER` is required and matched against signed live webhook `data.accountNumber`; mismatch fails closed (`MERCHANT_MISMATCH`).
7. **Server-Side Flag Locking:** `LIVE_PAYMENT_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, and `AUTO_SETTLEMENT_ENABLED` are forced `false` whenever `BUSINESS_MODE !== "commercial"`.

## Open Operational Dependencies

- Live Firestore rules deployment (`DRAFT_firestore.rules` review + `G15` Emulator pass).
- Live named DB reconciliation run and backup/export cadence (`G16`).
- External accounting/e-invoice tax compliance sign-off (`G18`).
