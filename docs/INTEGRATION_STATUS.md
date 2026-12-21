# INTEGRATION STATUS — NEXO ONE V1.0 Pre-Commercial

| Hạng mục | Trạng thái | Ghi chú trung thực |
| --- | --- | --- |
| Tra cứu tên miền (`/api/domain-check`) | `LIVE` | RDAP (Verisign / Identity Digital / Google / Radix) + Google/Cloudflare DoH |
| API Health & Public Config | `LIVE` | `/api/health`, `/api/config/public` không trả secret |
| Firebase Client & Auth (Google) | `LIVE` | Đã kết nối project hiện có; cần kiểm tra Authorized Domains trên Vercel |
| Firebase Email/Password Auth | `PARTIAL` | Đã code xong; cần bật provider Email/Password trong Firebase Console |
| Facebook OAuth 2.0 | `NOT_CONFIGURED` | Đã chuyển sang stateless HMAC cookie & `/api/auth/callback`; cần env `FACEBOOK_CLIENT_ID/SECRET` |
| Firestore Rules mới (`DRAFT_firestore.rules`) | `PARTIAL` | Pass ESLint 0 lỗi; chưa deploy đè lên DB live để bảo vệ dữ liệu thật |
| Server-side Firebase Admin DB | `NOT_CONFIGURED` | Chưa cấu hình service account (Starter Tier dùng Client SDK + Rules) |
| AI Solution Advisor | `LIVE` | Dual-mode: Gemini server-side khi có `GEMINI_API_KEY`, fallback Rule-based Engine |
| Checkout / Orders (`/api/orders`) | `PARTIAL` | Tính lại giá server-side, chặn fake paid/e-invoice; chưa có cổng thanh toán thật |
| VNPay / PayOS / E-Invoice | `NOT_CONFIGURED` | Tắt an toàn cho đến khi có credentials & webhook đối soát |
| Domain Registrar API | `NOT_CONFIGURED` | Chưa đấu nối nhà đăng ký chính thức |
| Email giao dịch (SMTP / Resend) | `NOT_CONFIGURED` | Chưa cấu hình provider gửi email |
| SEO Indexing | `DISABLED` | Đặt `noindex, nofollow` trong Pre-Commercial |
| Demo Role Switcher | `DISABLED` | Tắt tự động ngoài môi trường dev/demo |
