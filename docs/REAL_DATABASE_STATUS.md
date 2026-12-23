# NEXO ONE — REAL DATABASE & FIRESTORE STATUS (`V3.9.3`)

- **Firebase Project**: `lucky-etching-j3zd3`
- **Firestore Database ID**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Canonical Rules File**: `firestore.rules` (152 dòng — default-deny, bảo vệ `/users` & `/admins`)
- **Draft / Reference Rules**: `DRAFT_firestore.rules` (649 dòng — chưa deploy live)
- **Canonical Index Config**: `database/firestore.indexes.json` (227 dòng)

## Trạng thái runtime thực tế
- **Trong container dev/test hiện tại**: `NOT_CONFIGURED` (không có `FIREBASE_SERVICE_ACCOUNT_JSON` / credentials private key).
- **`readVerified`**: `false` *(chưa xác minh đọc live)*
- **`writeVerified`**: `false` *(read probe không bao giờ đánh dấu `WRITE_VERIFIED`)*
- **Live Rules Deploy**: Chưa tự động deploy live theo chính sách an toàn.

## Quy trình xác minh khi cấu hình xong trên Vercel
1. Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ 3 `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`), `SESSION_SECRET`, `ORDER_RECEIPT_SECRET` trên Vercel.
2. Gọi `GET https://nexo-one-drab.vercel.app/api/health?probe=db` và kiểm tra:
   - `version: "V3.9.3"`
   - `databaseState: "READ_VERIFIED"`
   - `readiness: "ready"`
   - `databaseMeta.writeVerified: false`
3. Thực hiện test ghi có ủy quyền (tạo Lead/Quote thử nghiệm gắn `isPilot: true`) rồi kiểm tra lưu bền sau reload.
