# FINANCIAL JOURNAL GUIDE — NEXO ONE V3.9.5

The NEXO ONE financial subledger (`financialJournalEntries`) is strictly **append-only**, **single-currency per entry**, and **balanced (`totalDebit === totalCredit > 0`)**.

## Core Rules
- Use integer minor units only (`VND`, `JPY` = 0 decimals; `USD`, `EUR` = 2 decimals).
- Never mix currencies inside a single journal entry (`MIXED_CURRENCY_FORBIDDEN`).
- Never delete or mutate posted entries — corrections use reversing/adjustment journal entries.
- Pilot records carry `isPilot: true` and are excluded from commercial KPI aggregations.

## Standard Entry Example (`PAYMENT_RECEIVED`)
| Account Code | Account Name | Debit | Credit |
|---|---|---|---|
| `1121` | Cash / Provider Clearing | `amount` | `0` |
| `1310` | Accounts Receivable | `0` | `amount` |

## Commission & Marketplace Settlement
- Partner commissions accrue proportionally from verified net payments (`computeProportionalCommission`) and reverse proportionally on verified refunds, while keeping `payoutStatus = 'DISABLED_PRECOMMERCIAL'`.
- Marketplace supplier payables (`computeMarketplacePayable`) are recorded as `INTERNAL_LEDGER_ONLY` — no escrow or automatic split payouts are performed.
