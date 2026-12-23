# NEXO ONE V3.0 — Feature Matrix

| Domain / Feature | Status | Evidence / Reference |
| --- | --- | --- |
| Public Website & Showcase (incl. SOCIVI, Mama Care, Ginseng, CUBIC, AGRI GROW) | `REAL_VERIFIED` | Vite build ok, 5 showcase images served HTTP 200 |
| Ecosystem Master Registry (incl. `nestra.asia`) | `REAL_VERIFIED` (Registry) | `src/data/ecosystemV2.ts`, `src/data/seeds/catalogSeed.ts` |
| Official Domain Config (`nexoone.asia` planned, `nexo-one-drab.vercel.app` live) | `IMPLEMENTED_NOT_VERIFIED` | DNS cutover intentionally deferred per Vercel-First policy |
| Unified Server Pricing Engine | `REAL_VERIFIED` (Unit) | `tests/v25-mega09.test.ts` |
| Centralized Org Security & RBAC | `REAL_VERIFIED` (Unit) | `server/lib/authorization.ts`, `tests/v30-mega10.test.ts` |
| Executive KPI Engine V3 (Org/Date/Currency/Partial/Refund/MRR) | `REAL_VERIFIED` (Unit) / `NOT_CONFIGURED` (Live Admin IAM) | `server/services/opsService.ts`, `tests/v30-mega10.test.ts` |
| Persistent Automation Outbox & Lease Claim (`WF001–WF020`) | `IMPLEMENTED_NOT_VERIFIED` (Live DB) / `REAL_VERIFIED` (Unit) | `automationEvents`, `internalTasks`, `AdminAutomationCenterPage.tsx` |
| External Automation Scheduler (Cron / T-30 / T-7 / 24h) | `NOT_CONFIGURED` | Honestly marked `not_configured`; manual batch trigger available |
| Affiliate Referral Verification & Commission Reversal | `REAL_VERIFIED` (Unit) / `NOT_CONFIGURED` (Live DB) | Rate-limited `/api/ops?action=verify_referral`, public metadata masked |
| Online Payments (VNPay / PayOS / Card) | `NOT_CONFIGURED` | Locked in `precommercial` mode |
| Automated Partner Payouts / Settlement | `BLOCKED` (Policy Lock) | `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false` |
| Transactional Email / SMS / Zalo ZNS | `NOT_CONFIGURED` | External channels locked in `precommercial` mode |
| Live Domain Registration (Registrar API) | `NOT_CONFIGURED` | RDAP/DoH availability check is live; purchase blocked |
| Public Asset Hygiene | `REAL_VERIFIED` | Internal prompt dumps removed from `public/assets/aistudio/` |
