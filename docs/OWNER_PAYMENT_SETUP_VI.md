# NEXO ONE V3.9.7 — Owner Payment Setup Guide (VI)

## Phân loại biến môi trường chuẩn

### `REQUIRED_NOW` (Cần thiết để giữ runtime Pre-Commercial ổn định trên Vercel)
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `FIREBASE_PROJECT_ID=lucky-etching-j3zd3`
- `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` (hoặc `FIREBASE_SERVICE_ACCOUNT_JSON`)
- `SESSION_SECRET` / `WEBHOOK_SIGNING_SECRET`

### `OPTIONAL_NOW` (Chỉ cần khi chạy kiểm thử tích hợp nội bộ / sao kê thủ công)
- `COMPANY_BANK_ACCOUNT`
- `VIETQR_BANK_BIN`
- `VIETQR_ACCOUNT_NAME`
- `PAYMENT_CONFIG_VERSION` (mặc định `v1`; tăng phiên bản sẽ tự động vô hiệu hóa bản ghi `providerVerifications` cũ)

### `COMMERCIAL_ONLY` (Chỉ cấu hình khi Chủ sở hữu phê duyệt mở bán thật)
- `PAYOS_CLIENT_ID`
- `PAYOS_API_KEY`
- `PAYOS_CHECKSUM_KEY`
- **`PAYOS_MERCHANT_ACCOUNT_NUMBER`** *(LƯU Ý QUAN TRỌNG V3.9.7)*: Hàm `getServerIntegrationBooleans()` trong `server/envConfig.ts` hiện kiểm tra 3 khóa (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`). Khi đối chiếu merchant identity thực tế trên webhook payOS live, `server/services/paymentService.ts` đọc `PAYOS_MERCHANT_ACCOUNT_NUMBER` và fallback về `COMPANY_BANK_ACCOUNT`. Khuyến nghị khai báo **tường minh** `PAYOS_MERCHANT_ACCOUNT_NUMBER` trong môi trường commercial để tránh nhầm lẫn tài khoản nhận tiền.
- `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`
- `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`
- `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`

## Không bao giờ thực hiện
- Không commit secret vào Git.
- Không bật `LIVE_PAYMENT_ENABLED=true` khi chưa pass Emulator (`npm run test:rules`), live DB check và đối soát thực tế.
- Không triển khai `DRAFT_firestore.rules` đè lên live rules khi chưa kiểm thử Emulator và có phê duyệt của Owner.
