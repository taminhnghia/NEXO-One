# PAYMENT PROVIDER MATRIX — NEXO ONE V3.9.5

> **Important**: Presence of environment variables sets status to `CONFIGURED` only — **never** `LIVE_VERIFIED`. Live verification requires real signed webhook/transaction evidence in owner-controlled environments.

| Provider | Priority | Adapter State | Currencies | Auto Webhook | Refund / Partial | Recurring | Required Server Env Vars |
|---|---|---|---|---|---|---|---|
| `PAYOS` | P0 | Implemented (official v2 HMAC-SHA256) | VND | Yes | No / No | No | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` |
| `VIETQR` | P0 | Implemented (EMVCo CRC16-CCITT) | VND | No (bank statement reconcile) | No / No | No | `VIETQR_BANK_BIN`, `COMPANY_BANK_ACCOUNT`, `VIETQR_ACCOUNT_NAME` |
| `BANK_TRANSFER` | P0 | Implemented (manual reconcile) | VND | No | Manual | No | `COMPANY_BANK_ACCOUNT` |
| `CORPORATE_CREDIT` | P0 | Implemented (internal ledger) | VND | No (finance approval) | Internal | No | None (policy doc in `creditPolicies`) |
| `VNPAY` | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | No | Merchant onboarding required |
| `MOMO` | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | No | `MOMO_*` (placeholder in `.env.example`) |
| `ZALOPAY` | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | No | `ZALOPAY_*` (placeholder in `.env.example`) |
| `STRIPE` | P2 | `SCAFFOLDED_DISABLED` | USD, EUR | Disabled | Disabled | Disabled | `STRIPE_*` (placeholder in `.env.example`) |
| `PAYPAL` | P2 | `SCAFFOLDED_DISABLED` | USD, EUR | Disabled | Disabled | Disabled | `PAYPAL_*` (placeholder in `.env.example`) |
