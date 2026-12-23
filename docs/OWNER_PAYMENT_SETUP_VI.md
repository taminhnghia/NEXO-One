# HƯỚNG DẪN THIẾT LẬP THANH TOÁN CHO CHỦ SỞ HỮU (V3.9.6)

**Trạng thái hiện tại:** `IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING` (mọi cờ thanh toán live đang khóa `false`).

## Biến môi trường cần cấu hình trên Vercel (Server-only — KHÔNG dán vào UI hay Git)
- **payOS v2 (P0)**: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` (tài khoản nhận tiền merchant đã ký).
- **VietQR / Chuyển khoản (P0)**: `VIETQR_BANK_BIN`, `COMPANY_BANK_ACCOUNT`, `VIETQR_ACCOUNT_NAME`.
- **Firebase Admin**: `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ biến tách rời `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) và `FIREBASE_DATABASE_ID=ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
- **Bảo mật phiên & Webhook**: `SESSION_SECRET` (tối thiểu 16 ký tự), `WEBHOOK_SIGNING_SECRET`, `ECOSYSTEM_HMAC_SECRET`.
- **Cờ an toàn (Giữ nguyên cho đến khi nghiệm thu xong)**:
  `BUSINESS_MODE=precommercial`, `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.

## Lưu ý quan trọng về payOS
- payOS **không có domain sandbox riêng** (`api-merchant.payos.vn` là môi trường production).
- Trong môi trường `mock`/`sandbox`, hệ thống tự động dùng `MockPayOsAdapter` cục bộ và tuyệt đối không gọi API live.
- Khi đăng ký URL webhook trên payOS (`/api/ops?action=payment_webhook&provider=payos&env=live`), hệ thống tự chấp nhận probe xác minh (`orderCode: 123`, `description: VQRIO123`) mà không tạo giao dịch hay bút toán kế toán.

## Nghiệm thu bắt buộc trước khi bật Live
1. Chạy `npm run test:rules` trên máy có Java để nghiệm thu `DRAFT_firestore.rules`.
2. Kiểm tra `git ls-files public/assets/aistudio` trên máy local.
3. Chạy thử giao dịch thật số tiền nhỏ trên payOS sau khi chủ sở hữu phê duyệt thủ công và đối soát khớp sao kê ngân hàng.
