# NEXO ONE — FIRESTORE RULES & EMULATOR TEST REPORT (`V3.9.4` · Mini Prompt 17B)

- **Version**: `V3.9.4` (Development Freeze — Mini Prompt 17B)
- **Baseline (cited)**: `d01544e`
- **Firebase Project**: `lucky-etching-j3zd3`
- **Named Firestore Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Execution Status**: **`BLOCKED`** *(Java Runtime is not installed in this container — `which java` returned empty — so `npm run test:rules` cannot launch the Firestore Emulator here).*
- **Live Rules Deploy**: **NOT PERFORMED** (preserved live `firestore.rules` untouched).

## Configured Test Assets

- `firebase.json`: Verified targeting `"database": "ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3"`, `"rules": "firestore.rules"`, `"indexes": "database/firestore.indexes.json"`, and emulator ports (`firestore: 8080`, `auth: 9099`, `ui: 4000`).
- `package.json`: `"name": "nexo-one"`, `"version": "3.9.4"`, `"@firebase/rules-unit-testing": "^6.0.0"` in `devDependencies`, and `"test:rules"` script added.
- `tests/firestore.rules.test.ts`: Executable SDK security test suite using `@firebase/rules-unit-testing` + `firebase/firestore` covering both live baseline `firestore.rules` and `DRAFT_firestore.rules`.
  - When `FIRESTORE_EMULATOR_HOST` is unset (e.g. `npm run test:run` without Java), the emulator suites are **skipped honestly** rather than mocked or falsely reported as passed.

## Security Coverage Implemented in `tests/firestore.rules.test.ts`

1. Guest access (allows only published/public catalog & CMS; denies private collections).
2. Customer ownership (`users`, `orders`, `quotes`; denies cross-customer reads and forged `paid` status).
3. Organization membership (`organizations`, `organizationMemberships`; client cannot self-modify).
4. Organization-specific roles (`admin` vs `super_admin` vs regular `member` boundaries).
5. Revoked membership (cannot reactivate `status` from `revoked` to `active` or read organization doc).
6. Cross-tenant isolation (`org-a` owner denied access/updates to `org-b` and `org-b` memberships).
7. Published vs private catalog (`products`, `priceLists`, `cmsItems` read boundaries; writes admin-only).
8. Unauthorized writes (`idempotencyKeys`, `counters`, `orderEvents`, `/admins` self-elevation denied).
9. Finance and audit protection (`commissionEntries`, `partnerLedger`, `settlementStatements` deny all client writes & cross-partner reads; `auditLogs` append-only for admins and immutable even for `super_admin`).

## Command for Owner / CI with Java >= 17

```bash
npm run test:rules
```

*(Executes `firebase emulators:exec --only firestore --project lucky-etching-j3zd3 "npx vitest run tests/firestore.rules.test.ts"`.)*

## V3.9.5 Addition (Mega Prompt 18 — Section 21 Draft Rules)
- Added test `10` in `tests/firestore.rules.test.ts` validating `DRAFT_firestore.rules` Section 21 for the 15 new payment/finance collections (`paymentIntents`, `paymentTransactions`, `refundRequests`, `financialJournalEntries`, `financialAuditLogs`, `creditPolicies`, etc.): guests denied, customers read own records only with zero write access, admins/superAdmins read journals & audit logs but cannot create/update/delete them.
- Status remains **`BLOCKED`** in this container (Java runtime absent); live `firestore.rules` was **not** modified or deployed.

