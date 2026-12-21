# PRODUCTION READINESS — NEXO ONE V1.0 Pre-Commercial

Trạng thái tổng quan: **PRE-COMMERCIAL READY (VERIFIED LOCALLY)**
URL đích: `https://nexo-one-drab.vercel.app` (chưa gắn custom domain, chưa đụng DNS).

## Đã hoàn thành trong đợt nâng cấp này
- Kiến trúc Serverless thống nhất giữa Vercel (`/api/*`) và Express (`server.ts`) dùng chung handlers tại `/server/handlers/*`.
- Chuyển Facebook OAuth sang stateless HMAC-SHA256 signed cookies (`HttpOnly; Secure; SameSite=None; Partitioned`) và thêm rewrite `/auth/callback` → `/api/auth/callback` trong `vercel.json`.
- Thêm central env config (`src/config/env.ts`, `server/envConfig.ts`) và 24 Feature Flags (`src/config/featureFlags.ts`).
- Thêm endpoints: `/api/health`, `/api/config/public`, `/api/contact`, `/api/leads`, `/api/quotes`, `/api/orders`, `/api/tickets`, `/api/ai/recommend`, `/api/auth/facebook/*` (giữ nguyên `/api/domain-check` LIVE).
- Nâng cấp Firebase Auth hỗ trợ Email/Password, Quên mật khẩu, Xác thực email, Google ID và Facebook OAuth có điều kiện.
- Soạn thảo `DRAFT_firestore.rules` (pass ESLint 0 lỗi) + `firebase-blueprint.json` + `database/firestore.indexes.json` (**chưa deploy đè lên DB live**).
- Xây dựng Production Readiness Center tại `/admin/system/readiness` và `/super-admin/readiness`.
- Ẩn placeholder Hotline/Email trên Header công khai, bật SEO `noindex, nofollow` mặc định và tắt Demo Role Switcher ngoài dev/demo.
- Dual-mode AI Solution Advisor (Gemini server-side khi có `GEMINI_API_KEY`, fallback Rule-based Engine).

## Các bước thủ công trước khi mở bán thương mại
Xem chi tiết tại [COMMERCIAL_LAUNCH_CHECKLIST.md](COMMERCIAL_LAUNCH_CHECKLIST.md).
