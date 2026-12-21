export type DomainCheckStatus = 'available' | 'likely_available' | 'registered' | 'unknown';

export interface DomainLookupResult {
  domain: string;
  tld: string;
  status: DomainCheckStatus;
  confidence: 'authoritative' | 'dns' | 'none';
  source: string;
  message: string;
  registrar?: string;
  createdAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  rdapStatuses?: string[];
  nameservers: string[];
  aRecords: string[];
  checkedAt: string;
  latencyMs: number;
  cached?: boolean;
}

const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/;

// CORS-enabled public RDAP servers used when calling directly from the browser (e.g. static Vercel deploy).
const BROWSER_RDAP_SERVERS: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1/domain/',
  org: 'https://rdap.publicinterestregistry.org/rdap/domain/',
  io: 'https://rdap.identitydigital.services/rdap/domain/',
  app: 'https://pubapi.registry.google/rdap/domain/',
};

// Track whether the backend /api/domain-check route exists in the current deployment.
let apiSupport: 'unknown' | 'available' | 'unavailable' = 'unknown';

const clientCache = new Map<string, { expires: number; data: DomainLookupResult }>();
const CLIENT_CACHE_TTL_MS = 3 * 60 * 1000;

export function normalizeDomainInput(raw: string): {
  baseLabel: string;
  detectedExt: string | null;
  exactCustomDomain: string | null;
  knownExtensions: string[];
} {
  const knownExtensions = ['.com', '.vn', '.com.vn', '.net', '.org', '.asia', '.app', '.io', '.ai', '.store', '.tech'];
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/\s+/g, '')
    .replace(/\.+$/, '');

  if (!cleaned) {
    return { baseLabel: '', detectedExt: null, exactCustomDomain: null, knownExtensions };
  }

  for (const ext of [...knownExtensions].sort((a, b) => b.length - a.length)) {
    if (cleaned.endsWith(ext) && cleaned.length > ext.length) {
      const label = cleaned.slice(0, -ext.length).replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '');
      return { baseLabel: label, detectedExt: ext, exactCustomDomain: null, knownExtensions };
    }
  }

  if (cleaned.includes('.') && !IPV4_REGEX.test(cleaned) && DOMAIN_REGEX.test(cleaned)) {
    const firstPart = cleaned.split('.')[0];
    return { baseLabel: firstPart, detectedExt: null, exactCustomDomain: cleaned, knownExtensions };
  }

  const label = cleaned.split('.')[0].replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '');
  return { baseLabel: LABEL_REGEX.test(label) ? label : label.slice(0, 63), detectedExt: null, exactCustomDomain: null, knownExtensions };
}

function extractTld(domain: string): string {
  if (domain.endsWith('.com.vn')) return 'com.vn';
  const parts = domain.split('.');
  return parts[parts.length - 1] || '';
}

interface DnsJsonResponse {
  Status?: number;
  Answer?: Array<{ type?: number; data?: string }>;
}

async function fetchJsonSafe(url: string, headers: Record<string, string>, timeoutMs = 4500) {
  const res = await fetch(url, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
  let json: unknown = null;
  if (res.ok || res.status === 404) {
    try {
      json = await res.json();
    } catch {
      json = null;
    }
  }
  return { status: res.status, ok: res.ok, json };
}

function parseRdapClient(raw: unknown) {
  if (!raw || typeof raw !== 'object') return { nameservers: [] as string[] };
  const obj = raw as Record<string, unknown>;
  const events = Array.isArray(obj.events) ? obj.events : [];
  let createdAt: string | undefined;
  let expiresAt: string | undefined;
  let updatedAt: string | undefined;
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue;
    const e = ev as Record<string, unknown>;
    const action = typeof e.eventAction === 'string' ? e.eventAction.toLowerCase() : '';
    const date = typeof e.eventDate === 'string' ? e.eventDate : undefined;
    if (!date) continue;
    if (action === 'registration') createdAt = date;
    else if (action === 'expiration') expiresAt = date;
    else if (action === 'last changed') updatedAt = date;
  }

  const nsList = Array.isArray(obj.nameservers) ? obj.nameservers : [];
  const nameservers = Array.from(
    new Set(
      nsList
        .map((n) => (n && typeof n === 'object' ? (n as Record<string, unknown>).ldhName : undefined))
        .filter((s): s is string => typeof s === 'string' && s.length > 0)
        .map((s) => s.replace(/\.$/, '').toLowerCase())
    )
  );

  const rdapStatuses = Array.isArray(obj.status)
    ? obj.status.filter((s): s is string => typeof s === 'string').slice(0, 6)
    : undefined;

  let registrar: string | undefined;
  const entities = Array.isArray(obj.entities) ? obj.entities : [];
  for (const ent of entities) {
    if (!ent || typeof ent !== 'object') continue;
    const e = ent as Record<string, unknown>;
    const roles = Array.isArray(e.roles) ? e.roles : [];
    if (!roles.includes('registrar')) continue;
    const vcard = Array.isArray(e.vcardArray) ? e.vcardArray[1] : null;
    if (Array.isArray(vcard)) {
      const fn = vcard.find((row) => Array.isArray(row) && row[0] === 'fn');
      if (Array.isArray(fn) && typeof fn[3] === 'string') {
        registrar = fn[3];
        break;
      }
    }
    if (typeof e.handle === 'string') registrar = e.handle;
  }

  return { registrar, createdAt, expiresAt, updatedAt, rdapStatuses, nameservers };
}

