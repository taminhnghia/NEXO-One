# BÁO CÁO CHẤT LƯỢNG DỮ LIỆU & CHỈ MỤC FIRESTORE (V2.5)

## 1. Data Integrity (`DATA_INTEGRITY_REPORT.md` / `AdminDataQualityPage`)
- Công cụ `/admin/data-quality` kiểm tra: trùng SKU, trùng slug sản phẩm/blog, sản phẩm thiếu giá đã duyệt, đuôi tên miền thiếu giá đăng ký/gia hạn.
- Các trang public `/blog/:slug`, `/services/:cat/:slug`, `/websites/preview/:slug` đã bỏ fallback `[0]` và trả 404 nghiêm ngặt.

## 2. Draft Composite Indexes (`database/firestore.indexes.json`)
Đã bổ sung các chỉ mục phục vụ cô lập đa tổ chức (`organizationId`), lọc Work Order đối tác (`partnerId`, `assignedTo`), Lead (`organizationId + status + createdAt`), Notification (`recipientUid + organizationId + createdAt`), Subscription (`subscriptionStatus + expirationDate`) và Commission (`organizationId + status + createdAt`).

> **Lưu ý**: File chỉ ở trạng thái draft trong repo; **chưa** deploy lên Firebase production.
