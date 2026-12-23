# NEXO ONE V3.5 — MEGA 12 IMPLEMENTATION REPORT

- **Repository**: `taminhnghia/NEXO-One`
- **Baseline**: `507cbe0` (V3.1 → V3.5)
- **Official Website**: `https://nexoone.asia/`
- **Vercel Fallback**: `https://nexo-one-drab.vercel.app/`
- **Environment Locks**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
- **SEO Policy**: `noindex, nofollow` (`index.html`), `Disallow: /` (`public/robots.txt`)
- **Final Acceptance Status**: **`V3.5 IMPLEMENTED — ACCEPTANCE PENDING`**

## Summary of Implemented Changes

### V3.2 — Security & Fail-Closed Authorization (P0)
- `server/lib/authorization.ts`: Strictly fail-closed membership & permission checks (`hasActiveVerifiedOrgMembership`, `hasOrgPermission`, `getVerifiedActiveOrgIds`). Missing membership status, `revoked`, `suspended`, `invited` are denied. Zero cross-org role bleed (`ORG-01` manager cannot mutate `ORG-02` resources). Removed unverified `actor.organizationId` fallback and removed fabricated default `'employee'` role.
- `server/services/businessService.ts` & `server/services/opsService.ts`: Enforced per-org fail-closed permissions across leads, orders, quotes, tickets, and executive KPIs.
- `src/services/publicSearchProjection.ts` & `src/components/common/GlobalSearchModal.tsx`: Canonical public search projection excluding draft, archived, hidden, private, internal items and unapproved pricing (`CONTACT_FOR_QUOTE`), with availability/billing filters and PII-safe search history sanitization.
- Removed internal prompt attachment directory from `public/assets/aistudio/`.

### V3.3–V3.5 — Business Engine & Readiness
- `src/data/businessEngineV35.ts`:
  - Master data governance schema & idempotent dry-run migration planner (`V3.1->V3.5`).
  - Deterministic cross-sell/upsell recommendation rules (zero paid AI).
  - Consent-based Ecosystem Lead Handoff (`CONSENT_REQUIRED` / `MANUAL_HANDOFF`).
  - Integration webhook HMAC header contract.
  - Commission governance lifecycle locking `PAID` when `REAL_PAYOUT_ENABLED=false`.
  - Explainable Customer Health Score returning `INSUFFICIENT_DATA` when verified metrics are absent.
  - Work Order milestone evidence gate.
  - `OWNER_ENV_REQUIREMENTS_V35` env classification (`REQUIRED_NOW` / `OPTIONAL_NOW` / `COMMERCIAL_ONLY`).
- `src/pages/admin/AdminSystemReadinessPage.tsx`: Upgraded to **V3.5** with Owner Setup Wizard table (zero secret values exposed).
- `src/config/env.ts` & `server/envConfig.ts`: Version bumped to **`V3.5`**.

### Pure VI / EN / ZH / JP Localization
- `src/data/translations/index.ts`: Eliminated `...en` fallback spreads inside `zh` and `ja`; delivered 100% pure, idiomatic `vi`, `en`, `zh`, and `ja` dictionaries covering utility bar, main nav, mega menus, mobile nav drawer & bottom bar, all 3 hero banners, unified search strip, domain search bar, 8 superstore groups, all 9 collapsible homepage accordions, dual action cards, search modal, and footer.
- Updated `HeroBannerCarousel.tsx`, `HomePage.tsx`, `PublicLayout.tsx`, `MobilePublicNav.tsx`, and `GlobalSearchModal.tsx` to read strictly from `useDict(locale)`.

## Verification Status
- `tests/v35-mega12.test.ts`: Added regression coverage for fail-closed auth, public search privacy, pure 4-language parity, business engine rules, and Vercel safety locks.
- Serverless `/api/` file count: **12 / 12** (Vercel Hobby compliant).
- Live Firebase Admin SDK, live DNS/SSL for `nexoone.asia`, and live Firestore rules deployment remain **PENDING OWNER ACTION**.
