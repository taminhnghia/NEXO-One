# NEXO ONE — END-TO-END TEST REPORT (V3.9.9)

- **Automated Test Run (`npm run test:run`):** `20 passed | 1 skipped (21)` files · **`288 passed | 13 skipped (301)`** tests
- **Container Limitations:** `JAVA=ABSENT` (`G15: BLOCKED`), no live Firebase Admin credentials (`G16: NOT_RUN`), no live Vercel/merchant access (`G17`–`G18: NOT_VERIFIED`).

## User & Operations Journeys (`U01`–`U20`)

| ID | Journey | Unit / Mock Status | Live / Real Status |
| --- | --- | --- | --- |
| `U01` | Guest visits landing/pricing & checks `noindex` | `PASS` | `NOT_RUN` (`G17`) |
| `U02` | Public domain availability lookup | `PASS` | `NOT_RUN` (`G17`) |
| `U03` | Guest contact form rejects honeypot & DB-less 503 honesty | `PASS` | `NOT_RUN` (`G16`) |
| `U04` | Customer sign-in & session cookie / ID token check | `PASS` | `NOT_RUN` (`G16`/`G17`) |
| `U05` | Protected API denies unauthenticated access (401) | `PASS` | `NOT_RUN` (`G17`) |
| `U06` | Order draft creation blocks fake `demo_sim` payment | `PASS` | `NOT_RUN` (`G16`) |
| `U07` | Order receipt signing rejects missing secret cleanly | `PASS` | `NOT_RUN` (`G17`) |
| `U08` | Customer billing center shows locked payment flags | `PASS` | `NOT_RUN` (`G17`) |
| `U09` | PayOS rejects missing `PAYOS_MERCHANT_ACCOUNT_NUMBER` | `PASS` | `NOT_RUN` (`G18`) |
| `U10` | PayOS webhook rejects `MERCHANT_MISMATCH` in live mode | `PASS` | `NOT_RUN` (`G18`) |
| `U11` | Duplicate webhook delivery handled idempotently | `PASS` | `NOT_RUN` (`G18`) |
| `U12` | Manual refund requires evidence & maker-checker | `PASS` | `NOT_RUN` (`G16`/`G18`) |
| `U13` | Reconciliation deterministic posting IDs (SHA-256) | `PASS` | `NOT_RUN` (`G16`) |
| `U14` | Non-commercial commission/payable KPI exclusion | `PASS` | `NOT_RUN` (`G16`) |
| `U15` | Org isolation & revoked membership rules | `BLOCKED` (Emulator) | `NOT_RUN` (`G15`) |
| `U16` | Partner portal read/commission scope boundaries | `PASS` | `NOT_RUN` (`G16`) |
| `U17` | Admin health detects `DATABASE_MISMATCH` safely | `PASS` | `NOT_RUN` (`G16`) |
| `U18` | Invalid Firebase Admin JSON/PEM leaks zero secrets | `PASS` | `NOT_RUN` (`G16`) |
| `U19` | Admin 18-step Owner Setup Wizard renders accurately | `PASS` (build/typecheck) | `NOT_RUN` (`G17`) |
| `U20` | Live commercial payment, payout & e-invoice flow | `BLOCKED` (flags locked) | `NOT_RUN` (`G18`) |
