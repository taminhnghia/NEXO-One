# NHỮNG VIỆC CHỦ SỞ HỮU CẦN THỰC HIỆN (NEXO ONE V1.1)

> **Không bao giờ gửi mật khẩu, khóa bí mật (private key) hoặc file Service Account JSON lên GitHub / chat.**

## 1. Cấu hình Firebase Admin SDK cho API máy chủ (Nếu muốn API `/api/orders`, `/api/contact`, `/api/quotes`, `/api/tickets` ghi trực tiếp vào Firestore)
- Lưu ý quan trọng: Dự án Firebase hiện tại (`lucky-etching-j3zd3`, database `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`) đang chạy trên gói **Starter Tier do Google quản lý**, chưa cho phép cấp quyền IAM cho server-side Service Account từ bên ngoài.
- Khi sẵn sàng vận hành DB thật từ Vercel, bạn cần cấu hình trên **Vercel → Settings → Environment Variables** (bằng project Firebase do bạn sở hữu/nâng cấp):
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_DATABASE_ID`
  - `FIREBASE_CLIENT_EMAIL`
  - `FIREBASE_PRIVATE_KEY`
  - *(hoặc 1 biến duy nhất `FIREBASE_SERVICE_ACCOUNT_JSON`)*

## 2. Xác nhận Firebase Auth & Authorized Domains
- Trong Firebase Console → Authentication → Sign-in method: bật **Email/Password** và **Google**.
- Trong Authorized domains: đảm bảo có `nexo-one-drab.vercel.app`.

## 3. Kiểm thử & triển khai Firestore Security Rules (`DRAFT_firestore.rules`)
- Hiện tại file `firestore.rules` live **chưa bị ghi đè** để bảo vệ dữ liệu đang có.
- Trước khi áp dụng `DRAFT_firestore.rules` lên database thật, cần chạy kiểm thử trên **Firebase Emulator** hoặc môi trường staging.

## 4. Lưu ý giới hạn Serverless Functions của Vercel Hobby
- Hiện thư mục `/api/` đang có **13 file** (gói Hobby miễn phí của Vercel giới hạn tối đa **12 Serverless Functions**).
- Nếu deploy trên Hobby bị báo vượt giới hạn, hãy gộp 3 endpoint `api/auth/facebook/{status,url,logout}.ts` thành 1 route chung hoặc nâng cấp gói Vercel Pro.

## 5. Phê duyệt bảng giá chính thức (`products` & `priceLists`)
- NEXO ONE V1.1 đã chặn hoàn toàn việc client tự gửi giá.
- Trước khi nhận đơn thật, Admin cần nạp danh mục sản phẩm có `status: "active"` / `"published"` và `priceApproved: true` vào Firestore.

## 6. Biến môi trường khác trên Vercel (Tùy chọn)
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `APP_URL=https://nexo-one-drab.vercel.app`
- `SESSION_SECRET` (khóa ký cookie OAuth Facebook)
- `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` (nếu mở đăng nhập Facebook)
- `GEMINI_API_KEY` (nếu bật AI Advisor dùng Gemini server-side; nếu không vẫn chạy Rule-based miễn phí)

## 7. Cập nhật thông tin liên hệ thật trong Admin > CMS
- Thay các giá trị placeholder Hotline / Email hỗ trợ / Địa chỉ doanh nghiệp bằng thông tin thật trước khi mở bán.

## 8. Chưa kích hoạt (Giữ nguyên cho đến Commercial Launch)
- Cổng thanh toán trực tuyến (VNPay / PayOS), hóa đơn điện tử VAT, API đăng ký tên miền tự động, email giao dịch SMTP/Resend, Redis rate limiting, tên miền thương mại riêng & DNS, bật SEO `index, follow`.
