# BÁO CÁO KIỂM THỬ END-TO-END (NEXO ONE V1.1)

| Hạng mục | Loại kiểm thử | Trạng thái | Ghi chú trung thực |
|---|---|---|---|
| Pricing Engine (approved catalog, addons, VAT, coupon) | Unit test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Chặn giá nháp/thiếu (`PRICE_NOT_APPROVED`), chặn `PRICE_CHANGED`. |
| State Machine (`order`, `payment`, `fulfillment`, `quote`) | Unit test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Chặn chuyển trạng thái trái phép (`INVALID_STATE_TRANSITION`). |
| 14-Role RBAC (`permissions.ts`) | Unit test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Finance ≠ Sales ≠ Support ≠ Customer ≠ Guest. |
| Protected GET `/api/leads|quotes|orders|tickets` | Handler test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Trả `401 UNAUTHENTICATED` khi thiếu Bearer token. |
| Chống Fake 201 khi thiếu Firebase Admin DB | Handler + `curl` | **ĐÃ CHẠY — ĐẠT** | Trả `503 SERVER_DB_NOT_CONFIGURED`, không tạo mã giả. |
| Chống `demo_sim` ở chế độ Pre-Commercial | Handler test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Trả `409 PAYMENT_GATEWAY_NOT_CONFIGURED`. |
| Idempotency key sanitize & canonical SHA-256 hash | Unit test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Nested objects hashed deterministically. |
| Dry-run Migration Planner | Unit test (`vitest`) | **ĐÃ CHẠY — ĐẠT** | Loại bỏ toàn bộ collection demo (`orders`, `leads`, ...). |
| Ghi/Đọc thật qua Firebase Admin SDK lên Firestore live | E2E Live DB | **BỊ CHẶN** | Môi trường hiện tại không có `FIREBASE_CLIENT_EMAIL`/`PRIVATE_KEY` và Starter Tier không cấp IAM cho Admin SDK. |
| Firestore Rules Emulator test (`DRAFT_firestore.rules`) | Emulator | **CHƯA CHẠY** | Cần môi trường có `@firebase/rules-unit-testing` & Java Emulator. Đã kiểm tra cú pháp bằng `npx eslint DRAFT_firestore.rules`. |
| Deploy lại lên Vercel | CI/CD | **CHƯA THỰC HIỆN** | Thay đổi mới nằm trong workspace hiện tại, chưa push/deploy Vercel. |
