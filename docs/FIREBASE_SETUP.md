# FIREBASE SETUP — NEXO ONE

- Sử dụng dự án Firebase hiện có (không tạo dự án mới).
- Database ID được cấu hình qua `firebase-applet-config.json`.
- **Quan trọng**: File `firestore.rules` đang chạy live được giữ nguyên trong đợt nâng cấp này để không ảnh hưởng dữ liệu thật.
- Bản rules tăng cường bảo mật nằm tại `DRAFT_firestore.rules` (đã vượt qua `npx eslint DRAFT_firestore.rules`).
- Composite indexes đề xuất nằm tại `database/firestore.indexes.json`.

## Quy trình kiểm thử trước khi deploy rules mới
1. Kiểm thử `DRAFT_firestore.rules` trên Firebase Emulator / Staging project.
2. Xác nhận các collection: `users`, `admins`, `organizations`, `leads`, `quotes`, `orders`, `supportTickets`, `systemSettings`, `auditLogs`.
3. Xác nhận client không thể tự gán `role: 'admin'`, `paymentStatus: 'paid'` hoặc giả mạo email chưa xác thực.
4. Chỉ sau khi kiểm thử thành công mới sao chép sang `firestore.rules` và deploy.
