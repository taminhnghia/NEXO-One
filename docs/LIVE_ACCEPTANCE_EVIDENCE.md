# NEXO ONE — LIVE ACCEPTANCE EVIDENCE REGISTER (V3.9.9 · Prompt 23)

- **Baseline Commit:** `bb943cf2c2fe89a11380fddb7fd7783148b3374d`
- **Timestamp:** `2026-12-24`
- **Allowed Statuses:** `PASSED` | `FAILED` | `BLOCKED_OWNER_ACTION` | `NOT_RUN` | `NOT_VERIFIED`

| Test ID | Scope | Environment | Expected | Actual | Evidence Ref | Status | Blocker / Owner Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `G12` | GitHub Actions CI (Bun 1.4.5, Node 22, Java 21, build, tests, API<=12) | GitHub Actions | `SUCCESS` | `SUCCESS` (288 unit + 13 rules) | Run `51568846413` · Job `159382227500` | `PASSED` | None |
| `G15` | Firestore Emulator Rules (13 tests, exit 0) | CI Isolated Emulator (`demo-nexo-one-rules`) | `13/13 passed`, `0 skipped` | `13/13 passed`, exit `0` | Run `51568846413` · Job `159382227500` | `PASSED` | Emulator only; live deploy still requires owner approval |
| `G16-A` | Firebase Admin env presence check | Build Container | Service account present | All 5 Firebase Admin vars `UNSET` | Env boolean audit `2026-12-24` | `BLOCKED_OWNER_ACTION` | Add `FIREBASE_SERVICE_ACCOUNT_JSON` (or split vars) + `FIREBASE_DATABASE_ID` on Vercel |
| `G16-B` | `GET /api/health?probe=db` | Live Vercel / Named DB | `databaseState: "READ_VERIFIED"` | Not executed (no live creds) | Pending Vercel env setup | `BLOCKED_OWNER_ACTION` | Configure Admin SDK then call `/api/health?probe=db` |
| `G16-C` | Isolated diagnostic write (create/read/delete) | Live Named DB | Verified on diagnostic path | Not executed | Awaits owner approval | `NOT_RUN` | Approve isolated diagnostic write after `G16-B` |
| `G16-D` | Live rules & indexes deployment | Live Named DB | Reviewed & deployed | Draft ready; live untouched | `DRAFT_firestore.rules`, `database/firestore.indexes.json` | `BLOCKED_OWNER_ACTION` | Owner reviews diff and approves deploy |
| `G17-A` | Vercel commit build status | Vercel | `SUCCESS` | `SUCCESS` | External commit status (Prompt 23 §01) | `PASSED` | Deploy only; not functional acceptance |
| `G17-B` | HTTPS/SSL, redirects, deep links, refresh, `noindex` | `nexo-one-drab.vercel.app` & `nexoone.asia` | All healthy | Not browser-tested from container | External domain/browser required | `NOT_VERIFIED` | Run live checks per `OWNER_SETUP_CHECKLIST_VI.md` |
| `J01`–`J15` | Public customer journeys (live browser) | Live URLs | Full journey pass, zero fake 201 | Unit/mock only; live browser not run | Local `288` tests passed | `NOT_VERIFIED` | Execute controlled live UAT after `G16` |
| `A01`–`A15` | Admin journeys (persistence, RBAC, org isolation) | Live URLs | Persisted & isolated | Unit/mock + Emulator rules passed; live not run | CI Run `51568846413` | `NOT_VERIFIED` | Execute live admin UAT after `G16` |
| `P01`–`P10` | Partner & affiliate journeys (no real payouts) | Unit / Mock / Live | Isolated, payouts locked `false` | Unit/emulator passed; live not run | CI Run `51568846413` | `NOT_VERIFIED` | Verify live after `G16` |
| `G18-A` | PayOS 4-key config & merchant identity | Vercel / PayOS | All 4 vars set, zero fallback | All 4 `PAYOS_*` vars `UNSET` | Env boolean audit `2026-12-24` | `BLOCKED_OWNER_ACTION` | Complete KYC & configure all 4 `PAYOS_*` vars |
| `G18-B` | Webhook registration & signed acceptance | PayOS / Live | Valid signature + `accountNumber` match | Not executed; flags locked `false` | `PayOsAdapter` unit tests pass | `NOT_RUN` | Register webhook & run authorized test after `G18-A` |
| `PAY-INT` | Payment integrity (pricing, idempotency, journal, refund, reconciliation) | Unit / Mocked Service | Fail-closed & atomic | All automated checks pass | `v395`–`v399` suites (`288 passed`) | `PASSED` *(mock/unit)* | Live payment verification remains `NOT_RUN` |
| `DEMO-SEP` | Demo vs. live financial isolation | Unit / Service | Excluded from commercial KPIs | `excludedNonCommercialCount` verified | `v397`/`v398` suites | `PASSED` *(unit)* | Re-check on live DB after `G16` |
| `REG-LOCAL` | Local Bun regression (`frozen`, `typecheck`, `test:run`, `assets`, `api<=12`) | Container | All green (`13` skipped w/o Java) | `288 passed \| 13 skipped (301)` · `API_FILES=12` · `ASSETS_CLEAN=OK` | Executed `2026-12-24` | `PASSED` | None |
