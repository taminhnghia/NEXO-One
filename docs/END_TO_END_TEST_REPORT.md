# NEXO ONE — END-TO-END TEST REPORT (V3.9.9 · Final Prompt 23)

- **External CI Verification (`G12` / `G15`):** GitHub Actions Run **`51568846413`**, Job **`159382227500`**, **`SUCCESS`** — **`301` total passed** (`288` unit/behavioral + `13` Firestore Emulator rules, exit `0`).
- **Local Container Regression (`2026-12-24`):** `bun install --frozen-lockfile --ignore-scripts` (`PASS`), `bun run typecheck` (`PASS`), `bun run test:run` (`288 passed | 13 skipped (301)` — `JAVA=ABSENT` locally), `API_FILES=12`, `ASSETS_CLEAN=OK`.
- **Live Browser & DB UAT:** **`NOT_VERIFIED`** / **`BLOCKED_OWNER_ACTION`** (no live Firebase Admin creds or external browser session in container).

## Journey Status Matrix

| Range | Scope | Unit / Mock / Emulator | Live Browser / Live DB |
| --- | --- | --- | --- |
| `J01`–`J09` | Homepage, domain lookup, catalog, configurator, builder, search, cart & approved pricing | `PASSED` (unit/mock) | `NOT_VERIFIED` (`G17`) |
| `J10`–`J15` | Auth, draft orders, quotes, account history, billing availability, support | `PASSED` (unit/mock; honest 503 when DB unset) | `NOT_VERIFIED` (`G16` / `G17`) |
| `A01`–`A15` | Super admin auth, RBAC, orgs, master data, pricing approval, quotes, orders, CRM, partners, commissions, finance, reconciliation, CMS, audit logs | `PASSED` (unit/emulator) | `NOT_VERIFIED` (`G16` / `G17`) |
| Partner & Affiliate | Registration, referral attribution, consent, commission calc, isolation, payouts locked `false` | `PASSED` (unit/emulator) | `NOT_VERIFIED` (`G16` / `G17`) |
| Payment Integrity | Canonical pricing, obligation ownership, orderCode map, idempotency, signed webhook, duplicate guard, atomic posting, journal, refund, reconciliation | `PASSED` (unit/mock) | `NOT_RUN` (`G18` — flags locked `false`) |
| Demo vs. Live Separation | Non-commercial/demo excluded from commercial KPIs (`excludedNonCommercialCount`) | `PASSED` (unit) | `NOT_VERIFIED` (`G16`) |
| Firestore Rules Matrix (13 tests) | Guest, customer ownership, org isolation, revoked membership, partner isolation, financial/refund/journal immutability | **`PASSED`** (CI Run `51568846413` · exit `0`) | `BLOCKED_OWNER_ACTION` (live deploy pending review) |

See **`docs/LIVE_ACCEPTANCE_EVIDENCE.md`** for the full Test ID evidence register.
