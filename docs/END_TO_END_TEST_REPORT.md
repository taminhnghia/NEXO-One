# NEXO ONE — END-TO-END TEST REPORT (`V3.9.3` · Mega Prompt 16)

- **Ngày cập nhật**: 2026-12-23
- **Phiên bản**: `V3.9.3`
- **Commit SHA (container không có `.git`)**: `NOT_AVAILABLE_IN_CONTAINER` (baseline yêu cầu: `5dd1dcb`)
- **Trạng thái nghiệm thu tổng thể**: **`IMPLEMENTED — LIVE ACCEPTANCE PENDING`**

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
| `T59` | `LOCAL_INTEGRATION` | Thư mục tạm `public/assets/aistudio/` đã xóa | Không tồn tại trên disk | Đạt | `tests/v393-mega16.test.ts` + `tests/v30-mega10.test.ts` | `PASSED` |
| `T60` | `LOCAL_INTEGRATION` | Build output `dist/` không chứa file tạm `aistudio` | Không có `dist/assets/aistudio` | Đạt (xác minh sau build) | `npm run build` | `PASSED` |
| `T61` | `VERCEL_LIVE` | Real DB read verified (`/api/health?probe=db`) | `READ_VERIFIED` | Chưa có `FIREBASE_SERVICE_ACCOUNT_JSON` / quyền live | — | `NOT_RUN` |
| `T62` | `VERCEL_LIVE` | Authorized DB write verified | `WRITE_VERIFIED` | Phụ thuộc `T61` | — | `NOT_RUN` |
| `T63` | `EMULATOR` | Firestore tenant isolation rules emulator | Pass full matrix | Thiếu `java` trong container | `which java` rỗng | `BLOCKED` |
| `T64` | `VERCEL_LIVE` | Complete pilot sales workflow live | Pass end-to-end persistence | Phụ thuộc `T61`/`T62` | — | `NOT_RUN` |
| `T65` | `VERCEL_LIVE` | Vercel runtime version matches commit | `V3.9.3` trên `nexoone.asia` | Cần push/deploy lên Vercel | — | `NOT_RUN` |
