# PAYMENT MASTER DATA — NEXO ONE V3.9.5

All 15 V3.9.5 financial collections are defined in `DRAFT_firestore.rules` (Section 21) as deny-by-default and strictly **server-write only**:

| Collection | Client Read | Client Write | Purpose |
|---|---|---|---|
| `paymentProviders` | Admin | Denied | Non-secret provider metadata & status |
| `merchantAccounts` | Admin | Denied | Approved merchant/bank account references (no secrets) |
| `paymentIntents` | Admin / Owner (`customerId`) | Denied | Canonical server-calculated payment intents |
| `paymentTransactions` | Admin / Owner (`customerId`) | Denied | Verified settlement & bank statement transactions |
| `paymentEvents` | Admin | Denied | Immutable payment state transition events |
| `paymentAllocations` | Admin | Denied | 1→1, 1→N, N→1 invoice allocations & overpayment credits |
| `billingDocuments` | Admin / Owner (`customerId`) | Denied | Internal billing docs (non-tax-invoice until integrated) |
| `billingSchedules` | Admin / Owner (`customerId`) | Denied | Recurring billing schedules (no PAN/CVV stored) |
| `receivables` | Admin / Owner (`customerId`) | Denied | AR contract totals, billed, received, due dates |
| `creditPolicies` | Admin | Denied | Approved B2B corporate credit limits |
| `refundRequests` | Admin / Requester (`requestedByUid`) | Denied | Maker-checker refund workflow |
| `reconciliationBatches` | Admin | Denied | Uploaded CSV dry-run reconciliation batches |
| `reconciliationItems` | Admin | Denied | Per-row match/exception results |
| `financialJournalEntries` | Admin | Denied | Append-only balanced debit=credit subledger |
| `financialAuditLogs` | Admin | Denied | Immutable financial audit trail |

Composite indexes for `paymentIntents`, `paymentTransactions`, `receivables`, `refundRequests`, `financialJournalEntries`, and `financialAuditLogs` are added to `database/firestore.indexes.json`.
