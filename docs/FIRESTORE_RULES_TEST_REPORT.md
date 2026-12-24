# NEXO ONE — FIRESTORE RULES TEST REPORT (V3.9.9 · Final Prompt 23)

- **Gate `G12` (GitHub Actions CI):** **`PASSED`** (Run `51568846413` · Job `159382227500` · `SUCCESS`)
- **Gate `G15` (Firestore Emulator Rules):** **`PASSED`** (`13/13` passed, exit code `0`, isolated emulator project `demo-nexo-one-rules`)
- **Live Rules Deployment (`G16-D`):** **`BLOCKED_OWNER_ACTION`** — **Emulator verification is NOT live Firestore rules deployment.** Live `firestore.rules` remains untouched until owner reviews diff and explicitly approves deployment.

## Verified External Evidence (GitHub Actions Run `51568846413`)

- **Job:** `159382227500` (`ubuntu-latest`, Bun `1.4.5`, Node.js `22`, Java `21` Temurin, `firebase-tools@15.39.0`)
- **Combined tests:** **`301 passed`** (`288` unit/behavioral + `13` Firestore Emulator rules, `0` skipped)
- **Emulator script exit code:** `0` (`REQUIRE_FIRESTORE_EMULATOR=1` enforced)

## Target Database & Deployment Plan

- **Firebase Project:** `lucky-etching-j3zd3`
- **Named Firestore Database:** `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` (`firebase.json`)
- **Draft Rules:** `DRAFT_firestore.rules` (covers customer ownership, org isolation, revoked memberships, partner isolation, payment/refund/journal/audit immutability, `obligationReservations`)
- **Composite Indexes:** `database/firestore.indexes.json`
- **Backup before deploy:** Export current live rules text & note revision ID in Firebase Console History.
- **Deploy (only after explicit owner approval):**
  ```bash
  firebase deploy --only firestore:rules --project lucky-etching-j3zd3
  firebase deploy --only firestore:indexes --project lucky-etching-j3zd3
  ```
- **Rollback:** Restore prior revision from Firebase Console → Firestore → Rules → History; never delete ledger/audit/idempotency collections.
- **Local container note:** `JAVA=ABSENT` in build container, so local `bun run test:run` skips the 13 emulator tests while external CI Run `51568846413` executed and passed all 13.
