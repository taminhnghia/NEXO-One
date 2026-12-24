# NEXO ONE — ROLLBACK GUIDE (V3.9.9)

## 1. Emergency Payment Kill Switch (Fastest — Zero Redeploy Needed After Env Update)

Immediately set on Vercel Project Settings → Environment Variables and redeploy (or roll back):

```env
BUSINESS_MODE=precommercial
PAYMENT_ENABLED=false
LIVE_PAYMENT_ENABLED=false
PAYMENT_SANDBOX_ENABLED=false
AUTO_REFUND_ENABLED=false
REAL_PAYOUT_ENABLED=false
AUTO_SETTLEMENT_ENABLED=false
```

Because `server/envConfig.ts` enforces fail-closed behavior whenever `BUSINESS_MODE !== "commercial"`, live payment, refund, payout, and settlement flags immediately evaluate to `false`.

## 2. Vercel Deployment Rollback

1. Open Vercel Dashboard → Project `nexo-one` → **Deployments**.
2. Locate the last known healthy production deployment (e.g., V3.9.8 baseline or prior green V3.9.9 build).
3. Click **⋯ → Instant Rollback**.
4. Verify `GET /api/health` returns `200 OK` and `liveness: "healthy"`.

## 3. Firestore Rules & Database Safety

- Do **not** blindly overwrite live `firestore.rules` with draft rules without a passing `G15` Emulator run.
- If a future rules deployment causes `PERMISSION_DENIED` incidents, restore the prior rules revision from Firebase Console → Firestore Database → Rules → History (targeting named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`).
- Never delete ledger, webhook idempotency, or audit collections during rollback; mark disputed records for accounting reconciliation instead.

## 4. Credential Rotation

If any secret (`FIREBASE_PRIVATE_KEY`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `PAYOS_CHECKSUM_KEY`, `WEBHOOK_SIGNING_SECRET`) is suspected exposed:
1. Revoke/rotate at provider immediately.
2. Update Vercel Environment Variables and increment `PAYMENT_CONFIG_VERSION`.
3. Redeploy and confirm `GET /api/health?probe=db` reports zero warnings.
