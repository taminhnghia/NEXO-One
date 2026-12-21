# HƯỚNG DẪN & CHÍNH SÁCH XÁC MINH AFFILIATE (V2.5)

- Endpoint backend: `GET /api/ops?action=verify_referral&code=<CODE>`.
- Quy tắc xác minh:
  1. Định dạng mã: `^[A-Z0-9][A-Z0-9_-]{2,23}$` (chống open redirect).
  2. Đối tác phải tồn tại và có trạng thái `active`.
  3. Chiến dịch gắn kèm (nếu có) phải đang hoạt động.
  4. Chặn tự giới thiệu (`SELF_REFERRAL_BLOCKED`).
  5. Bảo toàn quyền sở hữu đối tác gốc (`EXISTING_PARTNER_OWNERSHIP_PRESERVED`) — không ghi đè hoa hồng gia hạn.
- Khi DB chưa cấu hình (HTTP 503), UI hiển thị trung thực "DB chưa kết nối" thay vì báo xác minh thành công giả.
