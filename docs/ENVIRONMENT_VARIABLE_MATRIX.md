# NEXO ONE — ENVIRONMENT VARIABLE MATRIX (V3.9.9)

Grounded directly in `/.env.example` and `/server/envConfig.ts`. **Never commit real values to Git.**

| Variable | Classification | Default (Precommercial) | Purpose / Runtime Impact |
| --- | --- | --- | --- |
| `APP_ENV` | `REQUIRED_NOW` | `production` | Controls runtime environment classification. |
| `BUSINESS_MODE` | `REQUIRED_NOW` | `precommercial` | Forces live payment/refund/payout/settlement flags `false` unless `commercial`. |
| `APP_URL` | `REQUIRED_NOW` | `https://nexo-one-drab.vercel.app` | Server base URL & allowed origin derivation. |
| `OFFICIAL_SITE_URL` | `REQUIRED_NOW` | `https://nexoone.asia` | Canonical customer-facing base URL. |
| `VERCEL_FALLBACK_URL` | `REQUIRED_NOW` | `https://nexo-one-drab.vercel.app` | Fallback origin included in CORS/origin allowlist. |
| `PAYMENT_ENABLED` | `REQUIRED_NOW` | `false` | Master payment toggle (locked `false`). |
| `LIVE_PAYMENT_ENABLED` | `REQUIRED_NOW` | `false` | Live gateway toggle (locked `false` in precommercial). |
| `PAYMENT_SANDBOX_ENABLED` | `REQUIRED_NOW` | `false` | Sandbox gateway toggle (locked `false`). |
| `AUTO_REFUND_ENABLED` | `REQUIRED_NOW` | `false` | Automated refund execution toggle (locked `false`). |
| `REAL_PAYOUT_ENABLED` | `REQUIRED_NOW` | `false` | Partner payout execution toggle (locked `false`). |
| `AUTO_SETTLEMENT_ENABLED` | `REQUIRED_NOW` | `false` | Auto settlement toggle (locked `false`). |
| `SESSION_SECRET` | `REQUIRED_NOW` | `""` | Stateless cross-instance session signing on Vercel (`openssl rand -hex 32`). |
| `ORDER_RECEIPT_SECRET` | `REQUIRED_NOW` | `""` | Order receipt token signing on Vercel. |
| `FIREBASE_DATABASE_ID` | `REQUIRED_NOW` | `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` | Must match named DB; mismatch triggers `DATABASE_MISMATCH` on `/api/health`. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | `REQUIRED_NOW` | `""` | Single-JSON Firebase Admin IAM credential (alternative to 3 split vars below). |
| `FIREBASE_PROJECT_ID` | `REQUIRED_NOW` | `lucky-etching-j3zd3` | Split Firebase Admin config (must match `firebase-applet-config.json`). |
| `FIREBASE_CLIENT_EMAIL` | `REQUIRED_NOW` | `""` | Split Firebase Admin service account email. |
| `FIREBASE_PRIVATE_KEY` | `REQUIRED_NOW` | `""` | Split Firebase Admin PEM private key (validated for BEGIN/END markers). |
| `VITE_APP_ENV` | `OPTIONAL_NOW` | `production` | Client-safe runtime label. |
| `VITE_BUSINESS_MODE` | `OPTIONAL_NOW` | `precommercial` | Client-safe mode label. |
| `VITE_APP_URL` | `OPTIONAL_NOW` | `https://nexo-one-drab.vercel.app` | Client-safe fallback URL. |
| `VITE_OFFICIAL_SITE_URL` | `OPTIONAL_NOW` | `https://nexoone.asia` | Client-safe canonical URL. |
| `VITE_VERCEL_FALLBACK_URL` | `OPTIONAL_NOW` | `https://nexo-one-drab.vercel.app` | Client-safe fallback URL. |
| `GEMINI_API_KEY` | `OPTIONAL_NOW` | `""` | Optional server-side AI advisor proxy; falls back to rule engine if unset. |
| `FACEBOOK_CLIENT_ID` | `OPTIONAL_NOW` | `""` | Optional Facebook OAuth 2.0 client ID. |
| `FACEBOOK_CLIENT_SECRET` | `OPTIONAL_NOW` | `""` | Optional Facebook OAuth 2.0 client secret. |
| `EMAIL_PROVIDER_API_KEY` | `OPTIONAL_NOW` | `""` | Transactional email API key (Resend/SendGrid/SMTP). |
| `EMAIL_FROM` | `OPTIONAL_NOW` | `""` | Verified sender email address. |
| `SENTRY_DSN` | `OPTIONAL_NOW` | `""` | Error monitoring DSN (recommended before commercial launch). |
| `UPSTASH_REDIS_REST_URL` | `OPTIONAL_NOW` | `""` | Distributed rate limiting URL (falls back to in-memory if unset). |
| `UPSTASH_REDIS_REST_TOKEN` | `OPTIONAL_NOW` | `""` | Distributed rate limiting token. |
| `PAYMENT_CONFIG_VERSION` | `SANDBOX_ONLY` | `v1` | Incremented on payment secret/config rotation. |
| `WEBHOOK_SIGNING_SECRET` | `SANDBOX_ONLY` | `""` | Signing secret for verified webhook dispatch/checks. |
| `PAYOS_CLIENT_ID` | `SANDBOX_ONLY` | `""` | payOS client ID (all 4 payOS vars required together). |
| `PAYOS_API_KEY` | `SANDBOX_ONLY` | `""` | payOS API key. |
| `PAYOS_CHECKSUM_KEY` | `SANDBOX_ONLY` | `""` | payOS HMAC checksum key. |
| `PAYOS_MERCHANT_ACCOUNT_NUMBER` | `SANDBOX_ONLY` | `""` | payOS merchant account ID (no fallback; validated strictly). |
| `COMPANY_BANK_ACCOUNT` | `COMMERCIAL_ONLY` | `""` | Manual bank transfer account number. |
| `VIETQR_BANK_BIN` | `COMMERCIAL_ONLY` | `""` | VietQR bank BIN code. |
| `VIETQR_ACCOUNT_NAME` | `COMMERCIAL_ONLY` | `""` | VietQR recipient account name. |
| `VNPAY_TMN_CODE` | `COMMERCIAL_ONLY` | `""` | VNPay terminal code (P1). |
| `VNPAY_HASH_SECRET` | `COMMERCIAL_ONLY` | `""` | VNPay hash secret (P1). |
| `MOMO_PARTNER_CODE` | `COMMERCIAL_ONLY` | `""` | MoMo partner code (P1). |
| `MOMO_ACCESS_KEY` | `COMMERCIAL_ONLY` | `""` | MoMo access key (P1). |
| `MOMO_SECRET_KEY` | `COMMERCIAL_ONLY` | `""` | MoMo secret key (P1). |
| `ZALOPAY_APP_ID` | `COMMERCIAL_ONLY` | `""` | ZaloPay app ID (P1). |
| `ZALOPAY_KEY1` | `COMMERCIAL_ONLY` | `""` | ZaloPay key 1 (P1). |
| `ZALOPAY_KEY2` | `COMMERCIAL_ONLY` | `""` | ZaloPay key 2 (P1). |
| `STRIPE_SECRET_KEY` | `COMMERCIAL_ONLY` | `""` | Stripe secret key (P2). |
| `STRIPE_WEBHOOK_SECRET` | `COMMERCIAL_ONLY` | `""` | Stripe webhook signing secret (P2). |
| `PAYPAL_CLIENT_ID` | `COMMERCIAL_ONLY` | `""` | PayPal client ID (P2). |
| `PAYPAL_CLIENT_SECRET` | `COMMERCIAL_ONLY` | `""` | PayPal client secret (P2). |
| `PAYPAL_WEBHOOK_ID` | `COMMERCIAL_ONLY` | `""` | PayPal webhook ID (P2). |
| `EINVOICE_PROVIDER_API_KEY` | `COMMERCIAL_ONLY` | `""` | Vietnamese e-invoice provider API key. |
| `DOMAIN_REGISTRAR_API_KEY` | `COMMERCIAL_ONLY` | `""` | Live domain registrar API key (lookup works without it). |
| `DOMAIN_REGISTRAR_ENDPOINT` | `COMMERCIAL_ONLY` | `""` | Live domain registrar endpoint. |
