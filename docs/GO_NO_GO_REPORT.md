# NEXO ONE — GO / NO-GO REPORT (V3.9.9)

**Decision Date:** `2026-12-24`  
**Release Candidate:** `V3.9.9` (Mega Prompt 22 — Development Freeze)  
**Overall Designation:** **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**

## Decisions by Environment

| Target | Decision | Reason |
| --- | --- | --- |
| **Engineering Freeze (`V3.9.9` RC tag)** | **GO (CONDITIONAL)** | Code, safety locks, diagnostics, 18-step wizard, and 288 automated tests pass; CI workflow is ready to verify rules on GitHub. |
| **Precommercial Pilot (`PRECOMMERCIAL_PILOT_READY`)** | **NO-GO (PENDING)** | `G15` Emulator rules test is `BLOCKED` (no Java locally), `G16` live named DB read/write is `NOT_RUN`, and `G17` live Vercel/domain smoke check is `NOT_VERIFIED`. |
| **Commercial Launch (`COMMERCIAL_READY`)** | **NO-GO** | Payment/payout/refund/settlement flags are locked `false`; live merchant identity, webhook verification, legal/tax/e-invoice setup, and `G18` approval are incomplete. |

## Blocking Gates to Clear Before Pilot GO

1. **`G15`**: Run `.github/workflows/ci.yml` on GitHub Actions (or `npm run test:rules` locally with Java 21) and record 13/13 pass for `tests/firestore.rules.test.ts`.
2. **`G16`**: Configure Firebase Admin credentials on Vercel pointing to project `lucky-etching-j3zd3` and named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`; verify `GET /api/health?probe=db` returns `databaseState: "READ_VERIFIED"` and perform an authorized diagnostic write test.
3. **`G17`**: Confirm live deployment on `https://nexo-one-drab.vercel.app` and `https://nexoone.asia` (SSL, headers, `noindex`, `/api/health`, login, order draft creation).

## Additional Gates to Clear Before Commercial GO

4. **`G18`**: Complete KYB/merchant onboarding, configure all 4 PayOS variables (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`), verify signed webhooks & refund flow, enable e-invoice/legal policies, and obtain written owner approval.
