# NEXO ONE V3.0 — Security Acceptance Report

- **Centralized Authorization:** `server/lib/authorization.ts` enforces authentication, active user status (`disabled`/`suspended` blocked with `403`), organization isolation, resource ownership, assigned staff access, and server-loaded partner membership.
- **No Client Trust:** Requests containing spoofed privilege fields (`isSuperAdmin`, `overrideRole`, `__role`, `forceGlobal`) are rejected with `403 FORBIDDEN`. `organizationId` and `activePartnerProfileId` from browser storage are never trusted to widen scope.
- **Global KPI Protection:** `globalTotalOrders` returns `null` (`status: NOT_AVAILABLE`) unless the caller holds server-verified `analytics:read_global` (`super_admin` / `system_admin`).
- **Public Referral Privacy & Rate Limiting:** `/api/ops?action=verify_referral` enforces 30 req/min/IP rate limiting and masks internal `partnerId` and `partnerDisplayName` for unauthenticated callers.
- **HTML & URL Sanitization:** `src/utils/safeUrl.ts` blocks `javascript:`, `data:`, `vbscript:`, protocol-relative URLs, dangerous tags (`<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`), and inline `on*=` attributes.
- **Draft Firestore Rules:** `DRAFT_firestore.rules` updated with Section 20 (`organizationMemberships`, `partnerMemberships`) and passed `@firebase/eslint-plugin-security-rules` with exit code 0. Live `/firestore.rules` was NOT modified or deployed.
- **Repository Hygiene:** All 8 internal prompt files previously exposed under `public/assets/aistudio/` were moved to `docs/internal-prompts/`.
- **Test Status:** Behavioral & security tests in `tests/v30-mega10.test.ts` (22 tests) and full suite (`128/128` tests across 8 files) **PASSED**. Firebase Emulator tests: **NOT_RUN** (no emulator binary/JVM running in container).
