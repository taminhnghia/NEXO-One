# NEXO ONE — MEGA PROMPT 16 IMPLEMENTATION REPORT (`V3.9.3`)

- **Phiên bản**: `V3.9.2` → `V3.9.3` (Release Candidate — Pre-Commercial)
- **Ngày thực hiện**: 2026-12-23
- **Trạng thái nghiệm thu tổng thể**: **`IMPLEMENTED — LIVE ACCEPTANCE PENDING`**
- **Chính sách khóa Vercel-First**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, `noindex, nofollow`, `/api/` = **12/12**.

## Các hạng mục P0/P1 đã sửa dứt điểm trong mã nguồn

1. **Loại bỏ raw `product.basePrice` công khai (`src/services/publicSearchProjection.ts`)** — `resolvePublicProductDisplayPrice()` và `isApprovedPublicProductPrice()` bắt buộc `approvedUnitPrice` từ canonical pricing DTO, tuyệt đối không fallback sang `basePrice` hoặc `0`.
2. **Loại bỏ static package fallback (`src/services/publicSearchProjection.ts`)** — `executePublicSearch()` không còn tự fallback `?? BUSINESS_SOLUTION_PACKAGES_10` trong runtime; trả `solutionPackagesStatus: 'UNAVAILABLE'` và mảng rỗng khi thiếu nguồn DB.
3. **Trusted Pricing Context & Immutable Order Snapshots (`server/services/businessService.ts`, `server/lib/authorization.ts`)** — `createOrder` chỉ lấy `actorContext` từ danh tính server đã xác minh (chỉ chấp nhận org membership `active` và partner membership `active`), từ chối mọi trường giả mạo (`actorContext`, `isAuthenticated`, `activeAuthorizedPartner`, `contractIds`, `publicDisplayOnly`, `isPilot`, `dataScope`, `pricingSnapshot`), và lưu `pricingSnapshots` bất biến ngay trong transaction tạo đơn hàng.
4. **Webhook Lease Recovery & Trusted Provider (`server/lib/webhookSecurity.ts`)** — bắt buộc `expectedProvider` từ route cấu hình, bổ sung processing lease (`leaseOwner`, `leaseExpiresAtMs`), thu hồi lease hết hạn, giới hạn retry, trạng thái `DEAD_LETTER`, và hàm `replayDeadLetterWebhook()`.
5. **Server-Side Pilot KPI & Refund Accounting (`server/services/opsService.ts`)** — `getServerExecutiveKpis()` và `aggregateExecutiveKpis()` tách riêng `pilotOrderValue` / `excludedPilotOrdersCount` khỏi doanh thu thương mại và bảo toàn các khoản hoàn tiền/credit note âm hợp lệ vào `refundedAmount`.
6. **Honest DB State (`server/handlers/health.ts`)** — đổi `CONFIGURED` sang `CONFIGURED_NOT_VERIFIED`, bổ sung `readVerified` và `writeVerified: false` rõ ràng trên `/api/health`.
7. **Dọn dẹp asset tạm (`public/assets/aistudio/`)** — đã xóa thư mục file đính kèm phiên chat khỏi `public/` và thêm vào `.gitignore` (cần kiểm tra `git rm -r --cached public/assets/aistudio` trên máy có repo Git nếu trước đó đã bị track).
8. **Đồng bộ phiên bản `V3.9.3`** tại `src/config/env.ts`, `server/envConfig.ts`, `src/pages/admin/AdminSystemReadinessPage.tsx`.

## Các việc còn phụ thuộc môi trường live / chủ dự án

- Môi trường container không có `.git`, không có `java` (Firebase Rules Emulator bị `BLOCKED`), và không có `FIREBASE_SERVICE_ACCOUNT_JSON` / quyền Vercel live (`LIVE` checks ghi `NOT_RUN` / `NOT_VERIFIED`).
- Xem chi tiết các bước thực hiện trong `docs/OWNER_ACTION_REQUIRED_VI.md` và `docs/END_TO_END_TEST_REPORT.md`.
