# Việc Chủ sở hữu Cần Thực hiện (Owner Action Required)

Để đưa NEXO ONE V2.0 từ Pre-Commercial sang vận hành thật, chủ sở hữu cần tự cấu hình:

1. **Biến môi trường bảo mật trên Vercel / Backend**:
   - `SESSION_SECRET` (ngẫu nhiên, độ dài >= 16 ký tự; bắt buộc để ký `receiptToken` và OAuth).
   - Firebase Admin Service Account IAM (để server ghi/đọc Firestore thật và xóa trạng thái `503 SERVER_DB_NOT_CONFIGURED`).
2. **Kiểm thử & Deploy Rules**:
   - Chạy Firebase Emulator test cho `DRAFT_firestore.rules`.
   - Sau khi pass, mới áp dụng vào live `/firestore.rules`.
3. **Thông tin liên hệ chính thức**:
   - Cập nhật Hotline & Email hỗ trợ trong Admin > CMS (thay thế placeholder).
4. **Duyệt bảng giá thương mại**:
   - Xác nhận giá đăng ký/gia hạn tên miền và từng SKU với cờ `priceApproved: true`.
5. **Tích hợp thương mại (khi sẵn sàng mở bán)**:
   - Cổng thanh toán (VNPay / PayOS / Chuyển khoản đối soát).
   - Nhà đăng ký tên miền (Registrar API) & Hóa đơn điện tử VAT.
   - Email giao dịch tự động (SMTP/Resend + SPF/DKIM).
   - Pháp lý & hồ sơ thông báo Bộ Công Thương.
