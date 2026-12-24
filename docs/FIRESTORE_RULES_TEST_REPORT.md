# NEXO ONE V3.9.8 — Firestore Security Rules Test Report

- **Target Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` (`firebase.json`)
- **Live Rules File**: `firestore.rules` (NOT modified/deployed automatically)
- **Draft Rules File**: `DRAFT_firestore.rules` (reviewed; covers `paymentIntents`, `paymentTransactions`, `obligationReservations`, `providerVerifications`, `refundTransactions`, `reconciliationRecords`, `pilotParticipants`, deny-by-default server-only financial writes)
- **Indexes File**: `database/firestore.indexes.json`
- **Command**: `npm run test:rules`
- **Execution Status**: **`BLOCKED`**
- **Environment**: `EMULATOR` (unavailable — `java: not found` in container)
- **Skipped Test File**: `tests/firestore.rules.test.ts` (13 tests skipped during `npm run test:run`)

## Owner Action
Install Java (JDK 21+) locally and run `npm run test:rules` against project `lucky-etching-j3zd3` before reviewing and deploying `DRAFT_firestore.rules` manually.
