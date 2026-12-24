# NEXO ONE — REAL DATABASE STATUS (V3.9.9)

- **Firebase Project:** `lucky-etching-j3zd3`
- **Expected Named Firestore Database:** `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Client Config (`firebase-applet-config.json`):** Configured (targets project & named DB above)
- **`firebase.json`:** Configured (targets named DB above)
- **Live Server-Side Admin SDK Verification (`G16`):** **`NOT_RUN`** (no service account credentials present in build container)

## Structured Health Diagnostics (Added in V3.9.9)

`GET /api/health` and `GET /api/health?probe=db` (`server/handlers/health.ts` + `server/lib/firebaseAdmin.ts`) now report:
- `databaseState`: `NOT_CONFIGURED` | `CONFIGURED_NOT_VERIFIED` | `READ_VERIFIED` | `WRITE_VERIFIED` | `PERMISSION_DENIED` | **`DATABASE_MISMATCH`** | `CONNECTION_FAILED` | `TIMEOUT` | `UNAVAILABLE`
- `databaseMeta.expectedDatabaseId`: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- `databaseMeta.databaseMismatchWarning`: non-null when `FIREBASE_DATABASE_ID` diverges from the expected named DB (skips probe and forces `DATABASE_MISMATCH`)
- `databaseMeta.invalidJsonWarning`: non-null when `FIREBASE_SERVICE_ACCOUNT_JSON` fails JSON parsing or misses required fields (no secret leaked)
- `databaseMeta.invalidPrivateKeyWarning`: non-null when `private_key` / `FIREBASE_PRIVATE_KEY` fails PEM marker validation (no secret leaked)
- `databaseMeta.writeVerified`: strictly `false` on read-only health endpoint

## Live Rules & Indexes Posture

- **Live `firestore.rules`:** Preserved untouched (153 lines). **Not overwritten.**
- **`DRAFT_firestore.rules`:** Prepared separately covering payment, finance, billing, refund, and reconciliation collections; pending owner review & `G15` Emulator pass before any live deploy.
- **`database/firestore.indexes.json`:** Prepared separately; pending owner review & deployment.

## Action Needed to Clear `G16`

1. Set `FIREBASE_SERVICE_ACCOUNT_JSON` (or split vars) + `FIREBASE_DATABASE_ID` on Vercel.
2. Call `GET /api/health?probe=db` and verify `databaseState === "READ_VERIFIED"`.
3. Run an authenticated diagnostic write test on a non-commercial diagnostic path and verify read-back + cleanup.
