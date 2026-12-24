# NEXO ONE V3.9.8 — Rollback Guide

## Immediate Payment Kill-Switch (No Redeploy Required Beyond Env Update)
1. Set on Vercel Environment Variables and redeploy:
   - `PAYMENT_ENABLED=false`
   - `LIVE_PAYMENT_ENABLED=false`
   - `PAYMENT_SANDBOX_ENABLED=false`
   - `AUTO_REFUND_ENABLED=false`
   - `REAL_PAYOUT_ENABLED=false`
   - `AUTO_SETTLEMENT_ENABLED=false`
   - `BUSINESS_MODE=precommercial`
2. Verify via `GET /api/health` that runtime returns `businessMode: "precommercial"` and all payment flags are locked `false`.

## Code & Deployment Rollback
- In Vercel Dashboard > Deployments, promote the last known healthy deployment (`2decbdf483b305ae993c88f015519c25cc50087b` / V3.9.7 or earlier verified build) using **Instant Rollback**.

## Firestore Rules Rollback
- Keep a versioned copy of the previously deployed `firestore.rules` before deploying any draft rules.
- If a rules deployment blocks legitimate access, restore the previous `firestore.rules` immediately in Firebase Console (`Rules > History`) targeting database `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.

## Financial Data Safety
- Never delete `paymentTransactions`, `financialAuditLogs`, `journalEntries`, or `refundTransactions`. Use corrective reversal entries only after maker-checker reconciliation.
