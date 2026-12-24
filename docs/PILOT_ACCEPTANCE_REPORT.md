# NEXO ONE — PILOT ACCEPTANCE REPORT (V3.9.9)

- **Pilot Designation:** **`NOT READY — PENDING G15, G16, G17`**
- **Current RC Designation:** **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**
- **Scope:** Internal/invited precommercial pilot only (all online payments, refunds, payouts, and auto-settlement remain disabled).

## Required Exit Criteria to Approve Pilot

| Criterion | Gate | Current Status |
| --- | --- | --- |
| Automated unit/integration suite green | `G08` | `PASS` (288 passed, 13 skipped) |
| Build, typecheck, API `<= 12`, clean assets | `G04`–`G07` | `PASS` |
| Firestore Emulator security rules (`13/13`) | `G15` | **`BLOCKED`** (no Java locally; CI workflow ready) |
| Live named DB read (`READ_VERIFIED`) & diagnostic write | `G16` | **`NOT_RUN`** |
| Live Vercel & `nexoone.asia` SSL smoke verification | `G17` | **`NOT_VERIFIED`** |
| Owner sign-off (`STEP 17`) | Pilot GO | `PENDING` |

No commercial revenue collection may occur during precommercial pilot unless `G18` and explicit owner approval (`STEP 18`) are completed.