async function lookupViaServerApi(domain: string, fresh: boolean): Promise<DomainLookupResult | null> {
  if (apiSupport === 'unavailable') return null;

  try {
    const url = `/api/domain-check?domain=${encodeURIComponent(domain)}${fresh ? '&fresh=1' : ''}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6500) });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      apiSupport = 'unavailable';
      return null;
    }
    if (res.status === 404) {
      apiSupport = 'unavailable';
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as DomainLookupResult;
    if (data && data.domain && data.status) {
      apiSupport = 'available';
      return data;
    }
    return null;
  } catch {
    if (apiSupport === 'unknown') apiSupport = 'unavailable';
    return null;
  }
}

interface RdapClientResult {
  found: boolean | null;
  sourceLabel?: string;
  registrar?: string;
  createdAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  rdapStatuses?: string[];
  nameservers: string[];
}

async function lookupDirectlyInBrowser(domain: string): Promise<DomainLookupResult> {
  const started = Date.now();
  const tld = extractTld(domain);
  const isVn = tld === 'vn' || tld === 'com.vn';
  const encoded = encodeURIComponent(domain);

  const rdapBase = Object.prototype.hasOwnProperty.call(BROWSER_RDAP_SERVERS, tld)
    ? BROWSER_RDAP_SERVERS[tld]
    : null;

  const rdapPromise: Promise<RdapClientResult> = rdapBase
    ? fetchJsonSafe(`${rdapBase}${encoded}`, { Accept: 'application/rdap+json, application/json' }, 4500)
        .then((res): RdapClientResult => {
          if (res.status === 200 && res.json) {
            return { found: true, sourceLabel: `RDAP (${new URL(rdapBase).hostname})`, ...parseRdapClient(res.json) };
          }
          if (res.status === 404 && (res.json as {errorCode?:number} | null)?.errorCode === 404) {
            return { found: false, sourceLabel: `RDAP (${new URL(rdapBase).hostname})`, nameservers: [] };
          }
          return { found: null, nameservers: [] };
        })
        .catch((): RdapClientResult => ({ found: null, nameservers: [] }))
    : Promise.resolve<RdapClientResult>({ found: null, nameservers: [] });

  const dnsPromise = (async () => {
    const providers = [
      {
        name: 'Google DNS',
        buildUrl: (t: 'NS' | 'A') => `https://dns.google/resolve?name=${encoded}&type=${t}`,
      },
      {
        name: 'Cloudflare DNS',
        buildUrl: (t: 'NS' | 'A') => `https://cloudflare-dns.com/dns-query?name=${encoded}&type=${t}`,
      },
    ];
    for (const p of providers) {
      try {
        const [nsRes, aRes] = await Promise.all([
          fetchJsonSafe(p.buildUrl('NS'), { Accept: 'application/dns-json' }, 4000),
          fetchJsonSafe(p.buildUrl('A'), { Accept: 'application/dns-json' }, 4000),
        ]);
        if (!nsRes.ok && !aRes.ok) continue;
        const nsJson = (nsRes.json || {}) as DnsJsonResponse;
        const aJson = (aRes.json || {}) as DnsJsonResponse;
        const nameservers = Array.isArray(nsJson.Answer)
          ? Array.from(new Set(nsJson.Answer.filter((r) => r.type === 2 && typeof r.data === 'string').map((r) => String(r.data).replace(/\.$/, '').toLowerCase())))
          : [];
        const aRecords = Array.isArray(aJson.Answer)
          ? Array.from(new Set(aJson.Answer.filter((r) => r.type === 1 && typeof r.data === 'string').map((r) => String(r.data))))
          : [];
        return {
          ok: true,
          provider: p.name,
          nsStatus: typeof nsJson.Status === 'number' ? nsJson.Status : null,
          aStatus: typeof aJson.Status === 'number' ? aJson.Status : null,
          nameservers,
          aRecords,
        };
      } catch {
        continue;
      }
    }
    return { ok: false, provider: 'none', nsStatus: null, aStatus: null, nameservers: [] as string[], aRecords: [] as string[] };
  })();

  const [rdap, dns] = await Promise.all([rdapPromise, dnsPromise]);
  const mergedNs = Array.from(new Set([...rdap.nameservers, ...dns.nameservers]));
  const hasDns = dns.nameservers.length > 0 || dns.aRecords.length > 0;

  let status: DomainCheckStatus = 'unknown';
  let confidence: DomainLookupResult['confidence'] = 'none';
  let source = dns.ok ? dns.provider : 'N/A';
  let message = 'Không thể kết nối máy chủ tra cứu lúc này. Vui lòng thử lại.';

  if (rdap.found === true) {
    status = 'registered';
    confidence = 'authoritative';
    source = dns.ok ? `${rdap.sourceLabel} + ${dns.provider}` : rdap.sourceLabel || 'RDAP';
    message = rdap.registrar ? `Đã đăng ký qua ${rdap.registrar}` : 'Tên miền đã được đăng ký (RDAP xác nhận)';
  } else if (hasDns) {
    status = 'registered';
    confidence = 'dns';
    source = dns.provider;
    message = `Đã đăng ký (phát hiện ${dns.nameservers.length} NS / ${dns.aRecords.length} bản ghi A)`;
  } else if (rdap.found === false) {
    status = 'likely_available';
    confidence = 'authoritative';
    source = dns.ok ? `${rdap.sourceLabel} + ${dns.provider}` : rdap.sourceLabel || 'RDAP';
    message = 'RDAP chưa ghi nhận tên miền. Cần nhà đăng ký xác nhận.';
  } else if (dns.ok && (dns.nsStatus === 3 || dns.aStatus === 3)) {
    status = 'unknown';
    confidence = 'dns';
    source = dns.provider;
    message = isVn
      ? 'Chưa có bản ghi DNS (cần xác nhận lại với VNNIC / nhà đăng ký trước khi thanh toán)'
      : 'Chưa có bản ghi DNS (có thể chưa đăng ký — xác nhận lại khi đặt mua)';
  } else if (dns.ok && dns.nsStatus === 0) {
    status = 'unknown';
    confidence = 'dns';
    source = dns.provider;
    message = 'Không thấy bản ghi NS/A hoạt động — nên xác nhận lại với nhà đăng ký';
  }

  return {
    domain,
    tld,
    status,
    confidence,
    source,
    message,
    registrar: rdap.found === true ? rdap.registrar : undefined,
    createdAt: rdap.found === true ? rdap.createdAt : undefined,
    expiresAt: rdap.found === true ? rdap.expiresAt : undefined,
    updatedAt: rdap.found === true ? rdap.updatedAt : undefined,
    rdapStatuses: rdap.found === true ? rdap.rdapStatuses : undefined,
    nameservers: mergedNs,
    aRecords: dns.aRecords,
    checkedAt: new Date().toISOString(),
    latencyMs: Date.now() - started,
  };
}

