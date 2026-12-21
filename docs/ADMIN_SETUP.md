# ADMIN SETUP — NEXO ONE

- Không hardcode mật khẩu admin trong mã nguồn hoặc file tài liệu.
- Quyền **Super Admin** hiện được bảo vệ kép bằng `email_verified === true` tại cả `AuthContext.tsx` và Firestore Security Rules (`taminhnghia.com@gmail.com`, `unicoffee.vn@gmail.com`).
- Để cấp thêm quyền `admin` an toàn cho nhân sự khác:
  1. Super Admin tạo document `admins/{uid}` với `{ role: 'admin', grantedAt: serverTimestamp() }`.
  2. Tài khoản được cấp phải đã xác thực email (`email_verified == true`).
  3. Theo dõi nhật ký thay đổi trong `auditLogs`.
- Trang kiểm tra sẵn sàng hệ thống: `/admin/system/readiness` và `/super-admin/readiness`.
