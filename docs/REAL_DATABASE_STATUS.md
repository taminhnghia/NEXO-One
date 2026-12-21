# NEXO ONE V1.5 — Real Database Status

- **Firebase Project**: `lucky-etching-j3zd3`
- **Firestore Database ID**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Client SDK**: Configured via `firebase-applet-config.json`.
- **Server-side Admin SDK (`firebase-admin`)**:
  - `verifyIdToken()`: Works without IAM using public JWKS.
  - Firestore reads/writes: **BLOCKED** in Starter Tier environment without service account IAM credentials. APIs return honest `503 SERVER_DB_NOT_CONFIGURED` instead of fake `201`.
- **Mismatch Detection**: `getFirebaseAdminStatus().projectMismatchWarning` warns if `FIREBASE_PROJECT_ID` differs from `firebase-applet-config.json` without silently switching databases.
- **Rules Status**:
  - Live `/firestore.rules`: Minimal baseline (`users`, `admins`) — intentionally NOT overwritten.
  - Draft `/DRAFT_firestore.rules`: Expanded for business collections including `suppliers`, `supplierProducts`, `bundles`, `solutionConfigs`, and `renewalRequests`. Must be verified in Firebase Emulator before deployment.