export async function checkDomainLive(rawDomain: string, options?: { fresh?: boolean }): Promise<DomainLookupResult> {
  const domain = rawDomain.trim().toLowerCase().replace(/\.+$/, '');
  const fresh = Boolean(options?.fresh);

  if (!DOMAIN_REGEX.test(domain) || IPV4_REGEX.test(domain)) {
    return {
      domain,
      tld: extractTld(domain),
      status: 'unknown',
      confidence: 'none',
      source: 'Validator',
      message: 'Định dạng tên miền không hợp lệ.',
      nameservers: [],
      aRecords: [],
      checkedAt: new Date().toISOString(),
      latencyMs: 0,
    };
  }

  if (!fresh) {
    const cached = clientCache.get(domain);
    if (cached && Date.now() < cached.expires) {
      return { ...cached.data, cached: true };
    }
  }

  // Prefer server proxy when present (authoritative RDAP with zero browser CORS restrictions).
  // Automatically falls back to live browser DoH + CORS-enabled RDAP on static hosting (e.g. Vercel).
  const apiResult = await lookupViaServerApi(domain, fresh);
  const result = apiResult ?? (await lookupDirectlyInBrowser(domain));

  if (result.status !== 'unknown') {
    clientCache.set(domain, { expires: Date.now() + CLIENT_CACHE_TTL_MS, data: result });
  }
  return result;
}
