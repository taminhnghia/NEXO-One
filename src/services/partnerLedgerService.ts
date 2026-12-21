import type { PartnerLedgerEntry, PartnerProfile } from '../types/v11';

export interface WalletBalances {
  pendingBalance: number;
  availableBalance: number;
  reservedBalance: number;
  paidBalance: number;
  reversedBalance: number;
  adjustmentBalance: number;
}

export function reservePayoutBalance(
  balances: WalletBalances,
  amount: number
): { ok: boolean; message: string; next: WalletBalances } {
  const amt = Math.round(amount);
  if (amt <= 0) {
    return { ok: false, message: 'Số tiền yêu cầu phải lớn hơn 0.', next: balances };
  }
  if (amt > balances.availableBalance) {
    return {
      ok: false,
      message: `Số tiền yêu cầu (${amt.toLocaleString('vi-VN')} ₫) vượt quá số dư khả dụng (${balances.availableBalance.toLocaleString('vi-VN')} ₫).`,
      next: balances,
    };
  }
  return {
    ok: true,
    message: 'Đã giữ số dư cho yêu cầu thanh toán.',
    next: {
      ...balances,
      availableBalance: balances.availableBalance - amt,
      reservedBalance: balances.reservedBalance + amt,
    },
  };
}

export function releaseReservedBalance(
  balances: WalletBalances,
  amount: number
): WalletBalances {
  const amt = Math.min(Math.round(amount), Math.max(0, balances.reservedBalance));
  return {
    ...balances,
    reservedBalance: Math.max(0, balances.reservedBalance - amt),
    availableBalance: balances.availableBalance + amt,
  };
}

export function settleReservedPayout(
  balances: WalletBalances,
  amount: number
): { ok: boolean; message: string; next: WalletBalances } {
  const amt = Math.round(amount);
  if (amt <= 0 || amt > balances.reservedBalance) {
    return { ok: false, message: 'Số dư đang giữ không đủ để quyết toán.', next: balances };
  }
  return {
    ok: true,
    message: 'Đã quyết toán yêu cầu thanh toán.',
    next: {
      ...balances,
      reservedBalance: balances.reservedBalance - amt,
      paidBalance: balances.paidBalance + amt,
    },
  };
}

export function reverseCommissionBalance(
  balances: WalletBalances,
  reversalAmount: number,
  fromStatus: 'Pending' | 'Approved' | 'Available' | 'Paid'
): { next: WalletBalances; clawbackNeeded: number } {
  const amt = Math.max(0, Math.round(reversalAmount));
  if (fromStatus === 'Pending') {
    const deducted = Math.min(amt, balances.pendingBalance);
    return {
      next: {
        ...balances,
        pendingBalance: Math.max(0, balances.pendingBalance - deducted),
        reversedBalance: balances.reversedBalance + amt,
      },
      clawbackNeeded: 0,
    };
  }
  if (fromStatus === 'Approved' || fromStatus === 'Available') {
    const deducted = Math.min(amt, balances.availableBalance);
    const shortfall = amt - deducted;
    return {
      next: {
        ...balances,
        availableBalance: Math.max(0, balances.availableBalance - deducted),
        reversedBalance: balances.reversedBalance + amt,
        adjustmentBalance: balances.adjustmentBalance - shortfall,
      },
      clawbackNeeded: shortfall,
    };
  }
  // Paid commission refunded → record clawback in adjustmentBalance
  return {
    next: {
      ...balances,
      reversedBalance: balances.reversedBalance + amt,
      adjustmentBalance: balances.adjustmentBalance - amt,
    },
    clawbackNeeded: amt,
  };
}

export function appendLedgerEntryImmutable(
  entries: PartnerLedgerEntry[],
  newEntry: PartnerLedgerEntry
): { added: boolean; entries: PartnerLedgerEntry[] } {
  if (entries.some((e) => e.idempotencyKey === newEntry.idempotencyKey)) {
    return { added: false, entries };
  }
  return { added: true, entries: [newEntry, ...entries] };
}

export function reconcilePartnerBalancesFromProfile(profile: PartnerProfile): number {
  return (
    profile.pendingBalance +
    profile.availableBalance +
    profile.reservedBalance +
    profile.paidBalance
  );
}
