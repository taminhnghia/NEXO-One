# Hướng dẫn Thiết lập Thanh toán cho Chủ sở hữu (V3.9.8)

## Thay đổi bảo mật P0 tại V3.9.8
Để vận hành payOS ở chế độ **LIVE**, hệ thống bắt buộc đủ **4 biến môi trường server-side**:
1. `PAYOS_CLIENT_ID`
2. `PAYOS_API_KEY`
3. `PAYOS_CHECKSUM_KEY`
4. `PAYOS_MERCHANT_ACCOUNT_NUMBER` *(bắt buộc — đã loại bỏ hoàn toàn fallback sang `COMPANY_BANK_ACCOUNT` và `payos_default`)*

Thiếu bất kỳ biến nào hoặc khai báo giá trị placeholder / `payos_default` sẽ khiến server **fail-closed** (`NOT_CONFIGURED` / `MERCHANT_MISMATCH`).

## Phân nhóm cấu hình
- **`REQUIRED_NOW`**: `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`, khóa an toàn `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
- **`OPTIONAL_NOW`**: `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` (tài khoản ngân hàng đã duyệt để tạo hướng dẫn chuyển khoản/VietQR — vẫn phải đối soát sao kê thủ công).
- **`SANDBOX_ONLY`**: `PAYMENT_SANDBOX_ENABLED=true` (chỉ ở môi trường test cô lập; lưu ý payOS không có sandbox host chính thức).
- **`COMMERCIAL_ONLY`**: Bộ 4 biến `PAYOS_*`, `PAYMENT_CONFIG_VERSION`, và các cổng P1/P2 (`VNPAY`, `MOMO`, `ZALOPAY`, `STRIPE`, `PAYPAL` đang giữ `DISABLED`).

## Quy trình 10 bước xác minh PayOS LIVE
1. Hoàn tất KYC merchant & liên kết tài khoản ngân hàng nhận tiền trên payOS.
2. Khai báo đủ 4 biến `PAYOS_*` và `PAYMENT_CONFIG_VERSION=v1` trong Vercel Environment Variables.
3. Đăng ký Webhook HTTPS: `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`.
4. Xác nhận trạng thái trong Admin Finance Center là `CONFIGURED_NOT_VERIFIED` (chưa tự coi là `LIVE_VERIFIED`).
5. Thực hiện probe xác minh webhook (`orderCode: 123`, `VQRIO123`) — hệ thống không tạo bản ghi tài chính.
6. Thực hiện giao dịch thật giá trị nhỏ được chủ sở hữu phê duyệt để kiểm chứng webhook ký đúng `data.accountNumber` và `data.code === '00'`.
7. Ghi nhận bản ghi `providerVerifications` khớp `providerId`, `environment`, `merchantAccountId`, `configurationVersion`, `verifiedAt`, và `testReference`.
8. Chạy dry-run đối soát sao kê CSV và xác nhận bút toán journal cân đối.
9. Kiểm tra loại trừ giao dịch `MOCK`/`SANDBOX`/`PILOT` khỏi KPI doanh thu thương mại.
10. Ký duyệt `PRECOMMERCIAL_PILOT_READY` / mở bán thương mại riêng biệt khi hoàn tất pháp lý và thuế GTGT.
