# NEXO ONE V2.0 — Báo cáo Triển khai (Mega Implementation Package 08)

- **Phiên bản mục tiêu**: `V2.0`
- **Baseline**: `721b68b` (`V1.5`)
- **Môi trường**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`
- **URL tham chiếu**: `https://nexo-one-drab.vercel.app/` (chưa deploy live trong phiên build cục bộ)
- **Giới hạn Vercel Hobby `/api/`**: `11 / 12` Serverless Functions

## 1. Hạng mục đã hoàn thiện trong mã nguồn
- **Bảo mật Receipt Token (`server/lib/orderReceiptToken.ts`)**: Gỡ bỏ secret tạm thời `EPHEMERAL_RECEIPT_KEY`. Khi thiếu `SESSION_SECRET` / `OAUTH_SESSION_SECRET` (>= 16 ký tự), hàm trả `null` và không phát hành token không thể xác minh.
- **Pricing Service nghiêm ngặt (`server/services/pricingService.ts`)**: Bắt buộc `raw.priceApproved === true`, kiểm tra `effectiveFrom` / `expiresAt`, bắt buộc `currency === 'VND'`, từ chối `billingCycle` không hỗ trợ.
- **Solution TCO thống nhất (`src/services/unifiedPricingClient.ts`)**: Tính TCO 12T/36T theo từng năm (`Year 1 / Year 2 / Year 3`), tính phí khởi tạo đúng 1 lần ở năm 1, không kéo giảm giá năm đầu sang năm gia hạn, cảnh báo lệch tiền tệ.
- **Solution Builder V2 & AI Solution Advisor V2**: Bỏ chiết khấu cứng `15%/5%`, hiển thị bảng chi phí từng năm và 3 đề xuất `ESSENTIAL / GROWTH / ADVANCED`.
- **Marketplace & Industries & Ecosystem strict 404**: Loại bỏ fallback `CAT-12` và `db.industries[0]`; trả 404 sạch khi slug không tồn tại hoặc chưa xuất bản.
- **Ecosystem Integration Registry (`/integrations`, `/ecosystem/:slug`)**: 10 sản phẩm/ứng viên hệ sinh thái hiển thị trung thực API/SSO/giá.
- **25 Giải pháp ngành nghề (`src/data/ecosystemV2.ts`)**: Đủ 25 ngành nghề phân tách rõ ràng, không gắn giá thương mại giả.
- **Affiliate Safe Redirect (`/r/:referralCode`)**: Chặn open redirect, chỉ chuyển hướng nội bộ về `/services?ref=...`.
- **Multi-org scoping & Partner Guard**: Cô lập dữ liệu khách hàng theo `activeOrgId`, ẩn switcher hồ sơ đối tác ngoài Demo/Admin.
- **Business Automation Center (`/admin/automation`)**: Kiểm thử dry-run rule nội bộ, idempotency key, chống vòng lặp `maxDepth`, khóa webhook ngoài trong chế độ Pre-Commercial.
- **Central Search V2 (`GlobalSearchModal.tsx`)**: Debounce 120ms, tìm không dấu trên sản phẩm, danh mục, hệ sinh thái, 25 ngành nghề, công cụ miễn phí và bài viết.
- **Admin Executive Dashboard**: Ngoài Demo Mode không hiển thị doanh thu Demo giả; đọc trạng thái API thật và hiển thị `N/A` khi DB chưa cấu hình.
- **DRAFT_firestore.rules**: Bổ sung Section 18 cho hệ sinh thái, marketplace, partner, deal, hoa hồng, sổ cái (`partnerLedger` khóa ghi từ client) và automation. Live `/firestore.rules` không bị ghi đè.

## 2. Hạng mục còn bị chặn (Blocked / Configuration Required)
- **Server-side Firestore Persistence**: Thiếu IAM Service Account credentials (Firebase Starter Tier) → API trả `503 SERVER_DB_NOT_CONFIGURED`.
- **Durable `SESSION_SECRET`**: Cần cấu hình trên Vercel trước khi kích hoạt ký `receiptToken` khách vãng lai.
- **Thanh toán thật, hóa đơn điện tử VAT, Registrar API, Email/SMS**: Chưa kích hoạt (`REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`).
- **Firebase Emulator Rules Test**: Cần chạy trong môi trường có Java/Firebase CLI Emulator trước khi deploy `DRAFT_firestore.rules` lên live.
