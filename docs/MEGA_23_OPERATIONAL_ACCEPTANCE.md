# NEXO ONE — MEGA PROMPT 23: OPERATIONAL ACCEPTANCE REPORT (V3.9.9)

- **Repository:** `https://github.com/taminhnghia/NEXO-One.git`
- **Baseline Commit:** `bb943cf2c2fe89a11380fddb7fd7783148b3374d`
- **Version:** `V3.9.9` (`package.json` `version: 3.9.9` · Development Freeze)
- **Mode:** `APP_ENV=production` · `BUSINESS_MODE=precommercial`
- **Official Domain:** `https://nexoone.asia`
- **Vercel Deployment:** `https://nexo-one-drab.vercel.app`
- **Firebase Project:** `lucky-etching-j3zd3`
- **Named Firestore Database:** `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- **Final Honest Designation:** **`IMPLEMENTED - BLOCKED_OWNER_ACTION`**

---

## 1. Verified External CI & Emulator Evidence

| Item | Evidence | Status |
| --- | --- | --- |
| GitHub Actions Run | Run ID `51568846413` · Job ID `159382227500` | **`PASSED`** (`SUCCESS`) |
| Package Manager | Bun `1.4.5` · `bun.lock` (`--frozen-lockfile`) | **`PASSED`** |
| Node / Java | Node.js `22` · Java `21` Temurin | **`PASSED`** |
| TypeScript & Build | `bun run typecheck` · `bun run build` | **`PASSED`** |
| Unit & Behavioral Tests | `288 passed` | **`PASSED`** |
| Firestore Emulator Rules | `13 passed` (exit code `0`) | **`PASSED`** *(Emulator only — NOT live deployment)* |
| Combined Test Total | **`301 passed`** across both CI stages | **`PASSED`** |
| Vercel Commit Status | `SUCCESS` *(deploy success only — not live UAT)* | **`PASSED`** (deploy) / **`NOT_VERIFIED`** (UAT) |

---

## 2. Gate Matrix (`G12`, `G15`–`G18`)

| Gate | Requirement | Status | Basis / Remaining Action |
| --- | --- | --- | --- |
| **`G12`** | Free-tier GitHub Actions CI | **`PASSED`** | External Run `51568846413` / Job `159382227500` (`SUCCESS`) |
| **`G15`** | Firestore Emulator Security Rules | **`PASSED`** | `13/13` passed, exit code `0` *(Emulator only; live rules not yet deployed)* |
| **`G16`** | Live Named Firestore DB Acceptance | **`BLOCKED_OWNER_ACTION`** | All Firebase Admin env vars are `UNSET` in runtime container; owner must configure credentials on Vercel, verify `GET /api/health?probe=db` = `READ_VERIFIED`, and approve isolated diagnostic write. |
| **`G17`** | Live Vercel & Domain Functional Acceptance | **`NOT_VERIFIED`** | Vercel commit status is `SUCCESS`, but browser UAT (`J01`–`J15`, `A01`–`A15`) on live `nexo-one-drab.vercel.app` and `nexoone.asia` has not been executed from this container. |
| **`G18`** | Live Merchant / PayOS & Commercial Acceptance | **`BLOCKED_OWNER_ACTION`** | PayOS 4 keys, bank account, webhook registration, e-invoice/VAT, legal compliance, and owner approval remain pending; all 6 payment flags locked `false`. |

---

## 3. Rules & Indexes Deployment Plan (Live Approval Required)

- **Source files compared:** `firebase.json` (targets named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`), `DRAFT_firestore.rules` (passed 10/10 emulator matrix tests), `database/firestore.indexes.json` (composite indexes for orders, quotes, tickets, leads, subscriptions, memberships, payment intents/transactions, receivables, refunds, journals, and audit logs).
- **Pre-deploy backup:** Export current live `firestore.rules` text from Firebase Console (`lucky-etching-j3zd3` → Firestore → Rules → History) and note active revision ID.
- **Rules deployment (only after owner approval):** Diff `firestore.rules` vs `DRAFT_firestore.rules`, replace only after sign-off, then run `firebase deploy --only firestore:rules --project lucky-etching-j3zd3`.
- **Index deployment (only after owner approval):** Run `firebase deploy --only firestore:indexes --project lucky-etching-j3zd3` and wait for every composite index to reach `Enabled`.
- **Rollback:** Restore prior Rules revision from Firebase Console History; never delete ledger, webhook idempotency, or audit collections.
- **Post-deploy check:** Verify guest read denials, customer own-order reads, admin read-only audit/journal enforcement, and `GET /api/health?probe=db`.

---

## 4. Owner Setup Center Upgrade (`AdminSystemReadinessPage.tsx`)

Enhanced the existing readiness page without redesigning or adding new modules:
- Consumes live `/api/health` payload (`databaseState`, `databaseMeta` mismatch/JSON/PEM warnings — zero secrets).
- Updated `STEP 07` (`Firestore Emulator G15`) to **`PASSED`** citing Run `51568846413` / Job `159382227500`.
- Updated `STEP 03` / `05` / `08` / `10` / `12` / `13` / `17` / `18` to honest **`BLOCKED_OWNER_ACTION`** statuses where owner credentials/approval are required.
- Added unified **Checklist A–K** (Firebase Admin, Firebase Auth, Named DB, Rules & Indexes, Session/Receipt Secrets, Official Domain, Vercel Env, PayOS Merchant, Company Bank Account, Email Service, Commercial Approval) with console links, verification methods, and zero browser-side secret storage.

---

## 5. PayOS Configuration Alignment (`server/services/paymentProviders.ts`)

Verified against actual adapter and official payOS documentation (`https://payos.vn/docs/api/`):
- **Production host only:** `https://api-merchant.payos.vn` (`POST /v2/payment-requests`). **payOS has no official sandbox endpoint**; adapter fails closed outside live mode.
- **Required env vars (all 4 mandatory, zero fallback):** `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`.
- **Auth & signing:** Headers `x-client-id`, `x-api-key`; `HMAC_SHA256` signature over alphabetically sorted `key=value` pairs joined by `&` using `PAYOS_CHECKSUM_KEY`.
- **Webhook endpoint:** `POST /api/ops?action=payment_webhook&provider=payos`. Live verification checks `data.accountNumber === PAYOS_MERCHANT_ACCOUNT_NUMBER` (`MERCHANT_MISMATCH` fail-closed).

---

## 6. Preserved Safety Locks & Freeze

- Version `V3.9.9` (`3.9.9`), Bun `1.4.5` (`bun.lock`), `12 / 12` `/api` functions, `noindex, nofollow`.
- `APP_ENV=production`, `BUSINESS_MODE=precommercial`.
- `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
- Live `firestore.rules` and DNS untouched; zero secrets printed or stored client-side.
