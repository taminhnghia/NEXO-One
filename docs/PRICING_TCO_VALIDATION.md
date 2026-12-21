# Kiểm chứng Pricing & TCO (V2.0)

## 1. Server Pricing (`server/services/pricingService.ts`)
- Bắt buộc `raw.priceApproved === true` (đã sửa lỗi lỏng lẻo `!== false`).
- Kiểm tra khoảng hiệu lực `effectiveFrom` và `expiresAt`.
- Từ chối tiền tệ khác `VND` khi chưa có bảng tỷ giá server-side đã duyệt.
- Từ chối `billingCycle` không hỗ trợ bằng lỗi `409 PRICE_NOT_APPROVED`.

## 2. Client Solution TCO (`src/services/unifiedPricingClient.ts`)
- Hàm dùng chung: `calculateSolutionTco()`.
- Đã gỡ bỏ công thức giảm giá cứng `12 * 0.85` / `3 * 0.95` trong Solution Builder.
- Quy tắc tính:
  - Phí `setupFee` và dịch vụ `one_time`/`project` chỉ tính **1 lần ở Năm 1**.
  - Chiết khấu năm đầu (`firstYearDiscountAmount`) **không** lan sang Năm 2 / Năm 3.
  - Năm 2 và Năm 3 sử dụng `renewalUnitPrice` (nếu có) hoặc `unitPrice`.
  - Nếu có nhiều loại tiền tệ khác nhau hoặc khác `VND`, trả `valid: false` kèm `errorReason`.
- Được sử dụng tại:
  - `src/pages/public/SolutionBuilderPage.tsx` (bảng chi phí Year 1 / Year 2 / Year 3).
  - `src/pages/public/AiAdvisorPage.tsx` (3 gói đề xuất `ESSENTIAL`, `GROWTH`, `ADVANCED`).
