# NEXO ONE — RELEASE CANDIDATE REPORT (`V3.9.3` · Mega Prompt 16)

- **Phiên bản**: `V3.9.3`
- **Trạng thái Release Gate tổng thể**: **`IMPLEMENTED — LIVE ACCEPTANCE PENDING`** *(KHÔNG tuyên bố `V3.9.3 PILOT READY` khi các gate live chưa có bằng chứng)*

| Gate | Hạng mục | Trạng thái | Ghi chú bằng chứng |
|---|---|---|---|
| `G01` | Build & Typecheck | `PASSED` | `npm run typecheck` (`tsc --noEmit`) + `vite build` |
| `G02` | Automated regression | `PASSED` | `npm run test:run` (toàn bộ suites V1.1–V3.9.3, gồm `T51`–`T59`) |
| `G03` | Public pricing | `PASSED` *(code/unit)* | Bỏ hẳn raw `basePrice` và static package fallback; `CONTACT_FOR_QUOTE` khi thiếu giá duyệt |
| `G04` | Authorization | `PASSED` *(code/unit)* | Trusted server `actorContext`, chặn forged actor/pilot keys, cách ly org/partner |
| `G05` | Firebase read/write | `NOT_RUN` | Cần `FIREBASE_SERVICE_ACCOUNT_JSON` trên Vercel & xác minh live |
| `G06` | Firestore rules | `BLOCKED` | Container thiếu `java`; xem `docs/FIRESTORE_RULES_TEST_REPORT.md` |
| `G07` | Master Data persistence | `NOT_RUN` | Phụ thuộc `G05` |
| `G08` | Sales workflow | `NOT_RUN` | Logic & snapshot transaction đã nối; cần chạy live trên DB thật (`G05`) |
| `G09` | Customer portal | `NOT_RUN` | Phụ thuộc `G05` |
| `G10` | Partner workflow | `NOT_RUN` | Phụ thuộc `G05`; giữ `REAL_PAYOUT_ENABLED=false` |
| `G11` | Finance & KPI | `PASSED` *(code/unit)* | Pilot tách khỏi KPI doanh thu server-side; hoàn tiền/credit note âm được hạch toán |
| `G12` | Public asset security | `PASSED` | Đã xóa `public/assets/aistudio/` và thêm vào `.gitignore` (`T59`/`T60`) |
| `G13` | Mobile UX | `PASSED` *(code)* / `NOT_RUN` *(live)* | `/services` đã gọn cho mobile; chờ deploy lên `nexoone.asia` để kiểm chứng live |
| `G14` | Vercel runtime | `NOT_VERIFIED` | Container không có quyền truy cập Vercel CLI/Dashboard |
| `G15` | Commercial safety locks | `PASSED` | `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`, `noindex, nofollow`, `/api/` = 12/12 |
