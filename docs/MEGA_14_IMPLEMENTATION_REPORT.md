# NEXO ONE V3.9.1 — MEGA 14 IMPLEMENTATION REPORT

- **Repository**: `taminhnghia/NEXO-One`
- **Target Version**: **`V3.9.1`**
- **Official Domain**: `https://nexoone.asia/`
- **Vercel Fallback**: `https://nexo-one-drab.vercel.app/`
- **Commercial Locks**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
- **SEO Policy**: `noindex, nofollow` (`index.html`), `Disallow: /` (`public/robots.txt`)
- **Serverless Function Budget**: **`12 / 12`** `/api/` files (Vercel Hobby compliant)
- **Final Acceptance Status**: **`IMPLEMENTED — LIVE ACCEPTANCE PENDING`**

## 1. Confirmed Implementations (V3.9.1)

### Phase A — Canonical Pricing & Real Webhook Security
- **`server/services/pricingService.ts`**:
  - Connected `resolveWinningPriceRule` from `pricingV2.ts` directly inside `computePricingFromCatalogRecords`.
  - Removed silent fallback to legacy `raw.basePrice` inside `calculateAuthoritativeOrderPricing` (`unitPrice` must come from approved explicit field or winning `priceRules` entry).
  - Enforced strict currency handling (no silent fallback to `'VND'` when missing on raw DB record).
- **`server/lib/webhookSecurity.ts`** (NEW reusable server library, 0 extra `/api/` routes):
  - Implemented real **HMAC-SHA256** verification (`crypto.createHmac('sha256', secret)`) over `${timestamp}.${rawBody}`.
  - Implemented **timing-safe comparison** (`crypto.timingSafeEqual`).
  - Rejects missing/short server secrets, malformed/arbitrary `sha256=` signatures, modified request bodies, and timestamps outside the replay window.
  - Added `claimWebhookIdempotency(db, ...)` using a Firestore transaction over SHA-256-hashed idempotency keys (`webhookIdempotency` collection).

### Phase B — Database Health Honesty & Canonical Environment Schema
- **`server/handlers/health.ts`**:
  - Reports truthful `databaseState`: `NOT_CONFIGURED` | `CONFIGURED` | `CONNECTED` | `READ_VERIFIED` | `PERMISSION_DENIED`.
  - Supports non-mutating live read check via `GET /api/health?probe=db` without exposing secret values.
- **`docs/OWNER_ACTION_REQUIRED_VI.md`**:
  - Fixed outdated `V3.5` / `FIREBASE_SERVICE_ACCOUNT_KEY` instructions to exact `V3.9.1` schema (`FIREBASE_SERVICE_ACCOUNT_JSON` or `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`).

### Ecosystem Update — BIZBOX Live URL
- **`src/data/ecosystemV2.ts` (`INT-ECO-14`)**:
  - Updated **BIZBOX** with owner-provided live URL **`https://bizbox-nine.vercel.app/`** (`status: 'External Link'`, `integrationMode: 'external_redirect'`, `healthCheckStatus: 'manual_review'`).
  - Preserved strict truthfulness: `apiEndpointConfigured: false`, `ssoConnected: false`.
- **`src/data/businessEngineV35.ts`**:
  - Updated cross-sell recommendation label for `bizbox` from `BIZBOX (Coming Soon)` to `BIZBOX`.

### Version & Readiness Center Sync
- Bumped `src/config/env.ts` and `server/envConfig.ts` to **`V3.9.1`**.
- Updated `src/pages/admin/AdminSystemReadinessPage.tsx` to display **`V3.9.1`** and truthful `IMPLEMENTED — LIVE ACCEPTANCE PENDING` status.

## 2. Verification Evidence & Honest Limitations
- Regression tests added in `tests/v391-mega14.test.ts` covering:
  - Real HMAC-SHA256 valid signature, arbitrary `sha256=` rejection, modified body rejection, stale timestamp rejection, missing secret rejection.
  - Canonical server pricing rejecting unapproved `priceRules` and missing currency.
  - BIZBOX live URL (`https://bizbox-nine.vercel.app/`) with zero fake API/SSO claims.
  - Version sync (`V3.9.1`) and Vercel `/api/` <= 12 budget.
- **Pending Owner Verification (Live Infrastructure)**:
  - Live Firebase Admin SDK credentials & IAM permissions (`GET /api/health?probe=db` → `READ_VERIFIED`).
  - Firebase Emulator & live approval for `firestore.rules`.
  - Live Vercel production deployment check & `nexoone.asia` DNS/SSL verification.
  - `public/assets/aistudio/` contains session chat attachments (should be cleaned before public repo release).
