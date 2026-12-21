# NEXO ONE V1.1 — Service Delivery Network

Implemented in `src/services/partnerMatchingService.ts`, `src/pages/partner/PartnerNetworkPortalPages.tsx`, and `src/pages/admin/AdminPartnerNetworkPages.tsx`.

## Service Lifecycle

1. **Job Posting**: Internal PMs publish service briefs to the Service Job Board (`20` demo jobs) with required skills, budget range, and deadline.
2. **Weighted Matching Engine**: Ranks eligible partners using transparent weights:
   - Skill Match: **30%**
   - Experience: **15%**
   - Rating: **15%**
   - Availability: **15%**
   - Budget Fit: **10%**
   - On-time Rate: **10%**
   - Location / Language: **5%**
3. **Proposals & Selection**: Partners submit proposals (`30` seeded); admins convert an approved proposal into a formal Work Order.
4. **Work Orders & Deliverables**: `15` seeded work orders with `20` deliverables linked to customer projects and cost tracking.
5. **Dual Acceptance**: A deliverable becomes **Payment Eligible** only after passing both **Internal QA Acceptance** and **Customer Acceptance**.
