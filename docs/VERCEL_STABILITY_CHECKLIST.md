# NEXO ONE — VERCEL STABILITY CHECKLIST (V3.9.9)

- **Project URL:** `https://nexo-one-drab.vercel.app`
- **Custom Domain:** `https://nexoone.asia`
- **Live Verification Status (`G17`):** **`NOT_VERIFIED`** (external Vercel deployment & domain outside container)

## Confirmed Free-Tier / Hobby Constraints

- **Serverless Function Budget:** `12 / 12` files under `/api` (hard Vercel Hobby limit = 12; **do not add new `/api/*.ts` entry files**).
- **CI Runner Budget:** `.github/workflows/ci.yml` uses standard free-tier `ubuntu-latest` with Node 22 + Java 21 Temurin and zero paid add-ons.
- **Commercial Cost Assumptions:** Upgrading from Hobby to Vercel Pro, Firebase Blaze (IAM/backups), Sentry, Upstash Redis, email provider, e-invoice provider, and payment gateway fees are deferred until commercial launch approval.

## Pre-Pilot Verification Checklist (Owner)

- [ ] Confirm latest V3.9.9 commit deployed with green Vercel build log.
- [ ] Verify `GET https://nexo-one-drab.vercel.app/api/health` and `https://nexoone.asia/api/health` return `version: "V3.9.9"`, `businessMode: "precommercial"`.
- [ ] Verify `databaseState` is not `DATABASE_MISMATCH` and `invalidJsonWarning` / `invalidPrivateKeyWarning` are `null`.
- [ ] Confirm `SESSION_SECRET` and `ORDER_RECEIPT_SECRET` are configured on Vercel Production.
- [ ] Verify `X-Robots-Tag` / HTML meta keeps `noindex, nofollow`.
- [ ] Confirm `public/assets/aistudio` is excluded from deployed bundle.
- [ ] Verify HTTPS certificate & DNS redirect between `www.nexoone.asia` and `nexoone.asia`.
