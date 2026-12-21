# NEXO ONE V1.1 — Database & Migration Guide

## Local Demo Persistence (`SCHEMA_VERSION = 2`)

- **Storage key**: `nexo_one_db_v1` (preserved for seamless upgrade).
- **Automatic backup**: Before migrating V1.0 → V2, raw V1.0 JSON is copied to `nexo_one_db_v1_backup_before_v2`.
- **Safe migration**: Missing `v11` extensions and new `Partner` balance fields (`reservedBalance`, `reversedBalance`) are populated without deleting existing customer orders, orgs, or settings.

## PostgreSQL Blueprint

- `database/migrations/001_initial_schema.sql`: Core V1.0 schema.
- `database/migrations/002_v11_partner_network.sql`: V1.1 tables for partner profiles, applications, stores, referral links, lead registrations, disputes, commission rules, immutable partner ledger, payment schedules, renewal orders, service jobs, proposals, work orders, deliverables, suppliers, POs, project costs, agency team, academy, and sales materials.
- `database/policies/rls_policies.sql`: Reference Row-Level Security policies for future multi-tenant production deployment.
