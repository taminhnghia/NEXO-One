# NEXO ONE V1.0 — Production Readiness Checklist

## Required Before Live Production
1. **Authentication & Backend Database**
   - Replace `LocalDemoRepository` with Supabase Auth + PostgreSQL using `database/migrations/001_initial_schema.sql` and `database/policies/rls_policies.sql`.
   - Enforce all RBAC guards server-side (remove the Demo Role Switcher in production builds).
2. **Payment Gateways**
   - Replace `demoPaymentAdapter` with server-side webhook-verified adapters for PayOS, VNPay, or VietQR.
   - Recompute cart totals, coupon eligibility, and VAT strictly on the server before creating payment intents.
3. **External Integrations**
   - Connect real Registrar API (domain availability & provisioning), Resend/SMTP (transactional email), Object Storage (signed download URLs with expiration), and Meta/Google Ads APIs only after OAuth credentials are securely stored server-side.
4. **AI Solution Advisor**
   - Swap `ruleBasedAiAdapter` with a server-side LLM proxy route (`/api/*`) so API keys never ship to the browser.
5. **Security & Compliance**
   - Add rate limiting, CSRF protection, CSP headers, audit log retention policy, and automated daily database backups.
