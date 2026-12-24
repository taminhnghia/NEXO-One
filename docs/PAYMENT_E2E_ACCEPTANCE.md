# NEXO ONE — PAYMENT E2E ACCEPTANCE (V3.9.9)

- **Overall Status:** **`IMPLEMENTED - LIVE_ACCEPTANCE_PENDING`**
- **Safety Posture:** `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`

## Automated Acceptance Coverage (Unit / Mocked Service Level)

- Fail-closed checkout blocking in `precommercial` mode (`demo_sim` rejected, honest 503 when gateway/DB unconfigured).
- PayOS 4-key merchant identity enforcement (no `payos_default` or `COMPANY_BANK_ACCOUNT` fallback).
- Live webhook signature check + `expectedMerchantAccountNumber` mismatch rejection (`MERCHANT_MISMATCH`).
- Idempotent webhook event handling & atomic read-before-write transaction guards.
- Refund evidence lifecycle and maker-checker approval validation.
- Reconciliation posting determinism (SHA-256 posting IDs) and strict minor-unit arithmetic.

## Live Provider E2E Acceptance (`G18`)

| Scenario | Environment | Status |
| --- | --- | --- |
| Live checkout creation with real merchant | Production/Sandbox | `NOT_RUN` |
| Real signed webhook delivery & retry idempotency | Production/Sandbox | `NOT_RUN` |
| Partial/full refund settlement with provider proof | Production/Sandbox | `NOT_RUN` |
| Bank statement reconciliation against live settlement | Production/Sandbox | `NOT_RUN` |

Live acceptance remains blocked until owner completes Steps 12–15 (`G18`).
