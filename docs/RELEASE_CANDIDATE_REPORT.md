# NEXO ONE — RELEASE CANDIDATE REPORT (V3.9.4)

- **Release Candidate**: `V3.9.4` (Mega Prompt 17 — Development Freeze)
- **Status**: **`IMPLEMENTED — BLOCKED_OWNER_ACTION`**
- **Official Domain**: `https://nexoone.asia/`
- **Vercel Fallback**: `https://nexo-one-drab.vercel.app/`
- **Firebase Project**: `lucky-etching-j3zd3`
- **Database ID**: `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`

## Summary of RC Progression

- **V3.9.2 (Mega 15)**: Pricing rule authorization, signed webhook event ID binding, explicit public search allowlists, pilot revenue helper isolation.
- **V3.9.3 (Mega 16)**: Removed raw `product.basePrice` and static `BUSINESS_SOLUTION_PACKAGES_10` runtime fallbacks; hardened webhook lease recovery and dead-lettering; added `CONFIGURED_NOT_VERIFIED` DB health state; removed local `public/assets/aistudio/`.
- **V3.9.4 (Mega 17)**: Made `expectedProvider` mandatory (fail-closed) on webhook verification; excluded pilot/demo/test commissions from commercial KPI aggregation; added canonical `/firebase.json` and missing `.env.example` keys; added 10-step Vietnamese Owner Setup checklist to `AdminSystemReadinessPage.tsx`; added `tests/v394-mega17.test.ts`.

## Release Locks

- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- `noindex, nofollow` active
- Serverless API count: `12 / 12`

## Open Owner Blockers

See `docs/GO_NO_GO_REPORT.md` and `docs/OWNER_ACTION_REQUIRED_VI.md` for live DB verification, Firestore Emulator run, Git asset check, and Vercel env setup.
