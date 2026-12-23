# NEXO ONE — END-TO-END TEST REPORT (`V3.9.4` · Mega Prompt 17)

- **Ngày cập nhật**: 2026-12-23
- **Phiên bản**: `V3.9.4`
- **Commit SHA (container không có `.git`)**: `NOT_AVAILABLE_IN_CONTAINER` (baseline yêu cầu: `1940016`)
- **Trạng thái nghiệm thu tổng thể**: **`IMPLEMENTED — BLOCKED_OWNER_ACTION`**

| Test ID | Loại | Hạng mục | Kỳ vọng | Thực tế | Bằng chứng | Trạng thái |
|---|---|---|---|---|---|---|
| `T51` | `UNIT` | Không fallback raw `product.basePrice` | Thiếu `approvedUnitPrice` → `CONTACT_FOR_QUOTE` | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T52` | `UNIT` | Không fallback static `BUSINESS_SOLUTION_PACKAGES_10` | Trả `packages: []`, `solutionPackagesStatus: 'UNAVAILABLE'` | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T53` | `UNIT` | Chặn client giả mạo pricing actorContext & pilot flag | `rejectSpoofedRoleClaim` throw 403 | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T54` | `UNIT` | Chặn tổ chức B nhận giá hợp đồng tổ chức A | `org-b` chỉ nhận `R-RETAIL` | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T55` | `UNIT` | Chặn spoofed webhook provider header | `INVALID_PROVIDER` khi khác `expectedProvider` | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T56` | `UNIT` | Processing lease active/expired & dead-letter | Reject active lease, recover expired, dead-letter khi đủ attempts | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T57` | `UNIT` | Pilot orders loại khỏi KPI doanh thu server-side | `excludedPilotOrdersCount = 1`, `pilotOrderValue` tách riêng | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T58` | `UNIT` | Legitimate negative refund/credit note được hạch toán | `refundedAmount = 200_000`, `collectedRevenue = 800_000` | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T59` | `LOCAL_INTEGRATION` | Thư mục tạm `public/assets/aistudio/` đã xóa | Không tồn tại trên disk | Đạt | `tests/v393-mega16.test.ts` | `PASSED` |
| `T60` | `LOCAL_INTEGRATION` | Build output `dist/` không chứa file tạm `aistudio` | Không có `dist/assets/aistudio` | Đạt | `npm run build` | `PASSED` |
| `T61` | `VERCEL_LIVE` | Real DB read verified (`/api/health?probe=db`) | `READ_VERIFIED` | Chưa có `FIREBASE_SERVICE_ACCOUNT_JSON` / quyền live | — | `NOT_RUN` |
| `T62` | `VERCEL_LIVE` | Authorized DB write verified | `WRITE_VERIFIED` | Phụ thuộc `T61` | — | `NOT_RUN` |
| `T63` | `EMULATOR` | Firestore tenant isolation rules emulator | Pass full matrix | Thiếu `java` trong container | `firebase.json` sẵn sàng, chưa có Java | `BLOCKED` |
| `T64` | `VERCEL_LIVE` | Complete pilot sales workflow live | Pass end-to-end persistence | Phụ thuộc `T61`/`T62` | — | `NOT_RUN` |
| `T65` | `VERCEL_LIVE` | Vercel runtime version matches commit | `V3.9.4` trên `nexoone.asia` | Cần push/deploy lên Vercel | — | `NOT_RUN` |
| `T66` | `UNIT` | `expectedProvider` bắt buộc trên webhook verifier | Thiếu/rỗng → `INVALID_PROVIDER` | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T67` | `UNIT` | Không fallback static package khi DB trống | `packages: []`, `UNAVAILABLE` | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T68` | `UNIT` | Master Data dry-run phát hiện duplicate & orphan ref | `dryRun: true`, `canApplySafely: false` | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T69` | `LOCAL_INTEGRATION` | Đồng bộ `firebase.json` & `.env.example` | Khớp `lucky-etching-j3zd3` / DB ID & đủ keys | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T70` | `UNIT` | Chặn client override pricing/pilot fields | Throw 403 | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T71` | `EMULATOR` | Firestore Rules live rejection test | Reject unauthorized write | Phụ thuộc Java Emulator (`T63`) | — | `BLOCKED` |
| `T72` | `UNIT` | Cách ly giá hợp đồng cross-organization | `org-beta` chỉ nhận `R-PUBLIC` | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T73` | `VERCEL_LIVE` | Multi-org server persistence check | Isolated queries on live DB | Phụ thuộc `T61` | — | `NOT_RUN` |
| `T74` | `VERCEL_LIVE` | Immutable pricingSnapshot round-trip on live DB | Match saved snapshot | Phụ thuộc `T61`/`T62` | — | `NOT_RUN` |
| `T75` | `UNIT` | Pilot/demo/test commissions loại khỏi KPI hoa hồng | `approvedCommissions = 250_000`, `excludedPilotCommissionsCount = 3` | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |
| `T76` | `GIT` | Xác minh `git ls-files public/assets/aistudio` rỗng | Không còn tracked file tạm | Không có `.git` trong container | Owner chạy local | `NOT_VERIFIED` |
| `T77` | `VERCEL_LIVE` | Live `/api/health?probe=db` trên `nexoone.asia` | `READ_VERIFIED` | Không có truy cập live Vercel/env | — | `NOT_VERIFIED` |
| `T78` | `VERCEL_LIVE` | Live fallback `nexo-one-drab.vercel.app` check | `200 OK`, `V3.9.4` | Không có truy cập live Vercel | — | `NOT_VERIFIED` |
| `T79` | `VERCEL_LIVE` | Live `nexoone.asia` SSL/DNS/OAuth callback | Không vòng lặp redirect | Owner xác minh | — | `NOT_VERIFIED` |
| `T80` | `UNIT` | Khóa an toàn Pre-Commercial, `noindex`, `/api/ <= 12`, BIZBOX | Đạt toàn bộ policy lock | Đạt | `tests/v394-mega17.test.ts` | `PASSED` |

## Mega Prompt 18 (`V3.9.5` — Unified Payment, Finance & Reconciliation)
- Trạng thái nghiệm thu: **`IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`**
- Chi tiết đầy đủ **`T01`–`T40`**, emulator rules (`BLOCKED` do thiếu Java), và kiểm thử live/sandbox (`NOT_RUN`) xem tại **`docs/PAYMENT_TEST_REPORT.md`** và **`tests/v395-mega18.test.ts`**.

