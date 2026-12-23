# Hướng dẫn Cấu hình Firebase Admin & Biến môi trường Vercel (Tiếng Việt)

> **Cảnh báo bảo mật:** Không gửi private key hoặc file service account JSON vào chat, không commit lên Git, và không gắn tiền tố `VITE_` cho bất kỳ secret server nào.

## 1. Phân loại biến môi trường theo đúng source code

### `REQUIRED_NOW` (Bắt buộc để API đọc/ghi Firestore thật trên Vercel)
- `APP_ENV` = `production`
- `BUSINESS_MODE` = `precommercial`
- `APP_URL` = `https://nexo-one-drab.vercel.app` (khi nào trỏ DNS `nexoone.asia` mới đổi)
- `SESSION_SECRET` (tạo bằng `openssl rand -hex 32` — bắt buộc để ký biên nhận đơn hàng khách vãng lai)
- **Firebase Admin SDK** (chọn 1 trong 2 cách):
  - **Cách 1 (khuyên dùng):** `FIREBASE_SERVICE_ACCOUNT_JSON` (toàn bộ JSON service account, dán 1 dòng) + `FIREBASE_DATABASE_ID` (`ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`)
  - **Cách 2 (tách biến):** `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (giữ nguyên `\n` — code tự chuyển `\\n` thành xuống dòng thật)

### `OPTIONAL_NOW` (Tùy chọn trong giai đoạn precommercial)
- `GEMINI_API_KEY` (tư vấn AI server-side; thiếu sẽ fallback rule-based)
- `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`
- `SENTRY_DSN`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (distributed rate limiting)

### `COMMERCIAL_ONLY` (Chỉ cấu hình khi mở bán thương mại chính thức)
- `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`
- `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`
- `COMPANY_BANK_ACCOUNT`
- `EINVOICE_PROVIDER_API_KEY`
- `DOMAIN_REGISTRAR_API_KEY`, `DOMAIN_REGISTRAR_ENDPOINT`
- `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`

## 2. Lưu ý quyền IAM trên Firebase / Google Cloud
- Tài khoản dịch vụ (Service Account) trên project bạn sở hữu cần tối thiểu:
  - `roles/datastore.user` (đọc/ghi Firestore)
  - `roles/firebaseauth.viewer` (chỉ cần nếu bật kiểm tra thu hồi token)
- **Lưu ý Starter Tier:** Dự án Starter Tier do AI Studio quản lý chưa cho cấp IAM cho Admin SDK cho đến khi bạn nâng cấp ("grow out") sang Google Cloud project riêng.

## 3. Apply & Rollback Rules / Indexes an toàn
- **KHÔNG** ghi đè trực tiếp `/firestore.rules` khi chưa chạy test Emulator và rà soát thủ công.
- Dùng `DRAFT_firestore.rules` làm bản nháp kiểm duyệt (đã qua `npx eslint DRAFT_firestore.rules`).
- Khi sẵn sàng: sao lưu bản rules hiện tại trong Firebase Console, chạy `firebase deploy --only firestore:indexes` trước, sau đó mới deploy rules.
- Nếu có lỗi quyền: vào Firebase Console → Firestore → Rules → **Version history** để rollback 1-click về bản trước đó.
