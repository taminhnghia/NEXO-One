# NEXO ONE V3.9.7 — Firestore Rules Test Report

- **Draft Rules File**: `DRAFT_firestore.rules` (NOT auto-deployed to live Firestore).
- **Target Project / Database**: `lucky-etching-j3zd3` / `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
- **Test File**: `tests/firestore.rules.test.ts` (12 suites covering guest, customer ownership, org membership, org-specific roles, revoked membership, cross-tenant isolation, published/private catalog, unauthorized writes, finance/audit immutability, V3.9.6 integrity collections, and V3.9.7 server-only collections: `obligationReservations`, `providerVerifications`, `refundTransactions`, `reconciliationRecords`, `pilotParticipants`).
- **Execution Status**: **`BLOCKED`** — Java runtime (`java`) is not available in this container.
- **Owner Verification Command**:
  ```bash
  npm run test:rules
  ```
