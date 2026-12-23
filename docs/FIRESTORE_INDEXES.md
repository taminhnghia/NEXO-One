# NEXO ONE V3.0 — Firestore Indexes Reference

Source of truth: `database/firestore.indexes.json` (total **26** composite indexes).

Key V3.0 additions:
- `automationEvents`: `(status ASC, createdAt DESC)` — manual/scheduled outbox batch runner.
- `internalTasks`: `(organizationId ASC, status ASC, createdAt DESC)` — org-scoped task queues.
- `organizationMemberships`: `(uid ASC, status ASC)` — server-side org membership lookup.
- `partnerMemberships`: `(uid ASC, status ASC)` — server-side partner membership lookup.

Deploy command (owner manual step — NOT auto-deployed):
```bash
firebase deploy --only firestore:indexes --project <YOUR_PROJECT_ID>
```
