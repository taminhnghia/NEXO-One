# NEXO ONE — FIRESTORE RULES TEST REPORT (V3.9.9)

- **Gate:** `G15`
- **Container Status:** **`BLOCKED`** (`JAVA=ABSENT` — Firestore Emulator cannot boot in this container)
- **GitHub Actions CI (`.github/workflows/ci.yml`):** **`CONFIGURED_NOT_VERIFIED`** (workflow is committed and verified structurally via unit tests, not yet executed on GitHub runner)
- **Live `firestore.rules`:** Untouched (not deployed or overwritten in Mega 22)
- **Draft Rules (`DRAFT_firestore.rules`):** Present separately for payment/finance/reconciliation collections; pending owner review

## Latest Test Output (`npm run test:run`)

- `tests/firestore.rules.test.ts`: **13 skipped (13)** due to missing Java / running Firestore Emulator.
- All other unit/integration suites: **288 passed (20 files)**.

## Coverage Defined in `tests/firestore.rules.test.ts`

1. Guest unauthenticated access denials
2. Customer document ownership isolation
3. Organization membership verification
4. Organization-specific role checks
5. Revoked membership denial
6. Cross-tenant isolation
7. Published vs. private catalog rules
8. Unauthorized client writes blocked
9. Finance and audit trail write protection

## Free-Tier CI Execution Plan

`.github/workflows/ci.yml` runs on `push`/`pull_request` to `main` with `ubuntu-latest`, Node.js 22, Eclipse Temurin Java 21, and **zero production secrets**:

```bash
npx --yes firebase-tools@latest emulators:exec --only firestore --project lucky-etching-j3zd3 "npx vitest run tests/firestore.rules.test.ts"
```

## Local Reproducible Run (`npm run test:rules`)

Requires Node.js 22+ and Java 21:
- **Linux / macOS / Windows PowerShell:** `npm ci && npm run test:rules`

Until `13/13` Emulator tests pass in CI or locally, `G15` remains **`BLOCKED`**.
