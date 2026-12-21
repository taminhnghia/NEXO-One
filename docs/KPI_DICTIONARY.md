# TỪ ĐIỂN KPI (KPI DICTIONARY — V2.5)

| KPI Key | Công thức & Quy tắc | Ghi chú |
| --- | --- | --- |
| `globalTotalOrders` | `orders.count()` toàn hệ thống | Không bị giới hạn bởi `limit=100`. |
| `filteredTotalOrders` | `orders.where(organizationId == X).count()` | Áp dụng khi lọc theo tổ chức. |
| `pageCount` | `min(filteredTotalOrders, 100)` | Số dòng hiển thị trên trang hiện tại. |
| `confirmedOrderValue` | Tổng `totalFirstPayment` đơn `confirmed/processing/completed` | Loại trừ đơn `cancelled`. |
| `collectedRevenue` | Tổng số tiền thực thu (`paymentStatus == 'paid'` hoặc `collectedAmount`) | Không đồng nhất với giá trị đơn chưa thu. |
| `outstandingReceivables` | `max(0, confirmedOrderValue - collectedRevenue)` | Công nợ còn phải thu. |
| `mrrExclSetup` | Tổng `monthlyRecurringAmount` của thuê bao `active` | **Loại trừ** phí khởi tạo một lần (setup fee). |
| `openTickets` | `supportTickets` trạng thái `open/in_progress/pending/escalated` | Phản ánh tồn đọng hỗ trợ thực tế. |
| `approvedCommissions` | Tổng hoa hồng `approved/available/paid` | `REAL_PAYOUT_ENABLED=false` ở precommercial. |
