# NEXO ONE V3.0 — Automation Execution Report

- **Templates:** 20 unique workflows (`WF001`–`WF020`), versioned (`version: 2`).
- **Execution Architecture:** `BUSINESS EVENT → automationEvents (outbox) → Rule matching → Atomic lease claim (leaseOwner, leaseExpiresAt) → Internal Action Handler → Result Validation → automationExecutions`.
- **Internal Action Handlers:** `lead.created`, `lead.assigned`, `lead.qualified`, `quote.created`, `order.created`, `order.confirmed`, `order.fulfilled`, `ticket.created`, `ticket.sla_risk`, `subscription.renewal_30d`, `subscription.renewal_due`, `partner.application_created`, `data_quality.issue_found`, `referral.self_flag`.
- **Resilience:** Bounded exponential retry (`computeRetryBackoffMs`), expired lease reclaim (`canClaimExecutionLease`), recursion depth cap (`depth >= maxDepth`), idempotency key deduplication (`${workflowCode}:${eventId}`), dead-letter queue (`automationFailures`), and authorized manual replay (`POST /api/ops?action=automation_replay`).
- **Scheduler Status:** `not_configured` (no fake `setInterval` inside Vercel Serverless). Admins trigger bounded batches manually via `POST /api/ops?action=automation_run` (max 20 events).
- **Pre-commercial Safety:** External channels (`WF008`, `WF013`, `WF015`) and financial settlement/payout (`WF016`, `WF017`) remain hard-locked (`SKIPPED` / `409 POLICY_LOCKED`).
