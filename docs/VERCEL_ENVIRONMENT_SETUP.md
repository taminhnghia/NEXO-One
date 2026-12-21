# VERCEL ENVIRONMENT SETUP (NEXO ONE V1.1)

## Required Pre-Commercial Env Vars
```
APP_ENV=production
BUSINESS_MODE=precommercial
APP_URL=https://nexo-one-drab.vercel.app
VITE_APP_ENV=production
VITE_BUSINESS_MODE=precommercial
VITE_APP_URL=https://nexo-one-drab.vercel.app
```

## Optional Real-DB Server Env Vars
See `docs/FIREBASE_ADMIN_SETUP.md`. Do NOT commit keys to Git.

## Hobby Plan Serverless Function Count Notice
`/api/` currently contains **13** files:
- `api/health.ts`
- `api/config/public.ts`
- `api/domain-check.ts`
- `api/contact.ts`
- `api/leads.ts`
- `api/quotes.ts`
- `api/orders.ts`
- `api/tickets.ts`
- `api/ai/recommend.ts`
- `api/auth/callback.ts`
- `api/auth/facebook/status.ts`
- `api/auth/facebook/url.ts`
- `api/auth/facebook/logout.ts`

Vercel Hobby limits deployments to **12 Serverless Functions**. If Hobby rejects the deploy, consolidate the 3 `api/auth/facebook/*.ts` endpoints into one handler or upgrade to Vercel Pro.
