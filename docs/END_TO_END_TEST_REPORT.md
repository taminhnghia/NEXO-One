# NEXO ONE — END-TO-END TEST REPORT (`V3.9.2` · Mega Prompt 15)

- **Ngày cập nhật**: 2026-12-23
- **Phiên bản**: `V3.9.2` (bản `V1.1` cũ đã được thay thế)
- **Trạng thái nghiệm thu tổng thể**: **`IMPLEMENTED — LIVE ACCEPTANCE PENDING`**
- **Môi trường khóa**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, `noindex, nofollow`
- **Giới hạn Vercel**: `/api/` = **12/12** serverless functions

## 1. Automated Verification Summary (Local Workspace)

| Test ID | Nhóm kiểm thử | Môi trường | Kỳ vọng | Thực tế | Bằng chứng | Trạng thái |
|---|---|---|---|---|---|---|
| `TST-M15-01` | Anonymous không nhận giá `contract` / `partner` / `reseller` | Vitest (unit/behavior) | Chặn tier nội bộ, chỉ trả `retail`/`promotional` công khai | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-02` | Chặn tier lạ, currency sai/thiếu, date sai, `NaN`, `Infinity`, giá âm, xung đột rule | Vitest | Fail-closed, báo `conflictDetected: true` | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-03` | Deterministic tie-breaking & không nhân billing cycle 2 lần | Vitest | Rule version mới nhất thắng; `annually` không nhân 12 lần hai lần | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-04` | Public Search allowlist visibility/status & bắt buộc currency | Vitest | Visibility lạ / metadata mâu thuẫn / thiếu currency bị chặn | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-05` | Signed event ID gắn trong HMAC & replay key theo provider | Vitest | Đổi `X-Nexo-Idempotency-Key` bị `INVALID_SIGNATURE` | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-06` | DB probe errors không bao giờ báo `CONNECTED` | Vitest | Phân biệt `PERMISSION_DENIED`, `TIMEOUT`, `UNAVAILABLE`, `CONNECTION_FAILED` | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-07` | Loại trừ dữ liệu pilot / demo / test khỏi doanh thu thương mại | Vitest | `isCommercialRevenueEligible` chặn đúng record pilot | Đạt 100% | `tests/v392-mega15.test.ts` | `PASSED` |
| `TST-M15-08` | BIZBOX URL thật & không fake API/SSO | Vitest | `https://bizbox-nine.vercel.app/`, `External Link`, `api=false`, `sso=false` | Đạt 100% | `tests/v391-mega14.test.ts` | `PASSED` |
| `TST-M10-ASSETS` | `public/assets/aistudio/` không tồn tại trên disk | Vitest | Không có thư mục tạm session chat | Thư mục đang chứa 2 file đính kèm phiên AI Studio (đã quét: không có key/secret, đã thêm vào `.gitignore`) | `tests/v30-mega10.test.ts:370` | `FAILED` *(cần dọn file tạm ngoài repo khi deploy)* |

## 2. Live Runtime Acceptance (Requires Owner Credentials & Emulator/Vercel)

| Test ID | Hạng mục nghiệm thu thực tế | Lý do chưa tự xác minh | Trạng thái |
|---|---|---|---|
| `LIVE-01` | Firebase Admin read/write live trên DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` | Thiếu `FIREBASE_SERVICE_ACCOUNT_JSON` trong runtime cục bộ / Vercel chưa kiểm chứng lại | `NOT_RUN` |
| `LIVE-02` | Firestore Security Rules Emulator test matrix | Không có Java / Firebase Emulator runtime trong container | `BLOCKED` |
| `LIVE-03` | Live Vercel `/api/health?probe=db` trên `https://nexoone.asia/` & `https://nexo-one-drab.vercel.app/` | Cần deploy commit mới lên Vercel sau khi cấu hình ENV | `NOT_RUN` |
| `LIVE-04` | Luồng nghiệp vụ E2E thật (Lead -> Quote -> Order -> Work Order -> Ticket -> Invoice Draft) trên dữ liệu thật | Phụ thuộc `LIVE-01` | `NOT_RUN` |
| `LIVE-05` | Chụp/kiểm thử đa thiết bị thực tế trên domain `nexoone.asia` sau deploy V3.9.2 | Bản live `nexoone.asia` hiện tại vẫn đang chạy bản build cũ trước V3.9.2 | `NOT_RUN` |

## 3. Kết luận trung thực

- Không tuyên bố `V3.9.2 PILOT READY` cho tới khi `LIVE-01` đến `LIVE-04` có bằng chứng chạy thật `PASSED`.
