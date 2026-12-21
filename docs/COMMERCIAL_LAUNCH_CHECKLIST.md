# Checklist Mở bán Thương mại Chính thức

**Trạng thái hiện tại**: `PRE-COMMERCIAL` (chưa mở bán thu tiền thật).

- [ ] **P0 — Cơ sở dữ liệu server**: Đã cấu hình IAM Firebase Admin SDK, `POST /api/orders` lưu DB thật thay vì `503`.
- [ ] **P0 — Bảo mật phiên**: Đã cấu hình `SESSION_SECRET` bền vững (>= 16 ký tự).
- [ ] **P0 — Rules**: Đã vượt qua Firebase Emulator test và deploy `DRAFT_firestore.rules`.
- [ ] **P0 — Bảng giá**: Toàn bộ SKU mở bán có `priceApproved === true`, hiệu lực rõ ràng, đã duyệt biên lợi nhuận.
- [ ] **P0 — Thanh toán & Hóa đơn**: Đã kiểm thử webhook VNPay/PayOS và xuất hóa đơn VAT nháp.
- [ ] **P0 — Cấp phát dịch vụ**: Có Registrar API / quy trình fulfillment SLA rõ ràng.
- [ ] **P1 — Pháp lý & Liên hệ**: Chính sách hoàn tiền, bảo mật, hotline/email thật trên CMS.
- [ ] **P1 — SEO**: Chỉ bật `allowSeoIndexing = true` khi gắn tên miền thương mại chính thức.
