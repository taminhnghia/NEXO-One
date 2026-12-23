# HƯỚNG DẪN THIẾT LẬP THANH TOÁN DÀNH CHO CHỦ SỞ HỮU (V3.9.5)

> **Lưu ý an toàn**: Tuyệt đối không dán API Key, Checksum Key hoặc Private Key vào mã nguồn frontend. Tất cả biến môi trường bí mật chỉ đặt trên Vercel (Server-only).

1. **Xác nhận dự án Firebase hiện tại**: Sử dụng đúng project `lucky-etching-j3zd3` và named database `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
2. **Giữ nguyên khóa an toàn Pre-Commercial**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`.
3. **Chạy Emulator test cho Firestore Rules**: Cài Java trên máy local và chạy `npm run test:rules` để kiểm tra toàn bộ quyền bảo mật (bao gồm 15 collection thanh toán ở Mục 21 của `DRAFT_firestore.rules`) trước khi deploy live.
4. **Cấp quyền Firebase Admin Server-only**: Cấu hình `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc 4 biến tách) trên Vercel và kiểm tra `/api/health?probe=db`.
5. **Đăng ký & cấu hình PayOS (P0 — khuyên dùng trước)**: Điền `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` trên Vercel. Cấu hình webhook URL trỏ về `/api/ops?action=payment_webhook&provider=PAYOS`.
6. **Cấu hình tài khoản ngân hàng nhận tiền (VietQR / Bank Transfer)**: Điền `VIETQR_BANK_BIN`, `COMPANY_BANK_ACCOUNT`, `VIETQR_ACCOUNT_NAME` (thông tin nhận chuyển khoản đã được phê duyệt nội bộ).
7. **Kiểm thử Sandbox có chữ ký thật**: Chỉ bật `PAYMENT_SANDBOX_ENABLED=true` sau khi chủ sở hữu phê duyệt để chạy nghiệm thu T01–T40 trên dữ liệu sandbox.
8. **Không coi việc có env var là LIVE_VERIFIED**: Chỉ chuyển trạng thái xác minh sau khi có giao dịch & webhook thật đã ký thành công và đối soát khớp sao kê.
9. **Hoàn thiện pháp lý & hóa đơn điện tử VAT**: Ký hợp đồng với đơn vị xuất hóa đơn điện tử và thông báo Bộ Công Thương trước khi xuất chứng từ thuế chính thức.
10. **Phê duyệt mở thương mại (Go-Live)**: Chỉ khi tất cả mục trong `docs/COMMERCIAL_LAUNCH_CHECKLIST.md` được ký duyệt mới bật `PAYMENT_ENABLED` và `LIVE_PAYMENT_ENABLED`.
