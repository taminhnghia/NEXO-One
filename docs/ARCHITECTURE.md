# NEXO ONE V1.0 — Architecture Overview

## Layered Structure
- **Presentation (`src/pages`, `src/layouts`, `src/components`)**: 7 application areas routed via `react-router-dom`:
  1. Public Website (`/`, `/services`, `/solutions`, `/ecosystem`, `/industries`, `/pricing`, `/compare`, `/ai-advisor`, `/solution-builder`, `/domain-search`, `/blog`, `/portfolio`, `/partners`, `/promotions`, `/contact`)
  2. Digital Store & Marketplace (`/marketplace`, `/cart`, `/checkout`, `/order-success`, `/quote`)
  3. Customer Portal (`/account/*`) — Multi-organization switcher, Subscriptions, Digital Assets, Projects, Marketing Approvals, Orders, Quotations, Downloads, Tickets
  4. Partner Portal (`/partner/*`) — Referral links (`?ref=`), idempotent Commission ledger, Payout requests
  5. Employee Workspace (`/workspace/*`) — CRM & Leads, Support Tickets & SLA, Kanban Tasks, Marketing Studio
  6. Admin & Super Admin (`/admin/*`, `/super-admin/*`) — Executive Analytics, Order Transitions, Customers/Orgs, 120-item Catalog CRUD, Coupons, Partners, CMS Builder (Draft/Publish), Integrations, System/Audit Logs
  7. Help Center, Free Tools & Developer Center (`/support`, `/knowledge-base`, `/status`, `/developers`, `/tools`)
- **State (`src/stores/useNexoStore.ts`)**: Zustand store synchronizing user preferences (`nexo_one_prefs_v1`) and the demo database (`nexo_one_db_v1`).
- **Repository Layer (`src/repositories/storage.ts`)**: `LocalDemoRepository` implementing schema versioning, migration, import/export JSON, and explicit `Reset Demo Data`. Ready to swap with a Supabase/PostgreSQL repository adapter.
- **Adapters (`src/repositories/adapters.ts`)**: Provider interfaces (`PaymentProviderAdapter`, `AiProviderAdapter`) backed strictly by honest local Demo implementations (`demoPaymentAdapter`, `ruleBasedAiAdapter`).

## Design Tokens & Constraints
- Flat enterprise palette: Navy `#081B33`, Blue `#155EEF`, Secondary Blue `#2970FF`, Teal `#00B8A9`, BG `#F7F9FC`, Light Blue `#EFF5FF`.
- Typography: `Be Vietnam Pro`, `Noto Sans SC`, `Noto Sans JP`, `IBM Plex Mono` (`tabular-nums`).
- Dual-theme support via Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));`.
- A4 print layout rules (`@media print`) with honest `DEMO` watermark in `A4DocumentModal`.

## Database & Security Blueprint
- `database/migrations/001_initial_schema.sql`: PostgreSQL schema with `organization_id` tenant scoping, integer VND currency columns, and unique `rule_key` idempotency guard on `commissions`.
- `database/policies/rls_policies.sql`: Row-Level Security templates enforcing member-scoped tenant access and staff RBAC.
