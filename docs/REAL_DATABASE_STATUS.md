# NEXO ONE V3.9.8 — Real Database Status

- **Firebase Project**: `lucky-etching-j3zd3` (matches `firebase-applet-config.json` and `package.json`)
- **Named Firestore Database**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` (matches `firebase.json` and `firebase-applet-config.json`)
- **Current Runtime State in Container**: `NOT_CONFIGURED`
- **`readVerified`**: `false`
- **`writeVerified`**: `false`
- **Reason**: Server-side Firebase Admin credentials (`FIREBASE_SERVICE_ACCOUNT_JSON` or split `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`) are not present in this environment.
- **Required Owner Check**: After configuring Admin credentials on Vercel, call `GET /api/health?probe=db` and verify `databaseState` transitions honestly from `CONFIGURED_NOT_VERIFIED` to `READ_VERIFIED` (write verification requires explicit owner-approved pilot write acceptance).
