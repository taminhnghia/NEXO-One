# FIREBASE ADMIN SDK SETUP (NEXO ONE V1.1)

## Environment Variables (Server-side ONLY)
Supply either:
1. `FIREBASE_SERVICE_ACCOUNT_JSON` (full JSON string from a user-owned Firebase project), **OR**
2. Split env vars:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_DATABASE_ID` (defaults to `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` when reading `firebase-applet-config.json`)
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY` (keep `\n` escaped in Vercel env UI)

## Starter Tier Limitation
On Google-hosted AI Studio Starter Tier projects (`lucky-etching-j3zd3`), server-side `firebase-admin` Firestore reads/writes cannot receive IAM grants until the project is upgraded to user-owned Cloud billing. ID token verification (`verifyIdToken`) works without IAM. When service-account credentials are absent, NEXO ONE server APIs explicitly return HTTP `503 SERVER_DB_NOT_CONFIGURED` instead of simulating persistence.
