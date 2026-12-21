# NEXO ONE V1.1 — Partner Roles (`PT01`–`PT15`)

Partner profiles support multi-role membership across sales, delivery, and supply ecosystems. All 15 codes are defined in `src/config/partnerMeta.ts` and seeded across **60 demo partner profiles**.

| Code | Role Name | Primary Track | Core Capability |
| --- | --- | --- | --- |
| `PT01` | Affiliate Partner | Sales | Referral links, QR codes, mini store, commissions |
| `PT02` | Sales Collaborator (CTV) | Sales | Lead registration, deal support, commission splits |
| `PT03` | Authorized Reseller | Sales | Partner pricing, white-label preview, resale margin |
| `PT04` | Regional Distributor | Sales | Territory sales, multi-account management |
| `PT05` | Strategic Channel Partner | Sales | Enterprise co-selling & bundled solutions |
| `PT06` | Agency Partner | Sales & Delivery | Team seats, sub-contracted projects, white-label |
| `PT07` | Implementation Consultant | Delivery | ERP/CRM/process discovery & onboarding |
| `PT08` | Software Freelancer | Delivery | Development, automation, QA tasks |
| `PT09` | Design & Creative Expert | Delivery | Branding, UI/UX, media production |
| `PT10` | Performance Marketing Specialist | Delivery | Ads, SEO, content operations |
| `PT11` | Infrastructure & DevOps Specialist | Delivery | Cloud, hosting, security, SSL |
| `PT12` | Technical Support Partner | Delivery | L1/L2 maintenance & SLA tickets |
| `PT13` | Legal / Accounting / Compliance Advisor | Delivery | Business setup & compliance advisory |
| `PT14` | Infrastructure & SaaS Supplier | Supplier | Wholesale domain, cloud, license supply |
| `PT15` | Outsourcing & Production Vendor | Supplier | Purchase orders & deliverable fulfillment |

## Access Isolation

- Organization data is scoped strictly via `src/services/permissionService.ts` with no cross-org email fallback bypasses.
- Internal cost prices and margin data are hidden from unauthorized customer and external partner views.
