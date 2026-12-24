# HƯỚNG DẪN HÀNH ĐỘNG CỦA CHỦ SỞ HỮU — NEXO ONE V3.9.9 (Final Prompt 23)

**Trạng thái hiện tại:** **`IMPLEMENTED - BLOCKED_OWNER_ACTION`**  
**Đã hoàn tất (`PASSED`):**
- **`G12` (GitHub Actions CI):** Run `51568846413` · Job `159382227500` · **`SUCCESS`**
- **`G15` (Firestore Emulator Rules):** **`13/13 passed`**, exit code `0` *(tổng **`301/301` tests passed**)*
- **Vercel Deploy Commit Status:** **`SUCCESS`** *(deploy thành công, chưa thay thế nghiệm thu UAT live `G17`)*

> Lưu ý: Xác minh Emulator (`G15`) **KHÔNG** đồng nghĩa với việc đã deploy rules lên database thật. Live `firestore.rules` và DNS chưa bị thay đổi.

---

## Các bước còn lại để mở Pilot (`PRECOMMERCIAL_PILOT_READY`)

1. **`G16` — Kết nối Firebase Named DB thật (trên Vercel Production):**
   - Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ 3 `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` với quyền IAM tối thiểu `roles/datastore.user`).
   - Đặt `FIREBASE_DATABASE_ID=ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
   - Thêm `SESSION_SECRET` và `ORDER_RECEIPT_SECRET` (`openssl rand -hex 32`).
   - Redeploy trên Vercel rồi gọi `GET /api/health?probe=db` → xác nhận `databaseState: "READ_VERIFIED"`.
   - Duyệt chạy kiểm tra ghi chẩn đoán cô lập (`create / read / delete` trên collection chẩn đoán, không đụng dữ liệu khách hàng/tài chính).
2. **Duyệt deploy Rules & Indexes live:**
   - Sao lưu rules hiện hành trong Firebase Console History.
   - Rà soát diff giữa `firestore.rules` và `DRAFT_firestore.rules` + `database/firestore.indexes.json`.
   - Chỉ deploy thủ công sau khi bạn phê duyệt (`firebase deploy --only firestore:rules,firestore:indexes --project lucky-etching-j3zd3`).
3. **`G17` — Nghiệm thu trực tiếp (Live Browser UAT):**
   - Kiểm tra cả `https://nexo-one-drab.vercel.app` và `https://nexoone.asia`: HTTPS/SSL, redirect `www`, F5 deep-link, giữ `noindex`, đăng nhập (đã thêm Authorized Domains), và các luồng `J01`–`J15`, `A01`–`A15`.

Xem bảng chi tiết A–K đầy đủ tại **`docs/OWNER_SETUP_CHECKLIST_VI.md`** và trang **`/admin/readiness`**.

## Trước khi mở thương mại (`G18` — Chưa bật)

- Giữ nguyên `BUSINESS_MODE=precommercial` và toàn bộ 6 cờ thanh toán = `false`.
- Chỉ mở sau khi hoàn tất KYC payOS (`docs/OWNER_PAYMENT_SETUP_VI.md`), hóa đơn điện tử/VAT, pháp lý và phê duyệt bằng văn bản.
