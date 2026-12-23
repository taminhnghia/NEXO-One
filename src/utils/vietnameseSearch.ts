/**
 * Vietnamese accent-insensitive search & synonym expansion utility.
 * Pure client/server function with zero paid AI dependency.
 */

export function normalizeVietnamese(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const SYNONYM_GROUPS: string[][] = [
  ['ten mien', 'domain', 'tld', 'dns', 'whois', 'rdap', '.vn', '.com', '.asia'],
  ['hosting', 'host', 'nvme', 'shared hosting', 'luu tru web', 'cpanel'],
  ['vps', 'cloud', 'server', 'may chu', 'may chu ao', 'dedicated'],
  ['email', 'mail', 'email doanh nghiep', 'business email', 'workspace', 'smtp'],
  ['website', 'web', 'thiet ke web', 'landing page', 'trang web', 'company website'],
  ['tmdt', 'ecommerce', 'e-commerce', 'ban hang online', 'shop online', 'gio hang'],
  ['erp', 'quan tri doanh nghiep', 'kho', 'ke toan', 'hrm', 'nexo erp', 'roar erp'],
  ['crm', 'khach hang', 'lead', 'ban hang', 'sales'],
  ['ai', 'chatbot', 'tro ly ao', 'tu dong hoa', 'automation', 'n8n', 'workflow', 'viecai', 'socivi'],
  ['marketing', 'seo', 'ads', 'quang cao', 'content', 'roas', 'digital marketing', 'social'],
  ['ssl', 'bao mat', 'chung chi bao mat', 'https', 'security'],
  ['doi tac', 'partner', 'affiliate', 'ctv', 'dai ly', 'reseller', 'agency'],
  ['du lich', 'tour', 'travel', 'khach san', 'hotel', 'lu tru', 'homestay', 'nestra', 'ntrip'],
  ['giao duc', 'hoc hanh', 'khoa hoc', 'edtech', 'tuyen sinh', 'hochanh'],
  ['tin tuc', 'bao chi', 'vista24', 'news', 'phan tich'],
  ['xuat khau', 'b2b', 'vietsource', 'nong san', 'supply chain'],
];

export function expandSearchTerms(rawQuery: string): string[] {
  const normalized = normalizeVietnamese(rawQuery);
  if (!normalized) return [];
  const terms = new Set<string>([normalized]);

  for (const group of SYNONYM_GROUPS) {
    const matched = group.some((syn) => {
      const s = normalizeVietnamese(syn);
      return normalized === s || (s.length >= 3 && normalized.includes(s));
    });
    if (matched) {
      for (const syn of group) {
        terms.add(normalizeVietnamese(syn));
      }
    }
  }
  return Array.from(terms);
}

export function matchesVietnameseSearch(haystack: string, rawQuery: string): boolean {
  const qNorm = normalizeVietnamese(rawQuery);
  if (!qNorm) return true;
  const hNorm = normalizeVietnamese(haystack);
  if (hNorm.includes(qNorm)) return true;

  // Token AND match for multi-word queries
  const tokens = qNorm.split(' ').filter((t) => t.length > 0);
  if (tokens.length > 1 && tokens.every((tok) => hNorm.includes(tok))) {
    return true;
  }

  // Synonym group match
  const expanded = expandSearchTerms(rawQuery);
  return expanded.some((term) => term.length >= 2 && hNorm.includes(term));
}
