# CHECKLIST THIẾT LẬP CHỦ SỞ HỮU — NEXO ONE V3.9.9 (A–K)

**Trạng thái hiện tại:** `IMPLEMENTED - BLOCKED_OWNER_ACTION`  
**CI & Emulator (`G12` / `G15`):** **`PASSED`** (Run `51568846413` · Job `159382227500` · `301/301` tests passed)  
**Tuyệt đối không** dán giá trị khóa bí mật vào chat, Git hoặc giao diện trình duyệt.

---

| Mục | Bắt buộc? | Biến môi trường | Console / Tài liệu chính thức | Cách xác minh | Trạng thái | Hành động của chủ sở hữu |
| --- | --- | --- | --- | --- | --- | --- |
| **A. Firebase Admin** | Bắt buộc | `FIREBASE_SERVICE_ACCOUNT_JSON` *(hoặc bộ 3 `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)* | https://console.firebase.google.com/project/lucky-etching-j3zd3/settings/serviceaccounts/adminsdk | `GET /api/health?probe=db` trả `canAccessFirestoreServerSide: true` | `BLOCKED_OWNER_ACTION` | Tạo/gắn credential IAM tối thiểu (`roles/datastore.user`) vào Vercel Production & redeploy. |
| **B. Firebase Auth** | Bắt buộc | *(Client config đã gắn sẵn)* | https://console.firebase.google.com/project/lucky-etching-j3zd3/authentication/settings | Đăng nhập thử trên `nexoone.asia` và `nexo-one-drab.vercel.app` | `NOT_VERIFIED` | Thêm `nexoone.asia`, `www.nexoone.asia`, `nexo-one-drab.vercel.app` vào Authorized Domains. |
| **C. Named Firestore DB** | Bắt buộc | `FIREBASE_DATABASE_ID` | https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore | `databaseState === "READ_VERIFIED"`, không có `databaseMismatchWarning` | `BLOCKED_OWNER_ACTION` | Đặt đúng `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` trên Vercel. |
| **D. Rules & Indexes** | Bắt buộc | `firebase.json`, `DRAFT_firestore.rules`, `database/firestore.indexes.json` | https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore/rules | Emulator CI đã **`PASSED` 13/13** | `BLOCKED_OWNER_ACTION` (Live) | Sao lưu rules cũ, rà soát diff và duyệt trước khi deploy rules/indexes lên live DB. |
| **E. Session & Receipt Secrets** | Bắt buộc | `SESSION_SECRET`, `ORDER_RECEIPT_SECRET` | https://vercel.com/dashboard | `/api/config/public` báo `sessionSigning: "configured"` | `BLOCKED_OWNER_ACTION` | Tạo 2 chuỗi ngẫu nhiên bằng `openssl rand -hex 32` và lưu trên Vercel Production. |
| **F. Official Domain** | Bắt buộc | `OFFICIAL_SITE_URL`, `APP_URL`, `VERCEL_FALLBACK_URL` | https://nexoone.asia | HTTPS/SSL hợp lệ, redirect `www`, F5 deep-link, giữ `noindex` | `NOT_VERIFIED` | Nghiệm thu trực tiếp trên trình duyệt thật (`G17`). |
| **G. Vercel Environment** | Bắt buộc | `APP_ENV=production`, `BUSINESS_MODE=precommercial`, 6 cờ thanh toán `=false` | https://vercel.com/dashboard | Commit status `SUCCESS`, `<= 12` API files, giữ Bun `1.4.5` | `NOT_VERIFIED` | Xác nhận các biến khóa an toàn trên Vercel Production & chạy UAT `J01`–`J15`, `A01`–`A15`. |
| **H. PayOS Merchant** | Tùy chọn (Thương mại) | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `WEBHOOK_SIGNING_SECRET` | https://payos.vn/docs/api/ · https://my.payos.vn | Đủ 4 khóa (không fallback); webhook `/api/ops?action=payment_webhook&provider=payos` khớp `accountNumber` | `BLOCKED_OWNER_ACTION` | Hoàn tất KYC payOS & cấu hình khi chuẩn bị mở bán (`G18`). |
| **I. Company Bank Account** | Tùy chọn (Thương mại) | `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` | https://vercel.com/dashboard | Đối soát thủ công maker-checker | `BLOCKED_OWNER_ACTION` | Điền thông tin tài khoản công ty chính thức khi mở bán. |
| **J. Email Service** | Tùy chọn | `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` | https://vercel.com/dashboard | Gửi email xác nhận thử (SPF/DKIM) | `NOT_CONFIGURED` | Kết nối Resend / SendGrid / SMTP khi cần gửi mail tự động. |
| **K. Commercial Approval** | Chỉ khi mở bán | `BUSINESS_MODE=commercial` *(CHƯA BẬT)* | `/admin/finance` | Phê duyệt bằng văn bản sau `G16`–`G18` | `BLOCKED_OWNER_ACTION` | Giữ `precommercial` & toàn bộ cờ thanh toán `false` cho đến khi hoàn tất VAT/pháp lý. |
