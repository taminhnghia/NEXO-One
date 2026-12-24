# NEXO ONE — FIRESTORE RULES TEST REPORT (V3.9.9 · Prompt 22B)

- **Gate `G15` (Firestore Emulator Rules):** **`BLOCKED`** locally (`JAVA=ABSENT` in build container — cannot run Emulator here)
- **Gate `G12` (GitHub Actions CI):** **`CONFIGURED_NOT_VERIFIED`** (previous Run `51564143582` / Job `159366395284` failed on `npm` cache mismatch; repaired for Bun `1.4.5`, awaiting remote rerun)
- **Live `firestore.rules`:** Untouched (not deployed or weakened in Prompt 22B)
- **Draft Rules (`DRAFT_firestore.rules`):** Present separately for payment/finance/reconciliation collections; pending owner review

## Latest Local Test Output (`bun run test:run`)

- Unit & behavioral suites: **288 passed (20 files)**.
- `tests/firestore.rules.test.ts`: **13 skipped (13)** because `FIRESTORE_EMULATOR_HOST` / Java 21 is absent locally.
- Non-skip guard test (`REQUIRE_FIRESTORE_EMULATOR=1 ./node_modules/.bin/vitest run tests/firestore.rules.test.ts`): **PASS (failed closed)** — refused to silently skip without emulator host.

## Named Database & Isolation Notes

- `firebase.json` targets named DB `ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`.
- In Prompt 22B, `tests/firestore.rules.test.ts` reads `process.env.GCLOUD_PROJECT || 'demo-nexo-one-rules'` so CI runs in an isolated `demo-*` offline emulator project while preserving `package.json` `test:rules` compatibility with `lucky-etching-j3zd3`.
- `@firebase/rules-unit-testing` v6 uploads the exact `firestore.rules` and `DRAFT_firestore.rules` strings into the isolated emulator rules endpoint for the test project.

## Coverage Defined in `tests/firestore.rules.test.ts` (13 Tests Total)

1. Live baseline: guest read/write denial, member own-profile isolation/no role escalation, admin marker protection (**3 tests**).
2. `DRAFT_firestore.rules` matrix: guest public/private catalog & CMS, customer order/quote ownership & no forged paid status, org membership & org-specific roles, revoked membership denial, cross-tenant isolation, published vs. private catalog, partner isolation & immutable audit logs, V3.9.5 payment/journal/refund/audit protection, V3.9.6 payment integrity collections, V3.9.7 `obligationReservations` & financial integrity isolation (**10 tests**).

## Repaired Free-Tier CI Command (`.github/workflows/ci.yml`)

```yaml
- name: Firestore Emulator rules tests (isolated, no production secrets)
  env:
    REQUIRE_FIRESTORE_EMULATOR: "1"
  run: npx --yes firebase-tools@15.39.0 emulators:exec --only firestore --project demo-nexo-one-rules "./node_modules/.bin/vitest run tests/firestore.rules.test.ts"
```

Do not mark `G15` as `PASSED` until real CI or local Java 21 logs confirm `13 passed (13)` with `0 skipped`.
