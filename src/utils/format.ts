import type { CurrencyCode, CurrencyConfig, Locale } from '../types';

export const DEFAULT_CURRENCIES: CurrencyConfig[] = [
  {
    code: 'VND',
    symbol: '₫',
    name: 'Việt Nam Đồng',
    rateFromVnd: 1,
    effectiveDate: '2026-12-01',
    note: 'Tiền tệ cơ sở',
  },
  {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    rateFromVnd: 1 / 25400,
    effectiveDate: '2026-12-01',
    note: 'Tỷ giá tham khảo (Demo)',
  },
  {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    rateFromVnd: 1 / 165,
    effectiveDate: '2026-12-01',
    note: 'Tỷ giá tham khảo (Demo)',
  },
  {
    code: 'CNY',
    symbol: '¥',
    name: 'Chinese Yuan',
    rateFromVnd: 1 / 3500,
    effectiveDate: '2026-12-01',
    note: 'Tỷ giá tham khảo (Demo)',
  },
];

export function formatMoney(
  amountVnd: number,
  currency: CurrencyCode = 'VND',
  currencies: CurrencyConfig[] = DEFAULT_CURRENCIES
): string {
  const safeVnd = Math.round(Number.isFinite(amountVnd) ? amountVnd : 0);
  const cfg = currencies.find((c) => c.code === currency) || DEFAULT_CURRENCIES[0];

  if (currency === 'VND') {
    return `${safeVnd.toLocaleString('vi-VN')} ₫`;
  }
  const converted = safeVnd * cfg.rateFromVnd;
  if (currency === 'JPY') {
    return `¥${Math.round(converted).toLocaleString('ja-JP')}`;
  }
  if (currency === 'CNY') {
    return `CN¥${converted.toFixed(2)}`;
  }
  return `$${converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(n: number, locale: Locale = 'vi'): string {
  const map: Record<Locale, string> = {
    vi: 'vi-VN',
    en: 'en-US',
    zh: 'zh-CN',
    ja: 'ja-JP',
  };
  return Math.round(n).toLocaleString(map[locale]);
}

export function formatDate(iso: string, locale: Locale = 'vi'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const map: Record<Locale, string> = {
    vi: 'vi-VN',
    en: 'en-US',
    zh: 'zh-CN',
    ja: 'ja-JP',
  };
  return d.toLocaleDateString(map[locale], {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function normalizeVietnamese(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

export function matchesSearch(haystack: string, needle: string): boolean {
  if (!needle.trim()) return true;
  return normalizeVietnamese(haystack).includes(normalizeVietnamese(needle));
}

export function daysUntil(isoDate: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(isoDate);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDaysIso(dateIso: string, days: number): string {
  const d = new Date(dateIso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function addMonthsIso(dateIso: string, months: number): string {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return dateIso;
  const origDay = d.getUTCDate();
  const targetYear = d.getUTCFullYear() + Math.floor((d.getUTCMonth() + months) / 12);
  const rawMonth = (d.getUTCMonth() + months) % 12;
  const targetMonth = rawMonth < 0 ? rawMonth + 12 : rawMonth;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(origDay, lastDay);
  const next = new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      clampedDay,
      d.getUTCHours(),
      d.getUTCMinutes(),
      d.getUTCSeconds(),
      d.getUTCMilliseconds()
    )
  );
  return next.toISOString();
}

export function slugify(text: string): string {
  return normalizeVietnamese(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}
