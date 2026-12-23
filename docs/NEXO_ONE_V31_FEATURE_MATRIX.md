# NEXO ONE V3.1 FEATURE MATRIX

| Module | Status | Runtime Evidence | Notes |
|---|---|---|---|
| Official Domain Sync (`nexoone.asia`) | `READY` | Unit tests + `index.html` + `env.ts` | DNS/SSL cutover `BLOCKED_OWNER_ACTION` |
| Compact Collapsible Homepage | `READY` | `HomePage.tsx` | 8 superstore groups + 9 expandable accordions |
| Digital Business Superstore (8 groups) | `READY` | `src/data/superstoreV31.ts` | Maps to existing routes; no duplicate apps |
| 10 Solution Packages (`CONTACT_FOR_QUOTE`) | `READY` | Unit tests + `HomePage.tsx` | Zero unapproved prices |
| Ecosystem Master Registry (14 entries incl. `BIZBOX`) | `READY` | `src/data/ecosystemV2.ts` | Zero fake API/SSO claims |
| Digital Showcase Classification | `READY` | `HomePage.tsx` + `PortfolioPage` | `CLIENT_PROJECT` / `INTERNAL_PRODUCT` labels |
| Vietnamese Accent-Insensitive Search | `READY` | `src/utils/vietnameseSearch.ts` + `GlobalSearchModal` | Zero paid AI dependency |
| CMS Allowlist HTML Sanitizer (`xss`) | `READY` | `src/utils/safeUrl.ts` + unit tests | Blocks script/svg/math/iframe/style/encoded URLs |
| Multi-Org Per-Org Role Isolation | `READY` | `server/lib/auth.ts` + `authorization.ts` + tests | Blocks role bleed & revoked/suspended memberships |
| Automation WF001–WF020 Classification | `READY` | `superstoreV31.ts` + `AdminSystemReadinessPage` | External & financial actions locked in precommercial |
| Vercel Hobby Serverless Limit (`12/12`) | `AT_LIMIT` | `find api` + tests | Do not add files under `/api/` |
| Live Firebase Admin IAM & Rules Deploy | `BLOCKED_OWNER_ACTION` | Needs Vercel secrets & Emulator test | Live `firestore.rules` untouched |
| Distributed Rate Limit (Upstash Redis) | `NOT_CONFIGURED` | In-memory fallback active | Recommended before public launch |
