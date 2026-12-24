# NEXO ONE V3.9.7 — Hành động bắt buộc từ Chủ sở hữu (VI)

1. **Chạy kiểm thử bảo mật Firestore Emulator** (cần cài Java/JDK 17+ trên máy local):
   ```bash
   npm run test:rules
   ```
   Chỉ triển khai `DRAFT_firestore.rules` sau khi toàn bộ 12 nhóm test đều PASS.
2. **Xác nhận biến môi trường Vercel Production** (không commit secret vào Git):
   - Giữ nguyên: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
   - Khi chuẩn bị commercial payOS: khai báo tường minh `PAYOS_MERCHANT_ACCOUNT_NUMBER` cùng `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`.
3. **Triển khai chỉ mục Firestore (`database/firestore.indexes.json`)** cho project `lucky-etching-j3zd3` / database `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
4. **Nghiệm thu thực tế (Pilot Acceptance)**:
   - Xác minh đọc/ghi thật trên database đặt tên (Gate `G16`).
   - Xác minh deployment Vercel live (Gate `G17`).
   - Chạy thử nghiệm đối soát CSV maker-checker và hoàn tiền có bằng chứng liên kết thật.
