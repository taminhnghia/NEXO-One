# NEXO ONE — Pre-Commercial Production Documentation

Phiên bản hiện tại: **V1.0 Pre-Commercial Production**
Website đích: `https://nexo-one-drab.vercel.app`
Kho mã nguồn: `https://github.com/taminhnghia/NEXO-One.git`

## Chế độ vận hành mặc định
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- SEO: `<meta name="robots" content="noindex, nofollow" />` (chỉ bật index khi chuyển sang `commercial`).
- Tra cứu tên miền trực tiếp (`GET /api/domain-check`) chạy **LIVE** qua RDAP/DoH.
- Không giả lập thanh toán thành công hoặc hóa đơn thuế điện tử trong chế độ Pre-Commercial.

## Các API Serverless (Vercel & Express dùng chung handler)
- `GET /api/health` — Kiểm tra trạng thái dịch vụ và các tích hợp (không trả về secret).
- `GET /api/config/public` — Trả về mode, trạng thái tích hợp và 24 Feature Flags.
- `GET /api/domain-check?domain=...` — Tra cứu tên miền trực tiếp qua RDAP + DoH.
- `POST /api/contact` — Tiếp nhận liên hệ (Zod validation, honeypot, rate limit, mã `NEXO-LEAD-YYYY-NNNNNN`).
- `POST /api/leads` — Tiếp nhận Lead CRM.
- `POST /api/quotes` — Tiếp nhận yêu cầu báo giá (`NEXO-QT-YYYY-NNNNNN`).
- `POST /api/orders` — Tiếp nhận đơn đặt hàng (`NEXO-ORD-YYYY-NNNNNN`), tính lại giá phía server, chặn fake payment.
- `POST /api/tickets` — Tiếp nhận yêu cầu hỗ trợ (`NEXO-TKT-YYYY-NNNNNN`).
- `POST /api/ai/recommend` — Tư vấn giải pháp dual-mode (Gemini server-side nếu có `GEMINI_API_KEY`, fallback Rule-based Engine).
- `GET /api/auth/facebook/status`, `GET /api/auth/facebook/url`, `POST /api/auth/facebook/logout`, `GET /auth/callback` — Facebook OAuth stateless HMAC cookie.

## Kiểm thử & Build
```bash
npm run typecheck
npm run test:run
npm run build
npx eslint DRAFT_firestore.rules
```

## Tài liệu liên quan
- [PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
- [VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md)
- [FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)
- [AUTHENTICATION_SETUP.md](docs/AUTHENTICATION_SETUP.md)
- [ADMIN_SETUP.md](docs/ADMIN_SETUP.md)
- [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- [FEATURE_FLAGS.md](docs/FEATURE_FLAGS.md)
- [INTEGRATION_STATUS.md](docs/INTEGRATION_STATUS.md)
- [TEST_REPORT.md](docs/TEST_REPORT.md)
- [COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
