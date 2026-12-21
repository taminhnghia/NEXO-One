# AUTHENTICATION SETUP — NEXO ONE

## Các phương thức hỗ trợ
1. **Email / Mật khẩu (Firebase Auth)**:
   - Đăng ký, đăng nhập, quên mật khẩu (`sendPasswordResetEmail`), gửi lại email xác thực (`sendEmailVerification`).
   - **Thao tác thủ công trên Firebase Console**: Bật provider **Email/Password** trong `Authentication > Sign-in method`.
2. **Google ID (Firebase Auth Popup)**:
   - **Thao tác thủ công trên Firebase Console**: Thêm `nexo-one-drab.vercel.app` vào `Authentication > Settings > Authorized domains`.
3. **Facebook OAuth 2.0 (Stateless Serverless Cookie)**:
   - Dùng HMAC-SHA256 signed cookies (`HttpOnly; Secure; SameSite=None; Partitioned`).
   - Khi chưa đặt `FACEBOOK_CLIENT_ID` và `FACEBOOK_CLIENT_SECRET` trên server, nút Facebook tự động ẩn và hiển thị thông báo rõ ràng.
   - Khi cấu hình, thêm Valid OAuth Redirect URI: `https://nexo-one-drab.vercel.app/auth/callback`.

## Bảo mật
- Không tự động gộp tài khoản có email chưa xác thực.
- Quyền Super Admin luôn kiểm tra đồng thời `email_verified === true`.
