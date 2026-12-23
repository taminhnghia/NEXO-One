# NEXO ONE — FIRESTORE RULES & EMULATOR TEST REPORT (`V3.9.3`)

- **Trạng thái**: **`BLOCKED`** *(Môi trường container không có Java Runtime — `which java` rỗng — nên không thể khởi chạy Firestore Emulator tại đây).*
- **Canonical rules file**: `firestore.rules` (152 dòng, mặc định `allow read, write: if false`).
- **Draft rules file**: `DRAFT_firestore.rules` (649 dòng — giữ nguyên để rà soát trước khi nâng cấp live).
- **Index config**: `database/firestore.indexes.json` (227 dòng).

## Lệnh chạy kiểm thử trên máy có Java (>= 17) & Firebase CLI

```bash
firebase emulators:exec --only firestore --project lucky-etching-j3zd3 "npx vitest run tests/"
```

## Phạm vi bắt buộc kiểm thử trước khi deploy live rules
- Guest bị chặn đọc/ghi dữ liệu riêng tư (`users`, `orders`, `quotes`, `auditLogs`, `commissionTransactions`).
- Customer chỉ đọc/sửa đúng hồ sơ của mình; bị chặn tự nâng `role`, `membershipStatus`, `approvedPricing`, `orderStatus`, `paymentStatus`, `isPilot`.
- Organization isolation & revoked membership bị chặn truy cập chéo tổ chức.
- Partner bị chặn sửa hoa hồng, approval record hoặc truy cập đối tác khác.
- Live `firestore.rules` **không** được tự động deploy khi chưa có phê duyệt của chủ dự án.
