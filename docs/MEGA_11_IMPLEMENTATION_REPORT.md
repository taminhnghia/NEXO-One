# MEGA 11 IMPLEMENTATION REPORT — NEXO ONE V3.1

**Status:** `V3.1 IMPLEMENTED — ACCEPTANCE PENDING`
**Baseline Commit:** `039f3b5` (V3.0 → V3.1)
**Official Domain:** `https://nexoone.asia`
**Vercel Fallback:** `https://nexo-one-drab.vercel.app`
**Environment Locks:** `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `noindex, nofollow`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`

## Summary of Implemented Changes
1. **Official Domain Synchronization**
   - Unified `OFFICIAL_SITE_URL` (`https://nexoone.asia`) and `VERCEL_FALLBACK_URL` (`https://nexo-one-drab.vercel.app`) across `src/config/env.ts` and `server/envConfig.ts`.
   - Added canonical link, `og:url`, `og:site_name`, absolute OG/Twitter image URLs, and `Organization` JSON-LD in `index.html` while strictly preserving `noindex, nofollow`.
   - Added precommercial `public/robots.txt` (`Disallow: /`) and launch-ready `public/sitemap.xml` targeting `https://nexoone.asia/`.
   - Updated customer-facing referral/store URL builders in Partner portals to use `buildOfficialUrl(...)` (`https://nexoone.asia/r/...` & `/p/...`).
   - Updated `server/oauthHelpers.ts` origin checks to accept `nexoone.asia`, `www.nexoone.asia`, Vercel fallback, and localhost without blind redirects.
2. **Compact Collapsible Homepage (Executive Superstore UX)**
   - Redesigned `src/pages/public/HomePage.tsx` with a compact hero, unified search bar, slim domain check bar, 8-group Digital Business Superstore grid, and 9 smooth collapsible accordion panels with a global Expand/Collapse All toggle.
   - Reduced initial vertical density dramatically while keeping every ecosystem product, package, industry, showcase, template, tool, methodology, and FAQ one click away.
3. **Security Hardening**
   - Replaced regex-only `sanitizeCmsHtml` in `src/utils/safeUrl.ts` with the maintained `xss` allowlist parser (isomorphic across Browser, Vite, Node, and Vercel serverless), blocking `<script>`, `<svg>`, `<math>`, `<iframe>`, `<style>`, inline event handlers, CSS expressions, entity-encoded dangerous protocols, and protocol-relative/backslash URL bypasses.
   - Upgraded `server/lib/auth.ts` and `server/lib/authorization.ts` with per-organization role isolation (`orgRoles`, `orgMembershipStatuses`, `resolveActorOrgRole`, `assertActiveOrgMembership`, `assertOrgRole`). Users holding `organization_admin` in `ORG-01` and `employee` in `ORG-02` cannot carry admin privileges into `ORG-02`; revoked/suspended memberships are rejected with `403 FORBIDDEN`.
4. **Superstore Architecture, Taxonomy, Packages & Ecosystem**
   - Created `src/data/superstoreV31.ts`: 8 solution groups, unified taxonomy types, 10 `CONTACT_FOR_QUOTE` business solution packages, showcase classifications (`CLIENT_PROJECT` / `INTERNAL_PRODUCT` / `CONCEPT_DEMO` / `DEVELOPMENT_PREVIEW`), service lifecycle transition rules (`canDisplayServiceAsActive`), and WF001–WF020 action classifications.
   - Added `BIZBOX` (`Coming Soon`, `publicWebsiteUrl: null`, `apiEndpointConfigured: false`, `ssoConnected: false`) to `src/data/ecosystemV2.ts`.
   - Added Vietnamese accent-insensitive & synonym search (`src/utils/vietnameseSearch.ts`) integrated into `GlobalSearchModal.tsx`.
5. **Admin Readiness Honesty**
   - Fixed `api/` count display in `AdminSystemReadinessPage.tsx` from `11 / 12` to `12 / 12 (At Limit)`.
   - Added V3.1 baseline info, official vs fallback domain display, and WF001–WF020 action classification panel.

## Honest Acceptance Gaps (Owner Action Required)
- Live DNS/SSL cutover for `nexoone.asia` and `www.nexoone.asia`: `BLOCKED_OWNER_ACTION`.
- Live Firebase Admin IAM credentials on Vercel & Emulator test before deploying `DRAFT_firestore.rules`: `BLOCKED_OWNER_ACTION`.
- Distributed rate limiting (Upstash Redis) & external providers (VNPay/PayOS/eInvoice/SMTP/Registrar): `NOT_CONFIGURED` / `DISABLED_BY_POLICY`.
