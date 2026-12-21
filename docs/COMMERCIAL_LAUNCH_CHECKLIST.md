# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE

Các hạng mục cần hoàn tất trước khi chuyển từ `BUSINESS_MODE=precommercial` sang `BUSINESS_MODE=commercial`:

- [ ] Gắn tên miền thương mại chính thức & cấu hình DNS/SSL trên Vercel.
- [ ] Thêm `APP_URL`, `SESSION_SECRET` và kiểm thử toàn bộ OAuth Redirect URI.
- [ ] Bật Email/Password & xác nhận Authorized Domains trên Firebase Authentication.
- [ ] Kiểm thử `DRAFT_firestore.rules` trên emulator/staging và deploy chính thức.
- [ ] Cập nhật thông tin pháp nhân, MST, địa chỉ, Hotline & Email hỗ trợ thật trong Admin CMS.
- [ ] Ký hợp đồng và tích hợp cổng thanh toán thật (VNPay / PayOS) + webhook chữ ký số.
- [ ] Cấu hình hóa đơn điện tử VAT (E-Invoice) và kiểm thử phát hành/hủy hóa đơn.
- [ ] Tích hợp nhà đăng ký tên miền (Registrar API) chính thức.
- [ ] Cấu hình nhà cung cấp email giao dịch (Resend / SendGrid / SMTP) kèm SPF/DKIM.
- [ ] Thiết lập `SENTRY_DSN` và `UPSTASH_REDIS_REST_URL` cho giám sát & distributed rate limit.
- [ ] Rà soát pháp lý, Chính sách bảo mật, Điều khoản dịch vụ, thông báo Bộ Công Thương.
- [ ] Chuyển `BUSINESS_MODE=commercial` để bật `index, follow` SEO và tắt hoàn toàn chế độ Demo.
