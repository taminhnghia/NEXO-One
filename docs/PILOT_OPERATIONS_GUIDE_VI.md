# Hướng dẫn Vận hành Pilot (`V3.9.2` · `precommercial`)

## 1. Giới hạn khóa an toàn bắt buộc
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- Không bật SEO indexing (`noindex, nofollow` + `Disallow: /`).
- Không kích hoạt thanh toán thật, hóa đơn điện tử thật hoặc chi trả hoa hồng tự động trong giai đoạn pilot.

## 2. Gắn thẻ dữ liệu Pilot
- Mọi đơn hàng, báo giá hoặc lead thử nghiệm trong giai đoạn pilot phải gắn `isPilot: true` hoặc `dataScope: 'pilot'` (và `excludeFromCommercialRevenue: true`).
- Hệ thống tổng hợp doanh thu thương mại (`isCommercialRevenueEligible` / `aggregateCommercialRevenue`) sẽ tự động loại trừ toàn bộ bản ghi `pilot`, `demo`, `test`.

## 3. Quy trình nghiệm thu Pilot trước khi cân nhắc thương mại hóa
1. Xác nhận `GET /api/health?probe=db` trả `readiness: "ready"` và `databaseState: "READ_VERIFIED"` trên `https://nexoone.asia` và `https://nexo-one-drab.vercel.app`.
2. Kiểm thử thật: tạo Lead → Quote → Order (giá phê duyệt từ server) → Work Order (có biên bản nghiệm thu `APPROVED`) → Ticket hỗ trợ.
3. Kiểm chứng ẩn danh không bao giờ nhận được giá `contract`, `partner`, `reseller` hoặc giá thiếu `currency`.
4. Chạy bộ test Firestore Rules Emulator trên máy có Java/Firebase CLI trước khi chuyển `BUSINESS_MODE`.
