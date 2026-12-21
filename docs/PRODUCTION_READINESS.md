# NEXO ONE V1.2.1 — Production Readiness

## Ready / Verified
- Single-page React + Vite + TypeScript build compiles cleanly (`tsc --noEmit` + `vite build`).
- Vercel SPA rewrites (`vercel.json`) and `/api/domain-check` (RDAP + DoH) are intact.
- Firebase Authentication & Firestore rules deployed with designated Super Admin emails.
- All core financial, permission, renewal, marketplace approval, and master-data workflows are covered by 36 automated tests (11 V1.1 + 25 V1.2.1).

## Demo Only (External Integration Required Before Real Money Launch)
- Payment gateways (VNPay / PayOS / VietQR / Card webhooks) currently run in Demo simulation mode.
- Domain registration/transfer/restore registrar APIs (no real domain purchases are made).
- Hosting / Cloud VPS / Email automated provisioning APIs.
- Partner payout bank transfers and tax e-invoice issuance.
- Moving business data persistence from browser `localStorage` demo store to server-backed Firestore/PostgreSQL for multi-device production transactions.
