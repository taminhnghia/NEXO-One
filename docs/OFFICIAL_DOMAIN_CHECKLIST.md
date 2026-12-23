# OFFICIAL DOMAIN CHECKLIST — `nexoone.asia`

- **Official Site URL:** `https://nexoone.asia`
- **Vercel Fallback URL:** `https://nexo-one-drab.vercel.app`
- **Indexing Policy:** `noindex, nofollow` (locked until owner approves public launch)

| Item | Status | Evidence / Owner Action |
|---|---|---|
| `src/config/env.ts` & `server/envConfig.ts` domain constants | `READY` | `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL`, `buildOfficialUrl()` |
| `index.html` canonical, `og:url`, `Organization` JSON-LD | `READY` | Points to `https://nexoone.asia/`; keeps `noindex, nofollow` |
| `public/robots.txt` | `READY` | `Disallow: /` during precommercial phase |
| `public/sitemap.xml` | `READY` | Launch-ready URLs using `https://nexoone.asia/` |
| Partner referral & Mini Store share links | `READY` | Uses `buildOfficialUrl(...)` (no hardcoded Vercel URL) |
| Server OAuth origin checks (`server/oauthHelpers.ts`) | `READY` | Accepts `nexoone.asia`, `www.nexoone.asia`, Vercel fallback, localhost |
| DNS A/CNAME records & TLS certificate for `nexoone.asia` | `BLOCKED_OWNER_ACTION` | Owner must verify in registrar & Vercel Domains panel |
| `www.nexoone.asia` → apex redirect | `NOT_VERIFIED` | Enable ONLY after DNS + SSL verified to avoid redirect loops |
| Firebase Authorized Domains (`nexoone.asia`) | `BLOCKED_OWNER_ACTION` | Add in Firebase Console → Authentication → Settings |
| Google / Facebook OAuth Redirect URIs | `BLOCKED_OWNER_ACTION` | Register `https://nexoone.asia/auth/callback` in provider consoles |
