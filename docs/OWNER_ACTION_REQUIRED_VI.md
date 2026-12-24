# HƯỚNG DẪN HÀNH ĐỘNG CỦA CHỦ SỞ HỮU — NEXO ONE V3.9.9

**Trạng thái hiện tại:** `IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`  
**Chế độ:** Đóng băng phát triển (`BUSINESS_MODE=precommercial`, toàn bộ cờ thanh toán = `false`)

Tài liệu này tóm tắt **18 bước vận hành** khớp trực tiếp với trang **Admin → System Readiness (Owner Setup Wizard)** và hướng dẫn chạy kiểm thử Firestore Emulator (`G15`) trên máy cá nhân.

---

## 1. Bảng 18 bước thiết lập (Owner Setup Wizard)

| Bước | Hạng mục | Cổng | Hành động chính |
| --- | --- | --- | --- |
| `STEP 01` | Vercel Deployment | `G17` | Deploy commit V3.9.9 lên project Vercel hiện có (`https://nexo-one-drab.vercel.app`). |
| `STEP 02` | Domain & SSL | `G17` | Xác nhận DNS và HTTPS cho `https://nexoone.asia`. |
| `STEP 03` | Firebase Admin Credentials | `G16` | Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ 3 `PROJECT_ID`/`CLIENT_EMAIL`/`PRIVATE_KEY`) vào Vercel. |
| `STEP 04` | Named Firestore Database | `G16` | Đặt `FIREBASE_DATABASE_ID=ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`. Tránh để sai (health sẽ báo `DATABASE_MISMATCH`). |
| `STEP 05` | DB Read Verification | `G16` | Gọi `GET /api/health?probe=db` và xác nhận `databaseState: "READ_VERIFIED"`. |
| `STEP 06` | Diagnostic Write Check | `G16` | Thực hiện kiểm tra ghi chẩn đoán có xác thực trên collection chẩn đoán (không đụng dữ liệu thương mại). |
| `STEP 07` | Firestore Emulator Rules | `G15` | Chạy GitHub Actions CI hoặc `npm run test:rules` trên máy có Java 21 (13/13 test phải PASS). |
| `STEP 08` | Review Rules & Indexes | `G15` | Rà soát `DRAFT_firestore.rules` và `database/firestore.indexes.json` trước khi deploy rules live. **Không** ghi đè mù `firestore.rules`. |
| `STEP 09` | Firebase Auth Authorized Domains | `G17` | Thêm `nexoone.asia`, `www.nexoone.asia`, `nexo-one-drab.vercel.app` vào Firebase Authentication. |
| `STEP 10` | Session & Receipt Secrets | `G17` | Tạo chuỗi ngẫu nhiên (`openssl rand -hex 32`) cho `SESSION_SECRET` và `ORDER_RECEIPT_SECRET` trên Vercel. |
| `STEP 11` | Master Data | `G17` | Rà soát danh mục gói dịch vụ, giá bán, thuế suất, tài khoản ngân hàng nội bộ. |
| `STEP 12` | Merchant Registration | `G18` | Hoàn tất hồ sơ KYB với payOS / ngân hàng (chỉ khi chuẩn bị thương mại). |
| `STEP 13` | Merchant Env Config | `G18` | Cấu hình đủ 4 biến `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` (không dùng fallback). |
| `STEP 14` | Webhook Registration | `G18` | Đăng ký URL webhook chính thức HTTPS trên dashboard cổng thanh toán và cấu hình `WEBHOOK_SIGNING_SECRET`. |
| `STEP 15` | Provider Acceptance | `G18` | Thực hiện giao dịch nghiệm thu sandbox/đối soát, xác thực chữ ký webhook, idempotency và hoàn tiền. |
| `STEP 16` | Business UAT | `G17`/`G18` | Chạy nghiệm thu nghiệp vụ `U01`–`U20` với tài khoản khách hàng, đối tác, kế toán, quản trị. |
| `STEP 17` | Pilot Approval | Pilot GO | Ký duyệt nội bộ để mở `PRECOMMERCIAL_PILOT_READY` (vẫn giữ thanh toán trực tuyến tắt nếu chưa xong bước 18). |
| `STEP 18` | Commercial Approval | Commercial GO | Hoàn tất pháp lý, hóa đơn điện tử, SLA và chỉ lúc đó mới đổi `BUSINESS_MODE` / bật cờ thanh toán. |

---

## 2. Cách chạy `npm run test:rules` (`G15`) trên máy cá nhân

Yêu cầu: **Node.js 22+**, **Java 21 (Eclipse Temurin / OpenJDK)**, không cần secret production.

### Linux / macOS
```bash
node -v
java -version
npm ci
npm run test:rules
```

### Windows (PowerShell)
```powershell
node -v
java -version
npm ci
npm run test:rules
```

Nếu máy chưa cài Java 21, bạn có thể đẩy code lên nhánh `main` (hoặc tạo Pull Request) để GitHub Actions tự động chạy workflow **`.github/workflows/ci.yml`** (miễn phí, dùng `temurin` Java 21, không cần bất kỳ secret production nào).

---

## 3. Lưu ý bảo mật bắt buộc

- Không dán service account key, private key hoặc checksum key vào chat hoặc Git.
- Không sửa `PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED` thành `true` trước khi hoàn tất bước 12–18.
