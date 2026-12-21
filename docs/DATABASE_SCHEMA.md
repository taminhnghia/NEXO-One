# DATABASE SCHEMA — NEXO ONE (Firestore Blueprint)

Chi tiết IR chuẩn nằm tại `firebase-blueprint.json`, rules nháp tại `DRAFT_firestore.rules`, index tại `database/firestore.indexes.json`.

| Collection | Mục đích | Quyền đọc | Quyền ghi |
| --- | --- | --- | --- |
| `users/{userId}` | Hồ sơ thành viên (PII) | Owner / Admin | Owner (chặn đổi role) / Super Admin |
| `admins/{userId}` | Đánh dấu quyền Admin | Owner / Admin | Chỉ Super Admin |
| `organizations/{orgId}` | Tổ chức / Doanh nghiệp | Owner / Admin | Verified Owner / Admin |
| `leads/{leadId}` | Lead từ form Liên hệ | Chỉ Admin | Create (`status='new'`), Admin update |
| `quotes/{quoteId}` | Yêu cầu báo giá | Owner / Admin | Create (`status='requested'`), Admin update |
| `orders/{orderId}` | Đơn đặt dịch vụ | Owner / Admin | Create (`pending_review`, `unpaid`), Admin update |
| `supportTickets/{ticketId}` | Ticket hỗ trợ | Owner / Admin | Create (`open`), Owner cập nhật nội dung khi chưa đóng |
| `systemSettings/{settingId}` | Cấu hình public không chứa secret | Chỉ Admin | Chỉ Super Admin |
| `auditLogs/{logId}` | Nhật ký quản trị | Chỉ Admin | Append-only (không sửa/xóa) |
