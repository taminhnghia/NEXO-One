# NEXO ONE V3.0 — Rollback Guide

## 1. Vercel Deployment Rollback
1. Mở Vercel Project Dashboard → **Deployments**.
2. Chọn bản deployment ổn định trước đó (V2.5).
3. Nhấn **Instant Rollback** (không mất dữ liệu Firestore).

## 2. Firestore Rules Rollback
- Trong bản V3.0, live `/firestore.rules` **KHÔNG bị chỉnh sửa**.
- Sau này khi chủ dự án chủ động deploy từ `DRAFT_firestore.rules`, nếu xảy ra `PERMISSION_DENIED`:
  - Firebase Console → **Firestore Database** → **Rules** → chọn version trước đó và nhấn **Publish**.

## 3. Feature Flags / Business Mode Emergency Lock
- Đặt lại `BUSINESS_MODE=precommercial` trên Vercel Environment Variables và redeploy.
- Mọi thanh toán trực tuyến, email gửi ngoài và payout tự động sẽ lập tức khóa an toàn.

## 4. Automation Outbox Safety
- External scheduler đang ở trạng thái `not_configured` nên không có background job chạy ngầm.
- Nếu cần tạm dừng hoàn toàn automation event processing, giữ nguyên `automationRules.enabled = false` hoặc không kích hoạt `POST /api/ops?action=automation_run`.
