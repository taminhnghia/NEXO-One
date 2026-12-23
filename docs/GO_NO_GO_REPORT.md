# NEXO ONE — GO / NO-GO REPORT (V3.9.4 · MINI PROMPT 17B)

- **Decision**: **`NO-GO FOR PILOT_READY / IMPLEMENTED — BLOCKED_OWNER_ACTION`**
- **Commercial Launch Decision**: **`NO-GO` (Pre-Commercial Lock Active)**
- **Version**: `V3.9.4` (Baseline cited: `d01544e`)
- **Target Project**: `lucky-etching-j3zd3` / `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`

| Gate | Status | Evidence / Blocker |
| --- | --- | --- |
| `package.json` sync (`nexo-one`, `3.9.4`, `test:rules`, `@firebase/rules-unit-testing`) | **PASS** | Verified in `package.json` and `tests/v394-mega17.test.ts` |
| `firebase.json` targets named Firestore DB | **PASS** | Matches `firebase-applet-config.json` DB ID `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3` |
| Webhook provider identity enforcement (zero `external_webhook` fallback) | **PASS** | `verifyWebhookSignatureAndEnvelope`, `buildNamespacedWebhookKey`, `claimWebhookIdempotency`, and `replayDeadLetterWebhook` fail closed |
| Executable Firestore Emulator security test suite implemented | **PASS** | `tests/firestore.rules.test.ts` covers all 9 required areas across `firestore.rules` & `DRAFT_firestore.rules` |
| Firestore Emulator execution (`npm run test:rules`) | **BLOCKED** | Java runtime unavailable in container (`which java` empty); tests skipped honestly in `test:run` |
| Typecheck (`npm run typecheck`), build (`npm run build`), unit tests (`npm run test:run`) | **PASS** | Executed in Mini 17B verification step |
| Policy locks (`precommercial`, `noindex, nofollow`, `/api/` <= 12) | **PASS** | No new business modules, endpoints, or live deploys added |
| Live Firestore read/write & Vercel runtime acceptance | **NOT_RUN / NOT_VERIFIED** | Missing `FIREBASE_SERVICE_ACCOUNT_JSON`, `.git`, and live Vercel access in container |
| Commercial gates (Payment, E-Invoice, Registrar, Legal) | **LOCKED** | Intentionally disabled (`REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`) |

## Required Actions Before Re-evaluating Go/No-Go

1. Run `npm run test:rules` on a machine/CI with Java >= 17 and verify both `firestore.rules` and `DRAFT_firestore.rules` suites pass before any live rules deployment.
2. Configure server-only secrets (`FIREBASE_SERVICE_ACCOUNT_JSON`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`) in Vercel.
3. Verify `git ls-files public/assets/aistudio` is empty locally.
4. Verify `/api/health?probe=db` on `https://nexoone.asia/` and `https://nexo-one-drab.vercel.app/`.
5. Publish real approved pricing rules and `solutionPackages` in Firestore and validate internal pilot isolation.

## Mega Prompt 18 (`V3.9.5` — Unified Payment, Finance & Reconciliation)
- **Payment Release Status**: **`IMPLEMENTED - PAYMENT ACCEPTANCE PENDING`** (**`NO-GO` for live payments/payouts**)
- **Feature Flags Locked**: `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
- **API Budget**: Strictly **`12 / 12`** (payment actions multiplexed in `/api/ops.ts`).
- **Live Rules**: Untouched (`DRAFT_firestore.rules` Section 21 pending local Java emulator test via `npm run test:rules`).
- **Merchant Verification**: `NOT_RUN` — requires owner payOS / bank onboarding and signed sandbox webhook verification.

