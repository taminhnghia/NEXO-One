# NEXO ONE V3.9.4 — HƯỚNG DẪN VIỆC CHỦ DỰ ÁN CẦN THỰC HIỆN

Trạng thái hiện tại: **`IMPLEMENTED — BLOCKED_OWNER_ACTION`** (Chưa mở bán thương mại; giữ `noindex, nofollow`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`).

## A. Bắt buộc ngay để vận hành ổn định (`REQUIRED_NOW`)

| Nền tảng | Vị trí cấu hình | Biến môi trường | Cách thiết lập & kiểm tra |
|---|---|---|---|
| **Vercel** | Project → Settings → Environment Variables | `APP_ENV=production` | Khóa môi trường chạy chính thức. |
| **Vercel** | Project → Settings → Environment Variables | `BUSINESS_MODE=precommercial` | Giữ chế độ tiền thương mại (chặn thanh toán & payout giả). |
| **Vercel** | Project → Settings → Environment Variables | `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false` | Khóa payout và đối soát tự động ở giai đoạn Pre-Commercial. |
| **Vercel** | Project → Settings → Environment Variables | `OFFICIAL_SITE_URL=https://nexoone.asia` | Tên miền chính thức cho liên kết gửi khách hàng. |
| **Vercel** | Project → Settings → Environment Variables | `VERCEL_FALLBACK_URL=https://nexo-one-drab.vercel.app` | Đường dẫn dự phòng trên Vercel. |
| **Vercel** | Project → Settings → Environment Variables | `FIREBASE_SERVICE_ACCOUNT_JSON` *(hoặc bộ 4: `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)* | Dùng **đúng tên biến mới** (`FIREBASE_SERVICE_ACCOUNT_JSON`, **không** dùng `FIREBASE_SERVICE_ACCOUNT_KEY`). Sau khi cấu hình, gọi `/api/health?probe=db` phải trả `version: "V3.9.4"`, `readiness: "ready"`, `databaseState: "READ_VERIFIED"`, `databaseMeta.writeVerified: false`. |
| **Vercel** | Project → Settings → Environment Variables | `SESSION_SECRET` | Chuỗi ngẫu nhiên bảo mật để ký phiên máy chủ. |
| **Vercel** | Project → Settings → Environment Variables | `ORDER_RECEIPT_SECRET` | Chuỗi ngẫu nhiên ký HMAC biên nhận đơn hàng. |
| **Git Local** | Terminal trong repo `taminhnghia/NEXO-One` | — | Kiểm tra `git ls-files public/assets/aistudio`. Nếu còn kết quả, chạy `git rm -r --cached public/assets/aistudio` rồi commit & push lên Vercel để đồng bộ `V3.9.4`. |
| **Firebase Console** | Authentication → Settings → Authorized domains | — | Thêm `nexoone.asia` và `www.nexoone.asia`. |
| **Firebase Console** | Firestore Database → Rules | — | Trên máy có Java >= 17, chạy **`npm run test:rules`** (dùng `firebase.json` khớp named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` và `tests/firestore.rules.test.ts` kiểm thử cả `firestore.rules` lẫn `DRAFT_firestore.rules`) trước khi tự deploy rules live. |
| **DNS / Vercel Domains** | Domains | — | Xác minh chứng chỉ SSL cho `nexoone.asia` và `www.nexoone.asia` (không tạo redirect vòng lặp). |

> **Lưu ý bảo mật**: Tuyệt đối không đưa private key hoặc service account JSON lên GitHub / source code. Mini Prompt 17B đã gỡ toàn bộ fallback `external_webhook` trong `server/lib/webhookSecurity.ts`; mọi hàm xác minh/lưu/replay webhook đều fail-closed khi thiếu `provider` tin cậy.

## B. Tùy chọn hiện tại (`OPTIONAL_NOW`)
- `EMAIL_PROVIDER_API_KEY` + `EMAIL_FROM` — gửi email thông báo giao dịch.
- `SENTRY_DSN` — theo dõi lỗi runtime.
- `UPSTASH_REDIS_REST_URL` — rate-limit phân tán (hiện chạy fallback in-memory).
- `WEBHOOK_SIGNING_SECRET` — xác thực HMAC-SHA256 khi bật nhận webhook hệ sinh thái.

## C. Chỉ bật khi chính thức mở bán thương mại (`COMMERCIAL_ONLY`)
- `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` — cổng thanh toán VNPay live.
- `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` — cổng thanh toán PayOS QR live.
- `DOMAIN_REGISTRAR_API_KEY`, `DOMAIN_REGISTRAR_ENDPOINT` — đăng ký tên miền tự động.
- `EINVOICE_PROVIDER_API_KEY` — hóa đơn điện tử VAT.
- `REAL_PAYOUT_ENABLED=true` / `AUTO_SETTLEMENT_ENABLED=true` — **chỉ bật khi có phê duyệt tài chính**.
- Gỡ `noindex, nofollow` khỏi `index.html` và cập nhật `public/robots.txt` khi mở public SEO.

## D. Cập nhật Mega Prompt 18 (`V3.9.5` — Payment, Finance & Reconciliation Center)
- Trạng thái: **`IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`** (giữ `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`).
- Toàn bộ 10 bước thiết lập cổng thanh toán (`PAYOS`, `VIETQR`, `BANK_TRANSFER`, `CORPORATE_CREDIT`), đối soát CSV dry-run và checklist mở thương mại xem tại **`docs/OWNER_PAYMENT_SETUP_VI.md`** và **`docs/COMMERCIAL_LAUNCH_CHECKLIST.md`**.
- Toàn bộ 15 collection tài chính mới nằm trong **`DRAFT_firestore.rules` (Mục 21)** — **chưa deploy live**; chạy `npm run test:rules` (có Java) để kiểm tra trước khi deploy.

