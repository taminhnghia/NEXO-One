# FEATURE FLAGS — NEXO ONE (24 Flags)

Mọi flag có 4 trạng thái trung thực: `enabled`, `disabled`, `not_configured`, `maintenance`.
Endpoint công khai: `GET /api/config/public`. Trang quản trị trực quan: `/admin/system/readiness`.

| nhóm | Flag Key | Mặc định Pre-Commercial |
| --- | --- | --- |
| Auth & Security | `auth_email_password`, `auth_google`, `email_verification` | `enabled` |
| Auth & Security | `auth_facebook` | `not_configured` (tự bật khi có `FACEBOOK_CLIENT_ID/SECRET`) |
| Commerce & Payments | `online_checkout_requests`, `quote_requests` | `enabled` |
| Commerce & Payments | `online_payment_vnpay`, `online_payment_payos`, `bank_transfer_manual`, `tax_invoice_einvoice` | `not_configured` |
| Commerce & Payments | `marketplace_seller_payouts` | `disabled` |
| Domains & Infra | `domain_lookup_live` | `enabled` |
| Domains & Infra | `domain_registrar_live` | `not_configured` |
| CRM & Support | `contact_crm_leads`, `support_tickets` | `enabled` |
| CRM & Support | `email_notifications_smtp` | `not_configured` |
| AI & Ecosystem | `ai_advisor_rule_based`, `partner_portal`, `partner_onboarding`, `marketplace_public` | `enabled` |
| AI & Ecosystem | `ai_advisor_gemini` | `not_configured` (tự bật khi có `GEMINI_API_KEY`) |
| Operations | `customer_portal` | `enabled` |
| Operations | `seo_public_indexing`, `demo_role_switcher` | `disabled` |
