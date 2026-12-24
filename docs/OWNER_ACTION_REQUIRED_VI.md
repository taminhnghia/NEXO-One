# Hướng dẫn Hành động Bắt buộc cho Chủ sở hữu (V3.9.8 — Mega 21)

Trạng thái hệ thống hiện tại: **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**. Toàn bộ khóa an toàn tiền thương mại đang giữ `false`.

## Phân loại biến môi trường & đầu việc

### `REQUIRED_NOW` (Cần để nghiệm thu Pilot trên Vercel & Firebase thật)
1. Xác nhận đúng Firebase project **`lucky-etching-j3zd3`** và named DB **`ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`**.
2. Cấu hình biến server-side trên Vercel (KHÔNG commit Git):
   - `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
   - `SESSION_SECRET`
   - `ORDER_RECEIPT_SECRET`
   - `WEBHOOK_SIGNING_SECRET`
3. Cài đặt Java trên máy local và chạy `npm run test:rules` để pass `G15` (Firestore Emulator).
4. Chỉ sau khi Emulator pass 100%, chủ sở hữu mới tự review và deploy `DRAFT_firestore.rules` -> `firestore.rules` và `database/firestore.indexes.json`.
5. Kiểm tra `GET /api/health?probe=db` trên `https://nexoone.asia` và `https://nexo-one-drab.vercel.app`.
6. Kiểm tra Git local (`git ls-files public/assets/aistudio`); nếu còn file tracked thì xóa khỏi Git và push lại.
7. Xác nhận Firebase Authorized Domains bao gồm `nexoone.asia` và `nexo-one-drab.vercel.app`.

### `OPTIONAL_NOW` (Khuyến nghị nhưng chưa chặn Pilot nội bộ)
- `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` (chỉ khi dùng VietQR/chuyển khoản đối soát thủ công)
- `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`
- `GEMINI_API_KEY` (nếu muốn AI advisor server proxy)
- `SENTRY_DSN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

### `SANDBOX_ONLY`
- `PAYMENT_SANDBOX_ENABLED=true` (chỉ bật tạm ở môi trường kiểm thử đã cô lập; hiện giữ `false`)

### `COMMERCIAL_ONLY` (KHÔNG bật khi chưa có phê duyệt chính thức)
- `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, **`PAYOS_MERCHANT_ACCOUNT_NUMBER`**, `PAYMENT_CONFIG_VERSION`
- `PAYMENT_ENABLED=true`, `LIVE_PAYMENT_ENABLED=true`, `BUSINESS_MODE=commercial`
- `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`
- `VNPAY_*`, `MOMO_*`, `ZALOPAY_*`, `STRIPE_*`, `PAYPAL_*`, `EINVOICE_PROVIDER_API_KEY`, `DOMAIN_REGISTRAR_*`

> Tuyệt đối không dán giá trị secret thật vào frontend, log, tài liệu hoặc GitHub.
