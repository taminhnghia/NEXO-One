# VERCEL DEPLOYMENT — NEXO ONE V1.0 Pre-Commercial

Target URL: `https://nexo-one-drab.vercel.app` (chưa gắn domain thương mại / chưa đụng DNS).

## Cấu hình Routing (`vercel.json`)
- `/auth/callback` và `/auth/callback/` được rewrite sang `/api/auth/callback` **trước** SPA catch-all.
- `/api/*` chạy trực tiếp bằng Vercel Serverless Functions dùng chung handler tại `/server/handlers/*`.
- Mọi route còn lại trả về `/index.html`.
- Header bảo mật: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.

## Biến môi trường cần đặt trên Vercel (Project Settings > Environment Variables)
1. Bắt buộc:
   - `APP_ENV=production`
   - `BUSINESS_MODE=precommercial`
   - `APP_URL=https://nexo-one-drab.vercel.app`
   - `SESSION_SECRET=<chuỗi hex 32 byte ngẫu nhiên>`
2. Tùy chọn (khi cần bật tính năng):
   - `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`
   - `GEMINI_API_KEY`
3. Chưa cần ở giai đoạn Pre-Commercial:
   - `VNPAY_*`, `PAYOS_*`, `EINVOICE_*`, `DOMAIN_REGISTRAR_*`, `EMAIL_PROVIDER_*`, `SENTRY_DSN`, `UPSTASH_REDIS_*`.
