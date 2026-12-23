# PAYMENT RECONCILIATION GUIDE — NEXO ONE V3.9.5

## Supported CSV Schema
Header (case-insensitive, comma-separated):
```csv
txId,txDate,amount,currency,reference
```
- `txId`: Unique bank transaction identifier (checked against both existing ledger IDs and within-batch rows).
- `txDate`: ISO date string (`YYYY-MM-DD`).
- `amount`: Positive integer in minor units (e.g. VND whole dong).
- `currency`: ISO-4217 code (`VND`, `USD`, etc.).
- `reference`: Payment reference (`NXO-XXXXXXXXXXXX`).

## Matching Classification (No Auto-Approval)
| Status | Meaning | Manual Review |
|---|---|---|
| `MATCHED` | Exact reference, amount, and currency match | Pending authorized approval |
| `UNDERPAID` | Bank amount less than expected balance | Required |
| `OVERPAID` | Bank amount exceeds expected balance (overpayment credit candidate) | Required |
| `AMOUNT_MISMATCH` | Currency mismatch between bank statement and PaymentIntent | Required |
| `MISSING_REFERENCE` | Statement row lacks reference code | Required |
| `UNMATCHED` | No PaymentIntent matches reference | Required |
| `REVIEW_REQUIRED` | Ambiguous match (multiple PaymentIntents share reference) | Required |
| `DUPLICATE` | `txId` already seen in ledger or earlier row | Required |

> Screenshots/receipts sent by customers are **never** accepted as settlement proof. Always reconcile against official bank statements or verified signed provider webhooks.
