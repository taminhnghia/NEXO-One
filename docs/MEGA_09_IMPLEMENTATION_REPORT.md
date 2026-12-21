# BÁO CÁO TRIỂN KHAI NEXO ONE V2.5 (MEGA 09)

## A. Các hạng mục đã hoàn thành & kiểm chứng
- **Sửa lỗi Fallback `[0]` (404 nghiêm ngặt)**: Đã loại bỏ `|| posts[0]` tại `BlogDetailPage`, `|| db.products[0]` tại `ServiceDetailPage`, và `|| db.v12.websiteTemplates[0]` tại `WebsiteLivePreviewPage`. Các slug không tồn tại, bài nháp/lưu trữ hoặc riêng tư đều trả trang 404 sạch sẽ.
- **Chặn Guest Checkout trước Transaction khi thiếu `SESSION_SECRET`**: `server/services/businessService.ts` kiểm tra `hasDurableReceiptSecret()` **trước** khi mở Firestore transaction; nếu thiếu khóa, trả `503 RECEIPT_SIGNING_NOT_CONFIGURED` để tránh tạo đơn mồ côi không có receipt token.
- **Server-side KPI Aggregation (`/api/ops?action=kpis`)**: Thay thế cách lấy `count` từ `/api/orders?limit=100` bằng aggregation thực sự tách biệt `pageCount`, `filteredTotalOrders`, `globalTotalOrders`, `confirmedOrderValue`, `collectedRevenue`, `outstandingReceivables`, `activeSubscriptions`, `openTickets` và `approvedCommissions`.
- **Hợp nhất endpoint thứ 12 (`api/ops.ts` — 12/12 Vercel Hobby cap)**: Đảm bảo tổng số file trong `api/` không vượt giới hạn 12 Serverless Functions.
- **Automation Engine (20 mẫu `WF001`–`WF020`)**: Đã nối `AdminAutomationCenterPage` tới `/api/ops?action=automation` & `/api/ops?action=automation_templates`, hỗ trợ kiểm soát trùng lặp idempotency, retry có giới hạn, chặn đệ quy (`maxDepth`), `DEAD_LETTER` và khóa tuyệt đối các luồng kênh ngoài/quyết toán ở chế độ `precommercial`. Scheduler hiển thị trung thực là `not_configured`.
- **Xác minh mã giới thiệu Affiliate backend**: `ReferralRedirectPage` gọi `/api/ops?action=verify_referral` kiểm tra trạng thái đối tác, tự giới thiệu (self-referral), định dạng mã và bảo toàn đối tác gốc của khách cũ.
- **Data Quality Center (`/admin/data-quality`)**: Quét trùng SKU/slug, sản phẩm thiếu giá bán duyệt, đuôi tên miền thiếu giá đăng ký/gia hạn và slug bài viết.
- **NEXO Insights & Knowledge Base**: Bổ sung 20 chuyên mục lọc bài viết công khai tại `/blog` và tìm kiếm không dấu/trạng thái rỗng an toàn tại `/knowledge-base`.
- **Cập nhật Draft Indexes & Security Rules**: Bổ sung composite indexes đa tổ chức trong `database/firestore.indexes.json` và 10 collection V2.5 trong `DRAFT_firestore.rules` (KHÔNG ghi đè `firestore.rules` live).

## B. Các hạng mục chạy chế độ Pre-Commercial / Chưa cấu hình thật
- Firebase Admin SDK chưa có credentials IAM (`POST /api/orders`, `/api/ops?action=kpis`, `/api/ops?action=automation` trả `503` trung thực).
- `SESSION_SECRET` chưa cấu hình trên môi trường runtime.
- External Cron/Scheduler chưa kích hoạt (`schedulerStatus: "not_configured"`).
- `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, không gửi Email/SMS/Zalo/n8n thật.

## C. Các thay đổi KHÔNG tự động triển khai
- Không tự deploy `database/firestore.indexes.json` hay `DRAFT_firestore.rules` lên Firebase live.
- Không bật cổng thanh toán, hóa đơn điện tử hoặc SEO indexing (`noindex, nofollow` giữ nguyên).

## D. Tệp tài liệu đi kèm
Xem chi tiết tại các tệp cùng thư mục `/docs/`: `DATA_INTEGRITY_REPORT.md`, `KPI_DICTIONARY.md`, `AUTOMATION_ENGINE.md`, `AFFILIATE_ATTRIBUTION.md`, `FIRESTORE_INDEXES.md`, `FIRESTORE_RULES_TEST_REPORT.md`, `END_TO_END_TEST_REPORT.md`, `OWNER_ACTION_REQUIRED_VI.md`, `COMMERCIAL_LAUNCH_CHECKLIST.md`.
