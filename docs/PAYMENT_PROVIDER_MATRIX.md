# PAYMENT PROVIDER MATRIX — V3.9.6

| Provider | Priority | Adapter State | Currencies | Webhook | Query/Cancel | Live/Sandbox Note |
|---|---|---|---|---|---|---|
| **payOS** | P0 | Implemented | VND | Signed HMAC-SHA256 (`data.code === '00'`, `data.accountNumber`) | Yes (`GET /v2/payment-requests/{orderCode}`, `POST .../cancel`) | **No official sandbox domain**; non-live uses `MockPayOsAdapter`. Env vars set `CONFIGURED` only, never `LIVE_VERIFIED`. |
| **VietQR** | P0 | Implemented | VND | No (bank statement reconciliation required) | No | Returns safe mock QR (`0000000000`) outside live mode unless approved bank account supplied. |
| **Bank Transfer (Manual)** | P0 | Implemented | VND | No (CSV/bank reconciliation) | Local cancel | Never exposes real account details outside live mode. |
| **Corporate Credit** | P1 | Policy Engine | VND | No | Local cancel | Strictly requires approved active policy + available limit. |
| **VNPay** | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | Hidden from checkout until merchant onboarding complete. |
| **MoMo** | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | Hidden from checkout. |
| **ZaloPay** | P1 | `SCAFFOLDED_DISABLED` | VND | Disabled | Disabled | Hidden from checkout. |
| **Stripe** | P2 | `SCAFFOLDED_DISABLED` | USD, EUR | Disabled | Disabled | Hidden from checkout. |
| **PayPal** | P2 | `SCAFFOLDED_DISABLED` | USD, EUR | Disabled | Disabled | Hidden from checkout. |
