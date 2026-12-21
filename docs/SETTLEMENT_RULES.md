# NEXO ONE V1.1 — Settlement Rules & Immutable Ledger

Implemented in `src/services/partnerLedgerService.ts` and persisted in `db.v11.partnerLedger`.

## Six-Bucket Wallet Model

- `pending`: Earned on unpaid/in-verification orders; not withdrawable.
- `available`: Cleared balance eligible for payout request.
- `reserved`: Atomically locked when a payout request is submitted.
- `paid`: Successfully settled demo payouts.
- `reversed`: Clawbacks from order refunds or chargebacks.
- `totalEarned`: Cumulative gross earnings before reversals.

## Atomic Payout Reservation Flow

Example verified in `tests/v11.test.ts`:
1. Partner starts with **10,000,000 ₫** `available`, **0 ₫** `reserved`.
2. Partner requests **8,000,000 ₫** payout → `available` becomes **2,000,000 ₫**, `reserved` becomes **8,000,000 ₫**.
3. Requesting another **8,000,000 ₫** is **rejected** (insufficient `available`).
4. Cancelling or rejecting the pending request **releases** the reservation → `available` returns to **10,000,000 ₫**, `reserved` returns to **0 ₫**.
5. Approving/paying settles `reserved` → `paid`.

## Ledger Integrity

- Every balance mutation appends an immutable entry (`appendLedgerEntryImmutable`) with timestamp, reference ID, actor, and idempotency check.
- CSV export is available directly from Partner Wallet (`/partner/wallet`).
