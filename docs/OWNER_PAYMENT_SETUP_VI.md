# HƯỚNG DẪN THIẾT LẬP THANH TOÁN CHO CHỦ SỞ HỮU (V3.9.9)

**Trạng thái hiện tại:** Toàn bộ cổng thanh toán bị **KHÓA (`false`)** ở chế độ `BUSINESS_MODE=precommercial`.  
**Mục tiêu:** Đảm bảo an toàn tài chính tuyệt đối, fail-closed khi thiếu danh tính merchant.

## 1. Các cờ khóa bắt buộc (Giữ nguyên cho đến khi có phê duyệt thương mại)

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

> Lưu ý từ `server/envConfig.ts`: khi `BUSINESS_MODE !== "commercial"`, các cờ `LIVE_PAYMENT_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED` luôn bị ép về `false` ở phía máy chủ.

## 2. Cấu hình payOS (P0 — Chưa kích hoạt)

Hệ thống V3.9.8+ **bắt buộc đủ cả 4 biến** (không chấp nhận `payos_default`, `mock_*` hay lấy `COMPANY_BANK_ACCOUNT` thay thế):

1. `PAYOS_CLIENT_ID`
2. `PAYOS_API_KEY`
3. `PAYOS_CHECKSUM_KEY`
4. `PAYOS_MERCHANT_ACCOUNT_NUMBER` (định dạng `^[a-zA-Z0-9_\-]{4,40}$`, phải khớp `data.accountNumber` trong webhook live; lệch sẽ bị chặn với `MERCHANT_MISMATCH`)

Kèm theo quản trị cấu hình:
- `PAYMENT_CONFIG_VERSION="v1"` (tăng version mỗi khi xoay khóa)
- `WEBHOOK_SIGNING_SECRET` (khóa ký nội bộ cho các webhook tùy chỉnh)

Chỉ cấu hình biến môi trường sẽ trả trạng thái **`CONFIGURED_NOT_VERIFIED`**, không bao giờ tự nâng thành `LIVE_VERIFIED`. Để nâng trạng thái cần `verifiedAt` hợp lệ và `testReference` từ giao dịch nghiệm thu thực tế.

## 3. Chuyển khoản ngân hàng / VietQR (P0 — Thủ công)

- `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME`
- Dùng cho đối soát thủ công bởi kế toán (maker-checker) khi `PAYMENT_ENABLED=true`. Không tự động ghi nhận đã thanh toán nếu không có chứng từ hợp lệ.

## 4. Điều kiện trước khi mở thanh toán thật (`G18`)

1. Hoàn tất `G15` (Emulator rules pass), `G16` (Named DB live pass), `G17` (Vercel live pass).
2. Đăng ký KYB và URL webhook HTTPS chính thức trên payOS.
3. Chạy kiểm thử nghiệm thu thanh toán, chữ ký webhook, chống ghi nhận trùng (idempotency), sai số tiền, sai merchant, và hoàn tiền có bằng chứng.
4. Sẵn sàng hóa đơn điện tử (`EINVOICE_PROVIDER_API_KEY`) và điều khoản hoàn tiền/pháp lý.
5. Phê duyệt bằng văn bản của chủ sở hữu trước khi bật `BUSINESS_MODE=commercial`.
