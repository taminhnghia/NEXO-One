# NEXO ONE V3.0 — Organization Isolation & Automation Execution Report

## A. Organization Isolation
- `server/lib/auth.ts` loads `organizationMemberships` and `partnerMemberships` directly from server Firestore.
- `server/lib/authorization.ts` enforces:
  - Active authenticated status (`disabled` / `suspended` → `403`).
  - `resolveScopedOrganizationId()` prevents non-global users from switching to another `organizationId`.
  - `assertResourceAccess()` checks org boundary, owner UID, assigned staff UID, and partner membership on Leads, Orders, Quotes, and Support Tickets.
  - Quote → Order conversion propagates `organizationId`.

## B. Persistent Automation Execution Engine
- Lifecycle stages explicitly separated:
  - `TEMPLATE` (`AUTOMATION_WORKFLOW_TEMPLATES_20` — `WF001`–`WF020`)
  - `CONFIGURED_RULE` (`automationRules` + `automationVersions`)
  - `PENDING_EVENT` (`automationEvents` written inside business Firestore transactions)
  - `RUNNING_EXECUTION` (transactional lease claim with `leaseOwner` & `leaseExpiresAt`)
  - `COMPLETED_ACTION` (`internalTasks`, `notifications`, `onboardingChecklists` written BEFORE marking completed)
- Failure handling: bounded exponential backoff (`computeRetryBackoffMs`), expired lease reclamation (`canClaimExecutionLease`), recursion depth guard (`depth >= maxDepth` → `DEAD_LETTER`), dead-letter escalation (`automationFailures`), and authorized manual replay (`POST /api/ops?action=automation_replay`).
- Manual batch runner: `POST /api/ops?action=automation_run` (batch capped at 20). External scheduler honestly marked `not_configured`.
