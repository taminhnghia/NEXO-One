# NEXO ONE V3.5 — CÁC VIỆC CHỦ DỰ ÁN CẦN THỰC HIỆN (OWNER ACTION REQUIRED)

Trạng thái hiện tại: **`V3.5 IMPLEMENTED — ACCEPTANCE PENDING`**

## 1. Bắt buộc ngay (`REQUIRED_NOW`)
- Xác nhận biến môi trường trên Vercel:
  - `APP_ENV=production`
  - `BUSINESS_MODE=precommercial`
  - `OFFICIAL_SITE_URL=https://nexoone.asia`
  - `FIREBASE_SERVICE_ACCOUNT_KEY` (khóa dịch vụ Firebase Admin JSON để API ghi dữ liệu thật)
  - `ORDER_RECEIPT_SECRET` (khóa HMAC ký token xác nhận đơn hàng)
- Xác minh DNS & chứng chỉ SSL cho `nexoone.asia` và `www.nexoone.asia`.
- Thêm `nexoone.asia` vào **Firebase Authentication → Authorized Domains**.
- Rà soát và triển khai `/firestore.rules` (tuyệt đối kiểm thử bằng emulator trước khi deploy live).

## 2. Tùy chọn hiện tại (`OPTIONAL_NOW`)
- `SMTP_HOST` / nhà cung cấp email gửi thông báo giao dịch.
- `SENTRY_DSN` giám sát lỗi runtime.

## 3. Chỉ bật khi mở bán thương mại (`COMMERCIAL_ONLY`)
- Cổng thanh toán thật: `VNPAY_TMN_CODE`, `PAYOS_CLIENT_ID`.
- Đăng ký tên miền tự động: `REGISTRAR_API_KEY`.
- Hóa đơn điện tử VAT: `E_INVOICE_PROVIDER_KEY`.
- Chi trả hoa hồng thật: `REAL_PAYOUT_ENABLED=true` (hiện đang khóa `false`).
- Gỡ `noindex, nofollow` trong `index.html` và cập nhật `public/robots.txt` khi chính thức launch public SEO.
