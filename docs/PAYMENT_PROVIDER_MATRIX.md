# NEXO ONE — PAYMENT PROVIDER MATRIX (V3.9.9)

All payment gateways are currently **disabled** (`PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `BUSINESS_MODE=precommercial`).

| Provider | Priority | Adapter / Code Status | Env Vars Required | Verification Status | Live Risk / Blocker |
| --- | --- | --- | --- | --- | --- |
| **payOS** | `P0` | Implemented with strict merchant identity check (`MERCHANT_MISMATCH` fail-closed, no fallback) | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` | `NOT_CONFIGURED` (env-only yields `CONFIGURED_NOT_VERIFIED`) | KYB, webhook registration, live test reference (`G18`) |
| **VietQR** | `P0` | Manual transfer instructions & maker-checker verification | `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` | `NOT_CONFIGURED` | No auto-settlement; accounting review required |
| **Bank Transfer (Manual)** | `P0` | Implemented with evidence upload & accounting approval | `COMPANY_BANK_ACCOUNT` | `NOT_CONFIGURED` | Requires `PAYMENT_ENABLED=true` & ops SOP |
| **VNPay** | `P1` | Adapter scaffold / env detection | `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | `NOT_CONFIGURED` | Merchant contract & sandbox acceptance pending |
| **MoMo** | `P1` | Env placeholders only | `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | `NOT_CONFIGURED` | Not implemented for live traffic |
| **ZaloPay** | `P1` | Env placeholders only | `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2` | `NOT_CONFIGURED` | Not implemented for live traffic |
| **Stripe** | `P2` | Env placeholders only | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | `NOT_CONFIGURED` | International entity/merchant account required |
| **PayPal** | `P2` | Env placeholders only | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` | `NOT_CONFIGURED` | International merchant account required |
| **Corporate Credit** | `P2` | Policy/approval concept (manual invoice) | None (contract-based) | `PARTIAL` | Offline legal/credit risk policy required |

## Policy Enforcement Rules

- Unsafe merchant identifiers (`payos_default`, `bank_default`, `mock_*`, `*_default`, `default`, `test`, `placeholder`) are strictly rejected.
- `validateProviderReadinessPolicy` requires valid `verifiedAt` and `testReference` before any provider can be treated as live-verified.
