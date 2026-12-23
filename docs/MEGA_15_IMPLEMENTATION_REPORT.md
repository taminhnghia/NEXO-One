# NEXO ONE — MEGA PROMPT 15 IMPLEMENTATION REPORT (`V3.9.2`)

- **Phiên bản**: `V3.9.1` → `V3.9.2`
- **Ngày thực hiện**: 2026-12-23
- **Trạng thái nghiệm thu**: **`V3.9.2 IMPLEMENTED — LIVE ACCEPTANCE PENDING`**
- **Chính sách Vercel-First được giữ nguyên**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, `noindex, nofollow`, `/api/` = **12/12**.

## Các hạng mục P0 đã hoàn thiện trong mã nguồn

1. **Canonical Pricing Rule Resolution (`server/services/pricingV2.ts`, `server/services/pricingService.ts`)**
   - Sửa lỗi P0 cho phép rule `contract`/`partner`/`reseller`/`enterprise`/`business` lọt cho khách ẩn danh khi thiếu `segment`.
   - Bắt buộc kiểm tra `isAuthenticated`, `customerId`, `organizationId`, `activeAuthorizedPartner`, `contractIds`, `productId`, `planId`, `variantId`, `publicDisplayEligible`.
   - Từ chối tier lạ, currency thiếu/không hợp lệ, ngày hiệu lực lỗi, `NaN`, `Infinity`, giá âm, `billingCycle` lạ và phát hiện xung đột giá cùng độ ưu tiên (`conflictDetected: true`).
   - Áp dụng deterministic tie-breaking (`TIER_PRECEDENCE` → `ruleVersion` → `effectiveFrom` → lexical `id`), ngăn nhân billing cycle hai lần và gắn `Object.freeze` `ImmutablePricingSnapshot`.
2. **Public Search Publication Allowlist & Currency (`src/services/publicSearchProjection.ts`)**
   - Chuyển kiểm tra `visibility` và `status` từ denylist sang **explicit allowlist** (`ALLOWED_PUBLIC_VISIBILITIES`, `ALLOWED_PUBLIC_STATUSES`); từ chối metadata mâu thuẫn (`draft` + `isPublished: true`).
   - Bắt buộc `currency` hợp lệ trong allowlist (currency rỗng trả `CONTACT_FOR_QUOTE`, không bao giờ trả `0`).
   - Chặn các tier không công khai (`partner`, `contract`, `reseller`, `enterprise`, `business`) khỏi kết quả công khai.
   - Thêm `resolvePublicProductDisplayPrice()` và hỗ trợ truyền `solutionPackages` từ DB thay cho seed tĩnh.
3. **Webhook Security & Execution State Machine (`server/lib/webhookSecurity.ts`)**
   - Ràng buộc `idempotencyKey` (`signedEventId`) trực tiếp vào chuỗi ký HMAC-SHA256: `${timestamp}.${signedEventId}.${rawBody}`.
   - Namespace idempotency key theo `provider` (`${provider}::${signedEventId}`).
   - Bổ sung vòng đời thực thi: `RECEIVED` → `PROCESSING` → `SUCCEEDED` | `FAILED_RETRYABLE` | `FAILED_FINAL` và chỉ cho retry khi `FAILED_RETRYABLE`.
4. **Honest Health Readiness (`server/handlers/health.ts`)**
   - Loại bỏ lỗi nghiêm trọng trả `'CONNECTED'` khi Firestore probe thất bại.
   - Bổ sung timeout `2500ms`, phân loại chính xác `PERMISSION_DENIED`, `TIMEOUT`, `UNAVAILABLE`, `CONNECTION_FAILED`, và tách biệt `liveness` / `readiness`.
5. **Pilot Revenue Isolation (`src/data/businessEngineV35.ts`)**
   - Bổ sung `isCommercialRevenueEligible` & `aggregateCommercialRevenue` để chặn tuyệt đối record `isPilot`, `demo`, `test` hoặc số tiền âm khỏi KPI doanh thu thương mại.
6. **Public Asset Hygiene & Version Sync**
   - Quét `public/assets/aistudio/Paste_December_23__2026_-_10_57AM_9310da26`: **không chứa private key, API key hay service account email**. Đã thêm `public/assets/aistudio/` vào `.gitignore`.
   - Đồng bộ phiên bản `V3.9.2` tại `src/config/env.ts`, `server/envConfig.ts`, `src/pages/admin/AdminSystemReadinessPage.tsx`.
   - Trang `/services` trong repo đã có thanh nhóm dịch vụ gọn trên mobile (collapsible drawer + horizontal chips) và đã gỡ chữ `Demo Mode` khỏi phụ đề. Ảnh chụp `nexoone.asia` đang hiển thị bản deploy cũ hơn — cần push/redeploy lên Vercel để cập nhật giao diện mới.

## Các việc còn phụ thuộc Owner / Môi trường Live

- Cấu hình `FIREBASE_SERVICE_ACCOUNT_JSON`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET` trên Vercel (không commit vào repo).
- Push & redeploy lên Vercel để cập nhật `nexoone.asia` (lưu ý không push thư mục `public/assets/aistudio/`).
- Chạy xác minh live: `GET /api/health?probe=db` phải trả `databaseState: "READ_VERIFIED"`, sau đó kiểm thử luồng Lead → Quote → Order → Work Order → Ticket.
- Chạy Firestore Security Rules Emulator ở máy có Java/Firebase CLI.
