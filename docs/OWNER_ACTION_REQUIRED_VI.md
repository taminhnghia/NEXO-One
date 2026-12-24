# HƯỚNG DẪN HÀNH ĐỘNG CỦA CHỦ SỞ HỮU — NEXO ONE V3.9.9 (Sau Hotfix 22B)

**Trạng thái hiện tại:** `IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`  
**Chế độ:** Đóng băng phát triển (`BUSINESS_MODE=precommercial`, toàn bộ cờ thanh toán = `false`)

---

## 1. Việc cần làm ngay sau Hotfix 22B (`G12` & `G15`)

Lỗi GitHub Actions Run `51564143582` (Job `159366395284`) do CI dùng `npm ci` trong khi repo sử dụng **`bun.lock`** đã được sửa sang **Bun `1.4.5`** (`bun install --frozen-lockfile`), thêm `workflow_dispatch`, ghim `firebase-tools@15.39.0`, dùng project cô lập `demo-nexo-one-rules`, và bật chặn bỏ qua test (`REQUIRE_FIRESTORE_EMULATOR=1`).

1. Push commit hotfix 22B lên nhánh `main` (hoặc vào tab **Actions → NEXO ONE CI (Free Tier) → Run workflow** để chạy thủ công qua `workflow_dispatch`).
2. Kiểm tra log chạy mới và ghi lại: **Commit SHA**, **Workflow Run ID**, **Job ID**.
3. Xác nhận **tất cả các bước xanh**: `Install dependencies (frozen bun.lock)`, `Typecheck`, `Unit & behavioral tests (288 passed)`, `Production build`, `Verify clean public assets & Vercel API budget (<= 12)`, và **`Firestore Emulator rules tests (13 passed, 0 skipped)`**.
4. Nếu đạt đủ, khi đó mới cập nhật `G12` và `G15` sang `PASS`.

---

## 2. Chạy `test:rules` cục bộ (nếu muốn kiểm tra trên máy cá nhân)

Yêu cầu: **Bun `1.4.5`+**, **Node.js 22+**, **Java 21 (Eclipse Temurin / OpenJDK)**, không cần secret production.

### Linux / macOS
```bash
bun install --frozen-lockfile
REQUIRE_FIRESTORE_EMULATOR=1 bun run test:rules
```

### Windows (PowerShell)
```powershell
bun install --frozen-lockfile
$env:REQUIRE_FIRESTORE_EMULATOR="1"
bun run test:rules
```

---

## 3. Tóm tắt 18 bước thiết lập (Owner Setup Wizard)

| Bước | Hạng mục | Cổng | Hành động chính |
| --- | --- | --- | --- |
| `STEP 01` | Vercel Deployment | `G17` | Deploy commit V3.9.9 (22B) lên project Vercel (`https://nexo-one-drab.vercel.app`) — Vercel hỗ trợ sẵn `bun.lock`. |
| `STEP 02` | Domain & SSL | `G17` | Xác nhận DNS và HTTPS cho `https://nexoone.asia`. |
| `STEP 03` | Firebase Admin Credentials | `G16` | Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ 3 `PROJECT_ID`/`CLIENT_EMAIL`/`PRIVATE_KEY`) vào Vercel. |
| `STEP 04` | Named Firestore Database | `G16` | Đặt `FIREBASE_DATABASE_ID=ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`. |
| `STEP 05` | DB Read Verification | `G16` | Gọi `GET /api/health?probe=db` và xác nhận `databaseState: "READ_VERIFIED"`. |
| `STEP 06` | Diagnostic Write Check | `G16` | Thực hiện kiểm tra ghi chẩn đoán có xác thực (không đụng dữ liệu thương mại). |
| `STEP 07` | Firestore Emulator Rules | `G12`/`G15` | Xác nhận GitHub Actions CI chạy xanh 13/13 test rules (`0 skipped`). |
| `STEP 08` | Review Rules & Indexes | `G15` | Rà soát `DRAFT_firestore.rules` và `database/firestore.indexes.json` trước khi deploy rules live. **Không** ghi đè mù `firestore.rules`. |
| `STEP 09` | Firebase Auth Authorized Domains | `G17` | Thêm `nexoone.asia`, `www.nexoone.asia`, `nexo-one-drab.vercel.app` vào Firebase Authentication. |
| `STEP 10` | Session & Receipt Secrets | `G17` | Tạo chuỗi ngẫu nhiên (`openssl rand -hex 32`) cho `SESSION_SECRET` và `ORDER_RECEIPT_SECRET` trên Vercel. |
| `STEP 11` | Master Data | `G17` | Rà soát danh mục gói dịch vụ, giá bán, thuế suất, tài khoản ngân hàng nội bộ. |
| `STEP 12` | Merchant Registration | `G18` | Hoàn tất hồ sơ KYB với payOS / ngân hàng (chỉ khi chuẩn bị thương mại). |
| `STEP 13` | Merchant Env Config | `G18` | Cấu hình đủ 4 biến `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`. |
| `STEP 14` | Webhook Registration | `G18` | Đăng ký URL webhook HTTPS chính thức và cấu hình `WEBHOOK_SIGNING_SECRET`. |
| `STEP 15` | Provider Acceptance | `G18` | Chạy giao dịch nghiệm thu, xác thực chữ ký webhook, idempotency và hoàn tiền. |
| `STEP 16` | Business UAT | `G17`/`G18` | Nghiệm thu nghiệp vụ `U01`–`U20`. |
| `STEP 17` | Pilot Approval | Pilot GO | Ký duyệt nội bộ mở `PRECOMMERCIAL_PILOT_READY`. |
| `STEP 18` | Commercial Approval | Commercial GO | Hoàn tất pháp lý, hóa đơn điện tử và phê duyệt bằng văn bản trước khi bật thanh toán thật. |
