# NEXO ONE — GO / NO-GO REPORT (V3.9.9 · Prompt 22B)

**Decision Date:** `2026-12-24`  
**Release Candidate:** `V3.9.9` (Mega 22 Freeze + Prompt 22B CI Hotfix)  
**Overall Designation:** **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**

## Decisions by Environment

| Target | Decision | Reason |
| --- | --- | --- |
| **Engineering Freeze (`V3.9.9` RC + 22B CI Hotfix)** | **GO (CONDITIONAL)** | Confirmed CI failure (`bun.lock` vs `npm ci`) resolved using Bun `1.4.5`; `bun install --frozen-lockfile`, `typecheck`, `build`, and `288` unit tests pass locally. Remote CI rerun is still `CONFIGURED_NOT_VERIFIED`. |
| **Precommercial Pilot (`PRECOMMERCIAL_PILOT_READY`)** | **NO-GO (PENDING)** | `G12` remote GitHub Actions run is `CONFIGURED_NOT_VERIFIED`, `G15` Emulator rules test is `BLOCKED` locally (`JAVA=ABSENT`), `G16` live named DB read/write is `NOT_RUN`, and `G17` live Vercel/domain check is `NOT_VERIFIED`. |
| **Commercial Launch (`COMMERCIAL_READY`)** | **NO-GO** | Payment/payout/refund/settlement flags are locked `false`; live merchant identity, webhook verification, legal/tax/e-invoice setup, and `G18` approval are incomplete. |

## Confirmed Hotfix (`22B`)

- Run `51564143582` / Job `159366395284` failed because `.github/workflows/ci.yml` used `cache: "npm"` and `npm ci` while the repository uses `bun.lock`.
- Repaired workflow to preserve Bun `1.4.5`, remove `cache: "npm"`, add `workflow_dispatch`, pin `firebase-tools@15.39.0`, use isolated project `demo-nexo-one-rules`, and enforce `REQUIRE_FIRESTORE_EMULATOR=1`.
- **`G12` and `G15` are NOT marked `PASSED`** until real GitHub Actions (or Java 21 local) execution logs confirm all 301 tests (288 unit + 13 rules).

## Blocking Gates to Clear Before Pilot GO

1. **`G12` + `G15`**: Push Prompt 22B hotfix (or run `workflow_dispatch`) on GitHub Actions; record new Commit SHA, Run ID, Job ID, and confirm `13/13` Firestore Emulator rules tests pass without skipping.
2. **`G16`**: Configure Firebase Admin credentials on Vercel for project `lucky-etching-j3zd3` and named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`; verify `GET /api/health?probe=db` returns `READ_VERIFIED` and run an authorized diagnostic write test.
3. **`G17`**: Confirm live deployment on `https://nexo-one-drab.vercel.app` and `https://nexoone.asia` (SSL, `noindex`, `/api/health`, login, draft orders).

## Additional Gates Before Commercial GO

4. **`G18`**: Complete merchant KYB, 4-key PayOS config + live webhook acceptance, refund/reconciliation verification, e-invoice/legal readiness, and written owner approval.
