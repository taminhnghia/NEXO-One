# NEXO ONE V3.9.8 — Vercel Stability Checklist

- [x] API serverless function count within Vercel Hobby limit (`12 / 12` files under `api/`).
- [x] Payment operations multiplexed via `/api/ops.ts` (zero extra serverless functions added).
- [x] Temporary `public/assets/aistudio/` attachments removed from workspace and build output.
- [x] `tsc --noEmit` and `npm run build` pass cleanly.
- [x] `index.html` retains `noindex, nofollow`.
- [ ] **NOT_VERIFIED (`G17`)**: Live deployment status, commit SHA, SSL, deep links, and cold-start health probe on `https://nexoone.asia/` and `https://nexo-one-drab.vercel.app/`.
- [ ] **NOT_VERIFIED**: Live Firebase Admin connectivity via `GET /api/health?probe=db`.
