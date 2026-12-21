# TEST REPORT — NEXO ONE V1.0 Pre-Commercial Production

## Kết quả kiểm thử tự động
- **TypeScript (`tsc --noEmit`)**: PASS (0 lỗi)
- **Production Build (`vite build`)**: PASS
- **Firestore Security Rules ESLint (`npx eslint DRAFT_firestore.rules`)**: PASS (0 lỗi)
- **Vitest (`npm run test:run`)**: **51 / 51 PASS**
  - `tests/v11.test.ts`: **11 / 11 PASS**
  - `tests/v12-integration.test.ts`: **25 / 25 PASS**
  - `tests/precommercial.test.ts`: **15 / 15 PASS** (TEST 01–15)

## Phạm vi TEST 01–15 (`tests/precommercial.test.ts`)
1. Central client env & `noindex` SEO policy
2. Placeholder contact detector (`support@example.com`, `Chưa cấu hình (Demo)`)
3. 24 Feature Flags registry & honest lifecycle states
4. Public runtime config never leaks secrets
5. Stateless HMAC OAuth state creation, verification & tamper rejection
6. Stateless HMAC session cookie round-trip & tamper rejection
7. Super Admin email guard rejects unverified email spoofing
8. Dynamic business code generator (`NEXO-ORD/QT/LEAD/TKT-YYYY-NNNNNN`)
9. Server-side pricing recalculation & tax boundaries
10. Idempotency key validation & duplicate replay
11. Rate limiter enforcement
12. `/api/orders` blocks fake `demo_sim` payment in `precommercial` mode
13. `/api/contact` Zod validation & honeypot anti-spam trap
14. Rule-based AI advisor fallback without `GEMINI_API_KEY`
15. `vercel.json` routes `/auth/callback` to `/api/auth/callback` before SPA catch-all
