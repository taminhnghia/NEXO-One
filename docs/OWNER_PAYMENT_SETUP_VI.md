# HƯỚNG DẪN THIẾT LẬP THANH TOÁN (PAYOS) — NEXO ONE V3.9.9 (Prompt 23)

**Trạng thái hiện tại (`G18`):** **`BLOCKED_OWNER_ACTION`** — toàn bộ cờ thanh toán bị khóa **`false`** ở chế độ `BUSINESS_MODE=precommercial`.

## 1. Khóa an toàn bắt buộc giữ nguyên

```env
APP_ENV=production
BUSINESS_MODE=precommercial
PAYMENT_ENABLED=false
LIVE_PAYMENT_ENABLED=false
PAYMENT_SANDBOX_ENABLED=false
AUTO_REFUND_ENABLED=false
REAL_PAYOUT_ENABLED=false
AUTO_SETTLEMENT_ENABLED=false
```

## 2. Cấu hình payOS (đối chiếu adapter `server/services/paymentProviders.ts` & docs chính thức `payos.vn/docs/api/`)

- **Endpoint chính thức:** `https://api-merchant.payos.vn` (`POST /v2/payment-requests`). **payOS không có endpoint sandbox riêng** — adapter tự chặn gọi ngoài chế độ `live`.
- **4 biến môi trường BẮT BUỘC đồng thời (không chấp nhận fallback `COMPANY_BANK_ACCOUNT` hay `payos_default`):**
  1. `PAYOS_CLIENT_ID` (gửi qua header `x-client-id`)
  2. `PAYOS_API_KEY` (gửi qua header `x-api-key`)
  3. `PAYOS_CHECKSUM_KEY` (tạo/xác thực chữ ký `HMAC_SHA256` theo thứ tự alphabet `key=value&...`)
  4. `PAYOS_MERCHANT_ACCOUNT_NUMBER` (phải khớp trường `data.accountNumber` trong webhook đã ký; sai sẽ chặn `MERCHANT_MISMATCH`)
- **Quản trị cấu hình & webhook tùy chỉnh:** `PAYMENT_CONFIG_VERSION="v1"`, `WEBHOOK_SIGNING_SECRET`.
- **URL Webhook đăng ký trên payOS Dashboard (`https://my.payos.vn`):**
  `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`
- **Tiền tệ hỗ trợ:** `VND` (đơn vị số nguyên).
- Chỉ khai báo env sẽ trả trạng thái `CONFIGURED_NOT_VERIFIED`; chỉ nâng thành `LIVE_VERIFIED` khi có `verifiedAt` + `testReference` từ giao dịch nghiệm thu được chủ sở hữu duyệt.

## 3. Tài khoản ngân hàng công ty (chuyển khoản / VietQR thủ công)

- `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME`
- Dùng cho đối soát maker-checker bởi kế toán; tuyệt đối không tự xác nhận đã thanh toán khi chưa có bằng chứng ngân hàng.

## 4. Điều kiện mở `G18`

1. Hoàn tất `G16` (live named DB) và `G17` (live UAT).
2. Hoàn tất KYC doanh nghiệp, cấu hình đủ 4 biến `PAYOS_*` trên Vercel Production.
3. Đăng ký webhook HTTPS và nghiệm thu chữ ký, chống trùng lặp (idempotency), sai merchant, sai số tiền, hoàn tiền có bằng chứng.
4. Sẵn sàng hóa đơn điện tử/VAT và phê duyệt bằng văn bản của chủ sở hữu.
