# NEXO ONE V1.5 — Pricing Engine V2 & Product Master Data

## Pricing Precedence (`server/services/pricingV2.ts`)
1. `contract`
2. `promotional`
3. `enterprise`
4. `partner`
5. `reseller`
6. `business`
7. `retail`

Rules must satisfy `approvalStatus === 'approved'` and be within `effectiveFrom`–`expiresAt`. Draft, expired, and future rules are rejected with explicit reasons.

## Cost & Gross Margin Guardrails
- Calculates `totalDirectCost`, `grossProfit`, and `grossMarginPct`.
- Emits warnings & flags `requiresExceptionApproval` when:
  - Direct cost is zero/missing.
  - Selling price is below direct cost.
  - Gross margin is below policy `minMarginPct`.
  - Applied discount exceeds `maxDiscountPct`.
  - Referenced price list is expired.
- Internal cost/margin values are strictly RBAC-gated and excluded from public APIs.

## Product Master Data V2 (`src/data/productSchemas.ts`)
- **38 Business Groups** (`BG-01` .. `BG-38`).
- **9 Dynamic Attribute Schemas**: `DOMAIN`, `HOSTING`, `VPS_CLOUD`, `EMAIL`, `SSL`, `SOFTWARE`, `WEBSITE`, `AI_AUTOMATION`, `DIGITAL_MARKETING`.
- **5 Draft Bundle Templates**: strictly `status: 'draft'`, `commercialPrice: null`, `requiresApproval: true`.
- **23 Extended TLDs**: `.com`, `.vn`, `.com.vn`, `.net`, `.org`, `.asia`, `.io`, `.ai`, `.app`, `.dev`, `.tech`, `.cloud`, `.co`, `.store`, `.shop`, `.online`, `.site`, `.biz`, `.info`, `.net.vn`, `.org.vn`, `.edu.vn`, `.id.vn`.
