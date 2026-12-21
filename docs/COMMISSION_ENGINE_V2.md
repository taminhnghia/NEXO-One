# Động cơ Hoa hồng & Đối soát (V2.0)

- **Chế độ an toàn**: `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
- **Nguồn quy tắc**: `commissionRules`, `commissionEntries`, `partnerLedger`, `settlementStatements`.
- **Bảo vệ dữ liệu**:
  - `DRAFT_firestore.rules` khóa hoàn toàn quyền ghi từ client (`allow create, update, delete: if false`) đối với `commissionEntries`, `partnerLedger`, và `settlementStatements`.
  - Mã giới thiệu `/r/:referralCode` chỉ lưu phiên hiện tại và được kiểm tra regex nghiêm ngặt, không tự động ghi đè đối tác gốc của đơn gia hạn.
  - Ngoài Demo Mode, giao diện đối tác ẩn bộ chọn đổi hồ sơ đối tác (`partnerProfiles`) đối với tài khoản thường.
- **Trạng thái thương mại**: Chưa kết nối giải ngân ngân hàng tự động; mọi đối soát trong bản hiện tại dừng ở phạm vi trình diễn / nội bộ.
