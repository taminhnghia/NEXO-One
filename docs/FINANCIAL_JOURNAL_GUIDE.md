# FINANCIAL JOURNAL GUIDE — V3.9.6

All ledger postings in `financialJournalEntries` are **append-only**, **single-currency**, **integer minor-unit**, and **strictly balanced** (`totalDebit === totalCredit`).

## Standard Entries
- **Verified Payment (`PAYMENT_RECEIVED`)**:
  - Debit `1121` — Cash / Provider Clearing
  - Credit `1310` — Accounts Receivable
- **Confirmed Refund Reversal (`REFUND_CONFIRMED`)**:
  - Debit `1310` — Accounts Receivable / Refund Clearing
  - Credit `1121` — Cash / Provider Clearing

## Rules
- Never mutate or delete existing journal entries (enforced in `DRAFT_firestore.rules` even for `super_admin`).
- Corrections and refunds must append new balanced reversal entries.
- Pilot, mock, and sandbox entries are flagged (`isPilot` / `environment`) and excluded from commercial KPI totals.
